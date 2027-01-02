#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import SwiftUI

/// The phone's half of the games on the television. The television's for your eyes. This is for your hands, and for the light.
struct LookUp: View {
    private let invitation: Invitation?
    private let onDone: () -> Void
    @State private var usher: Usher
    @State private var billing = false
    @Environment(\.scenePhase) private var scene
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.accessibilityVoiceOverEnabled) private var spoken
    @Environment(\.displayScale) private var dots

    /// The television's colours for four answers and six bells, in its own order.
    static let tints: [UInt32] = [0xff704e, 0xffc446, 0x81ddc7, 0xb8b8ef, 0xff9fb0, 0x9de07c]
    static let night = Color(rgb: 0x05060c)

    /// The same colour with more of it. It's what a light looks like on a dark wall.
    static func deep(_ tint: UInt32) -> UInt32 {
        let parts = [16, 8, 0].map { Double((tint >> $0) & 255) / 255 }, top = parts.max() ?? 1, low = parts.min() ?? 0
        guard top > low else { return tint }
        let much = (top - low) / top, more = min(1, much * 1.5 + 0.12) / much
        return parts.reduce(0) { sum, part in sum << 8 | UInt32((max(0, top - (top - part) * more) * 0.86 * 255).rounded()) }
    }

    init(invitation: Invitation? = nil, onDone: @escaping () -> Void) {
        (self.invitation, self.onDone) = (invitation, onDone)
        _usher = State(initialValue: Usher())
    }

    var body: some View {
        GeometryReader { space in
            let spot = Spot(space, dots: max(1, dots))
            ZStack(alignment: .topLeading) {
                Glow(usher: usher).across(spot)
                ZStack(alignment: .topLeading) {
                    switch usher.page {
                    case .ask, .looking, .pick, .back, .stopped, .trouble: Foyer(usher: usher, page: usher.page, spot: spot, still: still).transition(.page)
                    case .number: Keys(usher: usher, spot: spot, still: still).transition(.page)
                    case .you, .up: Mirror(usher: usher, up: usher.page == .up, spot: spot, still: still).transition(.page)
                    case .seat: Seat(usher: usher, spot: spot, still: still).transition(.page)
                    }
                    Sets(usher: usher, spot: spot, still: still)
                }
                // Without the first of these, the second would bring back everything in there that's been hidden.
                .accessibilityElement(children: .contain)
                .accessibilityHidden(billing)
                if billing, seated { Bill(usher: usher, spot: spot) { billing = false }.transition(.opacity) }
                ways(spot)
            }
            .laid(spot)
            .clipped()
            .ignoresSafeArea()
            .animation(.easeInOut(duration: 0.4), value: usher.page)
            .animation(.easeOut(duration: 0.25), value: billing)
        }
        .background(Self.night)
        .statusBarHidden()
        // The bar at the foot has to stay. Without it, the first time you run a finger up the glass you're out of the app.
        .defersSystemGestures(on: .all)
        .preferredColorScheme(.dark)
        .accessibilityAction(.escape, onDone)
        .onChange(of: still, initial: true) { usher.shine.calm = still }
        .onChange(of: invitation, initial: true) { if let invitation { usher.invited(invitation) } }
        // Not until there's something else behind it.
        .onChange(of: usher.game) { Task { try? await Task.sleep(for: .seconds(0.2)); billing = false } }
        .task(id: scene) { if scene == .active { await usher.open() } else { usher.hold(gone: scene == .background) } }
        .onDisappear { usher.close() }
    }

    // MARK: The way out, and the way to another game. Neither of them's there while your hands are busy

    private var seated: Bool { usher.page == .seat }
    private var clear: Bool { !(usher.hands || usher.page == .up) || spoken }

    private func ways(_ spot: Spot) -> some View {
        ZStack(alignment: .topLeading) {
            if clear {
                if !billing { way("xmark", "Back to the museum", act: onDone).offset(x: spot.way.minX, y: spot.way.minY) }
                if seated {
                    way(billing ? "xmark" : "square.grid.2x2.fill", billing ? "Close" : "Another game") { billing.toggle() }
                        .offset(x: spot.size.width - spot.way.maxX, y: spot.way.minY)
                }
            }
        }
        .animation(.easeOut(duration: 0.3), value: clear)
        .animation(.easeOut(duration: 0.3), value: seated)
    }

    private func way(_ sign: String, _ name: String, act: @escaping () -> Void) -> some View {
        Button(action: act) { Image(systemName: sign).frame(width: 48, height: 48).contentShape(Rectangle()) }
            .buttonStyle(Pressed())
            .font(.system(size: sign == "xmark" ? 18 : 15, weight: .semibold))
            .foregroundStyle((seated && usher.part.bright ? Look.ink : Look.cream).opacity(0.6))
            .shadow(color: .black.opacity(seated && usher.part.bright ? 0 : 0.5), radius: 4)
            .accessibilityLabel(name)
            .transition(.opacity)
    }
}

