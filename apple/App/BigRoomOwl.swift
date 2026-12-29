import SwiftUI

private typealias Dots = BigRoomDots

/// What the owl's got to say in here. He says one thing at a time, he never says it twice running, and mostly he doesn't say anything.
@MainActor
final class BigRoomVoice: ObservableObject {
    enum About { case hello, again, nobody, came, bumped, crowd, went, back, full, quiet, opened }

    @Published private(set) var line: String?
    /// For anybody who's listening to the room and not looking at it.
    @Published private(set) var aloud = ""
    /// He's here all evening, so he remembers what he's said from one game to the next.
    private static var said = "", used: [About: [String]] = [:], remarked: Set<BigRoomScene> = []
    private var since: ContinuousClock.Instant = .now, speaking: Task<Void, Never>?, idling: Task<Void, Never>?
    private var arrivals: [ContinuousClock.Instant] = [], greets = false, looking: BigRoomScene?

    static let shut = "the door’s shut.\nit opens from this side."
    static let stuck = "the door’s stuck.\nsee if the wi-fi’s on."
    static let open = "point a phone at the square."
    static let house = "no more room on the floor."

    /// NAME is whoever it's about. If they've got a very long one he leaves it out.
    private static let lines: [About: [String]] = [
        .hello: ["there you are. i’ve put the lamps on.", "you’re early. i like early.", "come in. i’ve got a clipboard and nobody on it."],
        .again: ["what’s next, then?", "where were we?", "that’s my favorite one. so are the others."],
        .nobody: ["it’s just us. that’s fine.", "most things are better with two.", "i’ve been practicing my hello.", "somebody’ll turn up. they always do."],
        .came: ["there you are, NAME.", "evening, NAME.", "in you come, NAME.", "wipe your feet, NAME.", "look who it is.", "NAME’s on the list. it’s a short list."],
        .bumped: ["eyes up, NAME.", "that’s a person, NAME.", "you can look up now, NAME."],
        .crowd: ["one at a time.", "it’s a procession.", "how many of you are there?"],
        .went: ["mind how you go, NAME.", "i’ll keep your place, NAME.", "was it something i said?"],
        .back: ["back already, NAME?", "we kept your place, NAME."],
        .full: ["it’s full. breathe in.", "that’s everybody. i’ve run out of clipboard."],
        .quiet: ["take your time. i’m here till morning.", "no hurry. it’s a museum."],
        .opened: ["that’s better. who’s first?"]
    ]

    /// And if it's quiet he might say something about whichever one they're looking at.
    private static let remarks: [BigRoomScene: String] = [.race: "the horses are getting cold.", .lights: "somebody’s left a light on.", .bells: "they’ve been polished. go on.", .owl: "i know the answers. i’m not allowed to say."]

    func hear(_ news: BigRoomFloor.News, crowd: Int) {
        let before = Self.said
        switch news {
        case .came(let who):
            let now = ContinuousClock.now
            arrivals = arrivals.filter { now - $0 < .seconds(4) } + [now]
            greets.toggle()
            if crowd == BigRoomFloor.holds { say(.full) } else if arrivals.count == 3 { say(.crowd) } else if arrivals.count < 3, greets || crowd == 1 { say(.came, who.name) }
        case .bumped(let who):
            // Either he's said hello to them or he says this. Both would be going on about it.
            if !greets, arrivals.count < 3, crowd < BigRoomFloor.holds { say(.bumped, who.name) }
        case .went(let who): say(.went, who.name)
        case .back(let who): say(.back, who.name)
        }
        let word: String? = switch news { case .came(let who): "\(who.name) has come in."; case .went(let who): "\(who.name) has gone."; case .back(let who): "\(who.name) is back."; case .bumped: nil }
        if let word { aloud = Self.said == before ? word : "\(word) \(Self.said)" }
        idle(crowd, looking)
    }

    func say(_ about: About, _ name: String? = nil) {
        let short = name.map { $0.lowercased() }.flatMap { $0.count <= 12 ? $0 : nil }
        let all = (Self.lines[about] ?? []).compactMap { line in
            if let short { return line.replacing("NAME", with: short) }
            let bare = line.replacing(", NAME", with: "")
            return bare.contains("NAME") ? nil : bare
        }
        // He gets through all of them before he starts again.
        var left = all.filter { !(Self.used[about] ?? []).contains($0) && $0 != Self.said }
        if left.isEmpty { (Self.used[about], left) = ([], all.filter { $0 != Self.said }) }
        guard let line = left.randomElement() else { return }
        Self.used[about, default: []].append(line)
        say(line)
    }

    private func say(_ line: String) {
        (Self.said, aloud) = (line, line)
        speak(Self.broken(line))
    }

