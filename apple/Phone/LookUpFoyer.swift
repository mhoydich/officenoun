#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import SwiftUI

extension LookUp {
    /// Where you wait while he finds your television. It's dark, he's got a torch, and there's only light from whatever's on up there.
    struct Foyer: View {
        let usher: Usher
        /// Which page it is, said from outside, so he doesn't start on something else when you're already on your way.
        let page: Usher.Page
        let spot: Spot
        let still: Bool
        @State private var torch = Torch()
        @ScaledMetric(relativeTo: .body) private var type: CGFloat = 1

        private var on: Bool { ![.ask, .stopped].contains(page) && !isRefused }
        private var isRefused: Bool { if case .trouble = page { true } else { false } }

        var body: some View {
            ZStack(alignment: .topLeading) {
                TimelineView(.animation(minimumInterval: 1 / 60, paused: still && !on)) { _ in
                    let now = CACurrentMediaTime(), places = Sets.places(usher.sets.count, spot, type)
                    let _ = torch.point(at: places, on: on, spot, now, still: still)
                    ZStack(alignment: .topLeading) {
                        Wash(time: still ? 0 : now, spot: spot, much: page == .stopped || isRefused ? 0.25 : on ? 0.45 : 1)
                        Beam(at: torch.at, much: torch.much, from: tip, size: spot.size)
                    }
                }
                .accessibilityHidden(true)
                Says(lines: says, press: press.map { ($0, usher.press) }, torch: on, lit: on || isRefused, room: usher.sets.isEmpty ? 0.68 : 0.5, spot: spot, still: still)
            }
        }

        /// The end of his torch.
        private var tip: CGPoint { Says.torch(spot) }

        /// What he's got to say about it. The second one's quieter.
        private var says: [String] {
            switch page {
            case .looking where !usher.rooms.isEmpty: ["there it is."]
            case .looking: usher.late ? ["i can’t see one yet.", "open office noun on an apple tv or a mac on your wi-fi. go to play. open a room."] : ["i’m looking."]
            case .pick where usher.rooms.count == 1: ["there’s only this one now.", "is it yours?"]
            case .pick: [usher.rooms.count == 2 ? "there are two of them." : "there are a few of them.", "which one are you looking at?"]
            case .back: [usher.late ? "it was here a minute ago." : "where were we?"]
            case .stopped: ["the television’s stopped.", "somebody might have the remote."]
            case .trouble(.notAllowed): ["i’m not allowed to look.", "it’s in settings, under local network."]
            case .trouble(.full): ["the room’s full.", "eight’s as many as it holds, and the television’s one of them."]
            case .trouble(.missing): ["i can’t find that room.", "it gets a new number every time it’s opened."]
            case .trouble: ["i’ve lost the television.", "it’s probably only the wi-fi."]
            default: ["there’s a game on the television.", "shall i look for it?"]
            }
        }
        private var press: String? {
            switch page {
            case .ask: "look for it"
            case .stopped: "carry on"
            case .trouble(.notAllowed): "open settings"
            case .trouble(.full): "try again"
            case .trouble: "look again"
            default: nil
            }
        }
    }

    /// Where the torch is pointing. It wanders until there's something to point at.
    @MainActor final class Torch {
        private(set) var at = CGPoint.zero, much = 0.0
        private var clock: TimeInterval?, since = 0.0

        func point(at places: [CGPoint], on: Bool, _ spot: Spot, _ now: TimeInterval, still: Bool) {
            let gone = min(0.1, max(0, now - (clock ?? now))), wide = spot.size.width, tall = spot.size.height
            if much == 0 { since = now }
            let t = still ? 0 : now - since
            // With a few of them he goes from one to the next.
            let to = places.isEmpty ? CGPoint(x: wide * (0.5 + 0.36 * sin(t * 1.05)), y: tall * (0.27 + 0.11 * sin(t * 1.7 + 0.6))) : places[Int(t / 1.7) % places.count]
            at = clock == nil || much == 0 || still ? to : CGPoint(x: at.x + (to.x - at.x) * (1 - exp(-gone * 5)), y: at.y + (to.y - at.y) * (1 - exp(-gone * 5)))
            much += ((on ? 1 : 0) - much) * (1 - exp(-gone * 14))
            if !on, much < 0.01 { much = 0 }
            clock = now
        }
    }

