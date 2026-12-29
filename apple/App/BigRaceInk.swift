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

    /// `nose` and `ground` are where the end of his nose is and what he's standing on. `rise` is how far they're up out of the saddle, `beat` is a thumb that's just come down,
    /// `air` is what the light's doing to them, and `halo` is how much of their own light you can see round the phone.
    func mount(_ c: GraphicsContext, _ horse: Int, _ step: Int?, _ riders: [Int], _ lights: [RaceReel.Light], q: Double, nose: Double, ground: Double, rise: Double = 0, beat: Double = 0, air: Color? = nil, halo: Double = 0.5, shut: Bool = false) {
        let him = RaceGallop.horse(horse, step, shut: shut), x = (nose - Double(RaceGallop.nose) * q).rounded(), top = (ground - Double(RaceGallop.ground) * q).rounded(), wide = Double(RaceGallop.wide) * q, tall = Double(RaceGallop.tall) * q
        func layer(_ image: CGImage?, _ x: Double, _ y: Double, _ wide: Double, _ tall: Double) { draw(c, image, x, y, wide, tall); if let air { stamp(c, image, air, x, y, wide, tall) } }
        layer(him.behind, x, top, wide, tall)
        let apart = Self.apart(riders.count)
        for (i, day) in riders.enumerated().reversed() { layer(RaceGallop.rider(day, shut: shut), x - (2 + Double(i) * apart).rounded() * q, top + (5 - Double(him.up) - (i == 0 ? rise : 0)) * q, 32 * q, 32 * q) }
        phones(c, lights, riders.first.map(RaceGallop.sleeve) ?? 0, x, top - rise * q, q, beat, halo)
        layer(him.front, x, top, wide, tall)
    }
    /// How far back everybody else on him is sitting.
    static func apart(_ riders: Int) -> Double { riders > 2 ? 16 / Double(riders - 1) : 12 }

    /// Where somebody's holding theirs, in his squares. It's clear of whoever's in front, and past four of them the rest are over the top.
    static func held(_ i: Int, of many: Int) -> (x: Double, up: Double) { many < 2 ? (34, 0) : (30 + Double(i % 4) * (many < 3 ? 8 : 5) + (i < 4 ? 0 : 2), i < 4 ? 0 : 11) }

    /// They're holding it out in front of them, over his head, and it's the same colour as the one in their hand. Whoever's got the remote's holding that.
    private func phones(_ c: GraphicsContext, _ lights: [RaceReel.Light], _ sleeve: UInt32, _ x: Double, _ top: Double, _ q: Double, _ beat: Double, _ halo: Double) {
        for (i, light) in lights.prefix(8).enumerated().reversed() {
            let it = Self.held(i, of: min(8, lights.count)), at = x + it.x * q, top = top - it.up * q
            if halo > 0 { glow(c, Color(rgb: RaceLight.deep(light.tint)).opacity(min(1, halo * (1 + beat)) / (lights.count > 4 ? 1.6 : 1)), at + 3 * q, top + 5 * q, 34 * q, 34 * q) }
            var arm = Path()
            for step in 0..<11 { arm.addRect(CGRect(x: at - Double(11 - step) * q, y: top + Double(20 - step) * q, width: 3 * q, height: 2 * q)) }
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
