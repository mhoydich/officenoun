#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import SwiftUI

extension LookUp {
    /// Office Blitz. Four plates in the television's four colours, big enough to hit without looking down.
    struct Plates: View {
        let usher: Usher
        let plates: Part.Plates
        let spot: Spot
        private static let gap: CGFloat = 12

        private var yours: Int? { plates.yours(touched: usher.chosen?.plate) }

        var body: some View {
            let top = spot.way.maxY + 8, tall = spot.size.height - top - max(spot.bottom, 14) - 2
            let size = CGSize(width: ((spot.size.width - 28 - Self.gap) / 2).rounded(.down), height: ((tall - Self.gap) / 2).rounded(.down))
            ZStack(alignment: .topLeading) {
                if let right = plates.right { Heading(text: Remark.answer(yours: yours, right: right, round: plates.round), bright: usher.part.bright, spot: spot).transition(.opacity) }
                VStack(spacing: Self.gap) {
                    ForEach([0, 2], id: \.self) { row in
                        HStack(spacing: Self.gap) { ForEach([row, row + 1], id: \.self) { i in plate(i, size) } }
                    }
                }
                .frame(width: spot.size.width)
                .offset(y: top)
            }
            .animation(.easeInOut(duration: 0.3), value: plates)
            // If you can't see the television, this is the only other place the question is.
            .announced(usher.world?.quiz.question?.prompt ?? "")
        }

        @ViewBuilder private func plate(_ i: Int, _ size: CGSize) -> some View {
            if plates.answers.indices.contains(i) {
                Button { usher.choose(i) } label: { Plate(letter: ["A", "B", "C", "D"][i], answer: plates.answers[i], tint: LookUp.tints[i], lit: lit(i), size: size) }
                    .buttonStyle(Sinks())
                    .disabled(yours != nil || plates.right != nil)
                    .accessibilityLabel("\(["A", "B", "C", "D"][i]), \(plates.answers[i])")
                    .accessibilityAddTraits(i == yours ? .isSelected : [])
                    .accessibilityValue(i == plates.right ? "That was it" : "")
            } else { Color.clear.frame(width: size.width, height: size.height) }
        }

        /// They're all on until you've chosen, and then it's only yours. When everybody's allowed to know, it's only the right one.
        private func lit(_ i: Int) -> Double {
            if let right = plates.right { return i == right ? 1 : i == yours ? 0.3 : 0.06 }
            guard let yours else { return 0.8 }
            return i == yours ? 1 : 0.1
        }
    }

    private struct Plate: View {
        let letter: String, answer: String
        let tint: UInt32
        let lit: Double
        let size: CGSize

        var body: some View {
            let warm = Color(rgb: Horse.mix(tint, 0xffffff, lit > 0.9 ? 0.55 : 0.1)), color = Color(rgb: tint), dark = lit < 0.45
            ZStack {
                RoundedRectangle(cornerRadius: 20).fill(LookUp.night)
                RoundedRectangle(cornerRadius: 20).fill(RadialGradient(colors: [warm, color, Color(rgb: Horse.mix(tint, 0, 0.3))], center: UnitPoint(x: 0.5, y: 0.4), startRadius: 0, endRadius: size.height * 0.75)).opacity(0.1 + 0.9 * lit)
                RoundedRectangle(cornerRadius: 20).strokeBorder(LinearGradient(colors: [.white.opacity(0.5), color.opacity(0.35)], startPoint: .top, endPoint: .bottom), lineWidth: 1.5).opacity(0.35 + 0.65 * lit)
                VStack(spacing: 2) {
                    Text(letter).font(.custom("Jost-Bold", fixedSize: min(size.width, size.height) * 0.62)).lineLimit(1).minimumScaleFactor(0.4).frame(maxHeight: .infinity)
                    Text(answer).font(Look.medium(17, .callout)).lineLimit(4).minimumScaleFactor(0.55).multilineTextAlignment(.center).frame(maxWidth: .infinity, minHeight: 46, maxHeight: size.height * 0.4).fixedSize(horizontal: false, vertical: true)
                }
                .foregroundStyle(dark ? color.opacity(0.75) : Look.ink)
                .dynamicTypeSize(...DynamicTypeSize.accessibility1)
                .padding(14)
                .frame(width: size.width, height: size.height)
            }
            .frame(width: size.width, height: size.height)
            .background { RoundedRectangle(cornerRadius: 30).fill(color).blur(radius: 26).opacity(max(0, lit - 0.6) * 1.6) }
            .contentShape(Rectangle())
        }
    }

    /// Goes in a bit when you push it.
    private struct Sinks: ButtonStyle {
        func makeBody(configuration: Configuration) -> some View {
            configuration.label.scaleEffect(configuration.isPressed ? 0.965 : 1).brightness(configuration.isPressed ? 0.12 : 0).animation(.easeOut(duration: 0.08), value: configuration.isPressed)
        }
    }
}
#endif
