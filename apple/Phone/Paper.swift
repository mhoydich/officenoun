import Metal
import QuartzCore
import SwiftUI

/// The magazine on its table, this instant. Everything's in points.
struct PaperScene {
    /// A sheet that's off the pile, or a handful of them: whose page is on the front, whose is on the back, how it's bent, and how far over it is, from 0 to 1.
    struct Sheet {
        var page: Int
        var last: Int
        var fold: Fold
        var gone: Double
    }
    var table: Tabletop
    /// The page at the bottom of whatever's in the air.
    var lying = 1
    /// What's in the air, lowest page first.
    var sheets: [Sheet] = []
    var tilt = SIMD2<Double>.zero
    /// How far down the table the whole thing still is, and how crooked.
    var slide = 0.0, skew = 0.0
    /// How much of the light hasn't got to it. It comes up the table out of the dark, or all that lettering goes past so fast that it flashes.
    var dark = 0.0
    /// How far the hole over the page is open, from 0 to 1. All the way, and it's the real one you see, with only the light painted on it.
    var open = 0.0
}

extension Turning {
    var onShow: [PaperScene.Sheet] { handfuls.map { .init(page: $0.first.page, last: $0.last, fold: Fold(grab: $0.first.grab, hand: $0.first.hand, size: size), gone: $0.first.gone) } }
}

/// Paints the table, the light, and any paper that isn't lying flat. When it all is, it leaves a hole where the page is, and the page people see is the real one.
@MainActor
final class PaperPainter {
    nonisolated static let format = MTLPixelFormat.bgra8Unorm
    /// The most sheets there can be in the air.
    nonisolated static let most = 10

    struct Kit: @unchecked Sendable {
        let device: MTLDevice, queue: MTLCommandQueue, pipe: MTLRenderPipelineState, tooth: MTLTexture
    }
    static let kit = Task.detached(priority: .userInitiated) { () -> Kit? in
        guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue(),
              let library = try? await device.makeLibrary(source: paperShader, options: nil), let tooth = tooth(on: device) else { return nil }
        let plan = MTLRenderPipelineDescriptor()
        plan.vertexFunction = library.makeFunction(name: "tabletop")
        plan.fragmentFunction = library.makeFunction(name: "paper")
        plan.colorAttachments[0].pixelFormat = format
        guard let pipe = try? await device.makeRenderPipelineState(descriptor: plan) else { return nil }
        return Kit(device: device, queue: queue, pipe: pipe, tooth: tooth)
    }

