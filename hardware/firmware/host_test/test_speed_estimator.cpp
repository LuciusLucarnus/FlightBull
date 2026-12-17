// Host-side maths test for the pure estimator and BLE packet formatting.
//
// These inputs are SYNTHETIC numbers. They test state machine, units and
// formatting only. They are NOT measurements and say nothing about real darts.
#include <cmath>
#include <cstdio>
#include <cstring>
#include <vector>

#include "ble_packet.h"
#include "speed_estimator.h"

namespace {

int g_failed = 0;
int g_checks = 0;

void check(bool condition, const char* message) {
  ++g_checks;
  if (!condition) {
    ++g_failed;
    std::printf("FAIL: %s\n", message);
  }
}

bool near(float actual, float expected, float tolerance) {
  return std::fabs(actual - expected) <= tolerance;
}

flightbull::ImuSample restSample(float accel_z_g = 1.0f, float gyro_z_dps = 0.0f) {
  flightbull::ImuSample s = {{0.0f, 0.0f, accel_z_g}, {0.0f, 0.0f, gyro_z_dps}};
  return s;
}

// Builds one synthetic throw:
//   idle 1 g -> rectangular launch push -> free fall -> impact -> rest.
// push_peak_g is the dynamic part above the 1 g baseline. A rectangular
// pulse is used so the expected impulse has a simple closed-form sum.
std::vector<flightbull::ImuSample> makeThrow(float push_peak_g, float push_s,
                                             float flight_s, float impact_g,
                                             float settle_s, float fs) {
  std::vector<flightbull::ImuSample> samples;
  const int idle_n = static_cast<int>(0.20f * fs);
  const int push_n = static_cast<int>(push_s * fs);
  const int flight_n = static_cast<int>(flight_s * fs);
  const int settle_n = static_cast<int>(settle_s * fs);

  for (int i = 0; i < idle_n; ++i) samples.push_back(restSample(1.0f, 0.0f));

  for (int i = 0; i < push_n; ++i) {
    // Synthetic orientation: all dynamic acceleration on sensor Z.
    samples.push_back(restSample(1.0f + push_peak_g, 300.0f));
  }

  for (int i = 0; i < flight_n; ++i) samples.push_back(restSample(0.05f, 50.0f));

  samples.push_back(restSample(impact_g, 0.0f));

  for (int i = 0; i < settle_n; ++i) samples.push_back(restSample(-1.0f, 0.0f));
  return samples;
}

int feedAll(flightbull::SpeedEstimator& estimator,
            const std::vector<flightbull::ImuSample>& samples,
            flightbull::ThrowResult* last_result) {
  int events = 0;
  for (const auto& sample : samples) {
    flightbull::ThrowResult result;
    if (estimator.processSample(sample, &result)) {
      ++events;
      if (last_result != nullptr) *last_result = result;
    }
  }
  return events;
}

flightbull::Calibration testCalibration() {
  flightbull::Calibration c;
  c.valid = true;
  c.a = 2.0f;  // synthetic mapping, NOT a measured calibration
  c.b = 0.0f;
  c.min_speed_mps = 0.0f;
  c.max_speed_mps = 45.0f;
  c.feature_min = 1.0f;
  c.feature_max = 10.0f;
  return c;
}

void testIdleDoesNotTrigger() {
  flightbull::EstimatorConfig config;
  flightbull::SpeedEstimator estimator(config, testCalibration());
  int events = 0;
  for (int i = 0; i < 2000; ++i) {
    const float jitter = 0.02f * std::sin(static_cast<float>(i) * 0.17f);
    flightbull::ThrowResult result;
    if (estimator.processSample(restSample(1.0f + jitter, 2.0f), &result)) ++events;
  }
  check(events == 0, "idle noise must not create a throw event");
}

void testSyntheticThrowAndUnits() {
  flightbull::EstimatorConfig config;
  const float fs = config.sample_rate_hz;
  const flightbull::Calibration calibration = testCalibration();
  flightbull::SpeedEstimator estimator(config, calibration);

  const float push_peak_g = 4.0f;
  const float push_s = 0.08f;
  const auto samples = makeThrow(push_peak_g, push_s, 0.15f, 16.0f, 0.10f, fs);

  flightbull::ThrowResult result;
  const int events = feedAll(estimator, samples, &result);
  check(events == 1, "one complete synthetic throw must produce one event");
  check(result.event_detected, "event_detected must be true");
  check(result.speed_valid, "valid calibration must give a valid speed");
  check(std::strcmp(result.reason, "ok") == 0, "reason should be ok");
  check(result.freefall_seen, "free fall phase should be detected");
  check(!result.settle_timeout, "settle must not time out");
  check(near(result.impact_peak_g, 16.0f, 0.01f), "impact peak should be 16 g");
  check(near(result.launch_peak_g, 5.0f, 0.05f), "launch peak should be about 5 g");
  check(near(result.gyro_peak_dps, 300.0f, 0.01f), "gyro peak should be 300 dps");

  // Expected feature for the rectangular synthetic pulse:
  // impulse = dynamic acceleration * g0 * duration.
  const int push_n = static_cast<int>(push_s * fs);
  const float expected_feature =
      push_peak_g * 9.80665f * (static_cast<float>(push_n) / fs);
  // 64 push samples + 3 freefall samples in launch + 117 remaining flight
  // samples + 1 impact sample + 16 settle samples = 201 samples.
  const int flight_n = static_cast<int>(0.15f * fs);
  const uint32_t expected_samples = static_cast<uint32_t>(
      push_n + config.freefall_confirm_samples +
      (flight_n - config.freefall_confirm_samples) + 1 +
      config.settle_confirm_samples);

  check(near(result.launch_impulse_mps, expected_feature, 0.001f),
        "launch impulse must match dynamic acceleration times g0 times time");
  check(near(result.speed_mps, 2.0f * expected_feature, 0.002f),
        "speed must match synthetic calibration a*feature+b");
  check(near(result.quality, 1.0f, 0.001f), "clean synthetic throw quality should be 1.0");
  check(result.sample_count == expected_samples,
        "sample count should cover launch, flight, impact and settle");
  check(near(result.event_duration_s, static_cast<float>(expected_samples) / fs, 0.0001f),
        "event duration must equal sample_count / sample_rate");
  check(estimator.lastResult().sample_count == result.sample_count,
        "lastResult() must keep the last finalised result");
}

void testMonotonicSyntheticResults() {
  flightbull::EstimatorConfig config;
  const float fs = config.sample_rate_hz;
  flightbull::SpeedEstimator estimator(config, testCalibration());

  flightbull::ThrowResult slow;
  flightbull::ThrowResult fast;
  const int events_slow = feedAll(
      estimator, makeThrow(3.0f, 0.08f, 0.15f, 16.0f, 0.10f, fs), &slow);
  const int events_fast = feedAll(
      estimator, makeThrow(6.0f, 0.08f, 0.15f, 16.0f, 0.10f, fs), &fast);

  check(events_slow == 1 && events_fast == 1,
        "two synthetic throws in a row must each produce one event");
  check(slow.speed_valid && fast.speed_valid, "both calibrated results must be valid");
  check(fast.launch_impulse_mps > slow.launch_impulse_mps,
        "larger synthetic push must give a larger feature");
  check(fast.speed_mps > slow.speed_mps,
        "monotonic calibration must give a larger speed for a larger push");
}

void testUncalibratedProducesNoSpeed() {
  flightbull::EstimatorConfig config;
  flightbull::Calibration calibration = testCalibration();
  calibration.valid = false;
  flightbull::SpeedEstimator estimator(config, calibration);

  flightbull::ThrowResult result;
  const int events = feedAll(
      estimator, makeThrow(4.0f, 0.08f, 0.15f, 16.0f, 0.10f, config.sample_rate_hz),
      &result);

  check(events == 1, "uncalibrated throw should still finish as an event");
  check(result.event_detected, "event must be detected");
  check(!result.speed_valid, "uncalibrated result must not be valid");
  check(result.speed_mps == 0.0f, "uncalibrated result must report 0 m/s");
  check(result.quality == 0.0f, "uncalibrated result must have quality 0");
  check(std::strcmp(result.reason, "not_calibrated") == 0,
        "reason should be not_calibrated");
}

void testClampingAndQualityPenalty() {
  flightbull::EstimatorConfig config;
  flightbull::Calibration calibration = testCalibration();
  calibration.a = 100.0f;  // pushes the raw value far above max_speed_mps
  calibration.feature_min = 4.0f;  // synthetic feature (~3.14) is below this range
  calibration.feature_max = 10.0f;
  calibration.max_speed_mps = 40.0f;
  flightbull::SpeedEstimator estimator(config, calibration);

  flightbull::ThrowResult result;
  feedAll(estimator,
          makeThrow(4.0f, 0.08f, 0.15f, 16.0f, 0.10f, config.sample_rate_hz),
          &result);
  check(result.speed_valid, "clamped result is still valid");
  check(near(result.speed_mps, 40.0f, 0.001f), "speed must clamp at max_speed_mps");
  check(result.quality < 1.0f && result.quality > 0.0f,
        "clamping and extrapolation must lower quality");
  check(near(result.quality, 0.70f, 0.001f),
        "expected quality is 1 - 0.20 (range) - 0.10 (clamp) = 0.70");
}

void testNoImpactRecoversCleanly() {
  flightbull::EstimatorConfig config;
  const float fs = config.sample_rate_hz;
  flightbull::SpeedEstimator estimator(config, testCalibration());

  // Launch, free fall, then never hit anything: 1.5 s of 1 g rest.
  std::vector<flightbull::ImuSample> bump;
  const int idle_n = static_cast<int>(0.10f * fs);
  const int push_n = static_cast<int>(0.08f * fs);
  const int flight_n = static_cast<int>(0.10f * fs);
  const int rest_n = static_cast<int>(1.50f * fs);
  for (int i = 0; i < idle_n; ++i) bump.push_back(restSample(1.0f));
  for (int i = 0; i < push_n; ++i) bump.push_back(restSample(4.0f, 100.0f));
  for (int i = 0; i < flight_n; ++i) bump.push_back(restSample(0.05f));
  for (int i = 0; i < rest_n; ++i) bump.push_back(restSample(1.0f));

  flightbull::ThrowResult result;
  check(feedAll(estimator, bump, &result) == 0,
        "launch without impact must not emit a throw");

  // Estimator must recover and detect the next complete throw.
  const int events = feedAll(
      estimator, makeThrow(4.0f, 0.08f, 0.15f, 16.0f, 0.10f, fs), &result);
  check(events == 1 && result.speed_valid,
        "estimator must recover after a no-impact timeout");
}

void testBlePacketFormatting() {
  flightbull::ThrowResult result;
  result.event_detected = true;
  result.speed_valid = true;
  result.speed_mps = 18.40f;
  result.quality = 0.82f;
  result.sample_count = 512;

  char packet[128];
  const size_t len = flightbull::formatBlePacket(packet, sizeof(packet), 7, 31415, result);
  const char* expected =
      "{\"v\":1,\"seq\":7,\"t_ms\":31415,\"v_mps\":18.40,\"q\":0.82,\"n\":512,\"ok\":1}";
  check(len == std::strlen(expected), "packet length must match expected JSON");
  check(std::strcmp(packet, expected) == 0, "packet JSON must match expected string exactly");

  flightbull::ThrowResult invalid;
  invalid.event_detected = true;
  invalid.speed_valid = false;
  invalid.speed_mps = 99.0f;  // must be suppressed when speed_valid is false
  invalid.quality = 0.9f;
  invalid.sample_count = 84;
  const size_t invalid_len =
      flightbull::formatBlePacket(packet, sizeof(packet), 8, 40000, invalid);
  const char* expected_invalid =
      "{\"v\":1,\"seq\":8,\"t_ms\":40000,\"v_mps\":0.00,\"q\":0.00,\"n\":84,\"ok\":0}";
  check(invalid_len == std::strlen(expected_invalid),
        "invalid packet length must match expected JSON");
  check(std::strcmp(packet, expected_invalid) == 0,
        "invalid packet must report ok=0, v_mps=0.00 and q=0.00");

  char too_small[8];
  check(flightbull::formatBlePacket(too_small, sizeof(too_small), 1, 2, result) == 0,
        "too-small buffer must return 0");
  check(too_small[0] == '\0', "too-small buffer must be left as an empty string");
}

}  // namespace

int main() {
  testIdleDoesNotTrigger();
  testSyntheticThrowAndUnits();
  testMonotonicSyntheticResults();
  testUncalibratedProducesNoSpeed();
  testClampingAndQualityPenalty();
  testNoImpactRecoversCleanly();
  testBlePacketFormatting();

  if (g_failed != 0) {
    std::printf("HOST TEST FAILED: %d of %d checks failed\n", g_failed, g_checks);
    return 1;
  }
  std::printf("HOST TEST PASSED: %d checks\n", g_checks);
  return 0;
}
