// FlightBull Hardware - compact JSON packet for the BLE speed characteristic.
// Pure C++ so the same formatting code can be tested on a PC.
#ifndef FLIGHTBULL_BLE_PACKET_H
#define FLIGHTBULL_BLE_PACKET_H

#include <cstddef>
#include <cstdint>

#include "speed_estimator.h"

namespace flightbull {

// Writes a compact UTF-8 JSON packet WITHOUT trailing newline:
// {"v":1,"seq":7,"t_ms":31415,"v_mps":18.40,"q":0.82,"n":512,"ok":1}
//
// ok=1: speed_valid is true, v_mps and q are set.
// ok=0: no valid calibration or no valid speed; v_mps=0.00 and q=0.00.
//
// Returns the number of characters written (without '\0'), or 0 on error
// (for example buffer too small).
size_t formatBlePacket(char* buffer, size_t buffer_size, uint32_t seq,
                       uint32_t t_ms, const ThrowResult& result);

}  // namespace flightbull

#endif  // FLIGHTBULL_BLE_PACKET_H
