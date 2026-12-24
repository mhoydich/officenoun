#include <stdint.h>
/* s (bgra) over d (bgr), with k/256 as its overall strength */
void over(uint8_t* restrict d, int ds, const uint8_t* restrict s, int ss, int w, int h, int k) {
  for (int y = 0; y < h; y++) { uint8_t* restrict p = d + (long)y * ds; const uint8_t* restrict q = s + (long)y * ss;
    for (int x = 0; x < w; x++) { unsigned a = (q[4 * x + 3] * (unsigned)k) >> 8; a += a >> 7; unsigned b = 256 - a;
      p[3 * x] = (q[4 * x] * a + p[3 * x] * b) >> 8; p[3 * x + 1] = (q[4 * x + 1] * a + p[3 * x + 1] * b) >> 8; p[3 * x + 2] = (q[4 * x + 2] * a + p[3 * x + 2] * b) >> 8; } } }
