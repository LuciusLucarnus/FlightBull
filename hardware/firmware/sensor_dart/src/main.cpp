// FlightBull Hardware - sensor-dart prototype firmware (ESP32-C3 SuperMini).
//
// This is a bring-up skeleton for a BENCH / TEST-SLED prototype. It is not
// miniaturised and not ready to be built into a real dart barrel.
//
// Data flow:
//   IMU (BMI160, or MPU6050 as fallback) --I2C--> SpeedEstimator --BLE notify--> App
//
// IMPORTANT:
// - The estimator is calibration-based. kCalibration.valid is false by default,
//   so the firmware sends ok=0 and v_mps=0.00 until real reference tests exist.
// - All estimator thresholds are PLACEHOLDERS (see speed_estimator.h).
// - Checked on 16.12.2026: PlatformIO build for ESP32-C3 (espressif32 9.0.0,
//   Arduino-ESP32 4.0.0), pure estimator host test. NOT flashed, NOT tested on hardware.

#include <Arduino.h>
#include <BLE.h>  // Arduino-ESP32 4.x: einheitliche BLE-API (NimBLE/Bluedroid)
#include <Wire.h>

#include <cmath>
#include <cstdint>
#include <cstring>

#include "ble_packet.h"
#include "speed_estimator.h"

// ---------------------------------------------------------------------------
// Build configuration (override with build_flags in platformio.ini)
// ---------------------------------------------------------------------------
#ifndef I2C_SDA_PIN
#define I2C_SDA_PIN 8  // GPIO8: strapping pin + onboard LED on many SuperMinis
#endif
#ifndef I2C_SCL_PIN
#define I2C_SCL_PIN 9  // GPIO9: strapping pin + BOOT button
#endif
#ifndef I2C_CLOCK_HZ
#define I2C_CLOCK_HZ 400000UL
#endif
#ifndef SAMPLE_RATE_HZ
#define SAMPLE_RATE_HZ 800
#endif
#ifndef USE_MPU6050
#define USE_MPU6050 0  // 0 = BMI160 (primary), 1 = MPU6050 fallback
#endif

static constexpr float kSampleRateHz = static_cast<float>(SAMPLE_RATE_HZ);
static constexpr uint32_t kSamplePeriodUs = 1000000UL / static_cast<uint32_t>(SAMPLE_RATE_HZ);

static const char kDeviceName[] = "FlightBull-Dart-01";
static const char kServiceUuid[] = "f1b00001-7a3c-4b5e-9d2a-0f6c1d2e3a4b";
static const char kSpeedCharacteristicUuid[] = "f1b00002-7a3c-4b5e-9d2a-0f6c1d2e3a4b";

// ---------------------------------------------------------------------------
// Calibration and estimator configuration
// ---------------------------------------------------------------------------
// Run the reference tests described in docs/sensor-dart.md first, then fill in
// a and b (and the valid range), and only then set c.valid = true.
// Until then the firmware reports ok=0 and v_mps=0.00. That is intentional.
static flightbull::Calibration makeCalibration() {
  flightbull::Calibration c;
  c.valid = false;
  c.a = 0.0f;  // speed_mps = a * launch_impulse_mps + b
  c.b = 0.0f;
  c.min_speed_mps = 0.0f;
  c.max_speed_mps = 45.0f;
  c.feature_min = 0.0f;
  c.feature_max = 0.0f;
  return c;
}

static flightbull::EstimatorConfig makeEstimatorConfig() {
  flightbull::EstimatorConfig c;
  c.sample_rate_hz = kSampleRateHz;
  // All other values are placeholders from speed_estimator.h.
  // Tune them only with real logs from the test sled.
  return c;
}

static flightbull::SpeedEstimator g_estimator(makeEstimatorConfig(), makeCalibration());

// ---------------------------------------------------------------------------
// BLE state (Arduino-ESP32 4.x API: BLE-Objekt, Werte-Handles statt Zeiger)
// ---------------------------------------------------------------------------
static BLEServer g_bleServer;
static BLECharacteristic g_speedCharacteristic;
static bool g_bleReady = false;

static void onBleConnect(BLEServer server, const BLEConnInfo& conn) {
  (void)server;
  Serial.printf("BLE: Client verbunden (%s, MTU %u)\n",
                conn.getAddress().toString(), static_cast<unsigned>(conn.getMTU()));
}

