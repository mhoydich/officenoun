import Metal
import QuartzCore
import SwiftUI

/// The air in the room: the beam under a lamp, the glow a picture gives its wall and floor, and the dust.
/// It only ever adds light, and it stays off the pictures, which are hung as they were made.
/// The recipe is the Screening Room's (officenoun.xyz/films), where every note moves the light.
struct AirScene {
    struct Hung {
        let place: Int
        /// The picture, the bulb over it, and half the bulb's length, where they are on the screen this instant.
        let box: CGRect
        let bulb: CGPoint
        let half: CGFloat
        let lit: Bool
        let wall: SIMD3<Double>
        let still: CGImage?
        /// Turned down, for somebody dropping off.
        var dim = 1.0
    }
    let size: CGSize
    let floor: CGFloat
    let you: Double
    let hung: [Hung]
}

/// How a lamp comes on. The film's own flicker: a flash, a dip, and then it holds.
struct Strike: CustomAnimation {
    static func level(_ time: TimeInterval) -> Double {
        switch time {
        case ..<0: 0
        case ..<0.05: 0.86 * time / 0.05
        case ..<0.11: 0.86 - 0.58 * (time - 0.05) / 0.06
        case ..<0.5: 0.28 + 0.72 * (1 - pow(1 - (time - 0.11) / 0.39, 2.4))
        default: 1
        }
    }
    static func off(_ time: TimeInterval) -> Double { exp(-max(0, time) / 0.07) }

    func animate<V: VectorArithmetic>(value: V, time: TimeInterval, context: inout AnimationContext<V>) -> V? {
        time < 0.5 ? value.scaled(by: Self.level(time)) : nil
    }
}

extension Animation {
    static func lamp(_ on: Bool) -> Animation { on ? Animation(Strike()) : .easeOut(duration: 0.2) }
}

/// What stirs the air: a finger, a footstep, a note, a tilt of the phone.
/// It's looked at sixty times a second, so nothing in here makes the room draw itself again.
@MainActor
final class Breeze {
    struct Ring { let at: CGPoint, since: CFTimeInterval, strength: Double }
    private(set) var rings: [Ring] = []
    var finger: (at: CGPoint, speed: CGSize)?
    var tilt = SIMD2<Double>.zero
    var notes: [Score.Note] = []
    var tune: CFTimeInterval = 0
    var calm = false // Reduce Motion

    func ring(at spot: CGPoint, _ strength: Double = 1) {
        let now = CACurrentMediaTime()
        rings = Array(rings.filter { now - $0.since < 3 }.suffix(5)) + [Ring(at: spot, since: now, strength: strength)]
    }

    /// How much the tune is lifting the light just now: every note, and then only the high ones.
    func lift(_ now: CFTimeInterval) -> SIMD2<Double> {
        var all = 0.0, high = 0.0
        for note in notes {
            let age = now - tune - note.at
            guard age > 0, age < 2.4 else { continue }
            let glow = min(1, age / 0.045) * exp(-age * 2.4) * note.strength
            all += glow
            if note.key >= 75 { high += glow }
        }
        return SIMD2(min(1.2, all), min(1.2, high))
    }
}

/// Paints the air onto anything Metal can paint on.
@MainActor
final class AirPainter {
    private struct Lamp { var on: Bool, since: CFTimeInterval, from: Double }
    private struct Mote { var at: SIMD2<Float>, speed: SIMD2<Float>, depth: Float, seed: Float }
    nonisolated static let format = MTLPixelFormat.rgba16Float

