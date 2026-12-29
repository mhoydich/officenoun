import SwiftUI

/// Where everybody stands. He's at one end, whoever's winning's next to him, and it goes along from there. If two of you are level you're shoulder to shoulder.
struct BigQuizPlaces: Equatable {
    struct Place: Equatable, Identifiable { let id: UUID, x: CGFloat }
    private(set) var people: [Place] = []
    let owl: CGFloat, square: CGFloat
    /// From one to the next, when nobody's level.
    let each: CGFloat

    init(_ order: [UUID], _ points: [UUID: Int]) {
        let many = order.count, square: CGFloat = many < 8 ? 8 : 7, half = square * 11.5, first: CGFloat = 104 + half + square * (many < 7 ? 5 : 3)
        let same = zip(order, order.dropFirst()).map { points[$0] ?? 0 == points[$1] ?? 0 }, everybody = same.allSatisfy { $0 }
        let gaps = same.map { $0 && !everybody ? 0.8 : 1.0 }, all = CGFloat(gaps.reduce(0, +))
        let room = Big.size.width - Big.side * 2 - 80 - first - half, apart = min(square * 31, room / max(1, all)), wide = 80 + first + all * apart + half
        each = min(square * 31, room / CGFloat(max(1, many - 1)))
        owl = (80 - wide / 2).rounded()
        var x = owl + first
        for (i, id) in order.enumerated() {
            if i > 0 { x += CGFloat(gaps[i - 1]) * apart }
            people.append(Place(id: id, x: x.rounded()))
        }
        self.square = square
    }

    /// Before anybody's asked anything there's only a big owl, and they're standing to one side of him.
    init(waiting order: [UUID]) {
        let many = order.count, square: CGFloat = many < 6 ? 8 : many < 8 ? 7 : 6, from: CGFloat = 540 - 960 + square * 11.5, to = Big.size.width / 2 - Big.side - square * 11.5
        each = min(square * 31, (to - from) / CGFloat(max(1, many - 1)))
        owl = -Big.size.width
        let start = (from + to) / 2 - each * CGFloat(many - 1) / 2
        for (i, id) in order.enumerated() { people.append(Place(id: id, x: (start + CGFloat(i) * each).rounded())) }
        self.square = square
    }

    func x(_ id: UUID?) -> CGFloat? { people.first { $0.id == id }?.x }
}

/// What everybody's called, on the floor in front of them. It's never any smaller than this, so if there isn't room it's shorter instead.
@MainActor
enum BigQuizNames {
    static let size: CGFloat = 40
    /// Any closer than this and two of them look like one.
    private static let gap: CGFloat = 28
    private static var known: [String: CGFloat] = [:]

    static func wide(_ text: String) -> CGFloat {
        if let wide = known[text] { return wide }
        if known.count > 60 { known = [:] }
        let wide = (BigQuizWords.measure(text) * size / 100).rounded(.up) + 2
        known[text] = wide
        return wide
    }

    /// As many whole words of it as there's room for, and if there isn't room for them all then “the” and “mr.” are the ones to do without.
    static func short(_ whole: String, _ room: CGFloat) -> String {
        guard wide(whole) > room else { return whole }
        var words = whole.split(separator: " ")
        while words.count > 1, words[0] == "the" || words[0].hasSuffix(".") { words.removeFirst() }
        while words.count > 1, wide(words.joined(separator: " ")) > room { words.removeLast() }
        return words.isEmpty ? whole : words.joined(separator: " ")
    }

    /// Everybody's, going along. A long one can lean over whoever's next to it if theirs is short, so nearly always it says the same wherever they're standing.
    static func along(_ places: BigQuizPlaces, _ called: (UUID) -> String) -> [UUID: (text: String, room: CGFloat)] {
        let all = places.people, texts = all.map { short(called($0.id), min(300, places.each - gap)) }, wants = texts.map(wide)
        func room(_ i: Int, _ half: (Int) -> CGFloat) -> CGFloat {
            var room = Big.size.width / 2 - Big.side - abs(all[i].x)
            if i > 0 { room = min(room, all[i].x - all[i - 1].x - half(i - 1)) }
            if i + 1 < all.count { room = min(room, all[i + 1].x - all[i].x - half(i + 1)) }
            return room * 2
        }
        // Everybody has what's theirs first.
        var got = all.indices.map { i in min(wants[i], room(i) { j in (abs(all[i].x - all[j].x) + gap) / 2 }) }
        for i in all.indices where wants[i] > got[i] { got[i] = max(got[i], min(wants[i], room(i) { j in gap + got[j] / 2 })) }
        return Dictionary(all.indices.map { i in (all[i].id, (text: short(texts[i], got[i]), room: got[i])) }) { one, _ in one }
    }
}

