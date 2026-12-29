import CoreText
import SwiftUI

/// Words as big as they'll go, on one line or two. They're read from across a room, so they're measured by their ink:
/// a cow hasn't got any tall letters, and a bagpipe hangs down.
struct Nameplate: Shape {
    let text: String

    func path(in rect: CGRect) -> Path {
        let words = text.split(separator: " ")
        var ways = [[text]]
        for cut in words.indices.dropFirst() { ways.append([words[..<cut].joined(separator: " "), words[cut...].joined(separator: " ")]) }
        var best = Path(), size = 0.0
        for way in ways {
            let set = Self.set(way), ink = set.boundingBoxOfPath
            guard ink.width > 0, ink.height > 0 else { continue }
            let scale = min(rect.width / ink.width, rect.height / ink.height)
            // Two lines have to be worth it.
            guard scale > size * (way.count > 1 ? 1.06 : 1) else { continue }
            size = scale
            best = Path(set).applying(CGAffineTransform(translationX: rect.midX, y: rect.midY).scaledBy(x: scale, y: -scale).translatedBy(x: -ink.midX, y: -ink.midY))
        }
        return best
    }

    /// Lines of ink, one under the other with a little air between, at a hundred to the letter.
    private static func set(_ lines: [String]) -> CGPath {
        let page = CGMutablePath(), font = CTFontCreateWithName("Jost-Bold" as CFString, 100, nil)
        var foot = 0.0
        for line in lines {
            let ink = drawn(line, font), box = ink.boundingBoxOfPath
            guard !box.isNull else { continue }
            page.addPath(ink, transform: CGAffineTransform(translationX: -box.midX, y: foot - box.maxY))
            foot -= box.height + 13
        }
        return page
    }

    private static func drawn(_ line: String, _ font: CTFont) -> CGPath {
        let ink = CGMutablePath(), words = NSAttributedString(string: line, attributes: [kCTFontAttributeName as NSAttributedString.Key: font])
        for run in CTLineGetGlyphRuns(CTLineCreateWithAttributedString(words)) as? [CTRun] ?? [] {
            let count = CTRunGetGlyphCount(run)
            var letters = [CGGlyph](repeating: 0, count: count), places = [CGPoint](repeating: .zero, count: count)
            CTRunGetGlyphs(run, CFRange(), &letters)
            CTRunGetPositions(run, CFRange(), &places)
            for (letter, place) in zip(letters, places) {
                if let shape = CTFontCreatePathForGlyph(font, letter, nil) { ink.addPath(shape, transform: CGAffineTransform(translationX: place.x, y: place.y)) }
            }
        }
        return ink
    }
}