    struct Kit: @unchecked Sendable {
        let device: MTLDevice, queue: MTLCommandQueue, light: MTLRenderPipelineState, dust: MTLRenderPipelineState
    }
    /// Built once, off to the side, while the lamp's still off.
    static let kit = Task.detached(priority: .userInitiated) { () -> Kit? in
        guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue(),
              let library = try? await device.makeLibrary(source: airShader, options: nil) else { return nil }
        func pipe(_ vertex: String, _ fragment: String) -> MTLRenderPipelineState? {
            let plan = MTLRenderPipelineDescriptor()
            plan.vertexFunction = library.makeFunction(name: vertex)
            plan.fragmentFunction = library.makeFunction(name: fragment)
            let color = plan.colorAttachments[0]!
            color.pixelFormat = format
            color.isBlendingEnabled = true
            color.sourceRGBBlendFactor = .one
            color.destinationRGBBlendFactor = .one
            color.sourceAlphaBlendFactor = .zero
            color.destinationAlphaBlendFactor = .one
            return try? device.makeRenderPipelineState(descriptor: plan)
        }
        guard let light = pipe("whole", "light"), let dust = pipe("mote", "speck") else { return nil }
        return Kit(device: device, queue: queue, light: light, dust: dust)
    }

    private let kit: Kit
    private var lamps: [Int: Lamp] = [:]
    private var glows: [ObjectIdentifier: MTLTexture] = [:]
    private var motes: [Mote] = []
    private var last: CFTimeInterval?
    private var stood = 0.0
    private let nothing: MTLTexture?
    /// Something's moving that the eye will follow.
    private(set) var busy = false

    init(kit: Kit) {
        self.kit = kit
        nothing = Self.texture(on: kit, of: nil)
        var dice = Dice(state: 7)
        motes = (0..<54).map { i in
            Mote(at: SIMD2(dice.next(), dice.next()), speed: .zero, depth: i < 7 ? 0.86 + 0.14 * dice.next() : 0.72 * dice.next(), seed: dice.next())
        }
    }

    private struct Dice {
        var state: UInt64
        mutating func next() -> Float {
            state = state &* 6_364_136_223_846_793_005 &+ 1_442_695_040_888_963_407
            return Float(state >> 40) / Float(1 << 24)
        }
    }

    private func level(_ hung: AirScene.Hung, _ now: CFTimeInterval, calm: Bool) -> Double {
        func value(_ lamp: Lamp) -> Double {
            let age = now - lamp.since
            guard lamp.on else { return lamp.from * Strike.off(age) }
            return calm ? min(1, age / 0.4) : Strike.level(age)
        }
        if let lamp = lamps[hung.place] {
            if lamp.on != hung.lit { lamps[hung.place] = Lamp(on: hung.lit, since: now, from: value(lamp)) }
        } else {
            lamps[hung.place] = Lamp(on: hung.lit, since: hung.lit ? now - 9 : 0, from: 0)
        }
        return value(lamps[hung.place]!)
    }