static void onBleDisconnect(BLEServer server, const BLEConnInfo& conn, uint8_t reason) {
  (void)conn;
  Serial.printf("BLE: Client getrennt (Grund 0x%02X), Advertising neu starten\n", reason);
  server.startAdvertising();
}

static void setupBle() {
  BTStatus status = BLE.begin(kDeviceName);
  if (!status) {
    Serial.printf("FEHLER: BLE-Start fehlgeschlagen (%s)\n", status.toString());
    return;
  }
  status = BLE.setMTU(185);  // Packet is about 80 bytes; default MTU 23 is too small.
  if (!status) {
    Serial.printf("WARN: MTU konnte nicht gesetzt werden (%s)\n", status.toString());
  }

  g_bleServer = BLE.createServer();
  if (!g_bleServer) {
    Serial.println("FEHLER: BLE-Server konnte nicht erstellt werden");
    return;
  }
  g_bleServer.onConnect(onBleConnect);
  g_bleServer.onDisconnect(onBleDisconnect);

  const BLEUUID serviceUuid(kServiceUuid);
  const BLEUUID characteristicUuid(kSpeedCharacteristicUuid);
  BLEService service = g_bleServer.createService(serviceUuid);
  if (!service) {
    Serial.println("FEHLER: BLE-Service konnte nicht erstellt werden");
    return;
  }
  g_speedCharacteristic = service.createCharacteristic(
      characteristicUuid, BLEProperty::Read | BLEProperty::Notify, BLEPermission::ReadOpen);
  if (!g_speedCharacteristic) {
    Serial.println("FEHLER: BLE-Charakteristik konnte nicht erstellt werden");
    return;
  }
  g_speedCharacteristic.setDescription("FlightBull Wurfgeschwindigkeit (JSON)");
  g_speedCharacteristic.setValue("{}");

  status = g_bleServer.start();
  if (!status) {
    Serial.printf("FEHLER: BLE-Serverstart fehlgeschlagen (%s)\n", status.toString());
    return;
  }

  BLEAdvertising advertising = BLE.getAdvertising();
  advertising.addServiceUUID(serviceUuid);
  status = advertising.start();
  if (!status) {
    Serial.printf("FEHLER: BLE-Advertising fehlgeschlagen (%s)\n", status.toString());
    return;
  }
  g_bleReady = true;

  Serial.printf("BLE: Advertising als \"%s\"\n", kDeviceName);
  Serial.printf("BLE: Service  %s\n", kServiceUuid);
  Serial.printf("BLE: Speed    %s (READ + NOTIFY)\n", kSpeedCharacteristicUuid);
}

// ---------------------------------------------------------------------------
// Minimal I2C helpers
// ---------------------------------------------------------------------------
static bool i2cWrite(uint8_t address, uint8_t reg, uint8_t value) {
  Wire.beginTransmission(address);
  Wire.write(reg);
  Wire.write(value);
  return Wire.endTransmission(true) == 0;
}

static bool i2cRead(uint8_t address, uint8_t reg, uint8_t* buffer, size_t length) {
  Wire.beginTransmission(address);
  Wire.write(reg);
  if (Wire.endTransmission(false) != 0) return false;

  const size_t received = Wire.requestFrom(address, length);
  if (received != length) return false;
  for (size_t i = 0; i < length; ++i) {
    const int value = Wire.read();
    if (value < 0) return false;
    buffer[i] = static_cast<uint8_t>(value);
  }
  return true;
}

static void scanI2C() {
  Serial.println("I2C-Scan (0x08..0x77):");
  uint8_t found = 0;
  for (uint8_t address = 0x08; address <= 0x77; ++address) {
    Wire.beginTransmission(address);
    if (Wire.endTransmission(true) == 0) {
      Serial.printf("  gefunden: 0x%02X\n", address);
      ++found;
    }
  }
  if (found == 0) {
    Serial.println("  nichts gefunden -> Verkabelung, 3,3 V, SDA/SCL und Pull-ups pruefen");
  }
}

