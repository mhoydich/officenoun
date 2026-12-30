import Foundation

/// A day at the desk, and where its clock's been pushed to. The hands, the sky and the line all go by the one number, so they can't disagree.
struct Tuesday: Equatable, Sendable {
    struct Moment: Equatable, Sendable { let at: Double, clock: String, says: String }
    static let moments = [
        Moment(at: 0, clock: "8:45", says: "robots checked the money overnight. the eleven odd ones are yours."),
        Moment(at: 105, clock: "10:30", says: "a total’s off by $42,000. something that’s good with words did the sums."),
        Moment(at: 405, clock: "3:30", says: "the auditor doesn’t mind robots. they’d like to know who signed."),
        Moment(at: 480, clock: "4:45", says: "the bank shuts at five. somebody’s just found an invoice."),
        Moment(at: 525, clock: "5:30", says: "happy hour. sales has sold something we don’t make.")
    ]
    static let night = "night shift. nothing to report."
    /// Twelve times round for the big hand, and it's a quarter to nine again.
    static let round = 720.0
    /// Everybody's gone home, and it's starting to get light.
    static let dark = 555.0, dawn = 645.0

    /// What you'd hear, in the order you'd hear it.
    enum Ring: Equatable, Sendable { case tick, tock, off, on }

    /// Minutes since a quarter to nine. It starts in the small hours, and winds itself up to the start of the day.
    private(set) var minutes = Tuesday.dawn
    /// Whether the lights are on.
    private(set) var lit = false
    /// Which of the five it's got to.
    private(set) var now = 0
    /// Whether it's been a quarter to nine yet.
    private(set) var opened = false
    private(set) var held = false
    /// How much further the hand's been pushed than it's gone.
    private var owed = 0.0
    private var speed = 0.0
    private var glide: Glide?
    /// The last five minutes that ticked.
    private var notch = Int(Tuesday.dawn) / 5

    /// Let go of, it runs on a bit, like anything heavy, and stops dead on a minute.
    private struct Glide: Equatable, Sendable { var from: Double; let far: Double, lasts: Double; var age = 0.0 }

    init() {}

    /// Already a quarter to nine, for anybody who'd rather it didn't wind itself.
    static let ready: Tuesday = {
        var day = Tuesday()
        day.turn(to: round)
        return day
    }()

    /// Turns of each hand, from the top. They're on the same wheels: twelve of one is one of the other.
    var big: Double { (45 + minutes) / 60 }
    var small: Double { (525 + minutes) / Self.round }
    /// What the clock says, to the minute.
    var clock: String {
        let time = 525 + Int(minutes.rounded())
        return "\((time / 60 + 11) % 12 + 1):" + (time % 60 < 10 ? "0" : "") + "\(time % 60)"
    }
    var moment: Moment? { lit ? Self.moments[now] : nil }
    /// Nothing at all while it's winding itself up. The night's a surprise.
    var says: String { moment?.says ?? (opened || minutes < Self.dawn ? Self.night : "") }

    // MARK: Pushing it

    mutating func take() { (held, glide, owed, speed) = (true, nil, 0, 0) }

    /// The finger's gone this much of the way round. It might be backwards.
    mutating func push(_ turns: Double) { if held { owed += turns * 60 } }

    mutating func letGo() {
        guard held else { return }
        held = false
        let fast = max(-300, min(300, speed)), from = minutes
        // Where it would stop by itself, or on one of the five if that's only a hair away. On the way home, six o'clock counts too.
        var rest = (from + owed + fast * abs(fast) / 900).rounded()
        let places = Self.moments.map(\.at) + [Self.round] + (fast > 0 ? [Self.dark] : [])
        if let near = places.first(where: { abs($0 - rest) <= 3 }) { rest = near }
        (owed, speed) = (0, 0)
        run(rest - from, fast)
    }

    /// On to the next five minutes, or back to the last. It's what a tap does, and a swipe up or down for anybody who can't see it.
    mutating func nudge(_ way: Int) -> [Ring] {
        (held, glide, owed, speed) = (false, nil, 0, 0)
        let here = minutes / 5
        return turn(to: 5 * (way > 0 ? (here + 0.01).rounded(.down) + 1 : (here - 0.01).rounded(.up) - 1))
    }
    /// The same, but you see it go.
    mutating func tap() {
        let here = (glide.map { $0.from + $0.far } ?? minutes) / 5
        run(5 * ((here + 0.01).rounded(.down) + 1) - minutes, 0)
    }

    /// Straight to the next line, or back to the last. The middle of the night counts.
    mutating func skip(_ way: Int) -> [Ring] {
        (held, glide, owed, speed) = (false, nil, 0, 0)
        let stops = Self.moments.map(\.at) + [Self.looks, Self.round]
        return turn(to: way > 0 ? stops.first { $0 > minutes + 0.5 } ?? Self.round : stops.last { $0 < minutes - 0.5 } ?? Self.looks - Self.round)
    }

