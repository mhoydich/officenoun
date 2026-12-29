import Foundation

/// Air hockey with the lights off. A puck, two hands, two goals and tonight's rings of glass, and what happens when they meet.
/// It only says what happened. What that looks, sounds and feels like is somebody else's job.
///
/// The field is 400 across on every phone, and the middle of it is nought. Turn it round and every number just changes its sign,
/// which is how both ends get exactly the same game.
struct Rink: Equatable, Sendable {
    enum Size {
        /// From the middle to the side, and halfway across the puck, a hand and a goal.
        static let half = 200.0, puck = 15.0, hand = 42.0, goal = 92.0
        /// The corners are round, so nothing gets lost in one.
        static let bend = 60.0
        /// The goal posts are little beads that stand proud of the wall. Without them you'd just send it round the corner and it'd slide in behind whoever's in goal.
        static let post = 6.0
        /// From the middle to a goal, on most phones and on the short ones.
        static let long = 351.0, short = 330.0
    }
    /// Time goes by in whole beats, however often the screen's drawn.
    static let beat = 1.0 / 480
    static let toWin = 5
    /// As fast as it goes.
    static let quick = 960.0
    /// How many beats whoever won gets to themselves, before a touch starts another.
    static let bow = 1920
    /// How long the other chair's kept for a real person, and how long they've got to sit down in it. And how long the owl needs.
    static let chair = 720, sitting = 120

    enum Side: Sendable, CaseIterable {
        case near, far
        var other: Side { self == .near ? .far : .near }
        /// Which way their goal is.
        var way: Double { self == .near ? 1 : -1 }
    }

    struct Puck: Equatable, Sendable { var at = Spot.zero, speed = Spot.zero }

    struct Hand: Equatable, Sendable {
        var at: Spot
        var speed = Spot.zero
        /// Where the finger is, and where it was a frame ago. The ring goes all the way along between them, so it can't jump over anything.
        var want: Spot, was: Spot
        /// Where it ought to be by now, which is where it is unless the puck's in its way.
        var due: Spot
        /// It opens under the finger, from nothing, in this many beats. Put one down on top of the puck and the puck's nudged out from under it.
        var open = 0.0
        static let opening = 58.0
        /// There's a finger on it, and how many beats since there was.
        var down = true
        var gone = 0

        init(at spot: Spot) { at = spot; want = spot; was = spot; due = spot }
        /// How close the middle of the puck can come.
        var room: Double { open * (Size.hand + Size.puck) }
    }

    enum Seat: Sendable { case empty, person, owl }

    enum Phase: Equatable, Sendable {
        /// Nobody's touched it yet.
        case dark
        /// The puck's rolling out to somebody, or lying there until there's a hand at both ends.
        case serving(Side, from: Spot, beats: Int)
        case playing
        case over(Side, beats: Int)
    }

    /// What just happened, and how hard, from 0 to 1.
    enum News: Equatable, Sendable {
        case lamp(Spot)
        case hand(Side, at: Spot, hard: Double)
        case ring(Int, at: Spot, hard: Double)
        case wall(at: Spot, hard: Double)
        /// Whose point it is.
        case goal(Side, at: Spot)
        case won(Side)
        case owlCame(Side), owlWent(Side)
    }

    let night: Night
    let end: Double
    private(set) var puck = Puck()
    private(set) var hands = Both<Hand?>(near: nil, far: nil)
    private(set) var seats = Both(near: Seat.empty, far: .empty)
    private(set) var score = Both(near: 0, far: 0)
    private(set) var phase = Phase.dark
    /// 1 is the usual speed. It runs down to nothing when somebody's gone, and up again when they're back.
    private(set) var pace = 1.0
    private(set) var news: [News] = []

    private var owl: Owl
    private var clock = 0
    /// How long this match has been waiting to start. Nothing, once it has.
    private var early: Int? = 0
    /// When somebody last sat down.
    private var sat = 0
    /// Whose way it rolls if it stops dead on the line.
    private(set) var last = Side.near
    /// When it last touched a hand, or something else, and what. A push is one bump and not fifty.
    private var felt = Both(near: -999, far: -999), knocked = -999, knockedOn: Int?
    /// How much further it can be squeezed along before the next beat. Without this it's under one side of a hand and then out at the other.
    private var slack = 0.0

    init(night: Night, end: Double = Size.long) {
        self.night = night
        self.end = end
        owl = Owl(seed: UInt64(night.day))
        news.reserveCapacity(32)
    }