// ---------------------------------------------------------------------------
// IMU drivers (raw I2C registers, no external sensor library)
// ---------------------------------------------------------------------------
#if USE_MPU6050
// --- MPU6050 fallback ------------------------------------------------------
// WHO_AM_I expected 0x68 (AD0 low). Some clones differ; check your module.
// ACCEL_CONFIG 0x18 = +/-16 g, GYRO_CONFIG 0x18 = +/-2000 dps, DLPF_CFG = 3.
// Reading is polled at 800 Hz while the sensor outputs at 1 kHz; this skeleton
// does not use the MPU6050 FIFO.
static constexpr uint8_t kImuAddress = 0x68;

static bool initImu() {
  if (!i2cWrite(kImuAddress, 0x6B, 0x80)) return false;  // PWR_MGMT_1 reset
  delay(100);
  if (!i2cWrite(kImuAddress, 0x6B, 0x01)) return false;  // wake, PLL with X gyro
  delay(10);

  uint8_t who = 0;
  if (!i2cRead(kImuAddress, 0x75, &who, 1) || who != 0x68) return false;

  const bool ok =
      i2cWrite(kImuAddress, 0x19, 0x00) &&  // SMPLRT_DIV = 0 -> 1 kHz with DLPF
      i2cWrite(kImuAddress, 0x1A, 0x03) &&  // DLPF_CFG = 3
      i2cWrite(kImuAddress, 0x1B, 0x18) &&  // GYRO_CONFIG: +/-2000 dps
      i2cWrite(kImuAddress, 0x1C, 0x18);    // ACCEL_CONFIG: +/-16 g
  delay(10);
  return ok;
}

static bool readImu(flightbull::ImuSample* out) {
  uint8_t raw[14];
  if (!i2cRead(kImuAddress, 0x3B, raw, sizeof(raw))) return false;

  const int16_t ax = static_cast<int16_t>((static_cast<uint16_t>(raw[0]) << 8) | raw[1]);
  const int16_t ay = static_cast<int16_t>((static_cast<uint16_t>(raw[2]) << 8) | raw[3]);
  const int16_t az = static_cast<int16_t>((static_cast<uint16_t>(raw[4]) << 8) | raw[5]);
  // raw[6..7] is temperature, not used here.
  const int16_t gx = static_cast<int16_t>((static_cast<uint16_t>(raw[8]) << 8) | raw[9]);
  const int16_t gy = static_cast<int16_t>((static_cast<uint16_t>(raw[10]) << 8) | raw[11]);
  const int16_t gz = static_cast<int16_t>((static_cast<uint16_t>(raw[12]) << 8) | raw[13]);

  // +/-16 g -> 2048 LSB/g; +/-2000 dps -> 16.4 LSB/(deg/s).
  out->accel_g[0] = static_cast<float>(ax) / 2048.0f;
  out->accel_g[1] = static_cast<float>(ay) / 2048.0f;
  out->accel_g[2] = static_cast<float>(az) / 2048.0f;
  out->gyro_dps[0] = static_cast<float>(gx) / 16.4f;
  out->gyro_dps[1] = static_cast<float>(gy) / 16.4f;
  out->gyro_dps[2] = static_cast<float>(gz) / 16.4f;
  return true;
}

#else
// --- BMI160 primary --------------------------------------------------------
// SDO low -> address 0x68, CSB high -> I2C mode (wire CSB to 3V3, SDO to GND).
// ACC_CONF 0x40 = 0x2B -> acc_us=0, normal filter (bwp=2), ODR 800 Hz (0x0B).
// GYR_CONF 0x42 = 0x2B -> normal filter (bwp=2), ODR 800 Hz (0x0B).
// ACC_RANGE 0x41 = 0x0C -> +/-16 g, 2048 LSB/g.
// GYR_RANGE 0x43 = 0x00 -> +/-2000 dps, 16.4 LSB/(deg/s).
// Register values checked against Bosch BMI160 datasheet / Bosch SensorAPI
// and the Linux bmi160 driver. Still verify on your module with a logic analyser
// or read-back if behavior differs.
static constexpr uint8_t kImuAddress = 0x68;

