import Accelerate
import CoreText
import Metal
import QuartzCore
import SwiftUI

/// What one side of a coin is struck with: some words round the edge, and somebody in the middle.
struct Die {
    let top: String
    let bottom: String
    /// Thirty-two squares by thirty-two, and how much of the coin they fill.
    let art: CGImage
    var fills = 1.36
    /// How far down the coin the middle of the art is.
    var drop = 0.0

    static let side = 1024
    /// How high the bare metal is. Everything else stands up from it.
    static let field: CGFloat = 0.30

    /// How high the metal is, all over, and where there's enamel and what colour.
    func strike() -> (relief: [Float], enamel: [UInt8])? {
        let side = Self.side, half = CGFloat(side) / 2
        guard let squares = Squares(art),
              let metal = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: side, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue),
              let paint = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: side * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        metal.setFillColor(gray: Self.field, alpha: 1)
        metal.fill(CGRect(x: 0, y: 0, width: side, height: side))
        for page in [metal, paint] {
            page.translateBy(x: half, y: half)
            page.scaleBy(x: half, y: half)
        }

        // The rim, and a ring of beads inside it.
        metal.setStrokeColor(gray: 0.86, alpha: 1)
        metal.setLineWidth(0.05)
        metal.strokeEllipse(in: CGRect(x: -0.972, y: -0.972, width: 1.944, height: 1.944))
        metal.setFillColor(gray: 0.74, alpha: 1)
        for i in 0..<96 {
            let a = Double(i) / 96 * 2 * .pi, r = 0.0125
            metal.fillEllipse(in: CGRect(x: cos(a) * 0.918 - r, y: sin(a) * 0.918 - r, width: r * 2, height: r * 2))
        }
        metal.setFillColor(gray: 0.76, alpha: 1)
        Self.write(top, above: true, on: metal)
        Self.write(bottom, above: false, on: metal)

        // Somebody, in enamel, with a gold wire round every change of colour.
        let square = CGFloat(fills) / 32, wire = square * 0.13, from = CGPoint(x: -CGFloat(fills) / 2, y: CGFloat(fills) / 2 - CGFloat(drop))
        for page in [metal, paint] {
            page.addEllipse(in: CGRect(x: -0.70, y: -0.70, width: 1.4, height: 1.4))
            page.clip()
        }
        func color(_ row: Int, _ column: Int) -> UInt32? { (0..<32).contains(row) && (0..<32).contains(column) ? squares[row, column] : nil }
        for row in 0..<32 {
            for column in 0..<32 {
                guard let value = color(row, column) else { continue }
                let box = CGRect(x: from.x + CGFloat(column) * square, y: from.y - CGFloat(row + 1) * square, width: square, height: square)
                metal.setFillColor(gray: 0.50, alpha: 1)
                metal.fill(box.insetBy(dx: -0.0004, dy: -0.0004))
                paint.setFillColor(red: CGFloat((value >> 16) & 255) / 255, green: CGFloat((value >> 8) & 255) / 255, blue: CGFloat(value & 255) / 255, alpha: 1)
                paint.fill(box.insetBy(dx: -0.0004, dy: -0.0004))
            }
        }
        for page in [metal, paint] {
            page.setLineWidth(wire)
            page.setLineCap(.square)
            for row in 0...32 {
                for column in 0...32 {
                    let here = color(row, column), corner = CGPoint(x: from.x + CGFloat(column) * square, y: from.y - CGFloat(row) * square)
                    if here != color(row, column - 1) { page.move(to: corner); page.addLine(to: CGPoint(x: corner.x, y: corner.y - square)) }
                    if here != color(row - 1, column) { page.move(to: corner); page.addLine(to: CGPoint(x: corner.x + square, y: corner.y)) }
                }
            }
        }
        metal.setStrokeColor(gray: 0.64, alpha: 1)
        metal.strokePath()
        paint.setBlendMode(.clear)
        paint.strokePath()