    /// Halfway through a match, with the puck wherever you like and nobody's hands on it yet. It's for the checks.
    init(night: Night, end: Double = Size.long, puck: Puck) {
        self.init(night: night, end: end)
        seats = Both(near: .person, far: .person)
        phase = .playing
        early = nil
        sat = -Self.chair
        self.puck = puck
    }

    // MARK: Fingers

    /// A finger comes down. The first one starts a match. If there's never a second, it's against the owl.
    mutating func land(_ side: Side, at spot: Spot) {
        switch phase {
        case .dark: begin(side)
        case .over(_, let beats) where beats >= Self.bow: begin(side)
        default: break
        }
        if seats[side] != .person {
            // He's won, and he's taking his bow. They can have his chair in a moment.
            if seats[side] == .owl, case .over(side, _) = phase { return }
            if seats[side] == .owl { news.append(.owlWent(side)) }
            seats[side] = .person
            hands[side] = nil
            sat = clock
        }
        take(side, at: spot)
    }

    /// Another of their fingers has got the ring now. Put one back down on your own ring and you've got hold of it again. Anywhere else, you get a new one.
    mutating func take(_ side: Side, at spot: Spot) {
        guard seats[side] == .person else { return }
        let at = reach(side, spot)
        if hands[side].map({ ($0.at - at).length > Size.hand }) ?? true { hands[side] = Hand(at: at) }
        move(side, to: at)
    }

    /// If it's moving, it's there, whatever we'd heard.
    mutating func move(_ side: Side, to spot: Spot) {
        guard seats[side] == .person, var hand = hands[side] else { return }
        hand.want = reach(side, spot)
        hand.down = true
        hand.gone = 0
        hands[side] = hand
    }

    mutating func lift(_ side: Side) {
        if seats[side] == .person { hands[side]?.down = false }
    }

    /// Somebody's rung up. It all stays where it is until everybody's got a finger down again.
    mutating func pause() {
        pace = 0
        for side in Side.allCases {
            lift(side)
            hands[side]?.gone = 3 * 480
        }
    }

    /// Somebody who's playing, and hasn't been seen for a few seconds.
    func missing(_ side: Side, for seconds: Int = 3) -> Bool {
        guard seats[side] == .person, let hand = hands[side] else { return false }
        if case .over = phase { return false }
        return !hand.down && hand.gone >= seconds * 480
    }

    // MARK: A match

    private mutating func begin(_ side: Side) {
        score = Both(near: 0, far: 0)
        // From the middle, or out of whichever goal it's still in.
        phase = .serving(side, from: puck.at, beats: 0)
        pace = 1
        early = 0
        // They were here a minute ago. Give them a chance to put their hand back.
        if hands[side.other]?.down == false { hands[side.other]?.gone = 3 * 480 }
    }

    /// An empty seat is the owl's, once it's clear nobody wants it. He never takes one halfway through.
    private mutating func fill() {
        guard let waited = early else { return }
        early = waited + 1
        for side in Side.allCases where seats[side.other] == .person && !missing(side.other) {
            guard seats[side] == .empty ? waited > Self.chair : missing(side) && waited > 4 * 480 else { continue }
            seats[side] = .owl
            hands[side] = Hand(at: home(side))
            owl.settle(home(.near))
            sat = clock
            news.append(.owlCame(side))
        }
    }

    /// Whoever sat down last has had time to. The owl's quicker.
    private var settled: Bool { clock - sat > (seats.near == .owl || seats.far == .owl ? Self.sitting : Self.chair) }

    /// It doesn't start until there's a hand at both ends.
    private var ready: Bool { early == nil || Side.allCases.allSatisfy { seats[$0] == .owl || hands[$0]?.down == true } }

    private mutating func goal(in side: Side) {
        let by = side.other
        score[by] += 1
        last = side
        puck.speed = .zero
        news.append(.goal(by, at: puck.at))
        if score[by] >= Self.toWin {
            phase = .over(by, beats: 0)
            news.append(.won(by))
        } else {
            phase = .serving(side, from: puck.at, beats: 0)
        }
    }

    // MARK: Time

    /// Some time goes by, and the hands get to where the fingers are now.
    mutating func run(_ beats: Int) {
        guard beats > 0 else { return }
        for beat in 1...beats {
            let part = Double(beat) / Double(beats)
            tick(Both(near: next(.near, part), far: next(.far, part)))
        }
        for side in Side.allCases { if let want = hands[side]?.want { hands[side]?.was = want } }
    }