    func paint(_ scene: AirScene, _ breeze: Breeze, headroom: Double, onto target: MTLTexture, at now: CFTimeInterval, then finish: (MTLCommandBuffer) -> Void) {
        let size = SIMD2<Float>(Float(scene.size.width), Float(scene.size.height))
        guard size.x > 0, size.y > 0, let buffer = kit.queue.makeCommandBuffer() else { return }
        let hung = Array(scene.hung.prefix(3))
        let levels = hung.map { level($0, now, calm: breeze.calm) }
        lamps = lamps.filter { lamp in hung.contains { $0.place == lamp.key } }
        let art = hung.map { $0.still.flatMap { glow($0) } }
        glows = glows.filter { key, _ in hung.contains { $0.still.map(ObjectIdentifier.init) == key } }
        drift(scene, breeze, size, now)

        let lift = breeze.lift(now), rings = breeze.rings.filter { now - $0.since < 2.6 }
        // Everything goes over as fours, so there's nothing for the two sides to disagree about.
        var u = [SIMD4<Float>](repeating: .zero, count: 24)
        let time = Float(now.truncatingRemainder(dividingBy: 1800))
        u[0] = SIMD4(size.x, size.y, time, Float(target.width) / size.x)
        u[1] = SIMD4(Float(scene.floor), Float(0.5 + 0.5 * sin(now * 2 * .pi / 11)), Float(lift.x), Float(lift.y))
        u[2] = SIMD4(Float(breeze.tilt.x), Float(breeze.tilt.y), Float(max(1, headroom)), Float(rings.count))
        u[3] = SIMD4(Float(hung.count), 0, 0, 0)
        for (i, one) in hung.enumerated() {
            u[4 + i * 3] = SIMD4(Float(one.box.minX), Float(one.box.minY), Float(one.box.width), Float(one.box.height))
            u[5 + i * 3] = SIMD4(Float(one.bulb.x), Float(one.bulb.y), Float(one.half), Float(levels[i] * one.dim))
            u[6 + i * 3] = SIMD4(Float(one.wall.x), Float(one.wall.y), Float(one.wall.z), art[i] == nil ? 0 : 1)
        }
        for (i, ring) in rings.suffix(6).enumerated() {
            u[14 + i] = SIMD4(Float(ring.at.x), Float(ring.at.y), Float(now - ring.since), Float(ring.strength))
        }

        let pass = MTLRenderPassDescriptor()
        pass.colorAttachments[0].texture = target
        pass.colorAttachments[0].loadAction = .clear
        pass.colorAttachments[0].storeAction = .store
        pass.colorAttachments[0].clearColor = MTLClearColor(red: 0, green: 0, blue: 0, alpha: 0)
        guard let encoder = buffer.makeRenderCommandEncoder(descriptor: pass) else { return }
        encoder.setVertexBytes(u, length: MemoryLayout<SIMD4<Float>>.stride * u.count, index: 0)
        encoder.setFragmentBytes(u, length: MemoryLayout<SIMD4<Float>>.stride * u.count, index: 0)
        for i in 0..<3 {
            let texture = (i < art.count ? art[i] : nil) ?? nothing
            encoder.setFragmentTexture(texture, index: i)
            encoder.setVertexTexture(texture, index: i)
        }
        encoder.setRenderPipelineState(kit.light)
        encoder.drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: 3)
        if levels.contains(where: { $0 > 0.01 }) {
            let dust = motes.map { mote -> SIMD4<Float> in
                let near = SIMD2<Float>(Float(breeze.tilt.x), Float(breeze.tilt.y)) * (4 + 22 * mote.depth)
                return SIMD4(mote.at.x + near.x, mote.at.y + near.y, mote.depth, mote.seed)
            }
            encoder.setVertexBytes(dust, length: MemoryLayout<SIMD4<Float>>.stride * dust.count, index: 1)
            encoder.setRenderPipelineState(kit.dust)
            encoder.drawPrimitives(type: .triangleStrip, vertexStart: 0, vertexCount: 4, instanceCount: dust.count)
        }
        encoder.endEncoding()
        busy = scene.you != stood || !rings.isEmpty || breeze.finger != nil || lamps.values.contains { now - $0.since < 1 }
        stood = scene.you
        finish(buffer)
    }

    // MARK: Dust

    private func drift(_ scene: AirScene, _ breeze: Breeze, _ size: SIMD2<Float>, _ now: CFTimeInterval) {
        if last == nil { for i in motes.indices { motes[i].at *= size } }
        let step = Float(min(1 / 15, max(0, now - (last ?? now)))), t = Float(now.truncatingRemainder(dividingBy: 1800))
        let slid = Float(scene.you - stood) * size.x
        last = now
        guard step > 0, !breeze.calm else { return }
        // A jump across the museum isn't a gust.
        let gust = abs(slid) < size.x * 0.6 ? slid : 0
        for i in motes.indices {
            var mote = motes[i]
            let s = mote.seed * 6.283
            let flow = SIMD2<Float>(6 * sin(mote.at.y * 0.012 + t * 0.21 + s) + 3 * sin(mote.at.y * 0.027 - t * 0.13 + s * 2.3),
                                    4.5 * cos(mote.at.x * 0.011 + t * 0.17 + s * 1.7) - 2.6)
            mote.speed += (flow * (0.7 + mote.depth) - mote.speed) * min(1, step * 0.95)
            // Walking past drags the dust along with you, the near dust more than the far.
            mote.at.x -= gust * (0.72 + 0.6 * mote.depth)
            mote.speed.x += gust * 0.42 * (0.4 + mote.seed)
            mote.speed.y += abs(gust) * 0.5 * sin(s * 5 + t)
            if let finger = breeze.finger {
                let away = mote.at - SIMD2(Float(finger.at.x), Float(finger.at.y)), far = max(1, (away * away).sum().squareRoot())
                let push: Float = max(0, 1 - far / 120) * step * 6
                let brush = SIMD2<Float>(Float(finger.speed.width), Float(finger.speed.height)) * 0.05
                mote.speed += (away * (46 / far) + brush) * push
            }
            mote.at += mote.speed * step
            let edge: Float = 40, wide = size.x + edge * 2, tall = size.y + edge
            if mote.at.x < -edge { mote.at.x += wide } else if mote.at.x > size.x + edge { mote.at.x -= wide }
            if mote.at.y < -edge { mote.at.y += tall } else if mote.at.y > size.y { mote.at.y -= tall }
            motes[i] = mote
        }
    }

    // MARK: A picture's own colours, very small and very soft

    private func glow(_ image: CGImage) -> MTLTexture? {
        let key = ObjectIdentifier(image)
        if let texture = glows[key] { return texture }
        guard let texture = Self.texture(on: kit, of: image) else { return nil }
        glows[key] = texture
        return texture
    }

    private static func texture(on kit: Kit, of image: CGImage?) -> MTLTexture? {
        let side = image == nil ? 1 : 64
        let plan = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .rgba8Unorm, width: side, height: side, mipmapped: side > 1)
        plan.usage = .shaderRead
        guard let texture = kit.device.makeTexture(descriptor: plan) else { return nil }
        var bytes = [UInt8](repeating: 0, count: side * side * 4)
        if let image {
            let drawn = bytes.withUnsafeMutableBytes { memory -> Bool in
                guard let page = CGContext(data: memory.baseAddress, width: side, height: side, bitsPerComponent: 8, bytesPerRow: side * 4,
                                           space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return false }
                page.interpolationQuality = .medium
                page.draw(image, in: CGRect(x: 0, y: 0, width: side, height: side))
                return true
            }
            guard drawn else { return nil }
        }
        texture.replace(region: MTLRegionMake2D(0, 0, side, side), mipmapLevel: 0, withBytes: bytes, bytesPerRow: side * 4)
        if side > 1, let buffer = kit.queue.makeCommandBuffer(), let blit = buffer.makeBlitCommandEncoder() {
            blit.generateMipmaps(for: texture)
            blit.endEncoding()
            buffer.commit()
        }
        return texture
    }
}

