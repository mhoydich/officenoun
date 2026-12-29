import CoreText
import SwiftUI

/// Words set as big as they'll go in the room there is, in lines as even as they can be. A question's four words or forty, and either way it's the first thing you read.
struct BigQuizWords: Equatable, Sendable {
    let lines: [String]
    let size: CGFloat
    /// From one line to the next, for a letter one high.
    static let air: CGFloat = 1.1
    var tall: CGFloat { CGFloat(lines.count) * size * Self.air }

    private struct Key: Hashable { let text: String, wide: CGFloat, tall: CGFloat, most: CGFloat, bold: Bool, corner: CGFloat }
    @MainActor private static var known: [Key: BigQuizWords] = [:]

    /// If there's something in the `corner` over the first line, then that line stops short of it.
    @MainActor
    static func set(_ text: String, _ wide: CGFloat, _ tall: CGFloat, most: CGFloat, bold: Bool = true, corner: CGFloat = 0) -> BigQuizWords {
        let key = Key(text: text, wide: wide, tall: tall, most: most, bold: bold, corner: corner)
        if let known = known[key] { return known }
        if known.count > 60 { known = [:] }
        let made = best(text, wide, tall, most, bold, corner)
        known[key] = made
        return made
    }

    /// Said quietly, but something that's only its first letters keeps them. IT isn't it.
    static func quiet(_ text: String) -> String {
        text.replacing(" — ", with: ", ").split(separator: " ", omittingEmptySubsequences: false).map { word in
            let letters = word.filter(\.isLetter), big = letters.prefix(while: \.isUppercase)
            return big.count > 1 && (big.count == letters.count || letters.dropFirst(big.count) == "s") ? String(word).replacing("'", with: "’") : Big.quietly(String(word))
        }.joined(separator: " ")
    }

    /// How wide some words are, at a hundred to the letter.
    static func measure(_ text: String, bold: Bool = true) -> CGFloat {
        let font = CTFontCreateWithName((bold ? "Jost-Bold" : "Jost-Medium") as CFString, 100, nil)
        let line = CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: [kCTFontAttributeName as NSAttributedString.Key: font]))
        return CGFloat(CTLineGetTypographicBounds(line, nil, nil, nil))
    }

    /// A short number goes with whatever's in front of it, and so does the II in Apple II.
    private static func together(_ text: String) -> [String] {
        var words: [String] = []
        for word in text.split(separator: " ") {
            let bare = word.filter { $0.isLetter || $0.isNumber }, short = !bare.isEmpty && bare.count < 3 && bare.allSatisfy { $0.isUppercase || $0.isNumber }
            if short, let last = words.popLast() { words.append(last + " " + word) } else { words.append(String(word)) }
        }
        return words
    }

    private static func best(_ text: String, _ wide: CGFloat, _ tall: CGFloat, _ most: CGFloat, _ bold: Bool, _ corner: CGFloat) -> BigQuizWords {
        let words = together(text), space = measure(" ", bold: bold), widths = words.map { measure($0, bold: bold) }, first = wide / (wide - corner)
        guard !words.isEmpty else { return BigQuizWords(lines: [], size: most) }
        // How wide it is from the start to the end of each word, so any run of them is a sum.
        var ends: [CGFloat] = [0]
        for width in widths { ends.append(ends[ends.count - 1] + width + space) }
        func run(_ from: Int, _ to: Int) -> CGFloat { (ends[to] - ends[from] - space) * (from == 0 ? first : 1) }

        var found = BigQuizWords(lines: [text], size: min(most, wide / run(0, words.count) * 100, tall / air))
        for count in 1..<max(2, min(words.count, 8) + 1) where count > 1 {
            guard let cuts = even(words.count, count, run) else { continue }
            let widest = zip(cuts, cuts.dropFirst()).map { run($0, $1) }.max() ?? 1
            let size = min(most, wide / widest * 99, tall / (CGFloat(count) * air))
            // Another line has to be worth it.
            guard size > found.size * 1.04 else { continue }
            found = BigQuizWords(lines: zip(cuts, cuts.dropFirst()).map { words[$0..<$1].joined(separator: " ") }, size: size)
        }
        return BigQuizWords(lines: found.lines, size: found.size.rounded(.down))
    }

    /// Where to cut it so that the longest line's as short as it can be, and after that so they're all about the same.
    private static func even(_ words: Int, _ count: Int, _ run: (Int, Int) -> CGFloat) -> [Int]? {
        guard count <= words else { return nil }
        func solve(_ cost: (CGFloat) -> CGFloat?, _ join: (CGFloat, CGFloat) -> CGFloat) -> (CGFloat, [Int])? {
            var table = [[(CGFloat, Int)?]](repeating: [(CGFloat, Int)?](repeating: nil, count: words + 1), count: count + 1)
            table[0][0] = (0, 0)
            for line in 1...count {
                for to in line...words {
                    for from in (line - 1)..<to {
                        guard let before = table[line - 1][from], let own = cost(run(from, to)) else { continue }
                        let all = join(before.0, own)
                        if table[line][to].map({ all < $0.0 }) ?? true { table[line][to] = (all, from) }
                    }
                }
            }
            guard let last = table[count][words] else { return nil }
            var cuts = [words], at = words
            for line in stride(from: count, to: 0, by: -1) { at = table[line][at]?.1 ?? 0; cuts.append(at) }
            return (last.0, cuts.reversed())
        }
        guard let widest = solve({ $0 }, max)?.0 else { return nil }
        return solve({ $0 > widest + 0.01 ? nil : (widest - $0) * (widest - $0) }, +)?.1
    }
}

/// Them, drawn. Every line's where it was put, so nothing can wrap where it shouldn't.
struct BigQuizText: View {
    let words: BigQuizWords
    var bold = true
    var along = HorizontalAlignment.center
    /// It's next to a big letter, so it's in line with that.
    var level = false

    var body: some View {
        VStack(alignment: along, spacing: 0) {
            ForEach(Array(words.lines.enumerated()), id: \.offset) { _, line in
                Text(line).font(bold ? Big.bold(words.size) : Big.medium(words.size)).lineLimit(1).fixedSize().frame(height: words.size * BigQuizWords.air)
            }
        }
        // The lettering sits low in its lines, so on its own it'd look as if it had slipped.
        .offset(y: level ? 0 : words.size * -0.07)
        .accessibilityElement()
        .accessibilityLabel(words.lines.joined(separator: " "))
    }
}
