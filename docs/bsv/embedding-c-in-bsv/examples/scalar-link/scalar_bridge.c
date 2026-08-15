#include <stdint.h>

// Bit#(32) crosses BDPI as a 32-bit unsigned carrier.
uint32_t c_add_bias(uint8_t value, uint32_t bias) {
  return (uint32_t)value + bias;
}
