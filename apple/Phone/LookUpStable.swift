#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import SwiftUI

extension LookUp {
    /// Six of them, looking over their doors. They're in the same order as they are on the television.
    struct Stable: View {
        let usher: Usher
        let stalls: [Part.Stall]
        /// They're already in the gate, so you'd better be quick.
        let count: Int?
        let spot: Spot
        let still: Bool
        private static let gap: CGFloat = 12

        var body: some View {
            let top = spot.way.maxY + 6, tall = spot.size.height - top - max(spot.bottom, 14) - 4, rows = max(1, (stalls.count + 1) / 2)
            let size = CGSize(width: ((spot.size.width - spot.margin * 1.4 - Self.gap) / 2).rounded(.down), height: ((tall - Self.gap * CGFloat(rows - 1)) / CGFloat(rows)).rounded(.down))
            ZStack(alignment: .topLeading) {
                Heading(text: count == nil ? "pick a horse." : "quick. they’re going.", spot: spot)
                VStack(spacing: Self.gap) {
                    ForEach(0..<rows, id: \.self) { row in
                        HStack(spacing: Self.gap) {
                            ForEach(stalls.dropFirst(row * 2).prefix(2)) { stall in
                                Button { usher.pick(stall.horse) } label: { Stall(stall: stall, size: size, spot: spot, still: still) }
                                    .buttonStyle(Pressed())
                                    .accessibilityLabel(RaceHorse.horse(stall.horse).name)
                                    .accessibilityValue(stall.others.isEmpty ? "" : stall.others.count == 1 ? "Somebody’s behind this one" : "\(stall.others.count) of them are behind this one")
                                    .accessibilityHint(RaceHorse.horse(stall.horse).bio)
                            }
                        }
                    }
                }
                .frame(width: spot.size.width)
                .offset(y: top)
            }
        }
    }

    private struct Stall: View {
        let stall: Part.Stall
        let size: CGSize
        let spot: Spot
        let still: Bool
        @State private var blink = false

        var body: some View {
            let door = (size.height * 0.36).rounded(), square = spot.whole(min(size.width / 28, (size.height - door - 26) / 16) * 32) / 32
            ZStack(alignment: .bottom) {
                LinearGradient(colors: [Color(rgb: 0x2a1d13), Color(rgb: 0x0d0a0b)], startPoint: .top, endPoint: .bottom)
                RadialGradient(colors: [Look.bulb.opacity(0.62), Color(rgb: 0xc98a3e).opacity(0.26), .clear], center: UnitPoint(x: 0.5, y: 0.08), startRadius: 0, endRadius: size.height * 0.72)
                if let face = Horse.face(stall.horse, eyes: blink ? .shut : .ahead) {
                    Image(decorative: face, scale: 1).resizable().interpolation(.none).frame(width: square * 32, height: square * 32)
                        // He's resting his chin on it.
                        .offset(x: -square * 2, y: -door + square * 10)
                }
                half(door)
            }
            .frame(width: size.width, height: size.height)
            .clipped()
            .overlay(alignment: .top) { Lamp(width: size.width * 0.34, lit: true).offset(y: -3) }
            .overlay { Rectangle().strokeBorder(Color(rgb: 0x6b4c30), lineWidth: 2) }
            .contentShape(Rectangle())
            .task {
                while !still, !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(.random(in: 1.8...6)))
                    blink = true
                    try? await Task.sleep(for: .milliseconds(130))
                    blink = false
                }
            }
        }

        /// The bottom half of the door, with his name on it and a light for everybody who's behind him.
        private func half(_ door: CGFloat) -> some View {
            ZStack {
                HStack(spacing: 1.5) { ForEach(0..<6, id: \.self) { i in Rectangle().fill(LinearGradient(colors: [Color(rgb: i % 2 == 0 ? 0x7a4e2c : 0x71472a), Color(rgb: 0x46291a)], startPoint: .top, endPoint: .bottom)) } }
                    .background(Color(rgb: 0x2a180f))
                Text(Remark.name(stall.horse)).font(Look.bold(17, .callout)).foregroundStyle(Look.ink).lineLimit(door > 74 ? 2 : 1).minimumScaleFactor(0.55).multilineTextAlignment(.center)
                    .dynamicTypeSize(...DynamicTypeSize.accessibility1)
                    .padding(.horizontal, 9).padding(.vertical, 4)
                    .background(Rectangle().fill(Color(rgb: 0xf6ead0)).shadow(color: .black.opacity(0.5), radius: 2, y: 2))
                    .padding(.horizontal, 10)
                    .offset(y: 3)
            }
            .frame(width: size.width, height: door)
            .overlay(alignment: .top) { Rectangle().fill(LinearGradient(colors: [Color(rgb: 0xb07a48), Color(rgb: 0x7a4e2c)], startPoint: .top, endPoint: .bottom)).frame(height: 9).shadow(color: .black.opacity(0.6), radius: 3, y: 2) }
            .overlay(alignment: .top) {
                Lights(colors: stall.others).offset(y: -1)
            }
        }
    }
}
#endif
