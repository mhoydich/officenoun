import SwiftUI
import PingCore

/// The poster: cream paper, a teal line screen in the middle and pink halftone rings going out from it.
/// Two inks, a little out of register, the way a cheap print comes back. Drawn on a sheet 1080 wide and 1350 tall,
/// with the same numbers as public/ping/draw.js.
enum Poster {
    static let wide: CGFloat = 1080
    static let tall: CGFloat = 1350
    static let midX: CGFloat = 540
    static let midY: CGFloat = 640
    static let core: CGFloat = 150
    static let far: CGFloat = 510
    static let pitch: CGFloat = 15
    static let tilt: CGFloat = 0.26
    private static let bands: [(CGFloat, CGFloat, CGFloat)] = [(214, 268, 1), (330, 384, 0.8), (446, 500, 0.6)]

    /// Halftone dots on a tilted grid, kept where `inside` says, each `dot` across.
    static func screen(inside: (CGFloat) -> Bool, dot: CGFloat, dx: CGFloat, dy: CGFloat) -> Path {
        var path = Path()
        guard dot > 0.2 else { return path }
        let c = CGFloat(cos(Double(tilt))), s = CGFloat(sin(Double(tilt)))
        let n = Int(((far + 80) / pitch).rounded(.up))
        for i in -n...n {
            for j in -n...n {
                let gx = CGFloat(i) * pitch, gy = CGFloat(j) * pitch
                let x = gx * c - gy * s, y = gx * s + gy * c
                guard inside((x * x + y * y).squareRoot()) else { continue }
                path.addEllipse(in: CGRect(x: midX + x + dx - dot, y: midY + y + dy - dot, width: dot * 2, height: dot * 2))
            }
        }
        return path
    }

    /// The three pink rings, printed a little off from the middle.
    static let rings: Path = {
        var all = Path()
        for (a, b, k) in bands {
            all.addPath(screen(inside: { $0 >= a && $0 <= b }, dot: pitch * 0.44 * k, dx: -5, dy: 4))
        }
        return all
    }()

    /// The ring that travels out when it's pressed. `pulse` runs from 0 to 1.
    static func travelling(_ pulse: CGFloat) -> Path {
        let at = core + 30 + pulse * (far - core)
        return screen(inside: { abs($0 - at) < 30 }, dot: pitch * 0.5 * (1 - pulse), dx: 4, dy: -3)
    }

    /// The lines of the middle, before they're cut to a circle.
    static let lines: Path = {
        var path = Path()
        var y = -core - 10
        while y <= core + 10 {
            path.move(to: CGPoint(x: -core - 10, y: y))
            path.addLine(to: CGPoint(x: core + 10, y: y))
            y += 11
        }
        return path.applying(CGAffineTransform(translationX: midX, y: midY).rotated(by: -0.6))
    }()

    static let disc = Path(ellipseIn: CGRect(x: midX - core, y: midY - core, width: core * 2, height: core * 2))
    static let halo = Path(ellipseIn: CGRect(x: midX + 7 - core - 2, y: midY - 5 - core - 2, width: (core + 2) * 2, height: (core + 2) * 2))

    // MARK: Letters drawn as one bent line each, on a box one wide and two tall