static bool initImu() {
  uint8_t chip = 0;
  if (!i2cRead(kImuAddress, 0x00, &chip, 1) || chip != 0xD1) return false;

  if (!i2cWrite(kImuAddress, 0x7E, 0xB6)) return false;  // software reset
  delay(10);
  if (!i2cRead(kImuAddress, 0x00, &chip, 1) || chip != 0xD1) return false;

  const bool config_ok =
      i2cWrite(kImuAddress, 0x40, 0x2B) &&  // ACC_CONF: 800 Hz, normal filter
      i2cWrite(kImuAddress, 0x41, 0x0C) &&  // ACC_RANGE: +/-16 g
      i2cWrite(kImuAddress, 0x42, 0x2B) &&  // GYR_CONF: 800 Hz, normal filter
      i2cWrite(kImuAddress, 0x43, 0x00) &&  // GYR_RANGE: +/-2000 dps
      i2cWrite(kImuAddress, 0x7E, 0x11);    // accel normal mode
  if (!config_ok) return false;
  delay(10);

  if (!i2cWrite(kImuAddress, 0x7E, 0x15)) return false;  // gyro normal mode
  delay(100);  // gyro start-up can take up to 80 ms per datasheet/driver

  uint8_t pmu = 0;
  if (!i2cRead(kImuAddress, 0x03, &pmu, 1)) return false;
  // PMU_STATUS bits 5:4 accel, bits 3:2 gyro; 0b01 = normal mode.
  return (pmu & 0x3C) == 0x14;
}

static bool readImu(flightbull::ImuSample* out) {
  // 0x0C..0x17: gyro X/Y/Z then accel X/Y/Z, 16-bit little endian.
  uint8_t raw[12];
  if (!i2cRead(kImuAddress, 0x0C, raw, sizeof(raw))) return false;

  const int16_t gx = static_cast<int16_t>(static_cast<uint16_t>(raw[0]) |
                                          (static_cast<uint16_t>(raw[1]) << 8));
  const int16_t gy = static_cast<int16_t>(static_cast<uint16_t>(raw[2]) |
                                          (static_cast<uint16_t>(raw[3]) << 8));
  const int16_t gz = static_cast<int16_t>(static_cast<uint16_t>(raw[4]) |
                                          (static_cast<uint16_t>(raw[5]) << 8));
  const int16_t ax = static_cast<int16_t>(static_cast<uint16_t>(raw[6]) |
                                          (static_cast<uint16_t>(raw[7]) << 8));
  const int16_t ay = static_cast<int16_t>(static_cast<uint16_t>(raw[8]) |
                                          (static_cast<uint16_t>(raw[9]) << 8));
  const int16_t az = static_cast<int16_t>(static_cast<uint16_t>(raw[10]) |
                                          (static_cast<uint16_t>(raw[11]) << 8));

  out->accel_g[0] = static_cast<float>(ax) / 2048.0f;
  out->accel_g[1] = static_cast<float>(ay) / 2048.0f;
  out->accel_g[2] = static_cast<float>(az) / 2048.0f;
  out->gyro_dps[0] = static_cast<float>(gx) / 16.4f;
  out->gyro_dps[1] = static_cast<float>(gy) / 16.4f;
  out->gyro_dps[2] = static_cast<float>(gz) / 16.4f;
  return true;
}
#endif  // USE_MPU6050

// ---------------------------------------------------------------------------
// BLE notification and serial debug
// ---------------------------------------------------------------------------
static uint32_t g_sequence = 0;

static void publishThrow(const flightbull::ThrowResult& result) {
  ++g_sequence;
  const uint32_t t_ms = static_cast<uint32_t>(millis());

  char packet[128];
  const size_t length = flightbull::formatBlePacket(
      packet, sizeof(packet), g_sequence, t_ms, result);
  if (length == 0) {
    Serial.println("WARN: BLE-Paketpuffer zu klein");
    return;
  }

  // Serial debug shows raw features even when calibration is invalid.
  Serial.printf(
      "EVENT seq=%lu ok=%u v_mps=%.2f q=%.2f n=%lu feature=%.3f "
      "launch_peak_g=%.2f impact_peak_g=%.2f gyro_peak_dps=%.1f "
      "freefall=%u settle_timeout=%u reason=%s\n",
      static_cast<unsigned long>(g_sequence), result.speed_valid ? 1u : 0u,
      static_cast<double>(result.speed_valid ? result.speed_mps : 0.0f),
      static_cast<double>(result.speed_valid ? result.quality : 0.0f),
      static_cast<unsigned long>(result.sample_count),
      static_cast<double>(result.launch_impulse_mps),
      static_cast<double>(result.launch_peak_g),
      static_cast<double>(result.impact_peak_g),
      static_cast<double>(result.gyro_peak_dps), result.freefall_seen ? 1u : 0u,
      result.settle_timeout ? 1u : 0u, result.reason);
  Serial.printf("BLE notify: %s\n", packet);

  if (g_bleReady) {
    g_speedCharacteristic.setValue(reinterpret_cast<const uint8_t*>(packet), length);
    if (g_speedCharacteristic.getSubscribedCount() > 0) {
      const BTStatus notifyStatus = g_speedCharacteristic.notify();
      if (!notifyStatus) {
        Serial.printf("WARN: BLE-Notify fehlgeschlagen (%s)\n", notifyStatus.toString());
      }
    } else {
      Serial.println("Hinweis: kein BLE-Abonnent; Paket nur auf Serial.");
    }
  }
}

