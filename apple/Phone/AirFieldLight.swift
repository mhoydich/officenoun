import Metal
import QuartzCore
import SwiftUI

extension AirField {
    /// Paints the whole field, onto anything Metal can paint on. There's one lamp and everything else is what it falls on.
    /// The light goes on first, small, because none of it has an edge. Then everything that has one goes in the light.
    @MainActor
    final class Painter {
        nonisolated static let format = MTLPixelFormat.rgba16Float

        struct Kit: @unchecked Sendable {
            let device: MTLDevice, queue: MTLCommandQueue, soft: MTLRenderPipelineState, field: MTLRenderPipelineState
        }
        /// Built once, off to the side.
        static let kit = Task.detached(priority: .userInitiated) { () -> Kit? in
            guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue(),
                  let library = try? await device.makeLibrary(source: shader, options: nil) else { return nil }
            func plan(_ name: String, _ layers: Int) -> MTLRenderPipelineDescriptor {
                let plan = MTLRenderPipelineDescriptor()
                plan.vertexFunction = library.makeFunction(name: "page")
                plan.fragmentFunction = library.makeFunction(name: name)
                for i in 0..<layers { plan.colorAttachments[i].pixelFormat = format }
                return plan
            }
            guard let soft = try? await device.makeRenderPipelineState(descriptor: plan("soft", 2)),
                  let field = try? await device.makeRenderPipelineState(descriptor: plan("field", 1)) else { return nil }
            return Kit(device: device, queue: queue, soft: soft, field: field)
        }

        private let kit: Kit
        private let softly = MTLRenderPassDescriptor(), sharply = MTLRenderPassDescriptor()
        private var light: [MTLTexture] = []
        private var people: MTLTexture?
        private var painted = 0
        /// Everything goes over as fours, in the same page every time. What's where is written at the top of the shader.
        private var u = [SIMD4<Float>](repeating: .zero, count: 54)

        init(kit: Kit) {
            self.kit = kit
            for one in [softly.colorAttachments[0], softly.colorAttachments[1], sharply.colorAttachments[0]] {
                one?.loadAction = .dontCare
                one?.storeAction = .store
            }
        }

        func paint(_ umpire: Umpire, headroom: Double, onto target: MTLTexture, at now: CFTimeInterval, then finish: (MTLCommandBuffer) -> Void) {
            guard umpire.day > 0, let buffer = kit.queue.makeCommandBuffer() else { return }
            if painted != umpire.day { bring(umpire) }
            fit(umpire.ground.size)
            write(umpire, headroom, Double(target.width), now)
            guard light.count == 2 else { return }
            sharply.colorAttachments[0].texture = target
            draw(softly, kit.soft, buffer)
            draw(sharply, kit.field, buffer)
            finish(buffer)
        }

        private func draw(_ pass: MTLRenderPassDescriptor, _ how: MTLRenderPipelineState, _ buffer: MTLCommandBuffer) {
            guard let encoder = buffer.makeRenderCommandEncoder(descriptor: pass) else { return }
            encoder.setRenderPipelineState(how)
            let length = MemoryLayout<SIMD4<Float>>.stride * u.count
            encoder.setVertexBytes(u, length: length, index: 0)
            encoder.setFragmentBytes(u, length: length, index: 0)
            if pass === sharply {
                encoder.setFragmentTexture(people, index: 0)
                encoder.setFragmentTexture(light[0], index: 1)
                encoder.setFragmentTexture(light[1], index: 2)
            }
            encoder.drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: 3)
            encoder.endEncoding()
        }