        guard let high = metal.data, let colors = paint.data else { return nil }
        return (Self.worn(high.assumingMemoryBound(to: UInt8.self), side), Array(UnsafeBufferPointer(start: colors.assumingMemoryBound(to: UInt8.self), count: side * side * 4)))
    }

    /// Letters round the edge, the way they go on a coin: over the top one way, and under the bottom the other.
    private static func write(_ words: String, above: Bool, on page: CGContext) {
        let size: CGFloat = 0.155, middle: CGFloat = 0.808, gap: CGFloat = 0.030
        let font = CTFontCreateWithName("Jost-Bold" as CFString, size, nil), rise = CTFontGetCapHeight(font)
        var letters = Array(words.utf16), glyphs = [CGGlyph](repeating: 0, count: letters.count), wide = [CGSize](repeating: .zero, count: letters.count)
        CTFontGetGlyphsForCharacters(font, &letters, &glyphs, letters.count)
        CTFontGetAdvancesForGlyphs(font, .horizontal, glyphs, &wide, glyphs.count)
        let all = wide.reduce(0) { $0 + $1.width + gap } - gap
        var along = -all / 2
        for (glyph, size) in zip(glyphs, wide) {
            let turn = (along + size.width / 2) / middle
            along += size.width + gap
            guard let shape = CTFontCreatePathForGlyph(font, glyph, nil) else { continue }
            page.saveGState()
            page.rotate(by: above ? -turn : turn)
            page.translateBy(x: -size.width / 2, y: above ? middle - rise / 2 : -middle - rise / 2)
            page.addPath(shape)
            page.fillPath()
            page.restoreGState()
        }
    }

    /// Nothing that's been in a pocket has a sharp edge on it.
    private static func worn(_ bytes: UnsafePointer<UInt8>, _ side: Int) -> [Float] {
        var flat = [Float](repeating: 0, count: side * side), crisp = flat, round = flat
        vDSP.convertElements(of: UnsafeBufferPointer(start: bytes, count: side * side), to: &flat)
        vDSP.divide(flat, 255, result: &flat)
        func blur(_ width: Float, into out: inout [Float]) {
            let reach = Int((width * 3).rounded(.up))
            var weights = (-reach...reach).map { exp(-Float($0 * $0) / (2 * width * width)) }
            let all = weights.reduce(0, +)
            weights = weights.map { $0 / all }
            flat.withUnsafeMutableBufferPointer { from in
                out.withUnsafeMutableBufferPointer { to in
                    var a = vImage_Buffer(data: from.baseAddress, height: vImagePixelCount(side), width: vImagePixelCount(side), rowBytes: side * 4)
                    var b = vImage_Buffer(data: to.baseAddress, height: vImagePixelCount(side), width: vImagePixelCount(side), rowBytes: side * 4)
                    _ = vImageSepConvolve_PlanarF(&a, &b, nil, 0, 0, weights, UInt32(weights.count), weights, UInt32(weights.count), 0, 0, vImage_Flags(kvImageEdgeExtend))
                }
            }
        }
        blur(1.5, into: &crisp)
        blur(5, into: &round)
        return vDSP.add(vDSP.multiply(0.62, crisp), vDSP.multiply(0.38, round))
    }
}

/// Where the coin is this instant, and where it'll be when the shutter closes.
struct CoinScene {
    var size: CGSize
    var middle: CGPoint
    var radius: CGFloat
    /// How far down the wall stops and the counter starts.
    var counter: CGFloat
    var headsUp = true
    /// Head over heels, or round like a door.
    var tossed = false
    var turn = SIMD2<Double>.zero
    var rise = SIMD2<Double>.zero
    /// How far it's leaning: back, round, and over to one side.
    var lean = SIMD3<Double>.zero
    var tilt = SIMD2<Double>.zero
    var lamp = 1.0
}

/// Paints the coin, its shadow, and the light it throws on the wall. Everything it reflects is made up, and it's the same shop you're standing in.
@MainActor
final class CoinPainter {
    nonisolated static let format = MTLPixelFormat.rgba16Float

    struct Kit: @unchecked Sendable {
        let device: MTLDevice, queue: MTLCommandQueue, pipe: MTLRenderPipelineState, faces: [MTLTexture]
    }