    private static func at(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: x, y: y) }

    private static let glyphs: [Character: [[CGPoint]]] = {
        let a = at(0, 0), b = at(1, 0), c = at(0, 1), d = at(1, 1), e = at(0, 2), f = at(1, 2), t = at(0.5, 0)
        var all: [Character: [[CGPoint]]] = [:]
        all["P"] = [[e, a, b, d, c]]
        all["I"] = [[a, e]]
        all["N"] = [[e, a, f, b]]
        all["G"] = [[b, a, e, f, d, at(0.5, 1)]]
        all["0"] = [[t, b, f, e, a, t]]
        all["1"] = [[a, at(0.45, 0), at(0.45, 2)]]
        all["2"] = [[a, b, d, c, e, f]]
        all["3"] = [[a, b, f, e], [at(0.3, 1), d]]
        all["4"] = [[a, c, d], [b, f]]
        all["5"] = [[b, a, c, d, f, e]]
        all["6"] = [[b, a, e, f, d, c]]
        all["7"] = [[a, b, f]]
        all["8"] = [[t, b, f, e, a, t], [c, d]]
        all["9"] = [[d, c, a, b, f, e]]
        return all
    }()

    /// How wide each one is, as a share of the box. An I is only its own line.
    private static func span(_ letter: Character, _ height: CGFloat) -> CGFloat {
        height * 0.5 * (letter == "I" ? 0 : letter == "1" ? 0.45 : 1)
    }

    static func width(of text: String, height: CGFloat) -> CGFloat {
        var total: CGFloat = 0
        for letter in text { total += span(letter, height) + height * 0.3 }
        return total - height * 0.3
    }

    /// The lines of a word, to be stroked `height * 0.13` thick.
    static func word(_ text: String, x: CGFloat, y: CGFloat, height: CGFloat) -> Path {
        let box = height * 0.5, gap = height * 0.3, bend = height * 0.1
        var path = Path()
        var left = x
        for letter in text {
            for line in glyphs[letter] ?? [] {
                let points = line.map { CGPoint(x: left + $0.x * box, y: y + $0.y * height * 0.5) }
                guard points.count >= 2 else { continue }
                path.move(to: points[0])
                if points.count > 2 {
                    for i in 1..<(points.count - 1) {
                        path.addArc(tangent1End: points[i], tangent2End: points[i + 1], radius: bend)
                    }
                }
                path.addLine(to: points[points.count - 1])
            }
            left += span(letter, height) + gap
        }
        return path
    }

    static func pen(_ height: CGFloat) -> StrokeStyle {
        StrokeStyle(lineWidth: height * 0.13, lineCap: .butt, lineJoin: .round)
    }

    /// The four register marks in the corners.
    static let marks: Path = {
        var path = Path()
        let corners: [CGPoint] = [at(46, 46), at(wide - 46, 46), at(46, tall - 46), at(wide - 46, tall - 46)]
        for corner in corners {
            path.addEllipse(in: CGRect(x: corner.x - 11, y: corner.y - 11, width: 22, height: 22))
            path.move(to: CGPoint(x: corner.x - 20, y: corner.y))
            path.addLine(to: CGPoint(x: corner.x + 20, y: corner.y))
            path.move(to: CGPoint(x: corner.x, y: corner.y - 20))
            path.addLine(to: CGPoint(x: corner.x, y: corner.y + 20))
        }
        return path
    }()
}

/// A small repeatable shuffle, so the paper has the same grain every time.
private struct Dice {
    var state: UInt32
    mutating func roll() -> CGFloat {
        state = state &* 1_664_525 &+ 1_013_904_223
        return CGFloat(Double(state) / 4_294_967_296.0)
    }
}

/// Everything that doesn't move, drawn once.
struct PosterPaper: View {
    var body: some View {
        Canvas { context, size in
            let scale = size.width / Poster.wide
            context.scaleBy(x: scale, y: scale)

            var dice = Dice(state: 2027)
            let speck = Color(red: 60 / 255.0, green: 40 / 255.0, blue: 10 / 255.0).opacity(0.05), fleck = Color.white.opacity(0.22)
            for _ in 0..<1600 {
                let dark = dice.roll() < 0.5
                let x = dice.roll() * Poster.wide, y = dice.roll() * Poster.tall
                let w = 1 + dice.roll() * 2.4, h = 1 + dice.roll() * 1.4
                context.fill(Path(CGRect(x: x, y: y, width: w, height: h)), with: .color(dark ? speck : fleck))
            }

            context.blendMode = .multiply
            context.fill(Poster.rings, with: .color(Ink.pink))
            context.blendMode = .normal

            context.stroke(Poster.marks, with: .color(Ink.black), lineWidth: 2)
            context.stroke(Poster.word("PING", x: 96, y: 84, height: 92), with: .color(Ink.black), style: Poster.pen(92))
            context.fill(Path(CGRect(x: 96, y: 1204, width: Poster.wide - 192, height: 2)), with: .color(Ink.black))
            context.fill(Path(CGRect(x: 96, y: 1218, width: 190, height: 12)), with: .color(Ink.cyan))
            let chips = [Ink.pink, Ink.teal, Ink.cyan, Ink.black]
            for (i, ink) in chips.enumerated() {
                context.fill(Path(CGRect(x: Poster.wide - 96 - 26 - CGFloat(i) * 34, y: 1218, width: 26, height: 26)), with: .color(ink))
            }
        }
        .accessibilityHidden(true)
    }
}

