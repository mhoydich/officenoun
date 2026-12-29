import SwiftUI

extension BigLights {
    /// Everybody who's playing goes up on the roof to do it.
    @MainActor enum Roof {
        static let side: CGFloat = 32 * Plan.square
        /// Where the stairs come out.
        static let stairs: CGFloat = 1716

        /// The last one's far enough along that nothing they play gets in the way of the number.
        static func place(_ i: Int, of count: Int) -> CGFloat {
            let gap = gap(count), wide = gap * CGFloat(count - 1), middle = min(964, 1500 - wide / 2)
            return ((middle + CGFloat(i) * gap - wide / 2) / Plan.square).rounded() * Plan.square
        }
        private static func gap(_ count: Int) -> CGFloat { count > 1 ? min(250, 1150 / CGFloat(count - 1)) : 0 }
        /// How big what they play can be, so that everybody's has room to open.
        static func size(_ count: Int) -> Double { count > 1 ? min(118, Double(gap(count)) / 2) : 156 }
        /// Their phone's in their left hand.
        static func phone(_ x: CGFloat) -> CGFloat { x - side / 2 + 6 * Plan.square }
        /// How long it takes to walk there from the stairs.
        static func stroll(_ x: CGFloat) -> TimeInterval { (stairs - x) / 440 }

        private struct Key: Hashable { let day: Int, eyes: Horse.Eyes, light: UInt32? }
        private static var drawn: [Key: CGImage] = [:]

        /// Somebody at night, or somebody with a light on them.
        static func picture(_ day: Int, eyes: Horse.Eyes, light: UInt32? = nil) -> CGImage? {
            let key = Key(day: day, eyes: eyes, light: light)
            if let known = drawn[key] { return known }
            if drawn.count > 90 { drawn = [:] }
            guard let noun = Horse.noun(day, eyes: eyes), let cells = Squares(noun) else { return nil }
            var page = Tiles(32, 32)
            for row in 0..<32 {
                for column in 0..<32 {
                    guard let color = cells[row, column] else { continue }
                    let worn = (11...16).contains(row) && (10...22).contains(column)
                    page[column, row] = light.map { Horse.mix(color, $0, 0.1 + 0.1 * Double(row) / 31) } ?? Horse.mix(color, 0x0e0d1c, worn ? 0.34 : 0.58)
                }
            }
            drawn[key] = page.image()
            return drawn[key]
        }

        static let tank: CGImage? = {
            var page = Tiles(46, 50)
            let wood: UInt32 = 0x100d16, plank: UInt32 = 0x1a1520, hoop: UInt32 = 0x0a080e, rim: UInt32 = 0x3a2831
            for row in 0..<11 { page.fill(22 - row * 2, row, 2 + row * 4, 1, wood); page.fill(22 + row * 2, row, 2, 1, rim) }
            page.fill(22, 0, 2, 1, rim)
            for x in 3..<43 { page.fill(x, 11, 1, 24, x % 5 == 3 ? plank : wood) }
            for y in [14, 22, 30] { page.fill(3, y, 40, 1, hoop) }
            page.fill(42, 11, 1, 24, rim)
            page.fill(1, 35, 44, 2, wood)
            page.fill(1, 35, 44, 1, rim)
            for x in [4, 16, 28, 39] { page.fill(x, 37, 3, 13, wood); page.fill(x + 2, 37, 1, 13, rim) }
            for i in 0..<12 { for x in [7, 19, 30] { page.fill(x + i * 3 / 4, 37 + i, 1, 1, wood); page.fill(x + 8 - i * 3 / 4, 37 + i, 1, 1, wood) } }
            return page.image()
        }()

        static let lamp: CGImage? = Dots.soft(180, 180) { x, y in
            let far = 2 * ((x - 0.5) * (x - 0.5) + (y - 0.5) * (y - 0.5)).squareRoot()
            return (Dots.parts(0xffb35c), max(0, exp(-5 * far) - 0.0067) * 0.55 * (0.45 + 0.55 * min(1, max(0, (y - 0.36) / 0.2))))
        }

        /// The top of the stairs. They come out round the side, where the lamp is.
        static let hut: CGImage? = {
            var page = Tiles(48, 42)
            page.fill(30, 0, 1, 6, 0x15131e)
            page.fill(26, 1, 9, 1, 0x15131e)
            page.fill(2, 6, 46, 2, 0x35324a)
            page.fill(2, 8, 46, 2, 0x1d1b29)
            page.fill(4, 10, 41, 32, 0x13111b)
            for course in 0..<11 { for x in stride(from: course % 2 == 0 ? 4 : 0, to: 45, by: 8) { page.fill(max(4, x), 11 + course * 3, min(7, x + 7 - max(4, x), 45 - x), 2, course % 3 == 1 ? 0x1b1925 : 0x181621) } }
            page.fill(4, 10, 41, 1, 0x0b0a12)
            page.fill(44, 11, 1, 31, 0x3a2831)
            page.fill(1, 14, 4, 1, 0x6b5430)
            page.fill(0, 15, 3, 2, 0x8a6a34)
            page.fill(0, 17, 3, 1, 0xffd48a)
            return page.image()
        }()
    }