/// One of them, with their phone in their hand. You can see whether they're still thinking.
struct BigQuizGuest: View, Equatable {
    struct Manner: Equatable {
        var eyes = Horse.Eyes.up, turned = false
        /// How much light there is on them, and how much there is on their phone.
        var light = 1.0, phone = 0.7
        /// How far up they go if they jump.
        var high = 3.0
        /// They haven't said yet, and there isn't long.
        var thinking = false, hurried = false
        /// What they said, once it's allowed.
        var said: Int?, right = false
        /// Not while they're walking past somebody else's.
        var named = true
    }
    let day: Int
    let name: String, room: CGFloat
    /// Nothing, if it's the remote they've got.
    let tint: UInt32?
    let square: CGFloat
    let manner: Manner
    var hops = 0
    let halo: CGImage?
    /// How white the light in their phone is.
    var hot = 0.12
    var still = false
    /// They look at the plates, and at each other, and at nothing.
    @State private var glance: (eyes: Horse.Eyes, turned: Bool)?

    nonisolated static func == (a: Self, b: Self) -> Bool {
        a.day == b.day && a.name == b.name && a.room == b.room && a.tint == b.tint && a.square == b.square && a.manner == b.manner && a.hops == b.hops && a.hot == b.hot && a.still == b.still
    }

    var body: some View {
        let turned = glance?.turned ?? manner.turned, side = square * 32, color = Color(rgb: tint.map { Horse.mix($0, 0xffffff, max(0, hot - 0.12)) } ?? 0xffe2b0)
        ZStack {
            BigBellsPerson(day: day, square: square, eyes: glance?.eyes ?? manner.eyes, turned: turned, light: manner.light, hops: hops, high: manner.high, still: still).equatable()
            ZStack {
                if let halo { Image(decorative: halo, scale: 1).resizable().renderingMode(.template).foregroundStyle(color).frame(width: square * 27, height: square * 27).opacity((tint == nil ? 0.25 : 0.62) * manner.phone) }
                phone
            }
            .offset(x: square * (turned ? 10 : -10), y: square * 10)
            .animation(nil, value: turned)
            if let said = manner.said {
                BigQuizSaid(i: said, right: manner.right).offset(x: square * -11.5, y: square * -12).transition(.offset(y: 18).combined(with: .opacity).animation(.easeOut(duration: still ? 0.3 : 0.12)))
            }
            Text(name).font(Big.bold(BigQuizNames.size)).foregroundStyle(Look.cream).lineLimit(1).truncationMode(.tail).contentTransition(.identity).frame(width: room, height: 48).opacity(manner.named ? 0.5 + 0.42 * manner.light : 0).offset(y: side / 2 + 36)
        }
        .animation(.easeInOut(duration: 0.3), value: manner.light)
        .animation(.easeInOut(duration: 0.3), value: manner.phone)
        .animation(.easeOut(duration: 0.14), value: manner.named)
        .frame(width: side, height: side)
        .task(id: [manner.thinking, manner.hurried]) {
            glance = nil
            while manner.thinking, !still, !Task.isCancelled {
                try? await Task.sleep(for: .seconds(manner.hurried ? .random(in: 0.3...0.9) : .random(in: 1.3...3.4)))
                if Task.isCancelled { return }
                glance = [(.ahead, false), (.ahead, true), (.down, manner.turned)].randomElement()
                try? await Task.sleep(for: .seconds(manner.hurried ? .random(in: 0.2...0.4) : .random(in: 0.45...0.9)))
                glance = nil
            }
        }
        .accessibilityElement()
        .accessibilityLabel(name)
    }

    @ViewBuilder private var phone: some View {
        if let tint {
            ZStack {
                Color(rgb: 0x0b0b10).frame(width: square * 6, height: square * 10)
                Color(rgb: Horse.mix(tint, 0xffffff, hot)).frame(width: square * 4, height: square * 8).opacity(0.35 + 0.65 * manner.phone)
                if hot > 0.4 { Color(rgb: Horse.mix(tint, 0xffffff, 0.94)).frame(width: square * 2, height: square * 6) }
            }
        } else {
            ZStack {
                Color(rgb: 0x0b0b10).frame(width: square * 4, height: square * 11)
                Look.cream.frame(width: square * 2, height: square * 2).offset(y: square * -3.5).opacity(0.35 + 0.65 * manner.phone)
            }
        }
    }
}

/// Everybody along the foot. They walk in, they walk out, and they walk past each other.
struct BigQuizRow: View {
    let places: BigQuizPlaces
    let evening: Evening
    let hops: [UUID: Int]
    /// Whoever's gone past somebody, and they go in front.
    let climbing: Set<UUID>
    /// Whoever's on their way out, from wherever they'd got to.
    let leaving: [UUID]
    let halo: CGImage?
    let manner: (BigQuizPlaces.Place) -> BigQuizGuest.Manner
    private static let floor: CGFloat = 936 - 540, door: CGFloat = 1160
    /// Nobody walks in when the picture first goes up. They were there already.
    @State private var open = false
    @State private var faces: [UUID: PlayerIdentity] = [:]

