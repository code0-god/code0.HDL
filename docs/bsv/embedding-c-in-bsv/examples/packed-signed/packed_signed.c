#include <stdint.h>

static int32_t signed_bits(uint32_t bits) {
  if ((bits & UINT32_C(0x80000000)) == 0) return (int32_t)bits;
  return -1 - (int32_t)(~bits);
}

// Bool returns through an unsigned 8-bit carrier.
uint8_t c_signed_greater(uint32_t left, uint32_t right) {
  return (uint8_t)(signed_bits(left) > signed_bits(right));
}