    /// Where everybody up there has got to, and whose name's over their head.
    @MainActor @Observable final class Roll {
        /// There's only ever one name at a time, and only when they've just got there.
        private(set) var up: UUID?
        /// They say where they are as they walk, so that what they play goes up from there and not from where they're going.
        @ObservationIgnored fileprivate var at: [UUID: CGFloat] = [:]
        @ObservationIgnored fileprivate var behind: [UUID: CGFloat] = [:]
        @ObservationIgnored private var here: Set<UUID> = []
        @ObservationIgnored private var next: [(who: UUID, when: TimeInterval)] = []
        @ObservationIgnored private var busy = false

        func x(_ who: UUID) -> CGFloat? { at[who].map { $0 + (behind[who] ?? 0) } }

        /// `quietly` is for whoever was already up there when somebody looked, and `still` is when they don't walk.
        func look(_ places: [UUID: CGFloat], quietly: Bool, still: Bool) {
            for who in here where places[who] == nil {
                (at[who], behind[who]) = (nil, nil)
                next.removeAll { $0.who == who }
                if up == who { up = nil }
            }
            if !quietly { for (who, x) in places where !here.contains(who) { next.append((who, CACurrentMediaTime() + (still ? 0 : Roof.stroll(x)))) } }
            here = Set(places.keys)
            guard !busy, !next.isEmpty else { return }
            busy = true
            Task {
                while let (who, when) = next.first {
                    try? await Task.sleep(for: .seconds(max(0.01, when - CACurrentMediaTime())))
                    guard next.first?.who == who else { continue }
                    next.removeFirst()
                    up = who
                    try? await Task.sleep(for: .seconds(next.isEmpty ? 2.8 : 1.6))
                }
                (up, busy) = (nil, false)
            }
        }
    }

    /// The top of the building: the tank, the stairs, and everybody who's come up them.
    struct Rooftop: View {
        let people: [PlayerIdentity]
        let me: UUID
        let notes: Notes, roll: Roll
        let still: Bool

        var body: some View {
            ZStack {
                if let tank = Roof.tank { Image(decorative: tank, scale: 1).interpolation(.none).position(x: 232, y: Plan.roof - 100) }
                ForEach(Array(people.enumerated()), id: \.element.id) { i, who in
                    let x = Roof.place(i, of: people.count)
                    Onlooker(day: who.nounDay, tint: who.id == me ? nil : who.colorHex, played: notes.played[who.id] ?? 0, jumped: notes.jumped[who.id] ?? 0, still: still).equatable()
                        .modifier(Walk(who: who.id, x: x, goal: x, roll: roll))
                        .animation(still ? nil : .linear(duration: 0.7), value: x)
                        .transition(still ? .opacity : .modifier(active: Stroll(who: who.id, by: Roof.stairs - x, roll: roll), identity: Stroll(who: who.id, by: 0, roll: roll)).animation(.linear(duration: Roof.stroll(x))))
                }
                if let lamp = Roof.lamp { Image(decorative: lamp, scale: 1).position(x: Roof.stairs - 86, y: Plan.roof - 96) }
                if let hut = Roof.hut { Image(decorative: hut, scale: 1).interpolation(.none).position(x: Roof.stairs + 4, y: Plan.roof - 84) }
                ForEach(Array(people.enumerated()), id: \.element.id) { i, who in
                    if roll.up == who.id {
                        Name(text: who.name.lowercased(), x: Roof.place(i, of: people.count)).transition(.opacity.animation(.easeInOut(duration: 0.25)))
                    }
                }
            }
            .frame(width: Big.size.width, height: Big.size.height)
            .animation(.linear(duration: 0.3), value: people.map(\.id))
            .allowsHitTesting(false)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("On the roof: \(people.map { $0.id == me ? "the remote" : $0.name }.formatted())")
        }
    }

    /// It goes over their head, or as near as it can and still all be on the television.
    private struct Name: View {
        let text: String
        let x: CGFloat
        @State private var wide: CGFloat = 0

