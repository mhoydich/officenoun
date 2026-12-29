import SwiftUI

/// Lamplight, painted once and hung like everything else. Adding light up as you go looks the same in a dark room, and an old television can't do much of it.
@MainActor
enum BigRoomLight {
    /// Down a wall from a lamp, across a floor, or all round a phone.
    enum Kind: Int { case wall, floor, phone }
    private struct Key: Hashable { let kind: Kind, color: UInt32 }
    private static var kept: [Key: CGImage] = [:]

    static func image(_ kind: Kind, _ color: UInt32) -> CGImage? {
        let key = Key(kind: kind, color: color)
        if let known = kept[key] { return known }
        if kept.count > 40 { kept = [:] }
        let (wide, tall) = [(320, 330), (280, 60), (68, 68)][kind.rawValue]
        var seed: UInt32 = 77, dots = [UInt32](repeating: 0, count: wide * tall)
        for y in 0..<tall {
            for x in 0..<wide {
                let across = (Double(x) + 0.5) / Double(wide) * 2 - 1, down = (Double(y) + 0.5) / Double(tall)
                let light: Double, hot: Double
                switch kind {
                case .wall:
                    // It's brightest just under the bulb, and it opens out as it comes down.
                    let from = down - 0.2, spread = 0.2 + 0.42 * max(0, from + 0.16), drop = from < 0 ? from * 6.5 : from * 1.75
                    light = 0.74 * exp(-across * across / (2 * spread * spread) - drop * drop)
                    hot = exp(-across * across * 26 - pow(from * 11, 2))
                case .floor:
                    let r = across * across + pow(down * 2 - 1, 2)
                    (light, hot) = (0.5 * exp(-3.6 * r), 0)
                case .phone:
                    let r = across * across + pow(down * 2 - 1, 2)
                    (light, hot) = (0.72 * exp(-4.6 * r), 0)
                }
                // It has to get to nothing before it gets to the edge.
                let edge = min(1, (1 - abs(across)) * 5) * min(1, min(down, 1 - down) * 10)
                seed = seed &* 1_664_525 &+ 1_013_904_223
                // Plaster. Without it, light falling off a dark wall shows up in rings on a good screen.
                let grain = (Double(seed >> 24) / 255 - 0.5) * (kind == .phone ? 0 : 0.016)
                let much = max(0, min(1, light * edge * (1 + grain * 3) + grain * min(1, light * 12) * edge))
                let paint = Horse.mix(color, 0xfff0c8, hot * 0.75), alpha = UInt32(much * 255 + Double(seed >> 16 & 255) / 255)
                let r = (paint >> 16 & 255) * alpha / 255, g = (paint >> 8 & 255) * alpha / 255, b = (paint & 255) * alpha / 255
                dots[y * wide + x] = min(255, alpha) << 24 | r << 16 | g << 8 | b
            }
        }
        let data = dots.withUnsafeBufferPointer { Data(buffer: $0) }
        kept[key] = CGDataProvider(data: data as CFData).flatMap {
            CGImage(width: wide, height: tall, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: wide * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                    bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue), provider: $0, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
        }
        return kept[key]
    }
}

/// Some light, wherever it falls.
struct BigRoomGlow: View, Equatable {
    let kind: BigRoomLight.Kind
    let color: UInt32
    let size: CGSize
    let lit: Bool

    var body: some View {
        if let image = BigRoomLight.image(kind, color) {
            Image(decorative: image, scale: 1).resizable().frame(width: size.width, height: size.height)
                .opacity(lit ? 1 : 0)
                .animation(.lamp(lit), value: lit)
                .allowsHitTesting(false)
        }
    }
}
