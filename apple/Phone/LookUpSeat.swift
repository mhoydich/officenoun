#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import SwiftUI

extension LookUp {
    /// You're in. Whatever the television's doing, this is your part of it.
    struct Seat: View {
        let usher: Usher
        let spot: Spot
        let still: Bool

        /// Which kind of page it is. It only fades when that changes.
        private var kind: Int {
            switch usher.part {
            case .stable: 0
            case .paddock: usher.choosing ? 0 : 1
            case .gate, .race, .home: 1
            case .rail, .podium: 2
            case .glass: 3
            case .bells: 4
            case .quiz: 5
            case .plates: 6
            case .nothing: 7
            }
        }
        /// The one you're on, until he's home and you've had another look at the rest of them.
        private var ridden: Int? {
            switch usher.part {
            case .paddock(let stall): usher.choosing ? nil : stall.horse
            case .gate(let horse, _), .race(let horse), .home(let horse, _, _): horse
            default: nil
            }
        }

        var body: some View {
            ZStack(alignment: .topLeading) {
                if let ridden { Ride(usher: usher, horse: ridden, spot: spot, still: still).transition(.page) } else { rest.transition(.page) }
            }
            .frame(width: spot.size.width, height: spot.size.height, alignment: .topLeading)
            .animation(.easeInOut(duration: 0.28), value: kind)
        }

        @ViewBuilder private var rest: some View {
            switch usher.part {
            case .stable(let stalls, let count): Stable(usher: usher, stalls: stalls, count: count, spot: spot, still: still).transition(.page)
            case .paddock: Stable(usher: usher, stalls: usher.stalls, count: nil, spot: spot, still: still).transition(.page)
            case .rail, .podium: Finish(usher: usher, spot: spot, still: still).transition(.page)
            case .glass: Glass(usher: usher, spot: spot, still: still).transition(.page)
            case .bells(let yours, let how): Bells(usher: usher, yours: yours, how: how, spot: spot, still: still).transition(.page)
            case .quiz: Finish(usher: usher, spot: spot, still: still).transition(.page)
            case .plates(let plates): Plates(usher: usher, plates: plates, spot: spot).transition(.page)
            case .gate, .race, .home, .nothing: EmptyView()
            }
        }
    }

    /// Reads it out when it changes, once everything's stopped moving about.
    struct Announced: ViewModifier {
        let words: String
        @Environment(\.accessibilityVoiceOverEnabled) private var spoken
        @State private var said = ""

        func body(content: Content) -> some View {
            content.task(id: words) {
                guard spoken else { return }
                try? await Task.sleep(for: .seconds(0.7))
                guard !Task.isCancelled else { return }
                // If he's only thought of something else, that's all he needs to say.
                AccessibilityNotification.Announcement(words.hasPrefix(said) ? String(words.dropFirst(said.count)) : words).post()
                said = words
            }
        }
    }

    /// A line across the top, between the two ways out.
    struct Heading: View {
        let text: String
        var bright = false
        let spot: Spot
        var body: some View {
            Text(text).font(Look.medium(19)).foregroundStyle(bright ? Look.ink : Look.cream).lineLimit(2).minimumScaleFactor(0.55).multilineTextAlignment(.center)
                .dynamicTypeSize(...DynamicTypeSize.accessibility1)
                .shadow(color: .black.opacity(bright ? 0 : 0.6), radius: 5)
                .frame(width: spot.size.width - spot.way.maxX * 2 - 8, height: spot.way.height)
                .position(x: spot.size.width / 2, y: spot.way.midY)
                .contentTransition(.opacity)
                .animation(.easeInOut(duration: 0.25), value: text)
        }
    }
}

extension View {
    func announced(_ words: String) -> some View { modifier(LookUp.Announced(words: words)) }
}

extension AnyTransition {
    /// One goes before the next one comes, so you never see one through the other.
    static var page: AnyTransition { .asymmetric(insertion: .opacity.animation(.easeOut(duration: 0.28).delay(0.13)), removal: .opacity.animation(.easeOut(duration: 0.15))) }
}
#endif
