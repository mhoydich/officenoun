#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import SwiftUI

// Whatever it was, this is how it came out.

extension LookUp {
    /// Where you came, as big as it'll go, and what the owl's got to say about it.
    struct Verdict: View {
        let usher: Usher
        let place: Int?
        let says: [String]
        let ground: CGFloat
        let spot: Spot
        let still: Bool

        static func ground(_ spot: Spot) -> CGFloat { (spot.size.height * 0.615).rounded() }
        private static func top(_ spot: Spot) -> CGFloat { spot.way.maxY - 6 }
        private static func high(_ ground: CGFloat, _ spot: Spot) -> CGFloat { ((ground - top(spot)) * 0.27).rounded() }
        /// What's left for whoever's standing under it.
        static func room(_ ground: CGFloat, _ spot: Spot, word: Bool = true) -> CGFloat { ground - top(spot) - (word ? high(ground, spot) : 0) - 10 }

        var body: some View {
            let color = usher.part.bright ? Look.ink : Look.cream
            ZStack(alignment: .topLeading) {
                if let place {
                    Nameplate(text: Remark.place(place)).fill(color).frame(width: spot.size.width - 52, height: Self.high(ground, spot)).offset(x: 26, y: Self.top(spot))
                        .shadow(color: .black.opacity(usher.part.bright ? 0 : 0.45), radius: 8)
                        .accessibilityElement()
                        .accessibilityLabel(Remark.place(place))
                        .accessibilityAddTraits(.isHeader)
                }
                Says(lines: says, press: usher.part.button.map { ($0.says, usher.press) }, color: color, room: 1 - (ground + 14) / spot.size.height, spot: spot, still: still)
            }
        }
    }

    /// When there's no horse of yours in it, there's just you, or whoever won, and what the owl's got to say about it.
    struct Finish: View {
        let usher: Usher
        let spot: Spot
        let still: Bool

        var body: some View {
            let ground = Verdict.ground(spot), room = Verdict.room(ground, spot, word: place != nil)
            ZStack(alignment: .topLeading) {
                if place != 1 { Dusk(ground: ground, spot: spot) }
                if let winner { Mount(horse: winner, rider: nil, square: Mount.square(spot, room / 32), ground: ground, spot: spot, still: still) } else { you(ground, room) }
                Verdict(usher: usher, place: place, says: says, ground: ground, spot: spot, still: still)
            }
        }

        /// As big as there's room for under what it says. Some of us have ears.
        private func you(_ ground: CGFloat, _ room: CGFloat) -> some View {
            let side = spot.whole(min(spot.size.width - 60, room * 32 / CGFloat(33 - Horse.over(usher.badge.day))))
            return ZStack(alignment: .topLeading) {
                Shadow(square: side / 38, x: spot.size.width / 2, ground: ground)
                Figure(poses: Cast.visitor(on: usher.badge.day), side: side, walking: false, lit: true, asleep: false, still: still, hops: true).position(x: spot.size.width / 2, y: ground - side / 2)
            }
            .accessibilityHidden(true)
        }

        private var place: Int? { if case .podium(let place, _) = usher.part { place } else { nil } }
        private var winner: Int? { if case .rail(let winner, over: true) = usher.part { winner } else { nil } }
        private var says: [String] {
            switch usher.part {
            case .podium(let place, let many): [Remark.podium(place, of: many), usher.rival].compactMap(\.self)
            case .rail(let winner?, over: true): ["\(Remark.name(winner)) got there first.", "you can have a horse in the next one."]
            case .quiz: ["i’ve got eight questions.", "they’re not all about owls."]
            default: ["they’ve gone.", "you can have a horse in the next one."]
            }
        }
    }

    /// It's dark where he stands, unless you've won, and then it isn't dark anywhere.
    struct Dusk: View {
        let ground: CGFloat
        let spot: Spot
        var body: some View {
            LinearGradient(stops: [.init(color: .clear, location: 0), .init(color: LookUp.night.opacity(0.88), location: 0.24), .init(color: LookUp.night, location: 0.5)], startPoint: .top, endPoint: .bottom)
                .frame(height: spot.size.height - ground + 40).across(spot).offset(y: ground - 40)
        }
    }
}
#endif