    mutating func hearNews() -> [News] {
        guard !news.isEmpty else { return [] }
        defer { news.removeAll(keepingCapacity: true) }
        return news
    }

    /// Where a hand should be by the next beat.
    private mutating func next(_ side: Side, _ part: Double) -> Spot? {
        guard let hand = hands[side] else { return nil }
        guard seats[side] == .owl else { return hand.was + (hand.want - hand.was) * part }
        // He's playing in a game that's turned round to face him.
        let way = side.way, lead = score[side] - score[side.other]
        owl.look(at: Puck(at: puck.at * way, speed: puck.speed * way), from: hand.at * way, live: phase == .playing, lead: lead, end: end, beat: clock)
        let going = reach(side, owl.to * way) - hand.at, far = going.length, stride = owl.speed * Self.beat
        return far <= stride ? hand.at + going : hand.at + going * (stride / far)
    }

    private mutating func tick(_ next: Both<Spot?>) {
        clock += 1
        if phase == .playing, pace > 0 { play(next) } else { place(next) }
        if hands.near?.down == false { hands.near?.gone += 1 }
        if hands.far?.down == false { hands.far?.gone += 1 }
        switch phase {
        case .dark: break
        case .over(let side, let beats):
            phase = .over(side, beats: beats + 1)
            // Two minutes on and nobody's touching it. That's the lot for tonight.
            if beats > 120 * 480, hands.near?.down != true, hands.far?.down != true { self = Rink(night: night, end: end) }
        case .serving(let side, let from, let beats):
            fill()
            let to = serve(side), whole = 560.0, left = max(0, 1 - Double(beats) / whole)
            // It comes back off somebody's glasses, slower and slower, and goes under anything in its way.
            puck.at = to + (from - to) * (left * left * left)
            phase = .serving(side, from: from, beats: beats + 1)
            guard left == 0, seats.near != .empty, seats.far != .empty, settled, ready, !missing(.near), !missing(.far), clear(puck.at) || Double(beats) > whole + 160 else { break }
            uncover()
            early = nil
            last = side
            phase = .playing
            news.append(.lamp(puck.at))
        case .playing:
            // Somebody's gone to get a drink, or they've only just come. Everything slows down and waits for them.
            if missing(.near) || missing(.far) || !settled { pace = max(0, pace - 1.0 / 300); break }
            if pace == 0 { uncover() }
            pace = min(1, pace + 1.0 / 240)
        }
        // They're not coming back.
        if missing(.near, for: 90) || missing(.far, for: 90) { self = Rink(night: night, end: end) }
    }

    /// A finger that's been resting right on top of the puck gets its ring again from nothing, and that nudges it out from underneath.
    private mutating func uncover() {
        for side in Side.allCases where under(side, puck.at) > Self.hair { hands[side]?.open = 0 }
    }

    /// Hands go where they like while the puck's not in play.
    private mutating func place(_ next: Both<Spot?>) {
        steer(.near, next.near)
        steer(.far, next.far)
        put(.near, next.near, 1)
        put(.far, next.far, 1)
    }

    private mutating func put(_ side: Side, _ spot: Spot?, _ part: Double) {
        guard var hand = hands[side], let spot else { return }
        hand.at = spot
        hand.open = min(1, hand.open + part / Hand.opening)
        hands[side] = hand
    }

    /// How fast a hand's going, smoothed out over a couple of frames.
    private mutating func steer(_ side: Side, _ next: Spot?) {
        guard let next, var hand = hands[side] else { return }
        hand.speed += ((next - hand.due) * (1 / Self.beat) - hand.speed) * 0.11
        hand.due = next
        hands[side] = hand
    }

    // MARK: The puck

    private mutating func play(_ next: Both<Spot?>) {
        steer(.near, next.near)
        steer(.far, next.far)
        glide()
        slack = 4
        let time = Self.beat * pace
        func far(_ side: Side) -> Double { hands[side].flatMap { hand in next[side].map { ($0 - hand.at).length } } ?? 0 }
        // Cut the beat up until nothing moves more than two units at a go. Then nothing gets past anything, however fast it's going.
        let cuts = max(1, Int((max(puck.speed.length * time, far(.near), far(.far)) / 2).rounded(.up)))
        for left in (1...cuts).reversed() {
            // On from wherever the hand's got to, because it might have had to wait.
            func on(_ side: Side) -> Spot? {
                hands[side].flatMap { hand in next[side].map { hand.at + ($0 - hand.at) * min(1 / Double(left), 2 / max(2, ($0 - hand.at).length)) } }
            }
            nudge(1 / Double(cuts), time, Both(near: on(.near), far: on(.far)))
            if abs(puck.at.y) >= end { return goal(in: puck.at.y > 0 ? .near : .far) }
        }
    }