    /// The tooth of the paper, which is the same all over: short soft fibres lying every which way.
    private nonisolated static func tooth(on device: MTLDevice) -> MTLTexture? {
        let side = 256
        var state: UInt64 = 2027, high = [Float](repeating: 0, count: side * side)
        func dice() -> Float {
            state = state &* 6_364_136_223_846_793_005 &+ 1_442_695_040_888_963_407
            return Float(state >> 40) / Float(1 << 24)
        }
        for _ in 0..<9000 {
            var x = dice() * Float(side), y = dice() * Float(side), way = dice() * 2 * .pi
            let lift = dice() - 0.5, bend = (dice() - 0.5) * 0.3, long = 4 + Int(dice() * 14)
            for _ in 0..<long {
                high[(Int(y) & (side - 1)) * side + (Int(x) & (side - 1))] += lift
                (x, y, way) = (x + cos(way), y + sin(way), way + bend)
            }
        }
        let all = (high.reduce(0) { $0 + $1 * $1 } / Float(high.count)).squareRoot()
        let bytes = high.map { UInt8(max(0, min(255, 127.5 + $0 / all * 42))) }
        let plan = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .r8Unorm, width: side, height: side, mipmapped: false)
        plan.usage = .shaderRead
        guard let texture = device.makeTexture(descriptor: plan) else { return nil }
        texture.replace(region: MTLRegionMake2D(0, 0, side, side), mipmapLevel: 0, withBytes: bytes, bytesPerRow: side)
        return texture
    }

    let kit: Kit
    /// What colour every page is, in case there isn't a picture of it yet.
    private let papers: [SIMD3<Float>]
    init(kit: Kit, papers: [SIMD3<Float>]) { (self.kit, self.papers) = (kit, papers) }

    /// `picture` is what's printed on a page. If there isn't one yet, it's bare paper in the right colour.
    func paint(_ scene: PaperScene, picture: (Int) -> MTLTexture?, onto target: MTLTexture, then finish: (MTLCommandBuffer) -> Void) {
        let size = scene.table.size, page = scene.table.page
        guard size.width > 0, size.height > 0, let buffer = kit.queue.makeCommandBuffer() else { return }
        let sheets = scene.sheets.suffix(Self.most), first = sheets.first?.page ?? scene.lying
        func color(_ page: Int, _ last: Float) -> SIMD4<Float> { SIMD4(papers[max(1, min(papers.count, page)) - 1], last) }
        var u: [SIMD4<Float>] = [
            SIMD4(Float(size.width), Float(size.height), Float(Double(target.width) / size.width), Float(scene.open)),
            SIMD4(Float(page.minX), Float(page.minY + scene.slide), Float(page.width), Float(page.height)),
            SIMD4(Float(scene.tilt.x), Float(scene.tilt.y), Float(sheets.count), Float(Double(first) + sheets.reduce(0) { $0 + $1.gone * Double($1.last - $1.page + 1) })),
            SIMD4(Float(first), Float(papers.count), picture(scene.lying) == nil ? 0 : 1, picture(first - 1) == nil ? 0 : 1),
            color(scene.lying, Float(sin(scene.skew))), color(first - 1, Float(cos(scene.skew)))
        ]
        for page in 1...papers.count { u.append(color(page, page == 1 ? Float(scene.dark) : 0)) }
        var pictures = [MTLTexture](repeating: kit.tooth, count: 3 + Self.most * 2)
        (pictures[1], pictures[2]) = (picture(scene.lying) ?? kit.tooth, picture(first - 1) ?? kit.tooth)
        for (i, sheet) in sheets.enumerated() {
            let fold = sheet.fold, flat = fold.isFlat, art = picture(sheet.page), back = picture(sheet.last), more = sheet.last - sheet.page
            u.append(SIMD4(Float(fold.way.x), Float(fold.way.y), flat ? 1e6 : Float(fold.line), Float(max(0.02, fold.radius))))
            u.append(SIMD4(Float(fold.eye.x), Float(fold.eye.y), Float(fold.near), flat ? 0 : Float(fold.turn)))
            u.append(color(sheet.page, Float((art == nil ? 0 : 1) + (back == nil ? 0 : 2) + more * 4)))
            let reach = fold.reach(SIMD2(page.width + Double(more) * 0.45, page.height))
            u.append(SIMD4(Float(sin(fold.turn)), Float(cos(fold.turn)), Float(reach.lowerBound), Float(reach.upperBound)))
            (pictures[3 + i], pictures[3 + Self.most + i]) = (art ?? kit.tooth, back ?? kit.tooth)
        }

        let pass = MTLRenderPassDescriptor()
        pass.colorAttachments[0].texture = target
        pass.colorAttachments[0].loadAction = .dontCare
        pass.colorAttachments[0].storeAction = .store
        guard let encoder = buffer.makeRenderCommandEncoder(descriptor: pass) else { return }
        encoder.setRenderPipelineState(kit.pipe)
        encoder.setVertexBytes(u, length: MemoryLayout<SIMD4<Float>>.stride * u.count, index: 0)
        encoder.setFragmentBytes(u, length: MemoryLayout<SIMD4<Float>>.stride * u.count, index: 0)
        encoder.setFragmentTextures(pictures, range: 0..<pictures.count)
        encoder.drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: 3)
        encoder.endEncoding()
        finish(buffer)
    }
}

