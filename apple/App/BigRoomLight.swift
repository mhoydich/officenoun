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
        let bulb = BigSoft.parts(0xfff0c8), tint = BigSoft.parts(color)
        var dice = ArcadeRandom(seed: 77)
        kept[key] = BigSoft.paint(wide, tall) { x, y in
            let across = x * 2 - 1, r = across * across + pow(y * 2 - 1, 2), light: Double, hot: Double
            switch kind {
            case .wall:
                // It's brightest just under the bulb, and it opens out as it comes down.
                let from = y - 0.2, spread = 0.2 + 0.42 * max(0, from + 0.16), drop = from < 0 ? from * 6.5 : from * 1.75
                light = 0.74 * exp(-across * across / (2 * spread * spread) - drop * drop)
                hot = exp(-across * across * 26 - pow(from * 11, 2))
            case .floor: (light, hot) = (0.5 * exp(-3.6 * r), 0)
            case .phone: (light, hot) = (0.72 * exp(-4.6 * r), 0)
            }
            // It has to get to nothing before it gets to the edge.
            let edge = min(1, (1 - abs(across)) * 5) * min(1, min(y, 1 - y) * 10)
            // It's plaster it's landing on.
            let grain = kind == .phone ? 0 : (dice.unit() - 0.5) * 0.016
            return (tint + (bulb - tint) * hot * 0.75, max(0, light * edge * (1 + grain * 3) + grain * min(1, light * 12) * edge))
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