        /// The light's a dot a point, whatever the screen is.
        private func fit(_ size: CGSize) {
            let wide = Int(size.width.rounded(.up)), tall = Int(size.height.rounded(.up))
            guard wide > 0, tall > 0, light.first?.width != wide || light.first?.height != tall else { return }
            let plan = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: Self.format, width: wide, height: tall, mipmapped: false)
            plan.usage = [.renderTarget, .shaderRead]
            plan.storageMode = .private
            light = (0..<2).compactMap { _ in kit.device.makeTexture(descriptor: plan) }
            for (i, one) in light.enumerated() { softly.colorAttachments[i].texture = one }
        }

        // MARK: What there is to see

        private func write(_ umpire: Umpire, _ headroom: Double, _ wide: Double, _ now: Double) {
            let rink = umpire.rink, ground = umpire.ground, size = ground.size, dots = wide / size.width, calm = umpire.calm
            func four(_ a: Double, _ b: Double, _ c: Double, _ d: Double) -> SIMD4<Float> { SIMD4(Float(a), Float(b), Float(c), Float(d)) }
            func four(_ a: SIMD3<Float>, _ d: Double) -> SIMD4<Float> { SIMD4(a, Float(d)) }
            func strike(_ age: Double) -> Double { calm ? min(1, max(0, age / 0.4)) : Strike.level(age) }

            u[0] = four(size.width, size.height, ground.unit, dots)
            u[1] = four(rink.end, Rink.Size.goal, now.truncatingRemainder(dividingBy: 1800), max(1, headroom))

            // The lamp. A bit brighter the faster it goes, and dimmer while it's waiting for somebody.
            let age = now - umpire.lamp.since, speed = rink.phase == .playing ? rink.puck.speed.length * rink.pace / Rink.quick : 0
            let level = umpire.lamp.on ? strike(age) * (0.82 + 0.4 * speed) * (0.22 + 0.78 * rink.pace) : 0.8 * Strike.off(age)
            let on = strike(now - umpire.opened)
            var there = 1.0
            switch rink.phase {
            case .dark: there = min(1, on)
            case .serving(_, let from, let beats): if from != .zero { there = min(1, Double(beats) / 160) }
            case .playing: break
            case .over: there = 0
            }
            u[2] = four(umpire.puck.x, umpire.puck.y, level, there)
            u[3] = four(umpire.tail[0].x, umpire.tail[0].y, umpire.tail[1].x, umpire.tail[1].y)
            u[4] = four(umpire.tail[2].x, umpire.tail[2].y, umpire.tail[3].x, umpire.tail[3].y)
            let paint = Look.wall(rink.night.paint)
            u[5] = four(pow(paint.x, 2.2), pow(paint.y, 2.2), pow(paint.z, 2.2), umpire.glass)

            // The lines come on when you walk in, breathe a bit while nobody's here, and jump with a goal.
            let breath = rink.phase == .dark && !calm ? 0.12 * sin(now * 2 * .pi / 5.5) : 0
            hand(.near, 6, umpire, now, on, breath)
            hand(.far, 9, umpire, now, on, breath)
            let jump = 0.9 * exp(-max(0, now - umpire.chord) * 3.4)
            let playing = rink.phase == .dark ? 1 : 0.62
            u[12] = four(on * (playing + breath + jump), on * (playing * 0.8 + breath + jump), on * (playing * 0.8 + breath + jump), umpire.gap)
            func over(_ side: Rink.Side) -> Double { umpire.won.map { $0.side == side ? strike(now - $0.since) : 0 } ?? 0 }
            let rings = min(8, rink.night.rings.count), waves = min(8, umpire.waves.count)
            u[13] = four(over(.near), over(.far), Double(rings), Double(waves))

            for i in 0..<rings {
                let ring = rink.night.rings[i], rung = umpire.rung[i], age = now - rung.at
                let glow = age < 0 ? 0 : min(1, age / 0.012) * (0.25 + rung.hard) * (0.75 * exp(-age * 2.1) + 0.5 * exp(-age * 12))
                u[14 + i] = four(ring.at.x, ring.at.y, ring.size, glow * on)
                if on < 1 { u[14 + i].w = 0 }
            }
            for i in 0..<waves {
                let wave = umpire.waves[i], age = max(0, now - wave.at)
                var front = 0.0, wide = 0.0, much = 0.0
                if wave.long {
                    // All the way up the field, and there when the lens lights.
                    front = age / Umpire.crossing * (rink.end * 2 - 20)
                    wide = calm ? 260 : 16 + 26 * age
                    much = (calm ? 0.25 : 0.95) * exp(-age * 0.9) * (1 - min(1, max(0, age - 0.9) / 0.6))
                } else {
                    let left = max(0, 1 - age / Umpire.ripple)
                    front = (100 + 230 * wave.hard) * (1 - exp(-age * 2.6))
                    wide = calm ? 60 : 5 + 14 * age
                    much = 0.85 * wave.hard * exp(-age * (calm ? 5 : 2)) * left * left * min(1, age / 0.02)
                }
                // If they'd rather nothing moved, it only glows where it was.
                u[22 + i] = four(wave.from.x, wave.from.y, calm ? 0 : front, calm ? 0 : much)
                u[30 + i] = four(wave.tint * Float(much), wide)
            }
            goalie(.near, 38, umpire, now, dots)
            goalie(.far, 42, umpire, now, dots)
            score(.near, 46, umpire, now, dots)
            score(.far, 50, umpire, now, dots)
        }

        private func hand(_ side: Rink.Side, _ at: Int, _ umpire: Umpire, _ now: Double, _ on: Double, _ breath: Double) {
            guard let keeper = keeper(side, umpire) else { return u[at] = .zero }
            let rink = umpire.rink, spot = rink.hands[side]?.at ?? rink.home(side), open = rink.hands[side]?.open ?? 1
            let waiting = rink.missing(side) ? 0.25 * sin(now * 4) : breath
            u[at] = SIMD4(Float(spot.x), Float(spot.y), Float(Rink.Size.hand * sin(open * .pi / 2)), Float(max(0, umpire.grip[side] + waiting) * min(1, on)))
            let struck = umpire.struck[side], age = now - struck.at, hit = (0.2 + struck.hard) * exp(-max(0, age) * 6)
            u[at + 1] = SIMD4(keeper.left, Float(hit))
            u[at + 2] = SIMD4(keeper.right, 0)
        }

        private func keeper(_ side: Rink.Side, _ umpire: Umpire) -> Keeper? { umpire.rink.seats[side] == .owl ? umpire.owl : umpire.visitors?[side] }

        // MARK: Heads

        /// How many dots across one of their squares is. Always a whole number, so they stay sharp.
        static func square(_ ground: Ground, _ dots: Double) -> Double { ((ground.end > 340 ? 4 : 3.6) * ground.unit * dots).rounded() }

        private func goalie(_ side: Rink.Side, _ at: Int, _ umpire: Umpire, _ now: Double, _ dots: Double) {
            var who = umpire.goalies[side], age = now - who.since, there = who.there, owl = who.owl
            // Whoever had the goal before hops out of it first.
            if who.was, age < 0.34 { (there, owl) = (true, who.wasOwl); age = -age } else if who.was { age -= 0.34 }
            guard there, let keeper = owl ? umpire.owl : umpire.visitors?[side] else { return u[at] = SIMD4(0, 0, 0, -1) }
            if umpire.calm { who.shuffle = 0 }

            // Up out of the floor, a square at a time.
            var down = 0.0
            if age < 0 { let t = -age / 0.34; down = t < 0.35 ? -2 * sin(t / 0.35 * .pi) : 24 * (t - 0.35) / 0.65 }
            else if age < 0.42 { let t = age / 0.42; down = 24 * pow(1 - t, 3) - 2.4 * sin(t * .pi) * t }
            var eyes = now > who.blink && now < who.blink + 0.12 ? 1.0 : 0
            let hit = now - who.hit
            if hit > -0.01, hit < 0.55 { eyes = 1; down += hit < 0.22 ? 2 * sin(hit / 0.22 * .pi) : 0 }
            if let won = umpire.won, won.side == side, now > won.since {
                eyes = 2
                let hop = (now - won.since).truncatingRemainder(dividingBy: 1.15)
                if hop < 0.56, now - won.since < 5 { down -= 2 * abs(sin(hop / 0.28 * .pi)) }
            }
            if umpire.calm { down = age < 0 ? 24 : 0 }

            let square = Self.square(umpire.ground, dots), size = umpire.ground.size, end = (umpire.rink.end * umpire.ground.unit * dots).rounded()
            // Their glasses are on the goal line.
            let across = ((who.shuffle * umpire.ground.unit * dots) / square).rounded() - 16, up = down.rounded() - 14
            let middle = SIMD2((size.width * dots / 2).rounded(), (size.height * dots / 2).rounded())
            let way = side.way
            u[at] = SIMD4(Float(middle.x + way * across * square), Float(middle.y + way * (end + up * square)), Float(square), Float(owl ? 2 : side == .near ? 0 : 1))
            // Their glasses are lit up a bit while they're waiting for somebody.
            let lit = umpire.rink.phase == .dark ? 0.2 : 1.4 * exp(-max(0, hit) * 5)
            u[at + 1] = SIMD4(Float(eyes), Float(who.look), Float(lit), Float(up + 14))
            u[at + 2] = SIMD4(keeper.lids.left, 0)
            u[at + 3] = SIMD4(keeper.lids.right, 0)
        }

        /// One long pair of glasses, five lenses wide, at your left hand.
        private func score(_ side: Rink.Side, _ at: Int, _ umpire: Umpire, _ now: Double, _ dots: Double) {
            let ground = umpire.ground, size = ground.size, way = side.way
            guard let keeper = keeper(side, umpire), umpire.rink.phase != .dark else { return u[at] = .zero }
            // On a short phone there's no room under the goal post, so they stop before they get to it.
            let room = size.height / 2 - rinkEnd(umpire) * ground.unit, square = ((room < 40 ? 2.3 : 3.1) * ground.unit * dots).rounded(.down)
            let middle = SIMD2((size.width * dots / 2).rounded(), (size.height * dots / 2).rounded())
            // As big as will go between the edge of the phone and whoever's in goal, and clear of the line.
            let left = max(-Rink.Size.half * ground.unit * dots + 2 * square, -(Rink.Size.goal + Rink.Size.half) / 2 * ground.unit * dots - 18.5 * square)
            let top = (rinkEnd(umpire) * ground.unit + min(13, (room - 6 * square / dots) / 2)) * dots
            u[at] = SIMD4(Float(middle.x + way * left.rounded()), Float(middle.y + way * top.rounded()), Float(square), 1)
            func lens(_ i: Int) -> Float {
                guard i < umpire.lenses[side].count else { return 0 }
                let age = now - umpire.lenses[side][i]
                return age < 0 ? 0 : Float((umpire.calm ? min(1, age / 0.4) : Strike.level(age)) * (1 + 1.6 * exp(-age * 4)))
            }
            u[at + 1] = SIMD4(lens(0), lens(1), lens(2), lens(3))
            u[at + 2] = SIMD4(keeper.left, lens(4))
            u[at + 3] = SIMD4(keeper.right, 0)
        }
        private func rinkEnd(_ umpire: Umpire) -> Double { umpire.rink.end }

        /// Today's visitor, yesterday's, and the owl, one on top of the other.
        private func bring(_ umpire: Umpire) {
            guard let visitors = umpire.visitors else { return }
            painted = umpire.day
            let plan = MTLTextureDescriptor()
            plan.textureType = .type2DArray
            plan.pixelFormat = .rgba8Unorm_srgb
            (plan.width, plan.height, plan.arrayLength) = (32, 32, 3)
            plan.usage = .shaderRead
            guard let texture = kit.device.makeTexture(descriptor: plan) else { return }
            for (i, keeper) in [visitors.near, visitors.far, umpire.owl ?? visitors.far].enumerated() {
                keeper.bytes.withUnsafeBytes { texture.replace(region: MTLRegionMake2D(0, 0, 32, 32), mipmapLevel: 0, slice: i, withBytes: $0.baseAddress!, bytesPerRow: 128, bytesPerImage: 4096) }
            }
            people = texture
        }
    }
}