extension LookUp {
    /// The lamp in your hand, and it's the whole phone. It's the colour the television gave you.
    struct Glow: View {
        let usher: Usher

        var body: some View {
            GeometryReader { space in
                TimelineView(.animation(minimumInterval: 1 / 60)) { _ in
                    // To the nearest step anybody could see, so a light that's settled isn't painted again.
                    let lit = usher.lit(at: CACurrentMediaTime()).stepped
                    ZStack {
                        LookUp.night
                        Color(rgb: Horse.mix(lit.color ?? usher.me.colorHex, 0xfffaf0, 0.7 * lit.hot * lit.hot)).opacity(pow(lit.much, 2.4))
                        RadialGradient(stops: Self.fall(lit.color ?? usher.me.colorHex, lit), center: UnitPoint(x: 0.5, y: 0.4), startRadius: 0, endRadius: space.size.height * (0.5 + 0.42 * lit.much))
                        if let plaster = Look.plaster {
                            Image(decorative: plaster, scale: 3).resizable(resizingMode: .tile).blendMode(.overlay).opacity(0.12)
                        }
                    }
                }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }

        /// White where the bulb is, then your colour, and then a deeper one where it falls off into the dark.
        private static func fall(_ tint: UInt32, _ lit: Shine.Lit) -> [Gradient.Stop] {
            let deep = LookUp.deep(tint), hot = min(1, 0.12 + 0.88 * lit.hot), much = min(1, 1.55 * lit.much)
            return (0...12).map { i in
                let far = Double(i) / 12, d = far * 2.1, color = far < 0.35 ? Horse.mix(Horse.mix(tint, 0xfffaf0, hot), tint, far / 0.35) : Horse.mix(tint, deep, min(1, (far - 0.35) / 0.4))
                return .init(color: Color(rgb: color).opacity(much * exp(-0.8 * d * d) * (i == 12 ? 0 : 1)), location: far)
            }
        }
    }

    /// Every finger at once, the moment it lands. It goes from one side of the glass to the other, and says where on the page they are.
    struct Thumbs: UIViewRepresentable {
        let spot: Spot
        /// There are holes in it where the ways out are.
        var spare: [CGRect] = []
        /// Which finger, where, and when it really came down, which isn't when the phone got round to it.
        let land: (Int, CGPoint, TimeInterval) -> Void
        var move: (Int, CGPoint) -> Void = { _, _ in }
        var lift: (Int) -> Void = { _ in }

        func makeUIView(context: Context) -> Pad { Pad() }
        func updateUIView(_ pad: Pad, context: Context) { (pad.start, pad.spare, pad.land, pad.move, pad.lift) = (-spot.glass.minX, spare, land, move, lift) }
    }

    final class Pad: UIView {
        /// Where the page starts.
        var start: CGFloat = 0
        var spare: [CGRect] = []
        var land: (Int, CGPoint, TimeInterval) -> Void = { _, _, _ in }, move: (Int, CGPoint) -> Void = { _, _ in }, lift: (Int) -> Void = { _ in }
        private var fingers: [UITouch: Int] = [:], count = 0