private let paperShader = """
#include <metal_stdlib>
using namespace metal;
// u: 0 size.xy dots open | 1 page.xywh | 2 tilt.xy sheets pile | 3 first last lying? turned? | 4 what the page underneath is printed on, and 5 the last one over, and how crooked it all is | 6 to 21 all sixteen, and with the first of them how dark it is
// then for each sheet: way.xy line radius | eye.xy near turn | what it's printed on, and whether there's a picture of its front (1) and its back (2), and how many more there are behind it (4 each) | sin and cos of the turn, and how far either side of the line it or its shadow can get
// Everything's worked out the way the screen adds up its colours, so paper lying flat in here and the real page under a shadow come out the same.
constexpr sampler fine(filter::linear, mip_filter::linear, max_anisotropy(4), address::clamp_to_edge);
constexpr sampler again(filter::linear, address::repeat);
constant int sheets = 22;
/// How much of a sheet's edge you can see past the one on top of it.
constant float thick = .45;
constant float3 bare = float3(.945, .925, .878);
constant float3 lampHeight = float3(0, 0, 620);

struct Sheet { float2 way; float line, radius; float2 eye; float near, turn; float3 color; bool printed, backed; float more; float2 up, reach; };
static Sheet sheet(int i, constant float4 *u) {
    float4 a = u[sheets + i * 4], b = u[sheets + i * 4 + 1], c = u[sheets + i * 4 + 2], d = u[sheets + i * 4 + 3];
    int what = int(c.w + .5);
    return { a.xy, a.z, a.w, b.xy, b.z, b.w, c.rgb, (what & 1) != 0, (what & 2) != 0, float(what >> 2), d.xy, d.zw };
}

static float hash(float2 p) { p = fract(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
static float noise(float2 p) {
    float2 i = floor(p), f = fract(p); f = f * f * (3 - 2 * f);
    return mix(mix(hash(i), hash(i + float2(1, 0)), f.x), mix(hash(i + float2(0, 1)), hash(i + 1), f.x), f.y);
}

/// How far inside the page's edge a spot is, and which way the edge is. The outside corners have been in a bag.
static float3 inside(float2 p, float2 wide) {
    const float worn = 2;
    float2 middle = wide * .5, q = abs(p - middle) - middle + worn, side = sign(p - middle);
    if (min(q.x, q.y) > 0 && side.x > 0) { float r = length(q); return float3(worn - r, q / max(r, 1e-4) * side); }
    return q.x > q.y ? float3(worn - q.x, side.x, 0) : float3(worn - q.y, 0, side.y);
}

/// One bit of a sheet that's up: where on the page it is, how high, how far round the bend, how much of this dot it covers, and which side you see.
struct Bit { float2 at; float high, angle, cover, squash; bool back; };

/// Works out which bit of a bent sheet is on the line from an eye to a spot on the table. There can be two, one over the other. The same goes for a lamp, and then it's a shadow.
static void look(float2 q, thread const Sheet &s, float2 wide, float2 eye, float near, float soft, float softer, thread Bit &over, thread Bit &under) {
    over.cover = 0; under.cover = 0;
    // A handful's thicker than a sheet, so there's more of it past the edge.
    wide.x += s.more * thick;
    float2 way = s.way, side = float2(-way.y, way.x);
    float x = dot(q, way) - s.line, y = dot(q, side), R = s.radius, a = s.turn, sa = s.up.x, ca = s.up.y;
    // How much the line leans, by the time it gets here.
    float m = (dot(eye, way) - s.line - x) * near, n = sqrt(1 + m * m), lean = atan(m);
    float v = (x / R + m) / n, w = clamp(v, -1.0, 1.0), c = sqrt(1 - w * w), rise = asin(w) - lean, fall = M_PI_F - 2 * lean - rise;
    float below = ca - m * sa;
    // How far along the straight part, past the end of the bend.
    float t = (x + m * R * (1 - ca) - R * sa) / (abs(below) < 1e-4 ? (below < 0 ? -1e-4 : 1e-4) : below);
    bool past = below < 0;
    float crest = R * (n - m) - x;
    for (int i = 0; i < 2; i++) {
        thread Bit &bit = i == 0 ? over : under;
        float angle, along, high, squash;
        if (i == 0) {
            if (past ? fall <= a : rise <= a && v < 1) {
                if (!past) continue;
                float cs = (w * m - c) / n;
                angle = fall; along = R * fall; high = R * (1 - cs); squash = c * n;
            } else {
                if (t < 0) continue;
                angle = a; along = R * a + t; high = R * (1 - ca) + t * sa; squash = abs(below);
            }
        } else {
            // If it's gone clean past the bend it hasn't touched it, and rounding shouldn't be left to say so.
            if (x <= 0 || rise > a || rise < 0 || (!past && v >= 1)) continue;
            float cs = (w * m + c) / n;
            angle = rise; along = R * rise; high = R * (1 - cs); squash = c * n;
        }
        if (high * near > .95) continue;
        squash = max(squash, .02);
        bit.at = way * (s.line + along) + side * (y + (dot(eye, side) - y) * high * near);
        float blur = soft + softer * high;
        if (softer > 0) {
            // A shadow. Each edge has its own soft bit, and the staples haven't got one.
            float2 dull = float2(length(float2(way.x / squash, side.x)), length(float2(way.y / squash, side.y))) * blur;
            float2 end = smoothstep(-.5, .5, (wide - bit.at) / dull);
            bit.cover = end.x * end.y * smoothstep(-.5, .5, bit.at.y / dull.y);
            if (past) bit.cover *= smoothstep(-.5, .5, crest / blur);
        } else {
            float3 edge = inside(bit.at, wide);
            bit.cover = saturate(edge.x / (length(float2(dot(edge.yz, way) / squash, dot(edge.yz, side))) * blur) + .5);
            // Where the bend turns out of sight. What's on top gets the last dot to itself.
            if (past) bit.cover *= saturate(crest / blur + (i == 1 && over.cover > 0 ? -.5 : .5));
        }
        // Paper starts bending gently and stops gently, whatever the arithmetic says.
        float part = angle / max(a, .001);
        bit.high = high; bit.angle = a * mix(part, part * part * (3 - 2 * part), .75); bit.squash = squash; bit.back = i == 0 && past;
    }
}

/// There are two staples. On the cover you see the backs of them, going round the spine. In the middle, between 8 and 9, it's the ends, folded over.
static float4 staple(float2 q, float2 wide, float page, float dots) {
    if (q.x > 7 || (page != 1 && page != 9)) return 0;
    float y = abs(abs(q.y - wide.y * .5) - wide.y * .27), x = page == 1 ? q.x - 1.1 : q.x, long1 = 15 - (page == 9 ? 1.5 : 0);
    float wire = saturate((.95 - abs(x)) * dots + .5) * saturate((long1 - y) * dots + .5) * (page == 9 ? saturate((y - .9) * dots + .5) : 1);
    // It's round, and it's pulled down into the paper.
    float round = sqrt(saturate(1 - x * x / .95)), dent = .42 * exp(-max(abs(x - .5) - .7, 0.0) / 1.1) * smoothstep(long1 + 2, long1 - 1, y);
    float3 metal = mix(float3(.33, .32, .31), float3(.90, .88, .84), round * (.72 + .28 * saturate(.5 - x)));
    return float4(metal * wire, wire + (1 - wire) * dent);
}

struct Place { float4 at [[position]]; float2 p; };
vertex Place tabletop(uint v [[vertex_id]], constant float4 *u [[buffer(0)]]) {
    float2 c = float2(v == 1 ? 3 : -1, v == 2 ? 3 : -1);
    Place o; o.at = float4(c, 0, 1); o.p = float2(c.x + 1, 1 - c.y) * .5 * u[0].xy; return o;
}

/// Where the lamp is, over the page.
static float3 lamp(constant float4 *u) { return float3(u[0].x * .5 - u[1].x + u[2].x * 60, u[0].y * .22 - u[1].y + u[2].y * 40, 0) + lampHeight; }

/// What the light does to paper that's lying flat: how much it takes away, and the little the tooth gives back.
/// Inside, a page dips into the staples. The cover just goes round the back.
static float2 flat(float2 p, float2 q, float gutter, float grain, constant float4 *u) {
    float2 far = (p - u[0].xy * float2(.5, .26) - u[2].xy * float2(26, 18)) / u[0].xy;
    float pool = .13 * smoothstep(.10, 1.0, dot(far * float2(1.05, 1), far * float2(1.05, 1)) * 1.9);
    float x = abs(q.x), spine = gutter < 0 ? .30 * exp(-x / 2.6) + .05 * exp(-x / 16) : gutter * (.30 * exp(-x / 7) + .10 * exp(-x / 34));
    float dark = 1 - (1 - pool) * (1 - spine) * (1 - .018 * saturate(-grain));
    return float2(dark, .010 * saturate(grain));
}

typedef array<texture2d<float>, 23> Art;

/// What the edges of a lot of paper look like, this far out from the first of them.
static float3 edges(float at, constant float4 *u) { return u[5 + int(clamp(ceil(at), 1.0, u[3].y))].rgb * (.62 + .25 * fract(at)); }

/// The back of a sheet: bare paper, with a ghost in it of what's on the front. Light that's been through paper comes out browner, so however dark the front is, the back's never grey.
/// The cover's thicker, and next to nothing gets through that.
static float3 ghost(float3 ink, float page, constant float4 *u) { return bare * (1 - (page == 1 || page == u[3].y ? .04 : .09) * float3(.75, 1, 1.35) * (1 - ink)); }

/// What a bit of a sheet that's up looks like in this light. If it's a handful, the back's the back of the last one.
static float3 seen(thread const Bit &b, thread const Sheet &s, float page, float2 p, float2 q, float2 wide, float3 L, constant float4 *u, texture2d<float> art, texture2d<float> tooth) {
    float3 ink = b.back ? u[5 + int(page + s.more)].rgb : s.color;
    if (b.at.x > wide.x) {
        // They're thinner than a dot, so it's something in between.
        float at = page + (b.at.x - wide.x) / thick, step = 1 / (u[0].z * 3 * thick * max(b.squash, .2));
        ink = (edges(at - step, u) + edges(at, u) + edges(at + step, u)) / 3;
    }
    else if (b.back ? s.backed : s.printed) {
        // What's come through paper is a bit out of focus.
        float2 e = (b.back ? 2.5 : 1) / (u[0].z * wide), stretch = s.way * (1 / max(b.squash, .12) - 1);
        float2 dx = e * (float2(1, 0) + stretch * s.way.x), dy = e * (float2(0, 1) + stretch * s.way.y);
        ink = art.sample(fine, b.at / wide, gradient2d(dx, dy)).rgb;
    }
    float sn = sin(b.angle), cs = cos(b.angle);
    float3 N = b.back ? float3(s.way * sn, -cs) : float3(-s.way * sn, cs);
    float3 P = float3(q + (s.eye - q) * b.high * s.near, b.high), to = normalize(L - P), away = normalize(L - float3(P.xy, 0));
    // With the lamp on the other side of it, a sheet still glows a bit.
    float facing = dot(N, to), lit = (.5 + .5 * max(facing, -.4 * facing)) / (.5 + .5 * away.z);
    if (b.back && b.at.x <= wide.x) ink = ghost(ink, page + s.more, u);
    float grain = tooth.sample(again, b.at / 128).r * 2 - 1;
    float2 shade = flat(p, P.xy, exp(-b.high / 14), grain, u);
    // It isn't coated, so there's no shine where the bend turns to the lamp. It only gets a little lighter, and then darker.
    return ink * (1 - shade.x) * min(lit * (1 + b.high / 900), 1.05) + shade.y;
}

/// How much light is left under a sheet that's up. The lamp throws a shadow, as if it hung a good bit lower than it does, so you can see how far up the sheet is. And there's less of everything close underneath.
/// The second one's only what's under the part that's coming over, because that's all that gets between the lamp and the rest of the same sheet.
static float2 under(thread const Sheet &s, float2 q, float2 wide, float3 L) {
    Bit a, b;
    look(q, s, wide, L.xy, 1 / (L.z * .6), 1.5, .5, a, b);
    float2 hide = float2(max(a.cover, b.cover), a.cover);
    look(q, s, wide, s.eye, 0, 3, 1.2, a, b);
    float above = a.cover / (1 + a.high / 90);
    return (1 - .34 * hide) * (1 - .36 * float2(max(above, b.cover), above));
}

fragment float4 paper(Place in [[stage_in]], constant float4 *u [[buffer(0)]], Art art [[texture(0)]]) {
    float2 p = in.p, wide = u[1].zw, q = p - u[1].xy - wide * .5;
    q = float2(q.x * u[5].w + q.y * u[4].w, q.y * u[5].w - q.x * u[4].w) + wide * .5;
    float dot1 = 1 / u[0].z;
    int count = int(u[2].z);
    float3 L = lamp(u);
    // While it's on its way, the light's only got to the far end of the table.
    float3 c = 0; float left = 1, light = 1 - .9 * u[6].w * smoothstep(.15, .75, p.y / u[0].y);
    Bit over, rising;
    over.cover = 0; rising.cover = 0;
    float own[10], page = u[3].x;
    for (int i = 0; i < count; i++) page += sheet(i, u).more + 1;

    // Whatever's coming over is on top, and the last to leave is on top of that. What's under it gets its shadow.
    for (int i = count - 1; i >= 0; i--) {
        Sheet s = sheet(i, u);
        page -= s.more + 1;
        float from = dot(q, s.way) - s.line;
        over.cover = 0; rising.cover = 0; own[i] = 1;
        if (s.turn < 1.2 || from < s.reach.x || from > s.reach.y) continue;
        look(q, s, wide, s.eye, s.near, dot1, 0, over, rising);
        if (over.back && over.cover > 0) {
            c += left * over.cover * light * seen(over, s, page, p, q, wide, L, u, art[i + 13], art[0]);
            left *= 1 - over.cover;
            if (left < .003) return float4(c, 1);
        }
        float2 dim = under(s, q, wide, L);
        light *= dim.x; own[i] = dim.y / dim.x;
    }
    // Everything else is still the right way up, and there it's the first to leave that's on top: the bit that's rising, and the bit that hasn't left.
    float cover = saturate(inside(q, wide).x * u[0].z + .5);
    for (int i = 0; i < count; i++) {
        Sheet s = sheet(i, u);
        float from = dot(q, s.way) - s.line;
        bool near = s.turn > 0 && from > s.reach.x && from < s.reach.y;
        if (near) {
            if (i > 0 || s.turn < 1.2) look(q, s, wide, s.eye, s.near, dot1, 0, over, rising);
            for (int k = 0; k < 2; k++) {
                Bit b = k == 0 ? over : rising;
                if (b.cover <= 0 || b.back) continue;
                c += left * b.cover * light * own[i] * seen(b, s, page, p, q, wide, L, u, art[i + 3], art[0]);
                left *= 1 - b.cover;
            }
        }
        if ((s.turn <= 0 || from <= 0) && cover > 0) {
            float2 shade = flat(p, q, page == 1 ? -1.0 : 1.0, art[0].sample(again, q / 128).r * 2 - 1, u);
            float3 ink = s.printed ? art[i + 3].sample(fine, q / wide, level(0)).rgb : s.color;
            float4 wire = staple(q, wide, page, u[0].z);
            c += left * cover * light * own[i] * ((ink * (1 - shade.x) + shade.y) * (1 - wire.a) + wire.rgb);
            left *= 1 - cover;
        }
        if (left < .003) return float4(c, 1);
        if (near && s.turn < 1.2) light *= under(s, q, wide, L).x;
        page += s.more + 1;
    }

    // The page underneath, unless that was the last of them. If there's a hole over it, that much of it's the real one, and this is only what the light does to it.
    float real = 0;
    if (cover > 0 && page <= u[3].y) {
        float2 shade = flat(p, q, page == 1 ? -1.0 : 1.0, art[0].sample(again, q / 128).r * 2 - 1, u);
        float3 ink = u[3].z > .5 ? art[1].sample(fine, q / wide, level(0)).rgb : u[4].rgb;
        float4 wire = staple(q, wide, page, u[0].z);
        c += left * cover * light * ((ink * (1 - shade.x) * (1 - u[0].w) + shade.y) * (1 - wire.a) + wire.rgb);
        real = cover * (1 - shade.x) * (1 - wire.a) * u[0].w;
        left *= 1 - cover;
    }
    if (left < .003) return float4(c, 1 - real);

    // The edges of the ones still to come. They're thinner than a dot, so this looks in three places and settles on something in between.
    float step = thick, most = (u[3].y - u[2].w) * step;
    float out = q.x - wide.x;
    float3 thing = 0; float there = 0;
    if (most > 0 && out > -1 && out < most + 1 && q.y > -1 && q.y < wide.y + 1) {
        for (int i = -1; i <= 1; i++) {
            float at = u[2].w + max(out + float(i) * dot1 / 3, 0.0) / step;
            thing += edges(at, u);
        }
        thing *= (1 - .35 * out / max(most, 1.0)) / 3;
        there = saturate((most - out) * u[0].z + .5) * saturate(min(q.y, wide.y - q.y) * u[0].z + .5 - out * .12 * u[0].z);
    }
    // And the back of the last one that went over.
    if (q.x <= 0 && u[3].x > 1) {
        float2 back = float2(-q.x, q.y);
        float cover = saturate(min(q.y, wide.y - q.y) * u[0].z + .5);
        float3 ink = u[3].w > .5 ? art[2].sample(fine, back / wide, level(1.3)).rgb : u[5].rgb;
        float2 shade = flat(p, back, 1, 0, u);
        float4 wire = staple(q, wide, u[3].x, u[0].z);
        thing = ghost(ink, u[3].x, u) * (1 - shade.x) * (1 - wire.a) + wire.rgb; there = cover;
    }
    c += left * there * light * thing;
    left *= 1 - there;
    if (left <= .003) return float4(c, 1 - real);

    // The table.
    float2 far = (p - u[0].xy * float2(.5, .26) - u[2].xy * float2(26, 18)) / (u[0].xy * float2(1.15, .80));
    float glow = exp(-dot(far, far) * 2.6);
    float along = noise(p * float2(.012, .55)) * .55 + noise(p * float2(.05, 1.9) + 40) * .30 + noise(p * float2(.6, 6)) * .15;
    float3 wood = mix(float3(.082, .054, .037), float3(.300, .205, .140), glow) * (.80 + .40 * along);
    // The whole magazine throws one too.
    float2 thrown = q - float2((q.x - L.x) * .012, 5 + (q.y - L.y) * .008), mid = wide * .5, off = abs(thrown - mid) - mid;
    float gap = length(max(off, 0.0)) + min(max(off.x, off.y), 0.0);
    wood *= 1 - .5 * exp(-max(gap, 0.0) / 6);
    c += left * light * wood;
    c += (hash(floor(p * u[0].z)) - .5) / 255 * left;
    return float4(c, 1 - real);
}
"""
