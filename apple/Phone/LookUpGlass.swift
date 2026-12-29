import SwiftUI

extension LookUp {
    /// El Segundo Jam. A run of glass bars with a light behind them, the lowest nearest your thumb. Press them, or run along them.
    struct Glass: View {
        let usher: Usher
        let spot: Spot
        let still: Bool

        var body: some View {
            let bars = usher.bars, rungs = Self.rungs(bars.count, spot)
            ZStack(alignment: .topLeading) {
                TimelineView(.animation(minimumInterval: 1 / 60)) { _ in
                    let now = CACurrentMediaTime()
                    ZStack(alignment: .topLeading) {
                        ForEach(Array(rungs.enumerated()), id: \.offset) { i, box in
                            Bar(size: box.size, color: usher.me.colorHex, lit: max(usher.held.contains(i) ? 0.62 : 0, Self.fades(now - (usher.rung[i] ?? -99), 0.32))).equatable().position(x: box.midX, y: box.midY)
                        }
                        ForEach(usher.motes.filter { now - $0.when < 0.8 }) { mote in
                            if !rungs.isEmpty { Drift(box: rungs[min(rungs.count - 1, Int((mote.high * Double(rungs.count - 1)).rounded()))], color: mote.color, age: (now - mote.when) / 0.8, still: still) }
                        }
                    }
                }
                .allowsHitTesting(false)
                .accessibilityHidden(true)
                Hands(usher: usher, rungs: rungs, spot: spot)
                    .accessibilityElement()
                    .accessibilityLabel("The \(usher.instrument.name)")
                    .accessibilityHint("Low notes at the bottom, high ones at the top. Run a finger along them.")
                    .accessibilityDirectTouch(true, options: [.silentOnTouch, .requiresActivation])
                if !usher.hands { swap.transition(.opacity) }
            }
            .animation(.easeOut(duration: 0.3), value: usher.hands)
        }

        /// What you've got, and a quiet way to have something else.
        private var swap: some View {
            Button { usher.swap() } label: {
                HStack(spacing: 8) {
                    Text(usher.instrument.name).font(Look.medium(19)).lineLimit(1).minimumScaleFactor(0.6)
                    Image(systemName: "arrow.left.arrow.right").font(.system(size: 12, weight: .semibold)).opacity(0.6)
                }
                .foregroundStyle(Look.cream)
                .shadow(color: .black.opacity(0.6), radius: 5)
                .padding(.horizontal, 14)
                .frame(minHeight: 48)
                .contentShape(Rectangle())
            }
            .buttonStyle(Pressed())
            .dynamicTypeSize(...DynamicTypeSize.accessibility1)
            .accessibilityLabel("You’ve got the \(usher.instrument.name)")
            .accessibilityHint("Swaps it for something else")
            .position(x: spot.size.width / 2, y: spot.way.midY)
        }

        /// Where the bars are, lowest first. They get shorter as they get higher, like anything you'd hit with a stick.
        static func rungs(_ count: Int, _ spot: Spot) -> [CGRect] {
            let foot = spot.size.height - max(spot.bottom, 14) - 2, tall = foot - spot.way.maxY - 8, gap = count > 6 ? 9.0 : 13.0, high = (tall + gap) / Double(max(1, count)) - gap
            return (0..<count).map { i in
                let part = count > 1 ? Double(i) / Double(count - 1) : 0, wide = (spot.size.width - 24) * (1 - 0.34 * part)
                return CGRect(x: (spot.size.width - wide) / 2, y: foot - Double(i + 1) * (high + gap) + gap, width: wide, height: high)
            }
        }

        /// A bit at a time, and then none at all.
        static func fades(_ age: TimeInterval, _ lasts: TimeInterval) -> Double {
            let left = exp(-max(0, age) / lasts)
            return left < 0.01 ? 0 : left
        }
    }

    /// One bar, and how much light there is in it. There's a peg at either end.
    private struct Bar: View, Equatable {
        let size: CGSize
        let color: UInt32, lit: Double

