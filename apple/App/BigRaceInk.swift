import SwiftUI

/// Putting pictures down on a canvas.
@MainActor
protocol RaceInk {
    /// Nothing's drawn that's all the way past these.
    var left: Double { get }
    var right: Double { get }
}

extension RaceInk {
    /// A stencil, in this colour. If it's going down more than once, get it once.
    func ink(_ c: GraphicsContext, _ image: CGImage?, _ color: Color, smooth: Bool = false) -> GraphicsContext.ResolvedImage? {
        guard let image else { return nil }
        var it = c.resolve(Image(decorative: image, scale: 1).interpolation(smooth ? .medium : .none).renderingMode(.template))
        it.shading = .color(color)
        return it
    }
    func put(_ c: GraphicsContext, _ it: GraphicsContext.ResolvedImage?, _ x: Double, _ y: Double, _ wide: Double, _ tall: Double) {
        guard let it, x < right, x + wide > left else { return }
        c.draw(it, in: CGRect(x: x, y: y, width: wide, height: tall))
    }
    func stamp(_ c: GraphicsContext, _ image: CGImage?, _ color: Color, _ x: Double, _ y: Double, _ wide: Double, _ tall: Double, smooth: Bool = false) {
        guard x < right, x + wide > left else { return }
        put(c, ink(c, image, color, smooth: smooth), x, y, wide, tall)
    }
    func draw(_ c: GraphicsContext, _ image: CGImage?, _ x: Double, _ y: Double, _ wide: Double, _ tall: Double) {
        guard let image, x < right, x + wide > left else { return }
        c.draw(Image(decorative: image, scale: 1).interpolation(.none), in: CGRect(x: x, y: y, width: wide, height: tall))
    }
    func box(_ c: GraphicsContext, _ color: Color, _ x: Double, _ y: Double, _ wide: Double, _ tall: Double) { c.fill(Path(CGRect(x: x, y: y, width: wide, height: tall)), with: .color(color)) }
    /// What comes off a lamp.
    func glow(_ c: GraphicsContext, _ color: Color, _ x: Double, _ y: Double, _ wide: Double, _ tall: Double) {
        var light = c
        light.blendMode = .plusLighter
        stamp(light, RaceLight.falls, color, x - wide / 2, y - tall / 2, wide, tall, smooth: true)
    }

    // MARK: A horse, and whoever's on him

    func mount(_ c: GraphicsContext, _ horse: Int, _ step: Int?, _ riders: [Int], _ lights: [RaceReel.Light], _ seat: RaceSeat, air: Color? = nil, halo: Double = 0, shut: Bool = false) {
        let q = seat.square, him = RaceGallop.horse(horse, step, shut: shut), x = seat.left, top = seat.top, wide = Double(RaceGallop.wide) * q, tall = Double(RaceGallop.tall) * q
        func layer(_ image: CGImage?, _ x: Double, _ y: Double, _ wide: Double, _ tall: Double) { draw(c, image, x, y, wide, tall); if let air { stamp(c, image, air, x, y, wide, tall) } }
        layer(him.behind, x, top, wide, tall)
        for (i, day) in riders.enumerated().reversed() {
            let at = Self.sits(i, of: riders.count)
            layer(RaceGallop.rider(day, shut: shut), x - at.back * q, top + (5 - Double(him.up) - at.up - (i == 0 ? seat.rise : 0)) * q, 32 * q, 32 * q)
        }
        if riders.count > 1 {
            // There's only room for one on a horse, so there's a plank.
            let left = x - (Self.sits(1, of: riders.count).back - 7) * q, y = top + (37 - Double(him.up) - Self.sits(1, of: riders.count).up) * q
            box(c, Color(rgb: 0xb07a48), left, y, 16 * q, q)
            box(c, Color(rgb: 0x71472a), left, y + q, 16 * q, q)
            if let air { box(c, air, left, y, 16 * q, 2 * q) }
        }
        phones(c, lights, riders.first.map(RaceGallop.sleeve) ?? 0, seat, halo)
        layer(him.front, x, top, wide, tall)
    }
    /// How far back everybody's sitting, and how far up. The second one's looking over the first one's shoulder, and after that they're on their shoulders.
    static func sits(_ i: Int, of many: Int) -> (back: Double, up: Double) { i < 1 ? (2, 0) : i < 2 ? (14, 4) : many < 4 ? (8, 20) : i < 3 ? (3, 20) : (15, 23) }