    /// The light off a television that's just out of sight. It's up.
    private struct Wash: View {
        let time: TimeInterval
        let spot: Spot
        let much: Double

        var body: some View {
            // Whatever's on, it changes its mind every few seconds.
            let turn = time / 2.6, now = Int(turn.rounded(.down)), part = turn - Double(now), ease = min(1, part * 3)
            let from = LookUp.tints[((now % 4) + 4) % 4], to = LookUp.tints[(((now + 1) % 4) + 4) % 4], tint = Color(rgb: Horse.mix(from, to, ease))
            let flicker = 0.8 + 0.1 * sin(time * 2.3) + 0.06 * sin(time * 5.1 + 1)
            EllipticalGradient(stops: [.init(color: tint.opacity(0.62), location: 0), .init(color: tint.opacity(0.26), location: 0.42), .init(color: tint.opacity(0.07), location: 0.75), .init(color: .clear, location: 1)], center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5)
                .frame(width: spot.size.width * 1.9, height: spot.size.height * 0.92)
                .position(x: spot.size.width / 2 - spot.glass.minX, y: -spot.size.height * 0.05)
                .opacity(much * flicker)
                .frame(width: spot.glass.width, height: spot.size.height)
                .overlay { if let plaster = Look.plaster { Image(decorative: plaster, scale: 3).resizable(resizingMode: .tile).blendMode(.overlay).opacity(0.12) } }
                .offset(x: spot.glass.minX)
        }
    }

    /// What comes out of the end of it, and where it lands. A torch has a bright middle and a hard edge.
    private struct Beam: View {
        let at: CGPoint, much: Double
        let from: CGPoint
        let size: CGSize
        private static let wide: CGFloat = 104, soft: CGFloat = 40

        var body: some View {
            ZStack(alignment: .topLeading) {
                cone.fill(LinearGradient(colors: [Look.bulb.opacity(0.3), Look.bulb.opacity(0.03)], startPoint: unit(from), endPoint: unit(at))).blur(radius: 7)
                pool(Self.wide + Self.soft, [.init(color: Color(rgb: 0xa88f63).opacity(0.95), location: 0), .init(color: Color(rgb: 0x7d6a4c).opacity(0.85), location: 0.46), .init(color: Color(rgb: 0x67573f).opacity(0.72), location: 0.66),
                                             .init(color: Color(rgb: 0x54472f).opacity(0.22), location: 0.75), .init(color: .clear, location: 1)])
                    // There's old paint where it lands.
                    .overlay { if let plaster = Look.plaster { Image(decorative: plaster, scale: 3).resizable(resizingMode: .tile).blendMode(.overlay).opacity(0.5).clipShape(Circle().inset(by: Self.soft)) } }
                    .position(at)
                pool(26, [.init(color: Look.bulb.opacity(0.9), location: 0), .init(color: .clear, location: 1)]).position(from)
            }
            .opacity(much)
        }

        private var cone: Path {
            let way = CGPoint(x: at.x - from.x, y: at.y - from.y), far = max(1, hypot(way.x, way.y)), side = CGPoint(x: -way.y / far, y: way.x / far)
            func edge(_ point: CGPoint, _ out: CGFloat) -> CGPoint { CGPoint(x: point.x + side.x * out, y: point.y + side.y * out) }
            return Path { $0.addLines([edge(from, 7), edge(at, Self.wide), edge(at, -Self.wide), edge(from, -7)]) }
        }
        private func unit(_ point: CGPoint) -> UnitPoint { UnitPoint(x: point.x / max(1, size.width), y: point.y / max(1, size.height)) }
        private func pool(_ far: CGFloat, _ stops: [Gradient.Stop]) -> some View {
            Circle().fill(RadialGradient(stops: stops, center: .center, startRadius: 0, endRadius: far)).frame(width: far * 2, height: far * 2)
        }
    }

