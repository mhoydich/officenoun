extension AirField.Painter {
    /// The light, and then everything it falls on.
    nonisolated static let shader = """
#include <metal_stdlib>
using namespace metal;
// Everything's in the field's own units with nought in the middle, except the heads and the score, which are in dots.
// u: 0 size.xy, points in a unit, dots in a point | 1 end goal time headroom | 2 puck.xy lamp there | 3, 4 its tail | 5 paint, and how far the glass is out
// 6 near hand.xy wide level | 7 left colour, hit | 8 right colour | 9.. the same for far | 12 lines: middle near far, the gap in the middle one
// 13 the lamps over near and far, how many rings, how many waves | 14.. rings: xy size glow | 22.. waves: xy front bend | 30.. colour width
// 38 near head: corner.xy square layer | 39 eyes look flash down | 40 left lid | 41 right lid | 42.. far
// 46 near score: corner.xy square there | 47 lenses | 48 left colour, last lens | 49 right colour | 50.. far
constant half3 bulb = half3(1, .80, .47), cream = half3(1, .87, .66), string = half3(1, .84, .58);

struct Page { float4 at [[position]]; float2 p; };
vertex Page page(uint v [[vertex_id]], constant float4 *u [[buffer(0)]]) {
    float2 c = float2(v == 1 ? 3 : -1, v == 2 ? 3 : -1);
    Page o; o.at = float4(c, 0, 1); o.p = c * float2(.5, -.5) * u[0].xy / u[0].z; return o;
}

/// Up from nothing at one place to all of it at another, whichever comes first.
static float ease(float from, float to, float x) { float t = saturate((x - from) / (to - from)); return t * t * (3 - 2 * t); }
/// A line so wide, with soft edges a dot across.
static half line(float far, float wide, float hair) { return half(saturate((wide + hair - abs(far)) / (2 * hair))); }
/// The light round something, a quarter of it by this far away.
static half fade(float far, float reach) { float k = reach * reach / (far * far + reach * reach); return half(k * k); }
static float along(float2 p, float2 a, float2 b) { float2 d = b - a, e = p - a - d * saturate(dot(p - a, d) / max(dot(d, d), 1e-4)); return dot(e, e); }

/// How far it is to the edge of the field, and to the line that's drawn there, which stops at a bead of glass each side of a goal.
static float2 edges(float2 q, float end, float goal) {
    float2 corner = abs(q) - float2(200, end) + 60;
    float wall = min(max(corner.x, corner.y), 0.0) + length(max(corner, 0.0)) - 60, post = length(abs(q) - float2(goal + 6, end)) - 6;
    bool gap = post < 0 || (abs(q.x) < goal && abs(q.y) > 60);
    return float2(wall, gap ? abs(post + .8) : min(abs(wall + .8), abs(post + .8)));
}

/// How far it is to the middle line. That stops short when there's a way out to show, and at the walls when there's anything outside them.
static float middle(float2 q, constant float4 *u) {
    bool roomy = u[0].x > 404 * u[0].z;
    float right = mix(roomy ? 200.0 : 230.0, 146.0, u[12].w), left = roomy ? 200.0 : 9999.0;
    return length(float2(max(max(q.x - right, -left - q.x), 0.0), q.y));
}

/// The lamp over the end somebody's won at.
static half3 over(float from, float x, float on) {
    float wide = 150 + max(from, 0.0) * .35, across = 1 - ease(wide * .3, wide * 1.25, abs(x));
    return half3(1, .74, .40) * half(on * across * exp(-max(from, 0.0) / 150) * ease(-90.0, 0.0, from));
}
static float shining(float d2) { float s = 1156 / (d2 + 1156); return s * sqrt(s) + .035 * ease(420.0, 0.0, sqrt(d2)); }

/// All the light there is, and how it's bent. None of it has an edge, so it's painted small.
struct Soft { half4 all [[color(0)]]; half4 glow [[color(1)]]; };
fragment Soft soft(Page in [[stage_in]], constant float4 *u [[buffer(0)]]) {
    float2 p = in.p, puck = u[2].xy, ray = p - puck;
    float end = u[1].x, goal = u[1].y, d2 = max(dot(ray, ray), .01);
    int rings = int(u[13].z), waves = int(u[13].w);

    // Every hit is a wave of light, and the field bends a little as it goes by.
    half3 wave = 0; float2 bent = 0;
    for (int i = 0; i < waves; i++) {
        float4 w = u[22 + i], tint = u[30 + i];
        float2 d = p - w.xy;
        float far = length(d), k = (far - w.z) / tint.w;
        if (k > 3.2 || k < -5.4) continue;
        float crest = exp(-k * k), after = .3 * exp(-(k + 2.6) * (k + 2.6) * 1.4);
        wave += half3(tint.rgb * (crest + after));
        bent += d * (k * crest * w.w / max(far, 1.0));
    }

    // The puck's light, and what gets in its way.
    float shine = shining(d2) * u[2].z, open = 1, through = 0;
    if (shine > .0002) {
        for (int i = 0; i < rings; i++) {
            float4 ring = u[14 + i];
            float2 to = ring.xy - puck, from = p - ring.xy;
            float t = dot(to, ray) / d2;
            if (t < 0 || dot(from, from) < ring.z * ring.z) continue;
            t = min(t, 1.0);
            float miss = length(ray * t - to), wide = 1.5 + 9 * (1 - t);
            open *= mix(.22, 1.0, ease(ring.z - wide, ring.z + wide, miss));
            // Glass keeps some of it, and bends the rest together behind.
            float behind = (1 - t) * sqrt(d2) / ring.z, narrow = ring.z * (.10 + .30 * abs(behind - 1.5));
            through += exp(-miss * miss / (narrow * narrow)) * .6 / (.6 + abs(behind - 1.5)) * ease(.9, 1.3, behind);
        }
        for (int i = 6; i < 10; i += 3) {
            float4 hand = u[i];
            float2 to = hand.xy - puck, from = p - hand.xy;
            float t = dot(to, ray) / d2;
            if (hand.w < .01 || t < 0 || dot(from, from) < hand.z * hand.z) continue;
            t = min(t, 1.0);
            float wide = 2 + 12 * (1 - t);
            open *= mix(.16, 1.0, ease(hand.z - wide, hand.z + wide, length(ray * t - to)));
        }
    }
    half3 won = over(end - p.y, p.x, u[13].x) + over(end + p.y, p.x, u[13].y);
    half3 all = bulb * half(shine * (open + through)) + won + wave * .5h;

    // The light round the lines.
    float2 q = p - bent * 6, edge = edges(q, end, goal);
    float y = middle(q, u), deep = abs(q.y);
    bool near = q.y > 0;
    half3 glow = string * ((fade(y, 7) * .045h + fade(y, 32) * .006h) * half(u[12].x));
    // Less of it gets outside. There's no line in a goal to hide where that starts, so it starts slowly.
    half halo = (fade(edge.y, 7) * .09h + fade(edge.y, 32) * .012h) * half(ease(40.0, 0.0, edge.x) * (1 - .5 * ease(-10.0, 10.0, edge.x)));
    glow += string * (halo * .5h * half(ease(end - 230, end - 40, deep) * (near ? u[12].y : u[12].z)));
    glow += bulb * (halo * 4.5h * half(ease(end - 130, end - 50, deep) * (near ? u[13].x : u[13].y)));

    // Round the glass, when it's rung.
    for (int i = 0; i < rings; i++) {
        float4 ring = u[14 + i];
        if (ring.w < .002) continue;
        float far = length(p - ring.xy) - ring.z;
        half in_ = far < 0 ? 1 : 0, away = half(pow(saturate(1 - far / 80), 4.0));
        glow += bulb * (half(ring.w) * (fade(far, 7) * .32h + in_ * .07h + (1 - in_) * away * .055h));
    }
    // Round the hands.
    for (int i = 0; i < 2; i++) {
        float4 hand = u[6 + i * 3];
        float2 d = p - hand.xy;
        float far = length(d) - hand.z;
        if (hand.w < .01 || far > 110) continue;
        half hit = half(u[7 + i * 3].w), away = half(pow(saturate(1 - max(far, 0.0) / 110), 4.0));
        float x = i == 0 ? d.x : -d.x;
        half3 color = mix(half3(u[7 + i * 3].rgb), half3(u[8 + i * 3].rgb), half(ease(-30.0, 30.0, x)));
        glow += color * (half(hand.w) * (fade(far + 1.4, 8) * (.12h + hit * .5h) + away * (.016h + hit * .09h)));
    }
    // Round the puck, and a bit of a tail when it's quick.
    if (d2 < 40000) {
        half3 a = bulb * half(u[2].z);
        float far = max(sqrt(d2) - 15, 0.0);
        half tail = half(exp(-along(p, puck, u[3].xy) / 150) * .34 + exp(-along(p, u[3].xy, u[3].zw) / 110) * .20 + exp(-along(p, u[3].zw, u[4].xy) / 74) * .11 + exp(-along(p, u[4].xy, u[4].zw) / 46) * .06);
        glow += a * (tail * .5h + (fade(far, 9) * .32h + fade(far, 44) * .06h) * half(ease(184.0, 60.0, far)));
    }
    return { half4(all, half(bent.x)), half4(glow, half(bent.y)) };
}

/// Snow, from -1 to 1, and mostly in the middle.
static half snow(float2 p) {
    float3 q = fract(p.xyx * .1031);
    q += dot(q, q.yzx + 33.33);
    float n = fract((q.x + q.y) * q.z) * 2 - 1;
    return half(sign(n) * (1 - sqrt(1 - abs(n))));
}

/// Everything with an edge, in the light of all that.
fragment half4 field(Page in [[stage_in]], constant float4 *u [[buffer(0)]], texture2d_array<half> people [[texture(0)]],
                      texture2d<half> all_ [[texture(1)]], texture2d<half> glow_ [[texture(2)]]) {
    constexpr sampler smooth(filter::linear, address::clamp_to_edge);
    float2 p = in.p, puck = u[2].xy, uv = in.p * u[0].z / u[0].xy + .5;
    half4 one = all_.sample(smooth, uv), two = glow_.sample(smooth, uv);
    half3 all = one.rgb, c = two.rgb;
    float2 bent = float2(one.a, two.a), q = p - bent * 6;
    float hair = .7 / (u[0].z * u[0].w), end = u[1].x, goal = u[1].y;
    half lines = half(u[12].x);
    int rings = int(u[13].z);

    // Tonight's glass, and which of it we're looking through.
    float2 under = q, r = p - bent * 2;
    for (int i = 0; i < rings; i++) {
        float4 ring = u[14 + i];
        float2 d = r - ring.xy;
        float far = dot(d, d), wide = ring.z + 1;
        if (far > wide * wide) continue;
        far = sqrt(far);
        under = ring.xy + (q - ring.xy) * .68;
        half hoop = line(far - ring.z + 1, 1, hair);
        // It catches the light on the side that's nearest, and again where it comes out.
        float2 to = puck - ring.xy;
        half face = half(dot(d, to) / max(far * length(to), .01)), f = max(face, 0.h), b = max(-face, 0.h);
        f *= f; b *= b;
        half3 seen = bulb * half(shining(max(dot(p - puck, p - puck), .01)) * u[2].z) * (3.2h * f * f + 2.2h * b * b * b) + all;
        c += hoop * (string * (.085h * half(u[5].w)) + seen * 1.7h + bulb * (half(ring.w) * 1.5h)) + seen * .02h;
    }

    // Tonight's paint, and the holes the air comes up through.
    float2 edge = edges(q, end, goal), cell = (fract(under / 16) - .5) * 16;
    float past = saturate((abs(p.y) - end) / 26), mouth = ease(goal, goal - 1 - 40 * past, abs(p.x)) * ease(1.0, 0.0, past);
    half on = max(half(saturate((hair - edge.x) / (2 * hair))), abs(p.y) > end - 1 ? half(mouth) : 0.h);
    c += (half3(u[5].rgb) * 1.5h + .010h + line(length(cell), 1.1, hair) * cream * .85h) * all * on;

    // The lines.
    half across = line(middle(q, u), .7, hair), rim = line(edge.y, .8, hair);
    if (across + rim > 0) {
        bool near = q.y > 0;
        c += string * (across * .6h * lines + rim * .6h * half(ease(end - 230, end - 40, abs(q.y)) * (near ? u[12].y : u[12].z)));
        c += bulb * (rim * 2.4h * half(ease(end - 130, end - 50, abs(q.y)) * (near ? u[13].x : u[13].y)));
        c += (across + rim * 1.9h) * all;
    }

    // The score. Whoever's in goal stands in front of it.
    for (int i = 0; i < 2; i++) {
        float4 k = u[46 + i * 4];
        float2 at = (i == 0 ? in.at.xy - k.xy : k.xy - in.at.xy) / k.z;
        if (k.w < .5 || any(at < 0) || at.x >= 37 || at.y >= 6) continue;
        int x = int(at.x) - 3, y = int(at.y), n = x / 7, l = x - n * 7;
        float4 four = u[47 + i * 4], last = u[48 + i * 4];
        half3 color = half3(n % 2 == 0 ? last.rgb : u[49 + i * 4].rgb);
        half lit = half(x < 0 ? four.x : n < 4 ? four[n] : last.w), next = half(n < 3 ? four[min(n + 1, 3)] : last.w);
        bool arm = x < 0 && (y == 2 || (x == -3 && y > 2 && y < 5)), bridge = x >= 0 && l == 6 && y == 2, frame = x >= 0 && l < 6;
        bool eye = frame && l > 0 && l < 5 && y > 0 && y < 5;
        if (bridge) lit = max(lit, next);
        if (eye) c = l < 3 ? half3(.95, .93, .88) * (min(lit, 2.h) * .8h) : 0;
        else if (arm || bridge || frame) c = color * (.035h * lines + lit * .55h + all);
    }

    // Whoever's in goal.
    for (int i = 0; i < 2; i++) {
        float4 head = u[38 + i * 4];
        float2 at = (i == 0 ? in.at.xy - head.xy : head.xy - in.at.xy) / head.z;
        if (head.w < 0 || any(at < 0) || any(at >= 32)) continue;
        float4 how = u[39 + i * 4];
        int2 it = int2(at);
        bool eye = it.y >= 12 && it.y <= 15 && ((it.x >= 11 && it.x <= 14) || (it.x >= 18 && it.x <= 21));
        if (eye && how.y < 0) it.x = (it.x < 16 ? 25 : 39) - it.x;
        half4 paint = people.read(uint2(it), int(head.w));
        // The floor of the goal hides the rest of them.
        if (paint.a < .1h || at.y - 14 + how.w > 7) continue;
        if (eye && how.x > .5) {
            int2 e = int2((it.x < 16 ? it.x - 11 : it.x - 18), it.y - 12);
            bool side = e.x == 0 || e.x == 3, mark = how.x > 1.5 ? (side ? e.y == 1 || e.y == 2 : e.y == 0) : e.y == 2;
            half3 lid = half3(u[(it.x < 16 ? 40 : 41) + i * 4].rgb);
            paint.rgb = !mark ? lid : max3(lid.r, lid.g, lid.b) < .1h ? half3(.6h) : lid * .12h;
        }
        bool glasses = paint.a > .9h;
        c = two.rgb * .6h + paint.rgb * (all * 2.2h + (glasses ? .11h : .016h) * lines + half(how.z) * (glasses ? 1.3h : .25h));
    }

    // The hands.
    for (int i = 0; i < 2; i++) {
        float4 hand = u[6 + i * 3];
        float2 d = p - hand.xy, to = puck - hand.xy;
        float far = dot(d, d), wide = hand.z + 1;
        if (hand.w < .01 || far > wide * wide) continue;
        far = sqrt(far);
        half hoop = line(far - hand.z + 1.4, 1.4, hair), face = max(half(dot(d, to) / max(far * length(to), .01)), 0.h);
        half3 color = mix(half3(u[7 + i * 3].rgb), half3(u[8 + i * 3].rgb), half(ease(-5.0, 5.0, i == 0 ? d.x : -d.x)));
        c += hoop * (color * half(hand.w * (.62 + u[7 + i * 3].w * 1.5)) + mix(color, bulb, .4h) * (half(shining(max(dot(p - puck, p - puck), .01)) * u[2].z) * (1 + 3 * face * face)));
    }

    // The puck. A small lamp.
    float2 ray = p - puck;
    if (dot(ray, ray) < 300) {
        float far = length(ray);
        half body = half(saturate((15 + hair - far) / (2 * hair))), power = half(min(u[2].z, 1.0));
        // Turn it down and it goes amber, like anything with a wire in it.
        half3 hot = mix(half3(1, .56, .17), half3(1, .93, .76), half(ease(16.0, 7.0, far)) * power) * half(1 + (u[1].w - 1) * 1.6 * ease(14.0, 2.0, far));
        half3 cold = cream * (.02h + .14h * line(far - 14.1, .9, hair));
        c = mix(c, mix(cold, hot, power), body * half(u[2].w));
    }

    // Light to screen, with enough grain that the dark never shows its edges.
    c = pow(max(c, 0.h), half3(1 / 2.2)) + half3(3, 4, 9) / 255;
    half grain = snow(floor(in.at.xy) + 64 * fract(floor(u[1].z * 24) * float2(.618, .755)));
    return half4(max(c + grain * (.0035h + .012h * min(dot(c, half3(.33)), .5h)), 0.h), 1);
}
"""
}