        override init(frame: CGRect) {
            super.init(frame: frame)
            isMultipleTouchEnabled = true
            backgroundColor = .clear
        }
        @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }

        /// Whatever this is hung inside doesn't get to join in.
        override func gestureRecognizerShouldBegin(_ gesture: UIGestureRecognizer) -> Bool { false }
        /// Three fingers is a chord. It isn't somebody who wants to undo something.
        override var editingInteractionConfiguration: UIEditingInteractionConfiguration { .none }
        private func page(_ point: CGPoint) -> CGPoint { CGPoint(x: point.x - start, y: point.y) }
        override func point(inside point: CGPoint, with event: UIEvent?) -> Bool { bounds.contains(point) && !spare.contains { $0.contains(page(point)) } }

        override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
            for touch in touches {
                count += 1
                fingers[touch] = count
                land(count, page(touch.location(in: self)), touch.timestamp)
            }
        }
        override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) { for touch in touches { if let finger = fingers[touch] { move(finger, page(touch.location(in: self))) } } }
        override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) { gone(touches) }
        override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) { gone(touches) }
        private func gone(_ touches: Set<UITouch>) { for touch in touches { if let finger = fingers.removeValue(forKey: touch) { lift(finger) } } }
    }

    /// What's on. Whoever changes it changes it for everybody, so it takes two touches.
    struct Bill: View {
        let usher: Usher
        let spot: Spot
        let done: () -> Void
        @State private var chosen: ArcadeGameID?

        private static let games: [(game: ArcadeGameID, name: String, how: String)] = [
            (.derby, "sunset downs", "six horses. drum for yours."),
            (.jam, "el segundo jam", "everybody plays something."),
            (.bells, "desk bell choir", "ring it back, one at a time."),
            (.quiz, "office blitz", "four plates. one’s right.")
        ]

        var body: some View {
            ScrollView {
                VStack(alignment: .leading, spacing: 26) {
                    ForEach(Self.games, id: \.game) { game, name, how in
                        Button { choose(game) } label: {
                            VStack(alignment: .leading, spacing: 0) {
                                Text(name).font(Look.bold(31, .title)).foregroundStyle(game == usher.game ? Color(rgb: usher.me.colorHex) : Look.cream).minimumScaleFactor(0.5).lineLimit(1)
                                Text(how).font(Look.medium(17)).foregroundStyle(Look.cream.opacity(0.66))
                            }
                            .frame(maxWidth: .infinity, minHeight: 60, alignment: .leading)
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(Pressed())
                        .accessibilityAddTraits(game == usher.game ? .isSelected : [])
                    }
                    Button { usher.change(); done() } label: {
                        (Text("you’re \(usher.badge.name.lowercased()). ").foregroundStyle(Look.cream.opacity(0.66)) + Text("be somebody else").foregroundStyle(Look.cream).underline())
                            .font(Look.medium(17)).multilineTextAlignment(.leading).frame(minHeight: 48).contentShape(Rectangle())
                    }
                    .buttonStyle(Pressed())
                    .padding(.top, 10)
                }
                .padding(.horizontal, spot.margin)
                .padding(.top, spot.way.maxY + 30)
                .padding(.bottom, spot.bottom + 30)
            }
            .scrollBounceBehavior(.basedOnSize)
            .dynamicTypeSize(...DynamicTypeSize.accessibility2)
            .frame(width: spot.size.width, height: spot.size.height)
            .background { LookUp.night.across(spot) }
            // It stays up until the television's changed over, or until it's plain that it isn't going to.
            .task(id: chosen) {
                guard chosen != nil else { return }
                try? await Task.sleep(for: .seconds(1.5))
                if !Task.isCancelled { done() }
            }
        }

        private func choose(_ game: ArcadeGameID) {
            usher.put(on: game)
            if game == usher.game { done() } else { chosen = game }
        }
    }
}
#endif
