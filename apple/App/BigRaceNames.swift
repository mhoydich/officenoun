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

    private struct Line: Identifiable { let id: Int, words: String, at: CGRect }

    private var placed: [Line] {
        var some: [Line] = []
        // Every other one goes down first, and then the ones in between find somewhere.
        for sign in stride(from: 0, to: signs.count, by: 2).map({ signs[$0] }) + stride(from: 1, to: signs.count, by: 2).map({ signs[$0] }) where !sign.names.isEmpty {
            let words = sign.names.count > 3 ? sign.names.prefix(2) + ["and \(sign.names.count - 2) more"] : sign.names, row = size * 1.12
            let wides = words.map { min(Self.most, Self.wide($0, size)) + 4 }, half = wides.max()! / 2
            var x = max(within.lowerBound + half, min(within.upperBound - half, sign.x)), y = up ? sign.y - row * CGFloat(words.count) : sign.y
            func at(_ i: Int) -> CGRect { CGRect(x: x - wides[i] / 2, y: y + row * CGFloat(i), width: wides[i], height: row) }
            func hits(_ other: CGRect) -> Int? { words.indices.first { other.insetBy(dx: -Self.gap, dy: 1).intersects(at($0)) } }
            // It goes round a button, and over the top of another name, or under it.
            while true {
                if let button = not.first(where: { hits($0) != nil }) {
                    x = (button.minX - Self.gap - half).rounded(.down) - 1
                } else if let other = some.first(where: { hits($0.at) != nil })?.at, let mine = hits(other) {
                    y = up ? other.minY - row * CGFloat(mine + 1) : other.maxY - row * CGFloat(mine)
                } else { break }
            }
            some += words.indices.map { Line(id: sign.id * 8 + $0, words: words[$0], at: at($0)) }
        }
        return some
    }

    var body: some View {
        ZStack {
            ForEach(placed) { line in
                Text(line.words).font(Big.bold(size)).foregroundStyle(color).lineLimit(1).minimumScaleFactor(Self.least / size)
                    // The rows are closer than the font would like, and it'd make itself smaller to fit.
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(width: line.at.width, height: line.at.height).position(x: line.at.midX, y: line.at.midY)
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