    /// Struck off to the side, while the lamp's still coming on.
    static func kit(heads: Die, tails: Die) async -> Kit? {
        await Task.detached(priority: .userInitiated) { () -> Kit? in
            async let front = heads.strike()
            async let back = tails.strike()
            guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue(),
                  let library = try? await device.makeLibrary(source: coinShader, options: nil) else { return nil }
            let plan = MTLRenderPipelineDescriptor()
            plan.vertexFunction = library.makeFunction(name: "shopfront")
            plan.fragmentFunction = library.makeFunction(name: "coin")
            plan.colorAttachments[0].pixelFormat = format
            guard let pipe = try? await device.makeRenderPipelineState(descriptor: plan), let front = await front, let back = await back else { return nil }
            var faces: [MTLTexture] = []
            for (relief, enamel) in [front, back] {
                guard let high = texture(.r32Float, relief, row: Die.side * 4, on: device, queue), let paint = texture(.rgba8Unorm_srgb, enamel, row: Die.side * 4, on: device, queue) else { return nil }
                faces += [high, paint]
            }
            return Kit(device: device, queue: queue, pipe: pipe, faces: faces)
        }.value
    }

    private nonisolated static func texture<T: BitwiseCopyable>(_ format: MTLPixelFormat, _ values: [T], row: Int, on device: MTLDevice, _ queue: MTLCommandQueue) -> MTLTexture? {
        // Not every phone can smooth thirty-two bits of height. They can all smooth sixteen.
        let sixteen = format == .r32Float, side = Die.side
        let plan = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: sixteen ? .r16Float : format, width: side, height: side, mipmapped: true)
        plan.usage = .shaderRead
        guard let texture = device.makeTexture(descriptor: plan) else { return nil }
        let whole = MTLRegionMake2D(0, 0, side, side)
        if sixteen, let heights = values as? [Float] {
            let small = heights.map { Float16($0) }
            texture.replace(region: whole, mipmapLevel: 0, withBytes: small, bytesPerRow: side * 2)
        } else {
            texture.replace(region: whole, mipmapLevel: 0, withBytes: values, bytesPerRow: row)
        }
        guard let buffer = queue.makeCommandBuffer(), let blit = buffer.makeBlitCommandEncoder() else { return nil }
        blit.generateMipmaps(for: texture)
        blit.endEncoding()
        buffer.commit()
        return texture
    }

    private let kit: Kit
    init(kit: Kit) { self.kit = kit }

    func paint(_ scene: CoinScene, headroom: Double, onto target: MTLTexture, at now: CFTimeInterval, then finish: (MTLCommandBuffer) -> Void) {
        guard scene.size.width > 0, scene.size.height > 0, let buffer = kit.queue.makeCommandBuffer() else { return }
        let (sx, cx) = (sin(scene.lean.x), cos(scene.lean.x)), (sy, cy) = (sin(scene.lean.y), cos(scene.lean.y)), (sz, cz) = (sin(scene.lean.z), cos(scene.lean.z))
        // Over to one side, then round, then back.
        func placed(_ v: SIMD3<Double>) -> SIMD4<Float> {
            let a = SIMD3(v.x * cz - v.y * sz, v.x * sz + v.y * cz, v.z)
            let b = SIMD3(a.x * cy + a.z * sy, a.y, -a.x * sy + a.z * cy)
            return SIMD4(Float(b.x), Float(b.y * cx + b.z * sx), Float(-b.y * sx + b.z * cx), 0)
        }
        let fast = abs(scene.turn.y - scene.turn.x) + abs(scene.rise.y - scene.rise.x) / max(1, scene.radius) > 0.02
        let u: [SIMD4<Float>] = [
            SIMD4(Float(scene.size.width), Float(scene.size.height), Float(now.truncatingRemainder(dividingBy: 1800)), Float(Double(target.width) / scene.size.width)),
            SIMD4(Float(scene.middle.x), Float(scene.middle.y), Float(scene.radius), fast ? 11 : 5),
            SIMD4(Float(scene.turn.x), Float(scene.turn.y), Float(scene.rise.x), Float(scene.rise.y)),
            SIMD4(scene.tossed ? 1 : 0, scene.headsUp ? 1 : 0, Float(max(1, headroom)), Float(scene.lamp)),
            SIMD4(Float(scene.tilt.x), Float(scene.tilt.y), Float(scene.counter), abs(scene.turn.y - scene.turn.x) > 0.5 ? 1 : 0),
            placed(SIMD3(1, 0, 0)), placed(SIMD3(0, 1, 0)), placed(SIMD3(0, 0, 1))
        ]
        let pass = MTLRenderPassDescriptor()
        pass.colorAttachments[0].texture = target
        pass.colorAttachments[0].loadAction = .clear
        pass.colorAttachments[0].storeAction = .store
        pass.colorAttachments[0].clearColor = MTLClearColor(red: 0, green: 0, blue: 0, alpha: 0)
        guard let encoder = buffer.makeRenderCommandEncoder(descriptor: pass) else { return }
        encoder.setRenderPipelineState(kit.pipe)
        encoder.setVertexBytes(u, length: MemoryLayout<SIMD4<Float>>.stride * u.count, index: 0)
        encoder.setFragmentBytes(u, length: MemoryLayout<SIMD4<Float>>.stride * u.count, index: 0)
        for (i, face) in kit.faces.enumerated() { encoder.setFragmentTexture(face, index: i) }
        encoder.drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: 3)
        encoder.endEncoding()
        finish(buffer)
    }
}