    /// Where somebody's holding theirs, in his squares. It's clear of whoever's in front, and past four of them the rest are over the top.
    /// `aim` is which way their arm goes: one's straight up, nought's halfway, and less than that's further out in front.
    static func held(_ i: Int, of many: Int, aim: Double = 0) -> (x: Double, up: Double) {
        let way = (1 - aim) * .pi / 4, x = many < 2 ? 34 : 30 + Double(i % 4) * (many < 3 ? 8 : 5) + (i < 4 ? 0 : 2)
        return (x + (15.5 * sin(way) - 11).rounded(), (i < 4 ? 0 : 11) + (15.5 * cos(way) - 11).rounded())
    }

    /// Their light on whatever's behind them. It goes down before anybody does, so it's never in somebody else's face.
    func shine(_ c: GraphicsContext, _ lights: [RaceReel.Light], _ seat: RaceSeat, _ much: Double, _ wide: Double = 34, _ tall: Double = 34) {
        for (i, light) in lights.prefix(8).enumerated() {
            let it = Self.held(i, of: min(8, lights.count), aim: seat.aim), q = seat.square
            glow(c, Color(rgb: RaceLight.deep(light.tint)).opacity(min(1, much * (1 + seat.beat)) / (lights.count > 4 ? 1.6 : 1)), seat.left + (it.x + 3) * q, seat.top + (5 - seat.rise - it.up) * q, wide * q, tall * q)
        }
    }

    /// They're holding it out in front of them, over his head, and it's the same colour as the one in their hand. Whoever's got the remote's holding that.
    private func phones(_ c: GraphicsContext, _ lights: [RaceReel.Light], _ sleeve: UInt32, _ seat: RaceSeat, _ halo: Double) {
        let q = seat.square, beat = seat.beat, many = min(8, lights.count)
        // There's a bit of it close round the phone, whoever that's in front of.
        if halo > 0 { shine(c, lights, seat, halo, 16, 20) }
        for (i, light) in lights.prefix(8).enumerated().reversed() {
            let from = Self.held(i, of: many), it = Self.held(i, of: many, aim: seat.aim), at = seat.left + it.x * q, top = seat.top - (seat.rise + it.up) * q
            // From their shoulder to the corner of it, a square at a time.
            let along = it.x - from.x + 10 + (2 * max(0, seat.aim)).rounded(), high = it.up - from.up + 10, steps = max(along, high)
            var arm = Path()
            for step in 0...Int(steps) { arm.addRect(CGRect(x: at + (from.x - it.x - 11 + (along * Double(step) / steps).rounded()) * q, y: top + (10 + high - (high * Double(step) / steps).rounded()) * q, width: 3 * q, height: 2 * q)) }
            c.fill(arm, with: .color(Color(rgb: Horse.mix(sleeve, 0x100c18, 0.35))))
            if light.remote {
                box(c, Color(rgb: 0x0b0b10), at + q, top - q, 4 * q, 11 * q)
                box(c, Color(rgb: Horse.mix(light.tint, 0xffffff, 0.5 * beat)), at + 2 * q, top, 2 * q, 2 * q)
            } else {
                box(c, Color(rgb: 0x0b0b10), at, top, 6 * q, 10 * q)
                box(c, Color(rgb: Horse.mix(light.tint, 0xffffff, 0.25 + 0.4 * beat)), at + q, top + q, 4 * q, 8 * q)
            }
        }
    }
}