    var body: some View {
        let names = BigQuizNames.along(places, called)
        ZStack {
            ForEach(places.people + (evening.still ? [] : leaving.map { BigQuizPlaces.Place(id: $0, x: Self.door) })) { place in
                let off = leaving.contains(place.id), player = evening.who(place.id) ?? faces[place.id], name = names[place.id] ?? ("", 0)
                let how = off ? BigQuizGuest.Manner(eyes: .ahead, light: 0.8, phone: 0) : manner(place)
                BigBellsWalk(to: place.x, square: places.square, from: open ? Self.door : nil, still: evening.still) { going in
                    BigQuizGuest(day: player?.nounDay ?? 0, name: name.text, room: name.room, tint: place.id == evening.me.id ? nil : player?.colorHex, square: places.square,
                                 manner: going == 0 ? how : walking(how, going), hops: hops[place.id] ?? 0, halo: halo, still: evening.still).equatable().accessibilityLabel(called(place.id)).geometryGroup()
                        .offset(y: climbing.contains(place.id) && going != 0 ? 14 : 0)
                }
                .offset(y: Self.floor - places.square * 16)
                .zIndex(off ? -1 : climbing.contains(place.id) ? 1 : 0)
                .transition(.asymmetric(insertion: .opacity.animation(.easeOut(duration: evening.still ? 0.4 : 0.01)), removal: .opacity.animation(.easeOut(duration: evening.still ? 0.12 : 0.01))))
            }
        }
        .task { try? await Task.sleep(for: .seconds(0.8)); open = true }
        .onChange(of: places.people.map(\.id), initial: true) { for one in places.people { faces[one.id] = evening.who(one.id) ?? faces[one.id] } }
    }

    /// Whoever's gone is still called what they were called.
    private func called(_ id: UUID) -> String { evening.who(id) == nil ? faces[id]?.name.lowercased() ?? "" : evening.name(id) }

    private func walking(_ how: BigQuizGuest.Manner, _ going: Int) -> BigQuizGuest.Manner {
        var how = how
        (how.eyes, how.turned, how.thinking, how.named) = (.ahead, going < 0, false, false)
        return how
    }
}

/// He's got the questions on a clipboard, and he isn't going to let you see it.
struct BigQuizOwl: View, Equatable {
    let square: CGFloat
    var light = 1.0
    var hops = 0
    var still = false
    @State private var blinking = false
    @State private var hopped: Date?

    nonisolated static func == (a: Self, b: Self) -> Bool { a.square == b.square && a.light == b.light && a.hops == b.hops && a.still == b.still }

    @MainActor private static let board = Sheet([
        "...mmm....",
        ".bbmmmbbb.",
        ".bppppppb.",
        ".bplllppb.",
        ".bppppppb.",
        ".bpllllpb.",
        ".bplllppb.",
        ".bppppppb.",
        "aaplllppb.",
        "aaeppppbb.",
        "aabbbbbbb.",
        ".ii......."], ["m": 0xb9b4a8, "b": 0x8a5a34, "p": 0xfaf1de, "l": 0xb7a891, "a": 0xf39d44, "e": 0xdb8323, "i": 0x4338c4]).image()

    var body: some View {
        let side = square * 32
        TimelineView(.animation(minimumInterval: 1 / 60, paused: hopped == nil)) { time in
            ZStack {
                BigBellsShaded(image: Cast.owl?.standing, size: CGSize(width: side, height: side), light: light)
                if blinking, light > 0.3 { BigBellsShaded(image: Cast.owl?.lids, size: CGSize(width: side, height: side), light: light) }
                BigBellsShaded(image: Self.board, size: CGSize(width: square * 10, height: square * 12), light: light).offset(x: square * 8, y: square * 8)
            }
            .offset(y: -up(time.date) * square)
        }
        .frame(width: side, height: side)
        .animation(.lamp(light > 0.5), value: light)
        .onChange(of: hops) { if !still { hopped = .now } }
        .task(id: still) {
            while !still, !Task.isCancelled {
                try? await Task.sleep(for: .seconds(.random(in: 2.4...5.4)))
                blinking = true
                try? await Task.sleep(for: .milliseconds(130))
                blinking = false
            }
        }
        .task(id: hopped) {
            guard hopped != nil else { return }
            try? await Task.sleep(for: .seconds(0.45))
            if !Task.isCancelled { hopped = nil }
        }
        .accessibilityElement()
        .accessibilityLabel("The owl")
    }

    private func up(_ time: Date) -> Double {
        guard let hopped else { return 0 }
        let age = time.timeIntervalSince(hopped) / 0.3
        return age > 0 && age < 1 ? (2 * sin(age * .pi)).rounded() : 0
    }
}
