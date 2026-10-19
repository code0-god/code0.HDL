#include <stdint.h>

// The BSV wrapper passes the otherwise implicit vector width explicitly.
uint32_t c_mask_to_width(uint32_t value, uint8_t width) {
  if (width == 0) return 0;
  if (width >= 32) return value;
  return value & ((UINT32_C(1) << width) - UINT32_C(1));
}
