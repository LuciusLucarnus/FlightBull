#include "speed_estimator.h"

#include <cmath>

namespace flightbull {
namespace {

constexpr float kStandardGravity = 9.80665f;

float magnitude3(const float v[3]) {
  return std::sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
}

float clampFloat(float value, float low, float high) {
  if (value < low) return low;
  if (value > high) return high;
  return value;
}

bool allFinite(const ImuSample& s) {
  for (int i = 0; i < 3; ++i) {
    if (!std::isfinite(s.accel_g[i]) || !std::isfinite(s.gyro_dps[i])) {
      return false;
    }
  }
  return true;
}

}  // namespace

SpeedEstimator::SpeedEstimator(const EstimatorConfig& config,
                               const Calibration& calibration)
    : config_(config), calibration_(calibration) {
  if (!(config_.sample_rate_hz > 0.0f) || !std::isfinite(config_.sample_rate_hz)) {
    config_.sample_rate_hz = 800.0f;
  }
  // Defensive limits for placeholder values that would break the state machine.
  if (config_.freefall_confirm_samples < 1) config_.freefall_confirm_samples = 1;
  if (config_.settle_confirm_samples < 1) config_.settle_confirm_samples = 1;
  if (config_.min_launch_s < 0.0f) config_.min_launch_s = 0.0f;
  if (config_.max_launch_s < config_.min_launch_s) {
    config_.max_launch_s = config_.min_launch_s;
  }
  if (config_.max_flight_s < 0.0f) config_.max_flight_s = 0.0f;
  if (config_.settle_max_s < 0.0f) config_.settle_max_s = 0.0f;
  reset();
}

void SpeedEstimator::reset() {
  state_ = State::kIdle;
  gravity_initialized_ = false;
  gravity_g_ = 1.0f;
  freefall_seen_ = false;
  launch_impulse_mps_ = 0.0f;
  launch_peak_g_ = 0.0f;
  impact_peak_g_ = 0.0f;
  gyro_peak_dps_ = 0.0f;
  sample_count_ = 0;
  launch_time_s_ = 0.0f;
  coast_time_s_ = 0.0f;
  settle_time_s_ = 0.0f;
  freefall_count_ = 0;
  settle_count_ = 0;
  last_result_ = ThrowResult();
}

bool SpeedEstimator::processSample(const ImuSample& sample, ThrowResult* result_out) {
  if (!allFinite(sample)) {
    reset();
    return false;
  }

  const float dt_s = 1.0f / config_.sample_rate_hz;
  const float accel_mag = magnitude3(sample.accel_g);
  const float gyro_mag = magnitude3(sample.gyro_dps);

  switch (state_) {
    case State::kIdle: {
      if (!gravity_initialized_) {
        // First sample after boot/reset: assume the dart is at rest.
        gravity_g_ = clampFloat(accel_mag, 0.5f, 2.0f);
        gravity_initialized_ = true;
        return false;
      }

      // Check the launch threshold BEFORE adapting the gravity baseline,
      // so the first sample of a throw does not raise the baseline itself.
      const float dynamic_g = accel_mag - gravity_g_;
      if (dynamic_g > config_.launch_trigger_g) {
        // Start a new event with this sample.
        state_ = State::kLaunch;
        freefall_seen_ = false;
        launch_impulse_mps_ = dynamic_g * kStandardGravity * dt_s;
        launch_peak_g_ = accel_mag;
        impact_peak_g_ = 0.0f;
        gyro_peak_dps_ = gyro_mag;
        sample_count_ = 1;
        launch_time_s_ = dt_s;
        coast_time_s_ = 0.0f;
        settle_time_s_ = 0.0f;
        freefall_count_ = 0;
        settle_count_ = 0;
        return false;
      }

      // Track gravity magnitude slowly while no throw is active.
      gravity_g_ += config_.gravity_alpha * (accel_mag - gravity_g_);
      gravity_g_ = clampFloat(gravity_g_, 0.5f, 2.0f);
      return false;
    }

    case State::kLaunch: {
      ++sample_count_;
      launch_time_s_ += dt_s;
      if (gyro_mag > gyro_peak_dps_) gyro_peak_dps_ = gyro_mag;
      if (accel_mag > launch_peak_g_) launch_peak_g_ = accel_mag;

      const float dynamic_g = accel_mag - gravity_g_;
      if (dynamic_g > 0.0f) {
        // Raw feature. It looks like a velocity, but gravity projection,
        // rotation and the unknown release time make it only a proxy.
        launch_impulse_mps_ += dynamic_g * kStandardGravity * dt_s;
      }

      if (accel_mag < config_.freefall_max_g) {
        ++freefall_count_;
      } else {
        freefall_count_ = 0;
      }

      const bool freefall_confirmed =
          freefall_count_ >= config_.freefall_confirm_samples &&
          launch_time_s_ >= config_.min_launch_s;

      if (freefall_confirmed) {
        freefall_seen_ = true;
        state_ = State::kCoast;
        coast_time_s_ = 0.0f;
      } else if (launch_time_s_ >= config_.max_launch_s) {
        // No free-fall phase seen (for example a guided test sled).
        // Continue, but finalise() lowers the quality because freefall_seen is false.
        state_ = State::kCoast;
        coast_time_s_ = 0.0f;
      }
      return false;
    }

    case State::kCoast: {
      ++sample_count_;
      coast_time_s_ += dt_s;
      if (gyro_mag > gyro_peak_dps_) gyro_peak_dps_ = gyro_mag;

      if (accel_mag >= config_.impact_trigger_g) {
        impact_peak_g_ = accel_mag;
        state_ = State::kSettle;
        settle_time_s_ = 0.0f;
        settle_count_ = 0;
        return false;
      }

      if (coast_time_s_ > config_.max_flight_s) {
        // A launch-like movement without an impact is not a completed throw.
        reset();
      }
      return false;
    }

    case State::kSettle: {
      ++sample_count_;
      settle_time_s_ += dt_s;
      if (gyro_mag > gyro_peak_dps_) gyro_peak_dps_ = gyro_mag;
      if (accel_mag > impact_peak_g_) impact_peak_g_ = accel_mag;

      if (std::fabs(accel_mag - 1.0f) <= config_.settle_tolerance_g) {
        ++settle_count_;
      } else {
        settle_count_ = 0;
      }

      const bool settled = settle_count_ >= config_.settle_confirm_samples;
      const bool timed_out = !settled && settle_time_s_ >= config_.settle_max_s;
      if (!settled && !timed_out) return false;

      ThrowResult result = finalise(timed_out);
      last_result_ = result;
      if (result_out != nullptr) *result_out = result;

      state_ = State::kIdle;
      gravity_initialized_ = false;
      return true;
    }
  }

  return false;
}

ThrowResult SpeedEstimator::finalise(bool settle_timeout) const {
  ThrowResult result;
  result.event_detected = true;
  result.launch_impulse_mps = launch_impulse_mps_;
  result.launch_peak_g = launch_peak_g_;
  result.impact_peak_g = impact_peak_g_;
  result.gyro_peak_dps = gyro_peak_dps_;
  result.sample_count = sample_count_;
  result.event_duration_s = static_cast<float>(sample_count_) / config_.sample_rate_hz;
  result.freefall_seen = freefall_seen_;
  result.settle_timeout = settle_timeout;

  const bool finite_calibration =
      std::isfinite(calibration_.a) && std::isfinite(calibration_.b) &&
      std::isfinite(calibration_.min_speed_mps) &&
      std::isfinite(calibration_.max_speed_mps) &&
      std::isfinite(calibration_.feature_min) &&
      std::isfinite(calibration_.feature_max);
  const bool plausible_calibration =
      finite_calibration && calibration_.a > 0.0f &&
      calibration_.min_speed_mps >= 0.0f &&
      calibration_.max_speed_mps >= calibration_.min_speed_mps;

  if (!calibration_.valid) {
    result.reason = "not_calibrated";
    return result;
  }
  if (!plausible_calibration) {
    result.reason = "invalid_calibration";
    return result;
  }

  // Quality is a transparent heuristic, not a measured confidence interval.
  float quality = 1.0f;
  if (!freefall_seen_) quality -= 0.25f;              // launch timeout
  if (launch_peak_g_ >= config_.saturation_guard_g) quality -= 0.25f;
  if (settle_timeout) quality -= 0.10f;

  const bool range_check = calibration_.feature_max > calibration_.feature_min;
  if (range_check &&
      (launch_impulse_mps_ < calibration_.feature_min ||
       launch_impulse_mps_ > calibration_.feature_max)) {
    quality -= 0.20f;  // extrapolation beyond calibrated feature range
  }

  float speed = calibration_.a * launch_impulse_mps_ + calibration_.b;
  if (speed < calibration_.min_speed_mps) {
    speed = calibration_.min_speed_mps;
    quality -= 0.10f;
  } else if (speed > calibration_.max_speed_mps) {
    speed = calibration_.max_speed_mps;
    quality -= 0.10f;
  }
  quality = clampFloat(quality, 0.0f, 1.0f);

  result.speed_valid = true;
  result.speed_mps = speed;
  result.quality = quality;
  result.reason = "ok";
  return result;
}

}  // namespace flightbull