    private mutating func run(_ far: Double, _ fast: Double) {
        guard far != 0 else { return }
        glide = Glide(from: minutes, far: far, lasts: abs(fast) > 1 && far * fast > 0 ? min(0.9, max(0.14, 2 * abs(far) / abs(fast))) : 0.14)
    }

    // MARK: Time going by

    /// Whether there's anything to watch. Nobody has to stay up all night: left alone in the dark, it gets on with it.
    func moves(calm: Bool) -> Bool { held || glide != nil || (!lit && !calm) }

    mutating func pass(_ seconds: Double, calm: Bool = false) -> [Ring] {
        let seconds = min(0.1, max(0, seconds))
        guard seconds > 0 else { return [] }
        if held {
            // There's a bit of weight to it, so it's a hair behind the finger.
            let go = owed * (1 - exp(-seconds / 0.03))
            owed -= go
            speed += (go / seconds - speed) * (1 - exp(-seconds / 0.05))
            return turn(to: minutes + go)
        }
        if var going = glide {
            going.age += seconds
            let left = max(0, 1 - going.age / going.lasts), end = going.from + going.far
            let new = left > 0 ? end - going.far * left * left : end.rounded(), rings = turn(to: new)
            // If that took it into another day, where it's going is in another day as well.
            going.from += (minutes - new).rounded()
            glide = left > 0 ? going : nil
            return rings
        }
        guard !lit, !calm else { return [] }
        return turn(to: min(Self.round, minutes + Self.pace(at: minutes) * seconds))
    }

    /// Minutes a second, with nobody pushing. He isn't hurried, and then it gets light all at once.
    private static func pace(at minutes: Double) -> Double {
        minutes < dawn ? 10 : 10 + 71 * sin(.pi * min(1, (minutes - dawn + 1) / (round - dawn + 6)))
    }

    /// The one place the hands ever move.
    @discardableResult private mutating func turn(to new: Double) -> [Ring] {
        var rings: [Ring] = [], minutes = new
        // A click every five minutes, and it has to come all the way back to click again.
        let at = minutes / 5
        if at >= Double(notch + 1) { (notch, rings) = (Int(at.rounded(.down)), [.tick]) }
        if at <= Double(notch - 1) { (notch, rings) = (Int(at.rounded(.up)), [.tick]) }
        while minutes >= Self.round { (minutes, notch) = (minutes - Self.round, notch - Int(Self.round) / 5) }
        while minutes < 0 { (minutes, notch) = (minutes + Self.round, notch + Int(Self.round) / 5) }
        self.minutes = minutes
        // The lights and the lines give it a minute or two, so a finger that trembles doesn't set them off.
        let day = minutes < Self.dark - (lit ? 0 : 2) || (lit && minutes > Self.round - 2)
        if day != lit { (lit, opened, rings) = (day, opened || day, [day ? .on : .off]) }
        guard lit else { return rings }
        let last = minutes > Self.dark ? 0 : Self.moments.lastIndex { $0.at <= minutes } ?? 0
        let next = now == last + 1 && Self.moments[now].at - minutes < 1 ? now : last
        if next != now || rings == [.on] { (now, rings) = (next, rings.filter { $0 == .on } + [.tock]) }
        return rings
    }

    // MARK: The owl

    /// He comes in at the left once everybody's gone, stops in the middle, and goes out at the right.
    private static let comes = 560.0, stops = 587.0, goes = 619.0, gone = 639.0
    /// The bit where he's looking straight at you.
    static let looks = 614.0

    struct Guard: Equatable, Sendable {
        /// How far across he's got, from 0 to 1.
        var way = 0.5
        /// Which side of him the lamp's on, from -1 to 1, and how high he's holding it up.
        var lamp = 1.0, up = 0.0
        /// Where he's looking: -1 is left, 1 is right, and 0 is at you.
        var eyes = 1
        var shut = false
    }

    /// Him, if he's there.
    var owl: Guard? {
        guard !lit, minutes >= Self.comes, minutes < Self.gone else { return nil }
        if minutes < Self.stops { return Guard(way: (minutes - Self.comes) / (Self.stops - Self.comes) / 2) }
        if minutes >= Self.goes { return Guard(way: 0.5 + (minutes - Self.goes) / (Self.gone - Self.goes) / 2) }
        // The lamp up to one of them, and then the other, and then he looks at you.
        let part = (minutes - Self.stops) / (Self.goes - Self.stops)
        func ease(_ from: Double, _ to: Double) -> Double {
            let t = min(1, max(0, (part - from) / (to - from)))
            return t * t * (3 - 2 * t)
        }
        return Guard(lamp: 1 - 2 * ease(0.05, 0.13) + 2 * ease(0.36, 0.46), up: ease(0.05, 0.13) - ease(0.7, 0.76),
                     eyes: part < 0.07 ? 1 : part < 0.4 ? -1 : part < 0.75 ? 1 : 0, shut: part > 0.88 && part < 0.92)
    }
}
