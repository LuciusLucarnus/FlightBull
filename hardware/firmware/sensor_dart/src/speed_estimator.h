// FlightBull Hardware - pure C++ speed estimator for the sensor-dart prototype.
//
// IMPORTANT:
// - This is a calibration-based ESTIMATE, not a direct speed measurement.
// - All thresholds below are PLACEHOLDERS. Tune them with real reference data.
// - Without a valid calibration (valid=false) no speed is reported.
#ifndef FLIGHTBULL_SPEED_ESTIMATOR_H
#define FLIGHTBULL_SPEED_ESTIMATOR_H

#include <cstdint>

namespace flightbull {

struct ImuSample {
  float accel_g[3];    // acceleration including gravity, in g
  float gyro_dps[3];   // angular rate, in degrees per second
};

struct EstimatorConfig {
  float sample_rate_hz = 800.0f;

  // Slow gravity-magnitude tracker while idle. No orientation needed.
  float gravity_alpha = 0.01f;

  // PLACEHOLDER thresholds. Measure real throws before trusting these values.
  float launch_trigger_g = 2.0f;        // dynamic magnitude above gravity
  float freefall_max_g = 0.35f;         // absolute |a| that counts as free fall
  uint16_t freefall_confirm_samples = 3;
  float min_launch_s = 0.03f;
  float max_launch_s = 0.35f;
  float impact_trigger_g = 6.0f;
  float max_flight_s = 1.2f;
  float settle_max_s = 0.35f;
  float settle_tolerance_g = 0.5f;      // | |a| - 1 g | after the dart sticks
  uint16_t settle_confirm_samples = 16;
  float saturation_guard_g = 15.0f;     // close to the +/-16 g full scale
};

struct Calibration {
  // speed_mps = a * launch_impulse_mps + b. Fill this from reference tests.
  bool valid = false;
  float a = 0.0f;
  float b = 0.0f;
  float min_speed_mps = 0.0f;
  float max_speed_mps = 45.0f;

  // Optional calibration range of the feature. If feature_max > feature_min
  // and the feature is outside this range, quality is reduced.
  float feature_min = 0.0f;
  float feature_max = 0.0f;
};

struct ThrowResult {
  bool event_detected = false;
  bool speed_valid = false;        // true only with valid calibration
  float speed_mps = 0.0f;          // 0 when speed_valid is false
  float quality = 0.0f;            // 0..1; 0 when speed_valid is false
  float launch_impulse_mps = 0.0f; // raw feature: integral of dynamic |a| dt
  float launch_peak_g = 0.0f;      // maximum |a| during launch phase
  float impact_peak_g = 0.0f;      // maximum |a| at impact
  float gyro_peak_dps = 0.0f;      // maximum |gyro| during the event
  uint32_t sample_count = 0;       // samples from trigger through settle
  float event_duration_s = 0.0f;
  bool freefall_seen = false;
  bool settle_timeout = false;
  const char* reason = "none";     // static string literal
};

class SpeedEstimator {
 public:
  SpeedEstimator(const EstimatorConfig& config, const Calibration& calibration);

  // Call once per sample. Returns true only when a complete throw event
  // (launch -> free fall -> impact -> settle) has been finalised.
  // On true, result_out holds the result. It also stays available in lastResult().
  bool processSample(const ImuSample& sample, ThrowResult* result_out);

  // Forget the current partial event and the gravity baseline.
  void reset();

  const ThrowResult& lastResult() const { return last_result_; }
  const EstimatorConfig& config() const { return config_; }
  const Calibration& calibration() const { return calibration_; }

 private:
  enum class State { kIdle, kLaunch, kCoast, kSettle };

  ThrowResult finalise(bool settle_timeout) const;

  EstimatorConfig config_;
  Calibration calibration_;

  State state_ = State::kIdle;
  bool gravity_initialized_ = false;
  float gravity_g_ = 1.0f;

  bool freefall_seen_ = false;
  float launch_impulse_mps_ = 0.0f;
  float launch_peak_g_ = 0.0f;
  float impact_peak_g_ = 0.0f;
  float gyro_peak_dps_ = 0.0f;
  uint32_t sample_count_ = 0;
  float launch_time_s_ = 0.0f;
  float coast_time_s_ = 0.0f;
  float settle_time_s_ = 0.0f;
  uint16_t freefall_count_ = 0;
  uint16_t settle_count_ = 0;

  ThrowResult last_result_;
};

}  // namespace flightbull

#endif  // FLIGHTBULL_SPEED_ESTIMATOR_H
