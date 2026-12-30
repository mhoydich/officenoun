import SwiftUI

/// One of the four. It's the plate on their phone, turned on its side: the same colour, the same letter, and lit from inside.
struct BigQuizPlate: View, Equatable {
    let i: Int
    let words: BigQuizWords
    let size: CGSize
    /// There's a picture up, so there's less room.
    var narrow = false
    /// How much light there is in it.
    let lit: Double
    /// It's the one it was.
    var right = false
    var down = false
    let halo: CGImage?

    static let letters = ["A", "B", "C", "D"], thick: CGFloat = 8
    /// Where the answer starts, and how much room there is for it.
    private static func start(_ narrow: Bool) -> CGFloat { narrow ? 98 : 132 }
    static func room(_ size: CGSize, narrow: Bool) -> CGSize { CGSize(width: size.width - start(narrow) - (narrow ? 22 : 30), height: size.height - 16) }

    nonisolated static func == (a: Self, b: Self) -> Bool { a.i == b.i && a.words == b.words && a.size == b.size && a.narrow == b.narrow && a.lit == b.lit && a.right == b.right && a.down == b.down }

    var body: some View {
        // The letters are lit until there's enough light behind them, and after that they're ink.
        let tint = Big.tints[i % Big.tints.count], color = Color(rgb: tint), shape = RoundedRectangle(cornerRadius: 24), some = min(1, lit / 0.3), ink = lit > 0.6
        ZStack {
            // It's thick glass, so there's an edge to it along the bottom.
            shape.fill(Color(rgb: Horse.mix(tint, 0x05040a, 0.88))).offset(y: Self.thick)
            shape.fill(Color(rgb: Horse.mix(tint, 0x000000, 0.5))).offset(y: Self.thick).opacity(lit)
            ZStack {
                shape.fill(LinearGradient(colors: [Color(rgb: Horse.mix(tint, 0x08070e, 0.82)), Color(rgb: Horse.mix(tint, 0x08070e, 0.9))], startPoint: .top, endPoint: .bottom))
                    .overlay { shape.strokeBorder(LinearGradient(colors: [color.opacity(0.4), color.opacity(0.1)], startPoint: .top, endPoint: .bottom), lineWidth: 2) }
                shape.fill(face(tint, 0.14))
                    .overlay { shape.strokeBorder(LinearGradient(colors: [.white.opacity(0.7), color.opacity(0.4), color.opacity(0)], startPoint: .top, endPoint: .bottom), lineWidth: 2.5) }
                    .opacity(lit)
                written(Color(rgb: Horse.mix(tint, 0xffffff, 0.35 * some))).opacity(ink ? 0 : 0.62 + 0.34 * some)
                written(Look.ink).opacity(ink ? min(1, lit + 0.06) : 0)
                // When it's the answer there's a good deal more light in it.
                ZStack {
                    shape.fill(face(tint, 0.72))
                    written(Look.ink)
                }
                .opacity(right ? 1 : 0)
            }
            .offset(y: down ? Self.thick - 2 : 0)
            .animation(.easeOut(duration: 0.06), value: down)
        }
        .frame(width: size.width, height: size.height)
        // What it throws on the wall round it.
        .background {
            if let halo { Image(decorative: halo, scale: 1).resizable().renderingMode(.template).foregroundStyle(color).frame(width: size.width * 1.36, height: size.height * 3.4).opacity(right ? 0.8 : 0.3 * lit) }
        }
        .animation(.lamp(lit > 0.5), value: lit)
        .animation(.lamp(right), value: right)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    /// The bulb's behind the middle of it.
    private func face(_ tint: UInt32, _ hot: Double) -> EllipticalGradient {
        let deep = Horse.mix(tint, 0x000000, 0.24), stops = (0...8).map { n -> Gradient.Stop in
            let far = Double(n) / 8, near = exp(-3.4 * far * far)
            return .init(color: Color(rgb: Horse.mix(Horse.mix(tint, deep, far * far), 0xffffff, hot * near)), location: far)
        }
        return EllipticalGradient(stops: stops, center: UnitPoint(x: 0.5, y: 0.42), startRadiusFraction: 0, endRadiusFraction: 0.66)
    }

    private func written(_ color: Color) -> some View {
        HStack(spacing: 0) {
            Text(Self.letters[i % 4]).font(Big.bold(narrow ? 78 : 92)).lineLimit(1).fixedSize().frame(width: Self.start(narrow))
            // One answer never fades into the next. It's changed in the dark, and if somebody's hammering the remote it's changed at once.
            BigQuizText(words: words, along: .leading, level: true).transaction(value: words) { $0.animation = nil }
            Spacer(minLength: 0)
        }
        .foregroundStyle(color)
        .frame(width: size.width, height: size.height)
    }
}

/// What somebody said, up by their head once everybody's allowed to know.
struct BigQuizSaid: View, Equatable {
    let i: Int
    /// They were right.
    let right: Bool

    var body: some View {
        let tint = Big.tints[i % 4]
        ZStack {
            RoundedRectangle(cornerRadius: 12).fill(Color(rgb: Horse.mix(tint, 0x000000, right ? 0.4 : 0.7))).offset(y: 4)
            RoundedRectangle(cornerRadius: 12).fill(Color(rgb: right ? Horse.mix(tint, 0xffffff, 0.34) : Horse.mix(tint, 0x000000, 0.36)))
            Text(BigQuizPlate.letters[i % 4]).font(Big.bold(46)).lineLimit(1).fixedSize().foregroundStyle(Look.ink)
        }
        .frame(width: 62, height: 58)
        .accessibilityHidden(true)
    }
}