private let coinShader = """
#include <metal_stdlib>
using namespace metal;
// u: 0 size.xy time dots | 1 middle.xy radius looks | 2 turn from,to rise from,to | 3 tossed headsUp headroom lamp | 4 tilt.xy counter blurred | 5 6 7 which way the coin's own x, y and z point
// In here x is right, y is up and z is towards you, and the coin's one unit from the middle to the edge.
constexpr sampler fine(filter::linear, mip_filter::linear, address::clamp_to_edge);
constant float thick = .062, away = 7;
constant float3 gold = float3(1.0, .745, .335);
constant float3 overhead = float3(0, .85, .53);

static float hash(float2 p) { p = fract(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

/// What there is in the shop for a polished thing to reflect. The more worn it is, the softer it all gets.
static float3 shop(float3 d, float soft, constant float4 *u) {
    float2 tilt = u[4].xy;
    float lamp = u[3].w;
    // Dark boards, dark green wall, and the edge of the counter catching the light between them.
    float3 c = mix(float3(.075, .040, .020), float3(.014, .050, .038), smoothstep(-.14 - soft, .12 + soft, d.y));
    float edge = (d.y + .05) / (.045 + soft * .7);
    c += float3(.26, .16, .08) * lamp * exp(-edge * edge) / (1 + soft * 5);
    float high = atan2(d.y, max(length(d.xz), 1e-4)), round = atan2(d.x, d.z);
    // The lamp, long and thin, over us and a little in front. The light on its shade goes a good way round it.
    float2 at = float2(round - tilt.x * .5, high - 1.0 - tilt.y * .3);
    float2 off = max(abs(at) - float2(.66, .07), 0.0);
    float s = .022 + soft * .95;
    c += lamp * float3(1, .82, .53) * (8.5 / (1 + soft * 16)) * exp(-dot(off, off) / (s * s));
    c += lamp * float3(1, .66, .32) * .62 * exp(-dot(at * float2(.75, 1), at * float2(.75, 1)) / .42);
    // The window behind you, four panes of night.
    float2 w = float2(round + .95 - tilt.x * .5, high - .42);
    float2 pane = abs(abs(w) - float2(.16, .20)) - float2(.135, .175);
    c += float3(.24, .34, .66) * (1 - smoothstep(-.015 - soft * .4, .015 + soft * .4, max(pane.x, pane.y))) * (1 - .5 * soft);
    return c;
}

/// The coin's own axes, once it's been turned.
static float3x3 turned(float turn, constant float4 *u) {
    float s = sin(turn), c = cos(turn);
    float3 x = u[5].xyz, y = u[6].xyz, z = u[7].xyz;
    return u[3].x > .5 ? float3x3(x, y * c + z * s, z * c - y * s) : float3x3(x * c - z * s, y, z * c + x * s);
}

/// One look at it, along one line. The last number is whether there was a coin there at all.
static float4 look(float2 s, float3x3 m, float dots, constant float4 *u,
                   texture2d<float> highA, texture2d<float> paintA, texture2d<float> highB, texture2d<float> paintB) {
    float3 o = float3(0, 0, away) * m, line = normalize(float3(s, -away)), d = line * m;
    float cap = d.z < 0 ? thick : -thick;
    float3 q = o + d * ((cap - o.z) / d.z);
    float3 n; float3 shade;
    if (dot(q.xy, q.xy) <= 1) {
        bool front = cap > 0, heads = front == (u[3].y > .5);
        // The other side's the right way up whichever way you turned it over.
        float2 way = front ? float2(1, 1) : u[3].x > .5 ? float2(1, -1) : float2(-1, 1);
        float2 uv = float2(way.x * q.x, -way.y * q.y) * .5 + .5;
        float blur = max(0.0, log2(512 / max(dots, 1.0))), e = exp2(blur) / 1024;
        float h, low; float2 rise; float4 paint;
        if (heads) {
            h = highA.sample(fine, uv, level(blur)).r; low = highA.sample(fine, uv, level(blur + 4)).r; paint = paintA.sample(fine, uv, level(blur));
            rise = float2(highA.sample(fine, uv + float2(e, 0), level(blur)).r - highA.sample(fine, uv - float2(e, 0), level(blur)).r,
                          highA.sample(fine, uv + float2(0, e), level(blur)).r - highA.sample(fine, uv - float2(0, e), level(blur)).r);
        } else {
            h = highB.sample(fine, uv, level(blur)).r; low = highB.sample(fine, uv, level(blur + 4)).r; paint = paintB.sample(fine, uv, level(blur));
            rise = float2(highB.sample(fine, uv + float2(e, 0), level(blur)).r - highB.sample(fine, uv - float2(e, 0), level(blur)).r,
                          highB.sample(fine, uv + float2(0, e), level(blur)).r - highB.sample(fine, uv - float2(0, e), level(blur)).r);
        }
        float2 slope = rise / (2 * e) * .5 * float2(way.x, -way.y) * .021;
        float r = length(q.xy);
        n = normalize(float3(-slope, front ? 1 : -1));
        n = normalize(mix(n, float3(q.xy, n.z * .4), smoothstep(.972, 1.0, r) * .75));
        float3 N = m * n;
        float bare = (1 - paint.a) * (1 - smoothstep(.03, .10, abs(h - .30)));
        float pit = saturate((low - h) * 3.4) * (1 - bare * .6);

        // The bare metal's been turned on a lathe, so the light goes round it like a cartwheel when it moves.
        float2 along = r > .001 ? float2(-q.y, q.x) / r : float2(1, 0);
        float3 metal = 0;
        if (bare > .02) {
            for (int i = 0; i < 4; i++) {
                float part = (float(i) - 1.5) * .165;
                float3 g = m * normalize(n + float3(along * part, 0));
                metal += shop(reflect(line, g), .10, u);
            }
            metal = mix(shop(reflect(line, N), .035, u), metal * .25, bare);
        } else metal = shop(reflect(line, N), .035 + .10 * pit, u);
        float lit = max(dot(N, overhead), 0.0) * u[3].w;
        shade = gold * (metal + lit * float3(1, .84, .6) * .16) * mix(1.0, .30, pit);

        if (paint.a > .01) {
            // Enamel: its own colour, lit, under a coat of glass.
            float3 smooth = m * normalize(float3(-slope * .30, front ? 1 : -1));
            float fall = max(dot(smooth, overhead), 0.0) * u[3].w, facing = saturate(-dot(smooth, line));
            float3 color = paint.rgb / paint.a;
            float3 under = color * (float3(1, .87, .68) * (.34 * u[3].w + 1.25 * fall) + float3(.030, .034, .055));
            float3 glass = shop(reflect(line, smooth), .012, u) * (.045 + .90 * pow(1 - facing, 5.0));
            shade = mix(shade, under + glass, paint.a);
        }
    } else {
        float a = dot(d.xy, d.xy), b = dot(o.xy, d.xy), c = dot(o.xy, o.xy) - 1, k = b * b - a * c;
        if (k <= 0) return 0;
        q = o + d * ((-b - sqrt(k)) / a);
        if (abs(q.z) > thick) return 0;
        // A milled edge, like money.
        float angle = atan2(q.y, q.x), clear = saturate((dots - 60) / 120);
        float2 along = float2(-q.y, q.x);
        n = normalize(float3(q.xy + along * sin(angle * 118) * .85 * clear, smoothstep(thick * .7, thick, abs(q.z)) * sign(q.z) * 1.2));
        float3 N = m * n;
        shade = gold * (shop(reflect(line, N), .09, u) + max(dot(N, overhead), 0.0) * u[3].w * .10);
    }
    float room = u[3].z;
    return float4(room * (1 - exp(-shade * 1.28 / room)), 1);
}

struct Page { float4 at [[position]]; float2 p; };
vertex Page shopfront(uint v [[vertex_id]], constant float4 *u [[buffer(0)]]) {
    float2 c = float2(v == 1 ? 3 : -1, v == 2 ? 3 : -1);
    Page o; o.at = float4(c, 0, 1); o.p = float2(c.x + 1, 1 - c.y) * .5 * u[0].xy; return o;
}

fragment float4 coin(Page in [[stage_in]], constant float4 *u [[buffer(0)]],
                     texture2d<float> highA [[texture(0)]], texture2d<float> paintA [[texture(1)]],
                     texture2d<float> highB [[texture(2)]], texture2d<float> paintB [[texture(3)]]) {
    float2 p = in.p, home = u[1].xy;
    float radius = u[1].z, dots = u[0].w * radius;
    int looks = int(u[1].w);
    float4 sum = 0; float3 thrown = 0; float shadow = 0, stood = 0;
    for (int i = 0; i < looks; i++) {
        float when = (float(i) + .5) / float(looks), rise = mix(u[2].z, u[2].w, when);
        float3x3 m = turned(mix(u[2].x, u[2].y, when), u);
        float2 nudge = fract(float2(.7548776662, .5698402910) * float(i + 1)) - .5;
        float2 s = float2(p.x - home.x, home.y - rise - p.y), exact = (s + nudge / u[0].w * float2(1, -1)) / radius;
        if (dot(exact, exact) < 1.12) {
            // When it's turning fast every dot takes its looks at slightly different times, so it's a blur and not a lot of coins.
            float late = u[4].w > 0 ? (hash(floor(p * u[0].w) + fract(u[0].z * 7) * 91.7) - .5) / float(looks) : 0;
            sum += look(exact, u[4].w > 0 ? turned(mix(u[2].x, u[2].y, when + late), u) : m, dots, u, highA, paintA, highB, paintB);
        }
        s /= radius;
        // Its shadow's on the wall, lower down, and softer the further off it is. Head over heels it goes flat, and round like a door it goes thin.
        float up = max(rise, 0.0) / radius, thin = max(.16, abs(m[2].z));
        float2 under = (s + float2(0, .34 + up * .10)) / (u[3].x > .5 ? float2(1.02, thin * 1.02) : float2(thin * 1.02, 1.02));
        shadow += (1 - smoothstep(.55, 1.25 + up * .2, length(under))) / (1 + up * .5);
        // The one on the counter's darkest where it stands, and all but gone by the time it's up.
        float2 foot = float2(p.x - home.x, p.y - u[4].z - 6) / float2(radius * (u[3].x > .5 ? .52 + up * .4 : .14 + .38 * thin), 6 + up * 6);
        stood += exp(-dot(foot, foot) * 1.15) / (1 + up * up * 8);
        // And whichever side has its back to you throws the lamp at the wall.
        float3 back = m[2].z < 0 ? m[2] : -m[2];
        float facing = dot(back, overhead);
        if (facing > 0) {
            float3 out = 2 * facing * back - overhead;
            if (out.z < -.12) {
                float2 spot = (s - out.xy / -out.z * 1.5) / float2(1.0, .62);
                thrown += gold * float3(1, .9, .7) * facing * exp(-dot(spot, spot) * 1.1) * .34;
            }
        }
    }
    sum /= float(looks); thrown *= u[3].w / float(looks); shadow *= .50 * u[3].w / float(looks);
    if (p.y > u[4].z) { thrown = 0; shadow = stood * .62 / float(looks); }
    float dark = shadow * (1 - sum.a);
    float3 c = sum.rgb + thrown * (1 - sum.a);
    c = select(1.055 * pow(max(c, 0.0), 1 / 2.4) - .055, c * 12.92, c < .0031308);
    // The wall's own colours are already on the screen, so what's added to them is added as it is.
    c += (hash(floor(p * u[0].w) + fract(u[0].z * 24) * 173.1) - .5) * .006 * (sum.a + dark);
    return float4(max(c, 0.0), sum.a + dark);
}
"""