    /// If it takes two rows it's broken where he'd take a breath, or in the middle if he wouldn't.
    private static func broken(_ line: String) -> String {
        let room = BigRoomNear.paper.maxX - Big.side, words = line.split(separator: " ")
        func wide(_ row: String) -> CGFloat { BigRoomPeople.measure(row, "Jost-Medium", 44) }
        guard words.count > 1, wide(line) > room else { return line }
        let breaks = (1..<words.count).map { i in
            let rows = [words.prefix(i), words.dropFirst(i)].map { $0.joined(separator: " ") }, long = rows.map(wide).max() ?? 0
            let breath: CGFloat = [".": 400, "?": 400, ",": 240][rows[0].suffix(1)] ?? 0
            return (rows: rows, cost: long - (long <= room ? breath : 0))
        }
        return breaks.min { $0.cost < $1.cost }?.rows.joined(separator: "\n") ?? line
    }

    private func speak(_ words: String) {
        let wait = line == nil ? .zero : max(.zero, .seconds(1.5) - (.now - since))
        speaking?.cancel()
        speaking = Task {
            try? await Task.sleep(for: wait)
            guard !Task.isCancelled else { return }
            (line, since) = (words, .now)
            try? await Task.sleep(for: .seconds(max(3, 1.8 + 0.06 * Double(words.count))))
            if !Task.isCancelled { line = nil }
        }
    }

    /// If nothing happens for a while he'll say something, and then he'll leave it longer.
    func idle(_ crowd: Int, _ scene: BigRoomScene?) {
        looking = scene
        idling?.cancel()
        idling = Task {
            for wait in [24, 50, 90, 180, 300, 600] {
                try? await Task.sleep(for: .seconds(wait))
                guard !Task.isCancelled else { return }
                if let scene, let line = Self.remarks[scene], Self.remarked.insert(scene).inserted { say(line) } else { say(crowd == 0 ? .nobody : .quiet) }
            }
        }
    }

    func hush() {
        speaking?.cancel()
        idling?.cancel()
        line = nil
    }
}

/// The owl, on the door, with his clipboard. There's a tick on it for everybody who's in, in the colour of their phone.
struct BigRoomKeeper: View {
    let ticks: [UInt32]
    /// Before the lamps come on there's only his glasses.
    let lit: Bool
    /// Change it and he hops.
    let hops: Int
    /// And if he's got something to say he comes up a square to say it.
    let says: String?
    let still: Bool
    @State private var hopped: Date?
    @State private var speaking = false
    static let square: CGFloat = 8

    var body: some View {
        BigOwl(square: Self.square, lit: lit, hops: hops, still: still)
            .overlay(alignment: .topLeading) {
                TimelineView(.animation(minimumInterval: 1 / 30, paused: hopped == nil)) { time in
                    BigRoomHung(image: Self.board(ticks)).colorMultiply(lit ? .white : Color(rgb: 0x2c2a38)).animation(.lamp(lit), value: lit).offset(x: Self.square * 15, y: Self.square * (17 - up(time.date)))
                }
            }
            .offset(y: speaking ? -Self.square : 0)
            .onChange(of: hops) { if !still { hopped = .now } }
            .task(id: hopped) {
                guard hopped != nil else { return }
                try? await Task.sleep(for: .seconds(0.4))
                if !Task.isCancelled { hopped = nil }
            }
            .task(id: says) {
                guard says != nil, hopped == nil, !still else { return }
                speaking = true
                try? await Task.sleep(for: .seconds(0.11))
                speaking = false
            }
            .accessibilityHidden(true)
    }

    private func up(_ time: Date) -> Double {
        guard let hopped else { return 0 }
        let age = time.timeIntervalSince(hopped) / 0.3
        return age > 0 && age < 1 ? (2 * sin(age * .pi)).rounded() : 0
    }

    private static var kept: [[UInt32]: CGImage] = [:]
    private static func board(_ ticks: [UInt32]) -> CGImage? {
        if let known = kept[ticks] { return known }
        if kept.count > 30 { kept = [:] }
        var page = Dots(14, 14)
        page.fill(1, 1, 11, 13, 0x7a4a22)
        page.fill(2, 2, 9, 11, 0xfaf1de)
        page.fill(5, 0, 3, 2, 0xc49e54)
        for i in 0..<BigRoomFloor.holds {
            let x = 3 + i / 4 * 4, y = 4 + i % 4 * 2
            page.fill(x, y, 3, 1, 0xd8ccb4)
            if i < ticks.count { page.fill(x, y - 1, 3, 2, Horse.mix(ticks[i], 0x1b1e2e, 0.12)) }
        }
        // Three feathers holding on to it.
        for (i, color) in [0xdb8323, 0xf39d44, 0xdb8323].enumerated() as EnumeratedSequence<[UInt32]> { page.fill(10, 6 + i * 2, 3, 2, color) }
        kept[ticks] = page.image(Int(square))
        return kept[ticks]
    }
}