private let airShader = """
#include <metal_stdlib>
using namespace metal;
// u: 0 size.xy time dots | 1 floor breath note high | 2 tilt.xy headroom rings | 3 pictures | 4.. three each: box, bulb.xy half level, wall art | 14.. rings
constexpr sampler soft(filter::linear, mip_filter::linear, address::clamp_to_edge);

static float hash(float2 p) { p = fract(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
static float noise(float2 p) {
    float2 i = floor(p), f = fract(p), k = f * f * (3 - 2 * f);
    return mix(mix(hash(i), hash(i + float2(1, 0)), k.x), mix(hash(i + float2(0, 1)), hash(i + float2(1, 1)), k.x), k.y);
}
static float clouds(float2 p) {
    float v = 0, a = .5;
    for (int i = 0; i < 3; i++) { v += a * noise(p); p = float2x2(.8, -.6, .6, .8) * p * 2.03 + float2(13.7, 7.3); a *= .5; }
    return v / .875;
}
/// How much of a lamp's light there is in the air just here.
static float beam(float2 p, float4 bulb) {
    float down = p.y - bulb.y, wide = bulb.z + max(down, 0.0) * .52, x = abs(p.x - bulb.x);
    float across = 1 - smoothstep(wide * .35, wide * 1.2, x);
    return across * across * smoothstep(-5.0, 16.0, down) * exp(-max(down, 0.0) / 340);
}
static float3 color(int i, float2 uv, float blur, texture2d<float> a, texture2d<float> b, texture2d<float> c) {
    return i == 0 ? a.sample(soft, uv, level(blur)).rgb : i == 1 ? b.sample(soft, uv, level(blur)).rgb : c.sample(soft, uv, level(blur)).rgb;
}
static float3 richer(float3 c, float much) { return max(mix(float3(dot(c, float3(.2126, .7152, .0722))), c, much), 0.0); }

/// Whether this is a picture, or as near to one as `edge`.
static bool on_art(float2 p, float edge, constant float4 *u) {
    for (int i = 0; i < int(u[3].x); i++) {
        float4 box = u[4 + i * 3];
        if (all(p > box.xy - edge && p < box.xy + box.zw + edge)) return true;
    }
    return false;
}

struct Page { float4 at [[position]]; float2 p; };
vertex Page whole(uint v [[vertex_id]], constant float4 *u [[buffer(0)]]) {
    float2 c = float2(v == 1 ? 3 : -1, v == 2 ? 3 : -1);
    Page o; o.at = float4(c, 0, 1); o.p = float2(c.x + 1, 1 - c.y) * .5 * u[0].xy; return o;
}

fragment float4 light(Page in [[stage_in]], constant float4 *u [[buffer(0)]],
                      texture2d<float> a [[texture(0)]], texture2d<float> b [[texture(1)]], texture2d<float> c [[texture(2)]]) {
    float2 p = in.p, size = u[0].xy;
    float t = u[0].z, floorY = u[1].x, breath = u[1].y, note = u[1].z, high = u[1].w;
    float3 sum = 0;
    // The pictures are hung as they were made. No light, no dust and no glint on them, not even from the lamp next door.
    if (on_art(p, 0, u)) return 0;
    for (int i = 0; i < int(u[3].x); i++) {
        float4 box = u[4 + i * 3], bulb = u[5 + i * 3], wall = u[6 + i * 3];
        float2 low = box.xy - 11, top = box.xy + box.zw + 11, middle = box.xy + box.zw * .5;
        float2 out = max(max(low - p, p - top), 0.0);
        float far = length(out), on = bulb.w;
        if (on < .004) continue;
        float living = .90 + .10 * breath + .24 * note;

        // Under the lamp: warm air, with something slow going on in it.
        float haze = .62 + .76 * (clouds(float2(p.x, p.y - t * 6) / 130 + float2(t * .017, 0)) - .5) * 1.6;
        sum += float3(1, .78, .48) * beam(p, bulb) * haze * on * living * .105;
        // The lamp breathes, and every note lifts it.
        float2 near = (p - float2(bulb.x, bulb.y - 6)) / float2(bulb.z * 1.9 + 60, 110);
        sum += float3(1, .72, .40) * exp(-dot(near, near)) * on * (.030 * breath + .105 * note);

        // The bulb itself, brighter than the screen's white on a phone that can.
        float2 fil = float2(max(abs(p.x - bulb.x) - bulb.z + 3, 0.0), p.y - bulb.y);
        float d2 = dot(fil, fil);
        sum += float3(1, .88, .62) * on * (exp(-d2 / 7) * (.30 + .9 * (u[2].z - 1)) + exp(-d2 / 240) * (.13 + .10 * note));

        if (wall.w > .5) {
            // The picture's own light, off its edges and onto the wall.
            float2 uv = clamp((p - box.xy) / box.zw, .06, .94);
            float blur = clamp(1.8 + log2(1 + far * .09), 1.8, 5.0);
            float2 nudge = float2(.05, .05) * (1 + far * .012);
            float3 near4 = (color(i, uv + nudge * float2(1, .4), blur, a, b, c) + color(i, uv + nudge * float2(-.4, 1), blur, a, b, c)
                          + color(i, uv - nudge * float2(1, .4), blur, a, b, c) + color(i, uv - nudge * float2(-.4, 1), blur, a, b, c)) * .25;
            float3 shine = richer(near4, 1.15);
            float onWall = smoothstep(floorY - 9, floorY - 24, p.y) * step(.01, far);
            sum += shine * (.34 + wall.rgb * .9) * (.62 * exp(-far / 96) + .38 * exp(-far / 34)) * onWall * on * (.30 + .05 * breath + .20 * note);
            // And in the varnish on the floor.
            if (p.y > floorY) {
                float y = (p.y - floorY) / max(size.y - floorY, 1.0), x = (p.x - middle.x) / (box.z * .5 + 70);
                float boards = .74 + .52 * noise(float2(p.x * .035, p.y * .62));
                float3 pool = richer(color(i, float2(clamp(.5 + x * .42, .05, .95), .82 - y * .5), 3.6, a, b, c), 1.3);
                sum += (pool * .30 + float3(.10, .066, .035)) * exp(-x * x * 1.5) * exp(-y * 1.5) * boards * on * (.78 + .1 * breath + .42 * note);
            }
        }
    }
    // A ring of light from wherever the wall was touched, or a note landed.
    for (int i = 0; i < int(min(u[2].w, 6.0)); i++) {
        float4 ring = u[14 + i];
        float2 d = p - ring.xy;
        float age = ring.z, r = length(d), front = 260 * (1 - exp(-age * 1.35)), width = 7 + 26 * age;
        float k = (r - front) / width, wave = exp(-k * k) - .35 * exp(-(k + 1.7) * (k + 1.7));
        float3 paint = int(u[3].x) > 0 ? u[6].rgb : float3(.3, .25, .4);
        sum += max(wave, 0.0) * exp(-age * 1.9) * ring.w * (paint * .55 + float3(.16, .12, .075)) * step(p.y, floorY - 9);
        sum += exp(-r * r / 260) * exp(-age * 7) * ring.w * float3(.30, .24, .15);
    }
    // Enough grain that dark light never shows its edges.
    float grain = hash(floor(p * u[0].w) + fract(t * 24) * 173.1) + hash(floor(p * u[0].w) * .5 + fract(t * 24) * 91.7) - 1;
    sum += grain * (.0030 + .05 * dot(sum, float3(.33)));
    return float4(max(sum, 0.0), 0) + high * 0;
}

struct Speck { float4 at [[position]]; float2 q; float3 tint; float crisp; };
vertex Speck mote(uint v [[vertex_id]], uint n [[instance_id]], constant float4 *u [[buffer(0)]], constant float4 *motes [[buffer(1)]],
                  texture2d<float> a [[texture(0)]], texture2d<float> b [[texture(1)]], texture2d<float> c [[texture(2)]]) {
    float4 m = motes[n];
    float2 corner = float2(v & 1 ? 1 : -1, v & 2 ? 1 : -1);
    float close = smoothstep(.8, 1.0, m.z), r = mix(1.1 + 1.5 * m.z, 9.0 + 13.0 * m.w, close);
    float bright = 0, clear = 1; float3 tint = float3(1, .86, .62);
    for (int i = 0; i < int(u[3].x); i++) {
        float4 box = u[4 + i * 3], bulb = u[5 + i * 3];
        float lit = beam(m.xy, bulb) * bulb.w;
        bright += lit;
        // It fades on its way to a picture, and it's gone by the time it gets there.
        float away = length(max(max(box.xy - m.xy, m.xy - box.xy - box.zw), 0.0));
        clear *= smoothstep(r * 1.6, r * 1.6 + 16, away);
        if (u[6 + i * 3].w > .5) tint = mix(tint, richer(color(i, clamp((m.xy - box.xy) / box.zw, 0.05, .95), 4, a, b, c), 1.4) + .25, .30 * min(1.0, lit * 2));
    }
    float twinkle = .55 + .45 * sin(u[0].z * (.7 + 1.3 * m.w) + m.w * 40);
    Speck o;
    float2 p = m.xy + corner * r * 2.2;
    o.at = float4(p / u[0].xy * float2(2, -2) + float2(-1, 1), 0, 1);
    o.q = corner * 2.2;
    o.crisp = 1 - close;
    o.tint = tint * bright * clear * twinkle * mix(.95, .075, close) * (1 + 1.5 * u[1].z + 1.2 * u[1].w) * mix(1.0, u[2].z, .4);
    return o;
}
fragment float4 speck(Speck in [[stage_in]]) {
    float r = length(in.q);
    // Far ones are points. Near ones are out of focus, with a faint rim, the way a lens does it.
    float point = exp(-r * r * 1.9), disc = (1 - smoothstep(.7, 1.05, r)) * (.6 + .4 * smoothstep(.4, .9, r));
    return float4(in.tint * mix(disc, point, in.crisp), 0);
}
"""
