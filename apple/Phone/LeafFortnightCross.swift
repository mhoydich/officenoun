import SwiftUI

/// One stroke of a pencil. The paper isn't smooth, so the lead only catches the high parts of it, and more of it catches when you press.
@MainActor
enum Graphite {
    /// How much bigger than the box the drawing is, because they go over the edge now and then.
    static let over = 1.3
    /// They come to a few megabytes, so if the phone wants the room it can have it, and they get drawn again.
    private static let drawn = NSCache<NSString, CGImage>()

    /// `number` is the box it's in, and the day, and `side` is how big the box is, in dots.
    static func image(_ stroke: [Fortnight.Cross.Dot], _ i: Int, number: Int, side: Int) -> CGImage? {
        let name = "\(number) \(i) \(side)" as NSString
        if let known = drawn.object(forKey: name) { return known }
        guard let made = draw(stroke, grain: UInt32(truncatingIfNeeded: number) &* 7919, side: side) else { return nil }
        drawn.setObject(made, forKey: name)
        return made
    }

    private static func draw(_ stroke: [Fortnight.Cross.Dot], grain: UInt32, side: Int) -> CGImage? {
        let box = Double(side), across = Int(box * over), edge = (Double(across) - box) / 2
        var lead = [Float](repeating: 0, count: across * across)
        // Round, blunt and a bit wider where it's pressed.
        for (from, to) in zip(stroke, stroke.dropFirst()) {
            let far = hypot(to.x - from.x, to.y - from.y) * box, steps = max(1, Int(far))
            for step in 0..<steps {
                let t = Double(step) / Double(steps), press = from.press + (to.press - from.press) * t
                let x = edge + (from.x + (to.x - from.x) * t) * box, y = edge + (from.y + (to.y - from.y) * t) * box, wide = box * (0.018 + 0.02 * press)
                for down in max(0, Int(y - wide - 1))...min(across - 1, max(0, Int(y + wide + 1))) {
                    for along in max(0, Int(x - wide - 1))...min(across - 1, max(0, Int(x + wide + 1))) {
                        let off = hypot(Double(along) + 0.5 - x, Double(down) + 0.5 - y) / wide
                        if off < 1.25 { lead[down * across + along] = max(lead[down * across + along], Float(press * min(1, (1.25 - off) * 2.4))) }
                    }
                }
            }
        }
        // The tooth of the paper, about a point across.
        var dice = Dice(grain)
        let tooth = max(2, side / 44), rough = across / tooth + 2, bumps = (0..<rough * rough).map { _ in Float(dice.between(0, 1000)) / 1000 }
        var bytes = [UInt8](repeating: 0, count: across * across * 4)
        for i in lead.indices where lead[i] > 0 {
            let x = Float(i % across) / Float(tooth), y = Float(i / across) / Float(tooth), a = Int(x), b = Int(y), u = x - Float(a), v = y - Float(b)
            let top = bumps[b * rough + a] * (1 - u) + bumps[b * rough + a + 1] * u, low = bumps[(b + 1) * rough + a] * (1 - u) + bumps[(b + 1) * rough + a + 1] * u
            let high = top * (1 - v) + low * v, dark = min(1, max(0, (lead[i] * 1.5 - high) * 2.2)) * 0.92
            // Lead, which is nearly navy.
            for (part, ink) in [Float(0x22), Float(0x27), Float(0x3d)].enumerated() { bytes[i * 4 + part] = UInt8(ink * dark) }
            bytes[i * 4 + 3] = UInt8(255 * dark)
        }
        guard let space = CGColorSpace(name: CGColorSpace.sRGB), let data = CGDataProvider(data: Data(bytes) as CFData) else { return nil }
        return CGImage(width: across, height: across, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: across * 4, space: space,
                       bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue), provider: data, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
    }
}

/// A cross, in its box. `drawn` is how much of each stroke there is so far.
struct Crossed: View {
    let cross: Fortnight.Cross
    let number: Int
    let side: CGFloat
    var drawn: [Double] = [1, 1]
    @Environment(\.displayScale) private var dots

    var body: some View {
        let big = side * Graphite.over
        ZStack {
            // One goes over the other, so it's darkest where they meet.
            ForEach(cross.strokes.indices, id: \.self) { i in
                if drawn[i] > 0, let image = Graphite.image(cross.strokes[i], i, number: number, side: Int(side * dots)) {
                    Image(decorative: image, scale: dots).resizable().frame(width: big, height: big)
                        .mask { if drawn[i] == 1 { Color.black } else { so(far: drawn[i], along: cross.strokes[i], edge: (big - side) / 2) } }
                }
            }
        }
        .frame(width: side, height: side)
    }

    private func so(far: Double, along stroke: [Fortnight.Cross.Dot], edge: CGFloat) -> some View {
        Path { path in
            path.addLines(stroke.prefix(max(2, Int((Double(stroke.count) * far).rounded(.up)))).map { CGPoint(x: edge + $0.x * side, y: edge + $0.y * side) })
        }
        .stroke(.black, style: StrokeStyle(lineWidth: side * 0.16, lineCap: .round))
    }
}