    /// It runs on for a good while. When it's nearly stopped it goes wherever the field's leaning.
    private mutating func glide() {
        let speed = puck.speed.length
        if speed < 160 { puck.speed += lean() * ((1 - speed / 160) * Self.beat * pace) }
        let now = puck.speed.length
        guard now > 0 else { return }
        let slower = max(0, now - (0.36 * now + 18) * Self.beat * pace)
        puck.speed = puck.speed * (slower / now)
    }

    /// Everything moves a very little, and then nothing's allowed to be on top of anything else.
    private mutating func nudge(_ part: Double, _ time: Double, _ next: Both<Spot?>) {
        let before = hands, start = puck.at
        put(.near, next.near, part)
        put(.far, next.far, part)
        let spot = slide(part * time), onNear = under(.near, spot), onFar = under(.far, spot)
        guard onNear > 0 || onFar > 0 else { return puck.at = spot }
        if let out = onNear > 0 && onFar > 0 ? pinched(spot) : shoved(spot, by: onNear > 0 ? .near : .far) { return puck.at = out }
        // It can't get out that fast. So whoever's pushing waits while it shoots along the edge, and gives way if it needs more room.
        hands = before
        if onNear <= 0 { put(.near, next.near, part) }
        if onFar <= 0 { put(.far, next.far, part) }
        let on = slide(part * time)
        give(.near, on)
        give(.far, on)
        if clear(on) { puck.at = on } else { (hands, puck) = (before, Puck(at: start)) }
    }

    /// Where the puck gets to by itself. It can be on two things at once, beside a post.
    private mutating func slide(_ time: Double) -> Spot {
        var spot = puck.at + puck.speed * time
        for _ in 0..<2 {
            let edge = edge(spot)
            guard edge.over > 0 else { break }
            spot += edge.out * edge.over
            bounce(edge, at: spot)
        }
        return spot
    }

    private mutating func give(_ side: Side, _ spot: Spot) {
        guard var hand = hands[side], under(side, spot) > 0 else { return }
        let away = hand.at - spot
        hand.at = reach(side, spot + away * ((hand.room + 0.01) / max(away.length, 1e-9)))
        hands[side] = hand
    }

    /// As near as makes no difference.
    private static let hair = 1e-7

    /// How far under a hand something is. Below nought it's clear.
    private func under(_ side: Side, _ spot: Spot) -> Double {
        guard let hand = hands[side] else { return -.infinity }
        return hand.room - (spot - hand.at).length
    }
    private func clear(_ spot: Spot) -> Bool { under(.near, spot) <= Self.hair && under(.far, spot) <= Self.hair }

    // MARK: Off the walls and the glass

    private mutating func bounce(_ edge: Edge, at spot: Spot) {
        let into = -puck.speed.dot(edge.out), fresh = clock - knocked > 14 || edge.ring != knockedOn
        (knocked, knockedOn) = (clock, edge.ring)
        guard into > 0 else { return }
        // When it's only leaning on something it comes to rest there.
        let lively = min(1, into / 60)
        if let ring = edge.ring {
            // Glass gives back a bit more than it gets.
            puck.speed = tamed(puck.speed + edge.out * (into + (into * 0.95 + min(70, into * 0.5)) * lively))
            if fresh, into > 12 { news.append(.ring(ring, at: spot - edge.out * Size.puck, hard: min(1, into / 700))) }
        } else {
            puck.speed += edge.out * (into + into * 0.9 * lively)
            if fresh, into > 12 { news.append(.wall(at: spot - edge.out * Size.puck, hard: min(1, into / 700))) }
        }
    }

    /// The harder you hit it the faster it goes, up to a point.
    private func tamed(_ speed: Spot) -> Spot {
        let now = speed.length, easy = 600.0, more = Self.quick - easy
        guard now > easy else { return speed }
        return speed * ((easy + more * (1 - exp((easy - now) / more))) / now)
    }

    // MARK: Hands