private func inks(_ named: [Character: String]) -> [Character: Color] {
    named.mapValues { hex in
        let n = Int(hex.dropFirst(), radix: 16) ?? 0
        return Color(red: Double((n >> 16) & 255) / 255, green: Double((n >> 8) & 255) / 255, blue: Double(n & 255) / 255)
    }
}

/// The Noun at the desk is printed pale until a ping goes out. Then it's in black, with its noggles in the rings' pink.
private let pale = inks(DeskNoun.pale)
private let inked = inks(DeskNoun.inked)

/// The whole Noun, one square for each letter, at the foot of the sheet. Squares that touch along a row go down as one.
/// It's pixel art, so every edge goes on a whole pixel of the screen instead of being smoothed.
/// `unit` is how many points one unit of the sheet is, and `pixels` is how many pixels there are to a point.
private func nounAtDesk(_ context: GraphicsContext, rows: [String], colours: [Character: Color], alpha: Double, unit: CGFloat, pixels: CGFloat) {
    func across(_ cell: Int) -> CGFloat { (CGFloat(DeskNoun.x + cell * DeskNoun.cell) * unit * pixels).rounded() / pixels }
    func down(_ cell: Int) -> CGFloat { (CGFloat(DeskNoun.y + cell * DeskNoun.cell) * unit * pixels).rounded() / pixels }
    for (r, row) in rows.enumerated() {
        let letters = Array(row)
        var c = 0
        while c < letters.count {
            var end = c + 1
            while end < letters.count && letters[end] == letters[c] { end += 1 }
            if let colour = colours[letters[c]] {
                let square = CGRect(x: across(c), y: down(r), width: across(end) - across(c), height: down(r + 1) - down(r))
                context.fill(Path(square), with: .color(colour.opacity(alpha)))
            }
            c = end
        }
    }
}

/// What changes: the travelling ring, the middle, today's count, and the Noun at the desk, which is inked as far as `wet` says, from 0 to 1.
struct PosterInk: View {
    var pulse: Double
    var lit: Bool
    var count: Int
    var noun: [String]?
    var wet: Double = 0
    @Environment(\.displayScale) private var pixels

    var body: some View {
        Canvas { context, size in
            let flat = context
            let scale = size.width / Poster.wide
            context.scaleBy(x: scale, y: scale)
            context.blendMode = .multiply

            if pulse >= 0 && pulse < 1 {
                context.fill(Poster.travelling(CGFloat(pulse)), with: .color(Ink.pink))
            }

            var middle = context
            middle.clip(to: Poster.disc)
            if lit { middle.fill(Poster.disc, with: .color(Ink.pink)) }
            let heavy = pulse >= 0 && pulse < 0.35
            middle.stroke(Poster.lines, with: .color(Ink.teal), lineWidth: heavy ? 7.5 : 5)
            context.stroke(Poster.halo, with: .color(Ink.cyan), lineWidth: 3)

            context.blendMode = .normal
            if count > 0 {
                let digits = String(min(count, 999))
                let width = Poster.width(of: digits, height: 58)
                context.stroke(Poster.word(digits, x: Poster.wide - 96 - width, y: 101, height: 58), with: .color(Ink.pink), style: Poster.pen(58))
            }

            if let rows = noun {
                let ink = min(1, max(0, wet))
                if ink < 1 { nounAtDesk(flat, rows: rows, colours: pale, alpha: 1, unit: scale, pixels: pixels) }
                if ink > 0 { nounAtDesk(flat, rows: rows, colours: inked, alpha: ink, unit: scale, pixels: pixels) }
            }
        }
        .accessibilityHidden(true)
    }
}

/// The middle by itself, for the lamp.
struct LampDisc: View {
    var lit: Bool

    var body: some View {
        Canvas { context, size in
            let scale = size.width / (Poster.core * 2 + 40)
            context.scaleBy(x: scale, y: scale)
            context.translateBy(x: -(Poster.midX - Poster.core - 20), y: -(Poster.midY - Poster.core - 20))
            context.blendMode = .multiply
            var middle = context
            middle.clip(to: Poster.disc)
            if lit { middle.fill(Poster.disc, with: .color(Ink.pink)) }
            middle.stroke(Poster.lines, with: .color(Ink.teal), lineWidth: lit ? 7.5 : 5)
            context.stroke(Poster.halo, with: .color(Ink.cyan), lineWidth: 3)
        }
        .aspectRatio(1, contentMode: .fit)
        .accessibilityHidden(true)
    }
}