        var body: some View {
            let glass = RoundedRectangle(cornerRadius: min(14, size.height / 3)), tint = Color(rgb: color), pale = Color(rgb: Horse.mix(color, 0xffffff, 0.2))
            // It goes through its own colour on the way to white, or it'd only look grey.
            let white = Color(rgb: Horse.mix(color, 0xffffff, 0.95 * lit)), half = Color(rgb: Horse.mix(color, 0xffffff, 0.4 * lit))
            ZStack {
                Ellipse().fill(EllipticalGradient(colors: [tint.opacity(0.8), tint.opacity(0.24), .clear], center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5)).padding(.horizontal, -60).padding(.vertical, -54).opacity(lit)
                glass.fill(LookUp.night.opacity(0.5))
                glass.fill(LinearGradient(colors: [pale.opacity(0.5), tint.opacity(0.3), Color(rgb: Horse.mix(color, 0, 0.3)).opacity(0.46)], startPoint: .top, endPoint: .bottom))
                glass.fill(LinearGradient(colors: [white, half, tint], startPoint: .top, endPoint: .bottom)).opacity(min(1, 1.5 * lit))
                Capsule().fill(.white).frame(width: size.width - 14, height: 2.5).offset(y: 4.2 - size.height / 2).opacity(0.34 + 0.5 * lit)
                glass.strokeBorder(pale, lineWidth: 1).opacity(0.5 + 0.5 * lit)
                HStack { peg; Spacer(); peg }.padding(.horizontal, 13.5)
            }
            .frame(width: size.width, height: size.height)
        }
        private var peg: some View { Circle().fill(LookUp.night.opacity(0.55)).frame(width: 7, height: 7) }
    }

    /// What somebody else has just played, at about the height they played it. It comes in at the edges.
    private struct Drift: View {
        let box: CGRect
        let color: UInt32
        let age: Double
        let still: Bool

        var body: some View {
            let long = 38.0 + (still ? 0 : 30 * age), tint = Color(rgb: color)
            HStack(spacing: 0) {
                LinearGradient(colors: [tint, .clear], startPoint: .leading, endPoint: .trailing).frame(width: long)
                Spacer(minLength: 0)
                LinearGradient(colors: [.clear, tint], startPoint: .leading, endPoint: .trailing).frame(width: long)
            }
            .frame(width: box.width, height: box.height)
            .clipShape(RoundedRectangle(cornerRadius: min(14, box.height / 3)))
            .shadow(color: tint, radius: 9)
            .opacity((1 - age) * (1 - age))
            .position(x: box.midX, y: box.midY)
        }
    }

    /// Which bar every finger's on.
    private struct Hands: View {
        let usher: Usher
        let rungs: [CGRect]
        let spot: Spot
        @State private var on: [Int: Int] = [:]

        var body: some View {
            Thumbs(spare: usher.hands ? [] : [CGRect(x: 0, y: 0, width: spot.size.width, height: spot.way.maxY)], land: land, move: move) { finger in
                if let bar = on.removeValue(forKey: finger), !on.values.contains(bar) { usher.letGo(bar) }
            }
        }

        private func land(_ finger: Int, _ point: CGPoint) {
            guard let bar = bar(at: point) else { return }
            on[finger] = bar
            usher.strike(bar)
        }
        private func move(_ finger: Int, _ point: CGPoint) {
            let bar = bar(at: point), was = on[finger]
            guard bar != was else { return }
            on[finger] = bar
            if let was, !on.values.contains(was) { usher.letGo(was) }
            if let bar { usher.strike(bar) }
        }
        /// You don't have to be tidy about it. Whichever one's nearest will do.
        private func bar(at point: CGPoint) -> Int? {
            rungs.indices.min { abs(rungs[$0].midY - point.y) < abs(rungs[$1].midY - point.y) }.flatMap { abs(rungs[$0].midY - point.y) < rungs[$0].height ? $0 : nil }
        }
    }
}