// ---------------------------------------------------------------------------
// Arduino entry points
// ---------------------------------------------------------------------------
static bool g_imuReady = false;
static bool g_scheduleStarted = false;
static uint32_t g_nextSampleUs = 0;
static uint32_t g_readErrors = 0;
static uint32_t g_droppedSamples = 0;

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println();
  Serial.println("FlightBull Hardware - Sensor-Dart Prototyp (ESP32-C3)");
  Serial.printf("I2C: SDA=GPIO%d SCL=GPIO%d, %lu Hz\n", I2C_SDA_PIN, I2C_SCL_PIN,
                static_cast<unsigned long>(I2C_CLOCK_HZ));
  Serial.printf("Sampling: %.0f Hz (nominal), IMU: %s\n", static_cast<double>(kSampleRateHz),
#if USE_MPU6050
                "MPU6050"
#else
                "BMI160"
#endif
  );

  Wire.begin(I2C_SDA_PIN, I2C_SCL_PIN);
  Wire.setClock(I2C_CLOCK_HZ);

  g_imuReady = initImu();
  if (g_imuReady) {
    Serial.println("IMU initialisiert.");
  } else {
    Serial.println("FEHLER: IMU nicht gefunden oder Initialisierung fehlgeschlagen.");
    scanI2C();
  }

  if (!g_estimator.calibration().valid) {
    Serial.println("HINWEIS: Kalibrierung ungueltig -> BLE sendet ok=0, v_mps=0.00.");
  }

  setupBle();
}

void loop() {
  if (!g_imuReady) {
    static uint32_t lastWarningMs = 0;
    const uint32_t nowMs = millis();
    if (nowMs - lastWarningMs >= 5000UL) {
      lastWarningMs = nowMs;
      Serial.println("IMU nicht bereit. Verkabelung/Pins pruefen und Reset druecken.");
    }
    delay(100);
    return;
  }

  const uint32_t nowUs = micros();
  if (!g_scheduleStarted) {
    g_scheduleStarted = true;
    g_nextSampleUs = nowUs;
  }
  if (static_cast<int32_t>(nowUs - g_nextSampleUs) < 0) return;

  g_nextSampleUs += kSamplePeriodUs;
  // If we fell behind by a full period or more (e.g. BLE stack), drop the missed
  // slots and resynchronise instead of reading samples back-to-back. This keeps
  // the nominal dt=1/800 s roughly correct; it does not repair the missed data.
  if (static_cast<int32_t>(nowUs - g_nextSampleUs) >= static_cast<int32_t>(kSamplePeriodUs)) {
    g_nextSampleUs = nowUs + kSamplePeriodUs;
    ++g_droppedSamples;
  }

  flightbull::ImuSample sample;
  if (!readImu(&sample)) {
    ++g_readErrors;
    if ((g_readErrors % 100UL) == 1UL) {
      Serial.printf("WARN: I2C-Lesefehler (gesamt %lu)\n",
                    static_cast<unsigned long>(g_readErrors));
    }
    return;
  }

  flightbull::ThrowResult result;
  if (g_estimator.processSample(sample, &result)) {
    publishThrow(result);
  }

  // Print scheduler counters at a low rate without spamming the serial port.
  static uint32_t lastStatsMs = 0;
  const uint32_t nowMs = millis();
  if (nowMs - lastStatsMs >= 10000UL) {
    lastStatsMs = nowMs;
    if (g_droppedSamples != 0 || g_readErrors != 0) {
      Serial.printf("STATUS: dropped_samples=%lu read_errors=%lu\n",
                    static_cast<unsigned long>(g_droppedSamples),
                    static_cast<unsigned long>(g_readErrors));
    }
  }
}