        var body: some View {
            let half = wide / 2, low = Big.side + half, high = Big.size.width - Big.side - half
            Text(text).font(Big.bold(44)).foregroundStyle(Look.cream).lineLimit(1).fixedSize()
                .background { GeometryReader { space in Color.clear.onAppear { wide = space.size.width } } }
                .position(x: min(max(x, low), max(low, high)), y: Plan.roof - Roof.side - 24)
        }
    }

    /// From one place on the roof to another, a square at a time.
    struct Walk: ViewModifier, Animatable {
        let who: UUID
        var x: CGFloat
        let goal: CGFloat, roll: Roll
        nonisolated var animatableData: CGFloat { get { x } set { x = newValue } }

        func body(content: Content) -> some View {
            let _ = roll.at[who] = x
            let step = (x / Plan.square).rounded(), up = abs(x - goal) > 2 && Int(step) / 3 % 2 == 0
            content.position(x: step * Plan.square, y: Plan.roof - Roof.side / 2 + (up ? 0 : Plan.square))
        }
    }
    /// The same, from the stairs.
    struct Stroll: ViewModifier, Animatable {
        let who: UUID
        var by: CGFloat
        let roll: Roll
        nonisolated var animatableData: CGFloat { get { by } set { by = newValue } }

        func body(content: Content) -> some View {
            let _ = roll.behind[who] = by
            let step = (by / Plan.square).rounded()
            content.offset(x: step * Plan.square, y: abs(by) > 2 && Int(step) / 3 % 2 == 0 ? -Plan.square : 0)
        }
    }

    /// Somebody up there, with their phone. When they play something they look up to see where it went.
    struct Onlooker: View, Equatable {
        let day: Int
        /// Nothing means they've got the remote.
        let tint: UInt32?
        let played: TimeInterval, jumped: TimeInterval
        let still: Bool
        @State private var settled = 0.0
        @State private var blinking = false
        nonisolated static func == (a: Onlooker, b: Onlooker) -> Bool { a.day == b.day && a.tint == b.tint && a.played == b.played && a.jumped == b.jumped && a.still == b.still }

        var body: some View {
            let resting = settled == played
            TimelineView(.animation(minimumInterval: 1 / 60, paused: resting)) { _ in
                let now = CACurrentMediaTime()
                Canvas { page, _ in draw(resting ? 99 : now - played, resting ? 99 : now - jumped, on: page) }.frame(width: Roof.side + 80, height: Roof.side + 80)
            }
            .frame(width: Roof.side, height: Roof.side)
            .task(id: played) {
                try? await Task.sleep(for: .seconds(3.4))
                if !Task.isCancelled { settled = played }
            }
            .task(id: still) {
                while !still, !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(.random(in: 2.2...5.6)))
                    blinking = true
                    try? await Task.sleep(for: .milliseconds(120))
                    blinking = false
                }
            }
            .accessibilityHidden(true)
        }

        private func draw(_ age: TimeInterval, _ since: TimeInterval, on page: GraphicsContext) {
            let lit = exp(-max(0, age) / 0.7), up = still || since < 0 || since > 0.3 ? 0 : (2 * sin(since / 0.3 * .pi)).rounded()
            let eyes: Horse.Eyes = blinking ? .shut : age < 1.1 ? .up : tint == nil ? .ahead : .down
            var page = page
            page.translateBy(x: 40, y: 40 - up * Plan.square)
            let middle = CGPoint(x: Roof.side / 2, y: Roof.side / 2), hand = CGPoint(x: 6 * Plan.square, y: 26 * Plan.square)
            if let dark = Roof.picture(day, eyes: eyes) { Glass.put(dark, at: middle, on: page) }
            if lit > 0.01, let bright = Roof.picture(day, eyes: eyes, light: tint ?? 0xffd9a0) {
                page.opacity = lit
                Glass.put(bright, at: middle, on: page)
            }
            func square(_ wide: CGFloat, _ tall: CGFloat, _ color: UInt32, down: CGFloat = 0) {
                page.fill(Path(CGRect(x: hand.x - wide / 2 * Plan.square, y: hand.y + (down - tall / 2) * Plan.square, width: wide * Plan.square, height: tall * Plan.square)), with: .color(Color(rgb: color)))
            }
            if let tint {
                if let glow = Halo.glow(tint) { page.opacity = 0.55 + 0.45 * lit; Glass.put(glow, at: hand, on: page) }
                page.opacity = 1
                square(6, 10, 0x0b0b10)
                square(4, 8, Horse.mix(tint, 0xffffff, 0.2 + 0.6 * lit))
            } else {
                page.opacity = 1
                square(4, 11, 0x0b0b10)
                square(2, 2, 0xfff0d6, down: -3.5)
            }
        }
    }
}