/// Where a horse is, and what whoever's on him is up to. `nose` and `ground` are where the end of his nose is and what he's standing on, `rise` is how far they're up out of the saddle,
/// `beat` is a thumb that's just come down, and `aim` is which way they're holding their phone.
struct RaceSeat {
    let square: Double, nose: Double, ground: Double
    var rise = 0.0, beat = 0.0, aim = 0.0

    var left: Double { (nose - Double(RaceGallop.nose) * square).rounded() }
    var top: Double { (ground - Double(RaceGallop.ground) * square).rounded() }
}

/// The shapes light makes. Each of them's one small soft picture, and it's stretched.
@MainActor
enum RaceLight {
    /// It falls away the way light does.
    static let falls = soft(96, 96) { x, y in let d = hypot(x * 2 - 1, y * 2 - 1); return d >= 1 ? 0 : exp(-1.25 * pow(d * 2.1, 2)) - 0.004 }
    /// Somebody's phone, on the grass. It's round behind them, and it goes on ahead.
    static let pool = soft(192, 64) { x, y in
        let ahead = x > 0.32, d = ahead ? (x - 0.32) / 0.68 : (0.32 - x) / 0.32, off = (y * 2 - 1) / (ahead ? 1 - 0.45 * d : max(0.05, (1 - d * d).squareRoot()))
        return (ahead ? pow(1 - d, 1.3) : pow(1 - d * d, 0.8)) * max(0, exp(-2.7 * off * off) - 0.06)
    }
    /// And one of the lamps over the gate, on the wall behind them.
    static let cone = soft(96, 128) { x, y in
        let off = (x * 2 - 1) / (0.3 + 0.7 * y)
        return min(1, y / 0.03) * pow(1 - y, 0.85) * max(0, exp(-2.6 * off * off) - 0.06)
    }
    /// A ring of light in the grass, opening.
    static let rings: [(image: CGImage?, wide: Int, tall: Int)] = (5...27).map { across in
        let down = max(2, Int((Double(across) * 0.3).rounded())), wide = across * 2 + 1, tall = down * 2 + 1
        func inside(_ x: Double, _ y: Double, _ a: Double, _ b: Double) -> Bool { a > 0 && b > 0 && pow(x / a, 2) + pow(y / b, 2) <= 1 }
        return (soft(wide, tall) { x, y in
            let x = x * Double(wide) - Double(across) - 0.5, y = y * Double(tall) - Double(down) - 0.5
            guard inside(x, y, Double(across) + 0.4, Double(down) + 0.4) else { return 0 }
            return inside(x, y, Double(across) - 1.6, Double(down) - 0.6) ? 0.2 : 1
        }, wide, tall)
    }

    /// The same colour with more of it, which is what a light looks like when it lands on something dark. The phones do this too.
    nonisolated static func deep(_ tint: UInt32) -> UInt32 {
        let parts = [16, 8, 0].map { Double((tint >> $0) & 255) / 255 }, top = parts.max() ?? 1, low = parts.min() ?? 0
        guard top > low else { return tint }
        let much = (top - low) / top, more = min(1, much * 1.5 + 0.12) / much
        return parts.reduce(0) { sum, part in sum << 8 | UInt32((max(0, top - (top - part) * more) * 0.86 * 255).rounded()) }
    }

    private static func soft(_ wide: Int, _ tall: Int, _ much: (Double, Double) -> Double) -> CGImage? {
        var bytes = [UInt8](repeating: 0, count: wide * tall * 4)
        for y in 0..<tall { for x in 0..<wide {
            let value = UInt8((min(1, max(0, much((Double(x) + 0.5) / Double(wide), (Double(y) + 0.5) / Double(tall)))) * 255).rounded())
            for i in 0..<4 { bytes[(y * wide + x) * 4 + i] = value }
        } }
        return bytes.withUnsafeMutableBytes { CGContext(data: $0.baseAddress, width: wide, height: tall, bitsPerComponent: 8, bytesPerRow: wide * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)?.makeImage() }
    }
}
