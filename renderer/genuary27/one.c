/* one line, drawn thick and thin. seg(): (x,y,w) points -> coverage, 0..255, keeping the darkest */
#include <math.h>
#include <stdint.h>
void seg(uint8_t *im, int W, int H, const float *p, int n) {
  for (int i = 0; i + 1 < n; i++) {
    float x0 = p[3*i], y0 = p[3*i+1], w0 = p[3*i+2] * .5f, x1 = p[3*i+3], y1 = p[3*i+4], w1 = p[3*i+5] * .5f, m = fmaxf(w0, w1) + 1;
    int a = (int)floorf(fminf(x0, x1) - m), b = (int)ceilf(fmaxf(x0, x1) + m), c = (int)floorf(fminf(y0, y1) - m), d = (int)ceilf(fmaxf(y0, y1) + m);
    if (a < 0) a = 0; if (c < 0) c = 0; if (b > W - 1) b = W - 1; if (d > H - 1) d = H - 1;
    float dx = x1 - x0, dy = y1 - y0, l = dx*dx + dy*dy; if (l < 1e-9f) l = 1e-9f;
    for (int y = c; y <= d; y++) for (int x = a; x <= b; x++) {
      float t = ((x - x0) * dx + (y - y0) * dy) / l; t = t < 0 ? 0 : t > 1 ? 1 : t;
      float ex = x - x0 - t * dx, ey = y - y0 - t * dy, k = w0 + (w1 - w0) * t + .5f - sqrtf(ex*ex + ey*ey);
      if (k <= 0) continue; int v = k >= 1 ? 255 : (int)(k * 255); uint8_t *q = im + y * W + x; if (v > *q) *q = v;
    }
  }
}
