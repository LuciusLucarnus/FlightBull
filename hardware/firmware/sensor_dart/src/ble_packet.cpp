#include "ble_packet.h"

#include <cmath>
#include <cstdio>

namespace flightbull {

size_t formatBlePacket(char* buffer, size_t buffer_size, uint32_t seq,
                       uint32_t t_ms, const ThrowResult& result) {
  if (buffer == nullptr || buffer_size == 0) return 0;

  const bool ok = result.speed_valid && std::isfinite(result.speed_mps) &&
                  result.speed_mps >= 0.0f && std::isfinite(result.quality);
  float speed = 0.0f;
  float quality = 0.0f;
  if (ok) {
    speed = result.speed_mps;
    quality = result.quality;
    if (quality < 0.0f) quality = 0.0f;
    if (quality > 1.0f) quality = 1.0f;
  }

  const int written = std::snprintf(
      buffer, buffer_size,
      "{\"v\":1,\"seq\":%lu,\"t_ms\":%lu,\"v_mps\":%.2f,\"q\":%.2f,\"n\":%lu,\"ok\":%u}",
      static_cast<unsigned long>(seq), static_cast<unsigned long>(t_ms),
      static_cast<double>(speed), static_cast<double>(quality),
      static_cast<unsigned long>(result.sample_count), ok ? 1u : 0u);

  if (written < 0 || static_cast<size_t>(written) >= buffer_size) {
    if (buffer_size > 0) buffer[0] = '\0';
    return 0;
  }
  return static_cast<size_t>(written);
}

}  // namespace flightbull
