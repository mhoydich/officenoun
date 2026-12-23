/* the fire: a small heat buffer. heat rises and cools, leans in a little wind. all the noise is periodic, so a reel joins itself. */
#include <math.h>
#include <string.h>
#define W 105
#define H 60
static inline float nz(const float *n, float x, float y) {          /* 256x256 tileable noise, bilinear */
    int xi = (int)floorf(x), yi = (int)floorf(y); float fx = x - xi, fy = y - yi; xi &= 255; yi &= 255; int x1 = (xi + 1) & 255, y1 = (yi + 1) & 255;
    float a = n[yi * 256 + xi] * (1 - fx) + n[yi * 256 + x1] * fx, b = n[y1 * 256 + xi] * (1 - fx) + n[y1 * 256 + x1] * fx; return a * (1 - fy) + b * fy;
}
/* f: frame inside the loop of length N. flare 0..1. env: W source strengths. base: row the fire sits on */
void step(float *heat, const float *n1, const float *n2, const float *env, int f, int N, float flare, int base) {
    static float old[H * W]; memcpy(old, heat, sizeof old);
    float s1 = f * (256.0f * 24 / N), s2 = f * (256.0f * 41 / N), s3 = f * (256.0f * 9 / N);
    float ph = 6.2831853f * f / N, wind = .16f * sinf(ph * 23) + .11f * sinf(ph * 61 + 1.3f) + .07f * sinf(ph * 149 + .4f);
    for (int y = base; y < H; y++) for (int x = 0; x < W; x++) {
        float a = nz(n1, x * 2.3f, s2 + y * 3), b = nz(n2, x * 1.1f + 77, s1 * .7f);
        float v = env[x] * (.15f + 1.9f * a * a + .9f * (b - .5f)) * (1 + .35f * flare) + (env[x] > .15f ? .18f * flare : 0);
        heat[y * W + x] = v < 0 ? 0 : v > 1.35f ? 1.35f : v;
    }
    for (int y = 0; y < base; y++) {
        float up = (float)(base - y) / base;
        for (int x = 0; x < W; x++) {
            float tx = (nz(n2, x * 3.1f, y * 3.1f + s1) - .5f) * 2.6f, ty = .82f + .55f * nz(n1, x * 1.7f + 31, y * 1.7f + s3) + .25f * flare;
            float sx = x - wind * (.3f + up) - tx + (x - W / 2) * .016f, sy = y + ty;      /* leaning in toward the middle as it goes up */
            if (sx < 0) sx = 0; if (sx > W - 1.001f) sx = W - 1.001f; if (sy > H - 1.001f) sy = H - 1.001f;
            int xi = (int)sx, yi = (int)sy; float fx = sx - xi, fy = sy - yi;
            const float *p = old + yi * W + xi;
            float v = (p[0] * (1 - fx) + p[1] * fx) * (1 - fy) + (p[W] * (1 - fx) + p[W + 1] * fx) * fy;
            float l = nz(n1, x * 9.0f, y * 4.2f + s1 * 1.55f), m = nz(n2, x * 17.0f + 9, y * 9.0f + s2 * 1.4f);   /* tongues: two sizes of cold pockets, rising */
            float c = l * l * .050f + m * m * .030f - .006f;
            c *= 1 - .5f * flare; if (c < 0) c = 0;
            v -= c + .0012f * (1 - .6f * flare);
            heat[y * W + x] = v < 0 ? 0 : v;
        }
    }
}
