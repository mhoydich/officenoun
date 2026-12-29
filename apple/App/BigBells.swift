import SwiftUI

/// Desk Bell Choir. Six brass bells on the reception desk, whoever's got them standing behind, and the owl at the front with a pencil.
struct BigBells: View {
    let evening: Evening
    @State private var night = BigBellsNight()
    @State private var things: BigBellsThings?
    @State private var baton = BigBellsBaton()
    /// Whoever's got the next bell. Everybody knows who, and nobody says which.
    @State private var thinking: Set<UUID> = []
    /// How far into looking at their shoes they are, and who can't help looking up.
    @State private var shoes = 0
    /// Nobody's rung anything for a while.
    @State private var quiet = false
    /// Which bell the remote's on. It's always on something, so with phones in the room there's only a light on it once somebody's moved it.
    @State private var aimed: Int?
    @State private var last: Int?
    @State private var pushed: Int?
    @State private var used: Date?
    /// It's taking a while to paint, so they can have the room without the brass.
    @State private var waited = false
    @Environment(\.displayScale) private var dots

    private var choir: BellChoirSnapshot { evening.world.bells }

    var body: some View {
        let choir = choir, plan = BigBellsPlan(evening.playing(night.remote), evening), phase = night.phase
        let lights = lights(plan), room = room
        ZStack {
            BigBellsWall(light: things?.desk.wall, lit: room).equatable()
            BigBellsKeys(keys: night.keys, best: choir.bestStreak, lit: says == nil ? room : 0, hung: night.hung?.0, from: plan.people.first { $0.id == night.hung?.1 }?.x ?? 0, still: evening.still).equatable()
            if let things {
                ForEach(0..<ArcadeEngine.bellCount, id: \.self) { i in
                    BigBellsHalo(light: things.desk.halo, tint: Big.tints[i], lit: phase == .listening ? lights[i] : 0, rung: night.rung[i], still: evening.still).equatable().offset(x: plan.bells[i], y: 560 - 540).animation(shuffle, value: plan.bells)
                }
            }
            BigBellsRow(plan: plan, evening: evening, hops: night.hops, manner: { manner($0, plan) })
            if let things {
                BigBellsTop(things: things, plan: plan, lit: 0.05 + 0.95 * room, own: lights.map { max(0, $0 - room) }, phones: plan.people.map { pool($0) })
                ForEach(0..<ArcadeEngine.bellCount, id: \.self) { i in bell(i, plan, lights, things).equatable().offset(x: plan.bells[i], y: 752 - 540 - plan.wide * BigBellsBrass.shape * 0.432).animation(shuffle, value: plan.bells) }
                BigBellsFootlights(many: phase == .idle ? 0 : choir.sequence.count, on: phase == .celebrating ? choir.sequence.count : phase == .playing ? choir.entered.count : 0, soft: things.desk.halo, room: room).equatable()
            }
            if let things { BigBellsUnder(desk: things.desk, lit: 0.05 + 0.95 * room, shade: false) }
            BigBellsConductor(arms: phase == .idle ? .rest : phase == .playing || phase == .missed ? .up : .point, facing: phase != .listening && shoes < 3, shut: shoes == 1 || shoes == 2, baton: baton, beat: night.beat, hops: night.hung == nil ? 0 : night.keys, lit: max(0.06, room), glow: glow(plan, lights), still: evening.still).equatable()
                .offset(x: 864 - 960, y: 750 + 176 - 540)
            if let things { BigBellsUnder(desk: things.desk, lit: 1, shade: true) }
            words
            if phase == .idle || quiet { BigNumber(evening: evening).transition(.opacity) }
            buttons(plan)
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .opacity(things == nil && !waited ? 0 : 1)
        .animation(.easeOut(duration: 0.4), value: things == nil && !waited)
        .animation(.easeInOut(duration: 0.4), value: quiet)
        .task { if things == nil { things = await BigBellsThings.made(dots >= 1.5 ? 2 : 1) } }
        .task { try? await Task.sleep(for: .seconds(2)); waited = true }
        .task(id: used) {
            guard used != nil else { return }
            try? await Task.sleep(for: .seconds(12))
            if !Task.isCancelled { used = nil }
        }
        .onAppear { if night.phase != choir.phase { night.hear(nil, choir, evening, at: .now) } }
        .onChange(of: choir) { old, new in night.hear(old, new, evening, at: .now) }
        .onChange(of: night.pointed) { _, bell in point(bell, plan) }
        .onChange(of: phase) { point(night.pointed, plan) }
        .task(id: Moment(phase: phase, sequence: choir.sequence, entered: choir.entered.count)) { await think(plan) }
        .saidAloud(aloud)
    }

    private struct Moment: Equatable { let phase: BellChoirSnapshot.Phase, sequence: [Int], entered: Int }

    // MARK: Things that happen a moment after something else

    /// He's never late, so he's pointing at the first one before anybody's heard anything.
    private func think(_ plan: BigBellsPlan) async {
        quiet = false
        if night.phase != .missed { shoes = 0 }
        switch night.phase {
        case .idle: thinking = []
        case .listening:
            thinking = []
            try? await Task.sleep(for: .seconds(0.4))
            if !Task.isCancelled, night.heard == 0 { night.pointed = choir.sequence.first }
        case .playing:
            guard choir.sequence.indices.contains(choir.entered.count) else { return }
            let next = plan.owners(choir.sequence[choir.entered.count]), many = next.map(\.bells.count).max() ?? 6
            // If they've only got the one, then who it is is which it is. They get a moment to think of it themselves.
            try? await Task.sleep(for: .seconds(many > 1 ? 0.35 : 1.7))
            guard !Task.isCancelled else { return }
            thinking = Set(next.map(\.id))
            try? await Task.sleep(for: .seconds(8))
            if !Task.isCancelled { quiet = true }
        case .celebrating: thinking = []
        case .missed:
            thinking = []
            for (step, wait) in [(1, 0.3), (2, 0.35), (3, 0.3), (4, 0.3)] {
                shoes = step
                try? await Task.sleep(for: .seconds(wait))
                if Task.isCancelled { return }
            }
        }
    }

    private func point(_ bell: Int?, _ plan: BigBellsPlan) {
        let hand = CGPoint(x: 0, y: 750 + 11.5 * 8 - 540)
        let to = bell.map { atan2(Double(hand.y - (610 - 540)), Double(plan.bells[$0] - hand.x)) * 180 / .pi }
        baton.go(to ?? (night.phase == .idle ? 62 : 90), .now)
    }

    /// When somebody comes or goes they're shared out again, and they slide along the desk to whoever's got them now.
    private var shuffle: Animation? { evening.still ? nil : .easeInOut(duration: 0.55) }

    // MARK: Light

    private var using: Bool { evening.phones.isEmpty || used != nil }

    /// How much of the long lamp there is.
    private var room: Double {
        switch night.phase {
        case .idle: 0.85
        case .listening: 0
        case .playing: thinking.isEmpty ? 0.9 : 0.78
        case .celebrating: 1
        case .missed: 0.4
        }
    }

    /// And how much there is on each bell.
    private func lights(_ plan: BigBellsPlan) -> [Double] {
        (0..<ArcadeEngine.bellCount).map { i in
            switch night.phase {
            case .idle: 0.9
            case .listening: choir.highlightedBell == i ? 1 : 0
            case .playing: !using || aimed == nil ? 0.84 : aimed == i ? 1 : evening.phones.isEmpty ? 0.42 : 0.55
            case .celebrating: choir.highlightedBell == i ? 1 : 0.8
            case .missed: 0.32
            }
        }
    }

    private func bell(_ i: Int, _ plan: BigBellsPlan, _ lights: [Double], _ things: BigBellsThings) -> BigBellsBell {
        let quick = night.phase == .listening, own = plan.owners(i).first.map { pool($0) }, at = plan.order.firstIndex(of: i) ?? 0
        func beside(_ step: Int) -> Double {
            guard quick, plan.order.indices.contains(at + step) else { return 0 }
            return 0.75 * lights[plan.order[at + step]]
        }
        return BigBellsBell(things: things, bell: i, wide: plan.wide, lit: lights[i], quick: quick, rung: night.rung[i], down: pushed == i, phone: own.map { ($0.tint ?? 0xffe2b0, 0.9 * $0.much) }, left: beside(-1), right: beside(1), still: evening.still)
    }

    /// The phones up here are as bright as the ones in people's hands.
    private func pool(_ place: BigBellsPlan.Place) -> BigBellsTop.Pool {
        let much: Double = switch night.phase {
        case .idle: 0.72
        case .listening: 0.1
        case .playing: thinking.isEmpty ? 0.7 : thinking.contains(place.id) ? 1 : 0.3
        case .celebrating: 0.85
        case .missed: 0.12
        }
        return .init(id: place.id, x: place.x, wide: place.wide, tint: place.id == evening.me.id ? nil : evening.who(place.id)?.colorHex, much: place.id == evening.me.id ? much * 0.6 : much)
    }

    private func glow(_ plan: BigBellsPlan, _ lights: [Double]) -> (side: Int, tint: UInt32, much: Double) {
        guard night.phase == .listening, let bell = choir.highlightedBell ?? night.pointed else { return (1, 0xffffff, 0) }
        return (plan.bells[bell] < -96 ? -1 : 1, Big.tints[bell], choir.highlightedBell == nil ? 0 : 0.8)
    }

    // MARK: People

    private func manner(_ place: BigBellsPlan.Place, _ plan: BigBellsPlan) -> BigBellsRow.Manner {
        /// Towards somewhere, unless it's right in front of them.
        func towards(_ x: CGFloat) -> (Horse.Eyes, Bool) { abs(x - place.x) < 70 ? (.down, x < place.x) : (.ahead, x < place.x) }
        switch night.phase {
        case .idle:
            return .init(eyes: .ahead, turned: place.x > 0)
        case .listening:
            let bell = choir.highlightedBell ?? night.pointed, (eyes, turned) = bell.map { towards(plan.bells[$0]) } ?? (.ahead, place.x > 0)
            let mine = choir.highlightedBell.map { place.bells.contains($0) } ?? false
            return .init(eyes: eyes, turned: turned, light: mine ? 0.42 : 0, tint: mine ? Horse.mix(0xffe0b0, bell.map { Big.tints[$0] } ?? 0xffe0b0, 0.4) : 0xffffff, quick: true)
        case .playing:
            if thinking.contains(place.id) || plan.people.count == 1 { return .init(eyes: .down, turned: place.x > 0) }
            let who = plan.people.filter { thinking.contains($0.id) }.min { abs($0.x - place.x) < abs($1.x - place.x) }
            return .init(eyes: .ahead, turned: who.map { $0.x < place.x } ?? (place.x > 0), light: who == nil ? 0.95 : 0.5)
        case .celebrating:
            return .init(eyes: .up, turned: place.x > 0, high: 4)
        case .missed:
            // Everybody's looking at their shoes. One of them's having a look to see if anybody's noticed.
            let me = place.id == choir.lastRingerID
            return .init(eyes: me && (shoes == 2 || shoes == 3) ? .ahead : .down, turned: me && shoes == 3 ? place.x <= 0 : place.x > 0, light: 0.6, sunk: 1)
        }
    }

    // MARK: Words

    private var says: String? {
        switch night.phase {
        case .idle, .celebrating: nil
        case .listening: night.heard > 0 ? nil : night.again ? "again." : "listen."
        case .playing: choir.round == 1 && choir.entered.isEmpty ? "your turn." : nil
        case .missed: shoes >= 4 ? "again." : nil
        }
    }
    @ViewBuilder private var words: some View {
        ZStack {
            if let says { BigWords(text: says, size: CGSize(width: 1000, height: 172)).id(says).transition(.opacity) }
        }
        .offset(y: 196 - 540)
        .animation(.easeOut(duration: 0.18), value: says)
    }
    private var aloud: String {
        switch night.phase {
        case .idle: "six bells, and a tune to play on them"
        case .listening: night.again ? "again. listen." : "listen."
        case .playing: "your turn. \(choir.sequence.count) bells."
        case .celebrating: "lovely."
        case .missed: "not quite."
        }
    }

    // MARK: The remote

    @ViewBuilder private func buttons(_ plan: BigBellsPlan) -> some View {
        if night.phase == .idle {
            BigButton(name: "bells.start", says: "Play us a tune", first: true) { evening.send(.bellStart) } inside: { BigPlate(text: "play us a tune") }
                .offset(x: 1240 - 960, y: 966 - 540)
                .transition(.opacity.animation(.easeOut(duration: 0.2)))
        } else {
            ForEach(plan.order, id: \.self) { i in
                BigButton(name: "bells.\(i)", says: "The \(ArcadeEngine.bellNoteNames[i]) bell", first: i == plan.order.first) { evening.send(.bellRing(i)) } inside: {
                    Under(on: { on in aim(i, on) }, push: { push(i, $0) }).frame(width: plan.wide * 0.86, height: 350)
                }
                .offset(x: plan.bells[i], y: 670 - 540)
            }
        }
    }

    private func aim(_ i: Int, _ on: Bool) {
        guard on else { if aimed == i { aimed = nil }; return }
        if let last, last != i { used = .now }
        (aimed, last) = (i, i)
    }
    private func push(_ i: Int, _ down: Bool) {
        if down { used = .now }
        pushed = down ? i : pushed == i ? nil : pushed
    }

    /// There's nothing to see here. It only says where the remote is, and the bell under it does the rest.
    private struct Under: View {
        let on: (Bool) -> Void, push: (Bool) -> Void
        @Environment(\.aimed) private var aimed
        @Environment(\.pushed) private var pushed
        var body: some View { Color.clear.onChange(of: aimed, initial: true) { on(aimed) }.onChange(of: pushed) { push(pushed) } }
    }
}

/// Everybody behind the desk. When somebody comes they walk in from the side, and when they go they walk out.
struct BigBellsRow: View {
    /// Where somebody's looking, and how much light there is on them.
    struct Manner: Equatable {
        var eyes = Horse.Eyes.ahead, turned = false, light = 1.0, tint: UInt32 = 0xffffff, sunk = 0, high = 2.0
        /// The light's come from a bell, so it's there straight away and then it fades.
        var quick = false
    }
    let plan: BigBellsPlan
    let evening: Evening
    let hops: [UUID: Int]
    let manner: (BigBellsPlan.Place) -> Manner
    /// High enough up that nobody's got a bell in front of their face.
    fileprivate static let longer = 6
    fileprivate static func stands(_ square: CGFloat) -> CGFloat { BigBellsDesk.back - 540 - square * 16 - (square > 8 ? 4 : 5) * square }
    /// Nobody walks in when the picture first goes up. They were there already.
    @State private var open = false
    @State private var days: [UUID: Int] = [:]
    @State private var gone: [Gone] = []
    private struct Gone: Identifiable, Equatable { let id = UUID(), day: Int, x: CGFloat, square: CGFloat }