    private mutating func strike(_ side: Side, _ out: Spot, at spot: Spot) {
        guard let hand = hands[side] else { return }
        let opening = hand.open < 1 ? 200.0 : 0
        let into = (hand.speed - puck.speed).dot(out) + opening, fresh = clock - felt[side] > 24
        felt[side] = clock
        guard into > 0 else { return }
        puck.speed += out * (into * 1.6 - opening * 0.6)
        // Some of which way the hand was going rubs off, so it goes more or less where you meant.
        puck.speed += out.across * ((hand.speed - puck.speed).dot(out.across) * 0.2)
        puck.speed = tamed(puck.speed)
        if fresh, into > 12 { news.append(.hand(side, at: spot - out * Size.puck, hard: min(1, into / 1000))) }
    }

    /// There's a hand on it. It goes straight out if it can, and slips along the wall if it can't.
    private mutating func shoved(_ spot: Spot, by side: Side) -> Spot? {
        guard let hand = hands[side] else { return spot }
        let away = spot - hand.at, far = away.length
        let out = far > 0.001 ? away * (1 / far) : Spot(0, -side.way), free = hand.at + out * hand.room, was = puck.speed
        strike(side, out, at: free)
        if under(side.other, free) > Self.hair { return pinched(spot) }
        let edge = edge(free)
        return edge.over <= Self.hair ? free : slid(free + edge.out * edge.over, edge.out.across, from: side, was: was)
    }

    /// Squeezed against something that won't move, it goes whichever way is shorter. Hit nearly head on, it keeps going the way it was.
    private mutating func slid(_ spot: Spot, _ along: Spot, from side: Side, was: Spot) -> Spot? {
        guard let hand = hands[side] else { return spot }
        let off = (spot - hand.at).dot(along), going = was.dot(along), running = abs(off) < 30 && abs(going) > 30
        let back = -spot.y * along.y, wide = spot.x * along.x
        let turn = running ? going : abs(off) > 0.01 ? off : abs(back) > 1 ? back : wide, way = turn < 0 ? -1.0 : 1
        let fast = min(Self.quick, max(abs(going) * 0.9, hand.speed.length * 1.2 + 60))
        for way in running ? [way] : [way, -way] {
            guard let (to, along) = follow(spot, way, from: side) else { continue }
            puck.speed = along * fast
            return to
        }
        // Not in one go, then. It shoots out like a pip.
        puck.speed = along * (way * max(500, fast))
        return nil
    }

    /// Along the edge in half steps, until it's out from under the hand.
    private mutating func follow(_ spot: Spot, _ way: Double, from side: Side) -> (Spot, Spot)? {
        var spot = spot
        for step in 0...Int(slack * 2) {
            let edge = edge(spot), along = edge.out.across * way
            spot += edge.out * edge.over
            if under(side, spot) <= 0 || abs(spot.y) >= end {
                guard under(side.other, spot) <= Self.hair else { return nil }
                slack -= Double(step) / 2
                return (spot, along)
            }
            spot += along * 0.5
        }
        return nil
    }

    /// Between two hands it goes out at the side, if there's room at the side.
    private mutating func pinched(_ spot: Spot) -> Spot? {
        guard let near = hands.near, let far = hands.far else { return spot }
        let line = far.at - near.at, long = line.length, a = near.room * near.room, b = far.room * far.room
        guard long > 1 else { return nil }
        let shift = (a - b) / (2 * long * long), tall = (a + b) / 2 - long * long / 4 - shift * shift * long * long
        guard tall > 0 else { return nil }
        let middle = (near.at + far.at) * 0.5 + line * shift, side = line.across * (1 / long)
        let off = (spot - middle).dot(side), going = puck.speed.dot(side), turn = abs(off) > 0.01 ? off : going
        guard turn != 0 else { return nil }
        let out = side * (turn < 0 ? -1 : 1), to = middle + out * tall.squareRoot()
        let squeeze = abs((near.speed - far.speed).dot(line)) / long
        if clock - max(felt.near, felt.far) > 24, squeeze > 12 { news.append(.hand(turn * side.x > 0 ? .near : .far, at: to, hard: min(1, squeeze / 1000))) }
        felt = Both(near: clock, far: clock)
        puck.speed = out * min(Self.quick, max(abs(puck.speed.dot(out)), squeeze * 0.8 + 60))
        guard edge(to).over <= Self.hair, (to - spot).length <= slack else { return nil }
        slack -= (to - spot).length
        return to
    }
}
