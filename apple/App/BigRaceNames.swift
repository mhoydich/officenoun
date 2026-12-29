import CoreText
import SwiftUI

/// Everybody's name, over their head or under their feet. When they're long they step out of each other's way, and nobody's is ever too small to read.
struct RaceNames: View {
    struct Sign: Identifiable {
        let id: Int
        /// The middle of it, and the edge that's nearest whoever it belongs to.
        let x: CGFloat, y: CGFloat
        let names: [String]
    }
    let signs: [Sign]
    var size: CGFloat = 42
    var color = Look.cream
    /// They go up out of the way, or down.
    var up = true
    /// How far across they can go.
    var within = Big.side...(Big.size.width - Big.side)
    /// Buttons.
    var not: [CGRect] = []

    private static let least: CGFloat = 36, most: CGFloat = 600, gap: CGFloat = 26

    private struct Placed: Identifiable { let id: Int, lines: [String], at: CGRect }

    private var placed: [Placed] {
        var some: [Placed] = []
        // Every other one goes down first, and then the ones in between find somewhere.
        for sign in stride(from: 0, to: signs.count, by: 2).map({ signs[$0] }) + stride(from: 1, to: signs.count, by: 2).map({ signs[$0] }) where !sign.names.isEmpty {
            let lines = sign.names.count > 2 ? [sign.names[0], "and \(sign.names.count - 1) more"] : sign.names, row = size * 1.12
            let wide = min(Self.most, lines.map { Self.wide($0, size) }.max() ?? 0) + 4, tall = row * CGFloat(lines.count)
            let x = max(within.lowerBound + wide / 2, min(within.upperBound - wide / 2, sign.x))
            var at = CGRect(x: x - wide / 2, y: up ? sign.y - tall : sign.y, width: wide, height: tall)
            func hits(_ other: CGRect) -> Bool { other.insetBy(dx: -Self.gap, dy: 1).intersects(at) }
            // It goes round a button, and over the top of another name, or under it.
            while true {
                if let button = not.first(where: hits) { at.origin.x = button.minX - Self.gap - wide } else if let other = some.map(\.at).first(where: hits) { at.origin.y = up ? other.minY - tall : other.maxY } else { break }
            }
            some.append(Placed(id: sign.id, lines: lines, at: at))
        }
        return some
    }

    var body: some View {
        ZStack {
            ForEach(placed) { sign in
                VStack(spacing: 0) {
                    ForEach(Array(sign.lines.enumerated()), id: \.offset) { _, line in
                        Text(line).font(Big.bold(size)).foregroundStyle(color).lineLimit(1).minimumScaleFactor(Self.least / size).frame(width: sign.at.width, height: size * 1.12)
                    }
                }
                .position(x: sign.at.midX, y: sign.at.midY)
                .transition(.opacity)
            }
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private static func wide(_ words: String, _ size: CGFloat) -> CGFloat {
        let font = CTFontCreateWithName("Jost-Bold" as CFString, size, nil), text = NSAttributedString(string: words, attributes: [NSAttributedString.Key(kCTFontAttributeName as String): font])
        return CTLineGetTypographicBounds(CTLineCreateWithAttributedString(text), nil, nil, nil)
    }
}