    /// The owl in his corner, what he's got to say, and the one thing there is to press about it.
    struct Says: View {
        let lines: [String]
        var press: (name: String, act: () -> Void)?
        var torch = false, lit = true
        var color = Look.cream
        /// How much of the page he can have.
        var room = 0.5
        let spot: Spot
        let still: Bool

        private static func side(_ spot: Spot) -> CGFloat { spot.whole(spot.size.height > 780 ? 128 : 96) }
        /// Where the light comes out.
        static func torch(_ spot: Spot) -> CGPoint {
            let square = side(spot) / 32
            return CGPoint(x: spot.margin - 14 + square * 26.5, y: spot.size.height - square * 13.6)
        }

        var body: some View {
            ViewThatFits(in: .vertical) {
                VStack(alignment: .leading, spacing: 8) {
                    words
                    HStack(alignment: .bottom, spacing: 0) {
                        ZStack {
                            Figure(poses: Cast.owl, side: Self.side(spot), walking: false, lit: lit, asleep: false, still: still, hops: true)
                            if torch || lit, let drawn = Self.drawn { Image(decorative: drawn, scale: 1).resizable().interpolation(.none).frame(width: Self.side(spot), height: Self.side(spot)).colorMultiply(torch ? .white : Color(rgb: 0x8a88a0)) }
                        }
                        .offset(x: -14)
                        .accessibilityHidden(true)
                        Spacer(minLength: 0)
                        button
                    }
                }
                // If the words want all the room, he waits outside.
                VStack(alignment: .leading, spacing: 10) {
                    words
                    button.frame(maxWidth: .infinity, alignment: .trailing)
                }
                .padding(.bottom, press == nil ? max(16, spot.bottom) : 0)
            }
            .dynamicTypeSize(...DynamicTypeSize.accessibility1)
            .frame(width: spot.size.width - spot.margin * 2, height: spot.size.height * room, alignment: .bottomLeading)
            .frame(height: spot.size.height, alignment: .bottom)
            .offset(x: spot.margin)
            .animation(.easeInOut(duration: 0.3), value: lines)
            .announced(lines.joined(separator: " "))
        }

        private var words: some View {
            ForEach(Array(lines.enumerated()), id: \.element) { i, line in
                Spoken(text: line, size: i == 0 ? 25 : 19, still: still, color: color).opacity(i == 0 ? 1 : 0.72)
                    .transition(.asymmetric(insertion: .opacity.animation(.easeOut(duration: 0.2).delay(Double(i) * 0.7)), removal: .opacity.animation(.easeOut(duration: 0.14))))
            }
            .allowsHitTesting(false)
        }

        @ViewBuilder private var button: some View {
            if let press {
                Button(action: press.act) { Capsuled(text: press.name) }
                    .buttonStyle(Pressed())
                    .padding(.bottom, max(spot.bottom, 16) + 15)
                    .transition(.opacity)
            }
        }

        /// It goes over him, in the wing that isn't holding the clipboard.
        private static let drawn: CGImage? = Sheet(Array(repeating: "", count: 18) + [
            "........................LLLLL...",
            "........................BBBBB...",
            "........................BBBBB...",
            ".........................bbb....",
            ".........................kkk....",
            "......................aa.kkk....",
            "......................aaaakk....",
            ".......................aaaak....",
            ".........................kkk....",
            ".........................kkk....",
            ".........................bbb...."
        ] + Array(repeating: "", count: 3), ["L": 0xffecb4, "B": 0xd4b06e, "b": 0x8a6a34, "k": 0x2c2937, "a": 0xdb8323]).image()
    }

    /// The one kind of button there is.
    struct Capsuled: View {
        let text: String
        var body: some View {
            Text(text).font(Look.bold(20, .body)).foregroundStyle(Look.ink).lineLimit(1).minimumScaleFactor(0.6).padding(.horizontal, 26).frame(minHeight: 54).background(Look.cream, in: Capsule())
        }
    }
}
#endif
