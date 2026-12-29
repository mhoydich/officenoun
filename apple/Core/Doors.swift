import Foundation

/// Six doors, and somebody to try them. Whichever one you touch comes up on to the stage, and he goes at it.
/// What happens then is written down in DoorPlays.swift. Everything here only works out how far through it he's got.
struct Doors: Equatable, Sendable {
    enum Kind: Int, CaseIterable, Sendable { case revolving, ordinary, sliding, window, clock, locked }

    /// The one that's out, and when you touched it.
    private(set) var out: Kind?
    private(set) var since = 0.0
    /// The one it took over from, on its way back down.
    private(set) var before: Kind?
    /// How he was, and how the door was, when you touched it.
    private var from = Scene()
    /// Nothing flies about. He's one way and then he's another.
    private var still = false

    /// What there is to see at any moment. Sideways is in squares from the middle of the door to the middle of him, and up is in squares off the floor.
    struct Scene: Equatable, Sendable {
        /// Flat is flat against something. His face spreads out and the rest of him bunches up underneath.
        enum Doing: Equatable, Sendable { case standing, walking, wrist, lying, flat }
        /// In front of the door, behind the glass, in the doorway, in with the revolving one, or nowhere at all.
        enum Place: Equatable, Sendable { case front, behind, doorway, round, gone }
        var x = Doors.alone, up = 0.0
        /// How wide and how tall he looks, next to how he really is.
        var wide = 1.0, tall = 1.0
        var doing = Doing.standing, place = Place.front
        /// Facing away from it.
        var back = false
        /// How open it is, or how many times it's been round.
        var door = 0.0
        /// How far it's come up through the floor, and how far the last one still has to go.
        var risen = 1.0, sunk = 0.0
        /// Somebody's got hold of the handle, or hit it with his head.
        var shake = 0
    }

    /// Where he waits before anybody's touched anything, and where he starts from once they have.
    static let alone = -15.0, mark = -32.0

    // MARK: Trying one

    /// `outside` is how far off he has to be before he's off the page altogether.
    mutating func touch(_ kind: Kind, at now: Double, outside: Double, still: Bool = false) {
        let was = scene(at: now)
        before = kind == out ? nil : out
        from = was
        if was.place == .gone { from.x = outside }
        if kind != out { (from.risen, from.door) = (0, 0) }
        (out, since, self.still) = (kind, now, still)
    }

    /// How long he takes to get to his mark, from where he was or from outside, while the door comes up.
    var entrance: Double { from.place == .gone ? 0.6 : 0.38 }
    /// Which moment of the play a moment of real time is.
    private func time(at now: Double) -> Double { max(0, now - since - entrance) }

    func scene(at now: Double) -> Scene {
        guard let out else { return Scene() }
        let play = play(out)
        if still { return play.byClock ? play.held(time(at: now), clock: now) : play.scene(play.poses[now - since < 1 ? 0 : 1], clock: now) }
        let since = now - since
        guard since < entrance else { return play.scene(time(at: now), clock: now) }
        // Whatever he was in the middle of, he drops it and walks over.
        let part = max(0, since / entrance)
        var scene = play.scene(0, clock: now)
        scene.x = from.x + (Self.mark - from.x) * part
        scene.up = from.up * max(0, 1 - part * 3)
        scene.back = Self.mark < from.x - 1
        scene.doing = abs(Self.mark - from.x) > 1 ? .walking : .standing
        scene.risen = from.risen + (1 - from.risen) * min(1, max(0, (since - 0.08) / 0.24))
        scene.sunk = before == nil ? 0 : max(0, 1 - since / 0.15)
        if from.risen > 0, !play.byClock {
            // The same door again. A quarter turn of the revolving one looks the same as none.
            let was = out == .revolving ? from.door.truncatingRemainder(dividingBy: 0.25) : from.door
            scene.door = was + (scene.door - was) * part
        }
        return scene
    }

    /// The clock door keeps its own time, so how long he waits for it depends on when you ask him to.
    private func play(_ kind: Kind) -> Play {
        kind == .clock ? .clock(waits: Self.opens(after: since + entrance + 2.6) - since - entrance) : Play.all[kind.rawValue]
    }

    /// When there's nothing left to happen, apart from the clock.
    var settled: Double { out.map { since + (still && $0 != .clock ? 1.1 : entrance + play($0).long) } ?? 0 }

    // MARK: What you hear

    enum Cue: String, CaseIterable, Sendable { case floor, brush, latch, shut, slide, meet, step, splat, squeak, pop, tick, rattle, bonk, flop }
    /// The first thing you'd hear after a moment.
    func cue(after moment: Double) -> (at: Double, cue: Cue, much: Double)? {
        guard let out else { return nil }
        let play = play(out), starts = since + entrance
        if still, !play.byClock { return since + 1 > moment ? play.main.map { (since + 1, $0, 1) } : nil }
        var next = play.cues.first { starts + $0.at > moment }.map { (at: starts + $0.at, cue: $0.cue, much: $0.much) }
        func sooner(_ at: Double, _ cue: Cue) { if at > moment, at < next?.at ?? .infinity { next = (at, cue, 1) } }
        // It's come up through the floor. If it's the one with a clock, that's going for as long as he's waiting.
        if from.risen < 1 { sooner(since + 0.32, .floor) }
        let tick = max(moment, starts).rounded(.down) + 1
        if out == .clock, tick < settled { sooner(tick, .tick) }
        return next
    }

    // MARK: The one with a clock

    /// It goes round in twelve ticks of a second, and the door's open at the top and shut the rest of the time, whoever's waiting.
    static let round = 12.0
    static func hand(at now: Double) -> Int { Int(now.truncatingRemainder(dividingBy: round)) }
    static func open(at now: Double) -> Double {
        let time = now.truncatingRemainder(dividingBy: round)
        return time < 0.2 ? time / 0.2 : time < 1.4 ? 1 : max(0, 1 - (time - 1.4) / 0.18)
    }
    static func opens(after moment: Double) -> Double { (moment / round).rounded(.up) * round }

    // MARK: What's said about them

    static let names = ["revolving", "ordinary", "sliding", "a window", "one with a clock", "locked"]
    static let lines = [
        "packs of cards. the shop may buy them back, at the shop’s price.",
        "sneakers. somebody else has to want them, and the shop takes a cut.",
        "whatever everybody’s talking about. open till they stop.",
        "game money. good in here and nowhere else.",
        "a share of a house. you can knock at certain times.",
        "a share of a painting. somebody else has the key."
    ]
    /// For somebody who's listening instead of looking.
    static let told = [
        "he goes round and comes out where he went in.",
        "it swings, and shuts behind him.",
        "it shuts as he gets there.",
        "his face goes flat against it.",
        "he waits, and looks at his wrist.",
        "he bounces off."
    ]
}