    var body: some View {
        ZStack {
            ForEach(gone) { one in Leaving(day: one.day, x: one.x, square: one.square, still: evening.still) }
            ForEach(plan.people) { place in
                let how = manner(place), day = evening.who(place.id)?.nounDay ?? days[place.id] ?? 0
                BigBellsWalk(to: place.x, square: plan.square, from: open ? (place.x < 0 ? -1160 : 1160) : nil, still: evening.still) { going in
                    BigBellsPerson(day: day, square: plan.square, eyes: going == 0 ? how.eyes : .ahead, turned: going == 0 ? how.turned : going < 0, light: how.light, tint: how.tint, hops: hops[place.id] ?? 0, high: how.high, sunk: how.sunk, longer: Self.longer, still: evening.still).equatable()
                        .animation(how.quick ? (how.light > 0 ? nil : .easeOut(duration: 0.5)) : .easeInOut(duration: 0.3), value: how.light)
                }
                .offset(y: Self.stands(plan.square))
                .transition(.opacity.animation(.easeOut(duration: evening.still ? 0.4 : 0.01)))
            }
        }
        .task { try? await Task.sleep(for: .seconds(0.8)); open = true }
        .onChange(of: plan.people.map(\.id), initial: true) { old, new in
            for one in plan.people { days[one.id] = evening.who(one.id)?.nounDay }
        }
        .onChange(of: plan) { old, new in
            let left = old.people.filter { one in !new.people.contains { $0.id == one.id } }.map { Gone(day: days[$0.id] ?? 0, x: $0.x, square: old.square) }
            guard !left.isEmpty else { return }
            gone += left
            Task {
                try? await Task.sleep(for: .seconds(1.8))
                gone.removeAll { one in left.contains(one) }
            }
        }
    }

    private struct Leaving: View {
        let day: Int
        let x: CGFloat, square: CGFloat
        let still: Bool
        @State private var off = false

        var body: some View {
            BigBellsWalk(to: off ? (x < 0 ? -1160 : 1160) : x, square: square, still: still) { going in
                BigBellsPerson(day: day, square: square, turned: going < 0, light: 0.8, longer: BigBellsRow.longer, still: still).equatable()
            }
            .offset(y: BigBellsRow.stands(square))
            .opacity(still && off ? 0 : 1)
            .animation(.easeOut(duration: 0.4), value: off)
            .onAppear { off = true }
        }
    }
}
