import Foundation

/// One go: sixty seconds, and whoever's next through the door. It knows nothing about lamps or sounds. It only says what's just happened.
struct Minute: Sendable {
    enum Phase: Equatable, Sendable { case waiting, counting, playing, paused, over }
    enum News: Equatable, Sendable {
        /// Three soft taps, and then the light goes on.
        case tap(Int), begin
        /// It came off the forehead before we'd started.
        case neverMind
        case got, missed
        /// The next one sets off, and the next one's here.
        case next, here
        /// Ten, nine, eight.
        case last(Int)
        case paused, over
    }
    struct Met: Equatable, Sendable {
        let who: Starter
        let got: Bool
    }

    static let length = 60.0
    /// Between one and the next: long enough to see it go, and then to see somebody walk in.
    private static let going = 0.25, coming = 0.7

    private(set) var phase = Phase.waiting
    private(set) var left = Self.length
    private(set) var met: [Met] = []
    private let line: [Starter]
    private var clock: TimeInterval?
    private var raise = Raise(), nod = Nod()
    /// Counting in.
    private var held = false, taps = 0, nextTap = 0.0
    /// Nobody can be guessed until they're here, which is one of the reasons nothing counts twice.
    private var here = false, away = false, counted = false
    private var leaves: TimeInterval?, arrives = 0.0
    private var told = 11

    /// If somebody's put it to the next forehead before anybody's said whose turn it is, that's them ready.
    init(_ line: [Starter], after last: Minute? = nil) {
        self.line = line
        if let last, last.phase == .over { raise = last.raise }
    }

    /// Whoever's in front of you, or on their way.
    var now: Starter { line[min(met.count, line.count - 1)] }
    var got: Int { met.count { $0.got } }
    /// How far they've tipped it, so that they can hear it.
    var tipped: Double { phase == .playing && here ? nod.tipped : 0 }
    /// They're ready, but they've got it on its side.
    var sideways: Bool { (phase == .waiting || phase == .paused) && raise.sideways }

    /// Call this as often as you like, with which way is down if the phone knows.
    mutating func pass(to time: TimeInterval, down: SIMD3<Double>? = nil) -> [News] {
        let step = min(0.25, max(0, time - (clock ?? time)))
        clock = time
        switch phase {
        case .waiting, .paused:
            guard let down, raise.feel(down, at: time) else { return [] }
            return count(from: time, held: true)
        case .counting:
            if let down { _ = raise.feel(down, at: time) }
            return !held || raise.up ? tap(at: time) : notYet()
        case .playing: return play(step, time, down)
        case .over:
            if let down { _ = raise.feel(down, at: time) }
            return []
        }
    }

    /// The bottom half is got it and the top half is no idea. Before it's started, anywhere is start.
    mutating func touch(top: Bool, at time: TimeInterval) -> [News] {
        switch phase {
        case .waiting, .paused: count(from: time, held: false)
        // They nodded, and a friend touched it as well. It's still the last answer.
        case .playing: time - arrives > 0.3 ? answer(!top, at: time) : []
        case .counting, .over: []
        }
    }

    /// The phone's ringing, or somebody's put the app away.
    mutating func pause() -> [News] {
        switch phase {
        case .playing: return stop()
        case .counting:
            raise = Raise()
            return notYet()
        case .waiting, .paused, .over: return []
        }
    }

    // MARK: Counting in

    private mutating func count(from time: TimeInterval, held: Bool) -> [News] {
        (phase, self.held, taps, nextTap) = (.counting, held, 0, time)
        return tap(at: time)
    }

    private mutating func notYet() -> [News] {
        phase = left == Self.length && met.isEmpty ? .waiting : .paused
        return [.neverMind]
    }

    private mutating func tap(at time: TimeInterval) -> [News] {
        guard time >= nextTap else { return [] }
        taps += 1
        // If it was a touch that started it, they've still got to get it to their forehead.
        nextTap += held ? 0.62 : 0.9
        guard taps > 3 else { return [.tap(taps)] }
        phase = .playing
        nod = held ? Nod(raise.smooth) : Nod(reading: raise.swung == nil)
        (here, arrives, away, counted, leaves) = (true, time, false, false, nil)
        return [.begin]
    }

    // MARK: The minute

    private mutating func play(_ step: TimeInterval, _ time: TimeInterval, _ down: SIMD3<Double>?) -> [News] {
        var news: [News] = []
        left -= step
        let sign = down.flatMap { nod.feel($0, at: time) }
        switch sign {
        case .floor, .ceiling:
            // Nobody's guessed in half a second. If it started before that, it's a friend's touch being nodded at.
            if nod.upright - arrives > 0.5 { news = answer(sign == .floor, at: time) }
            (away, counted) = (true, !news.isEmpty)
        case .back:
            (away, counted) = (false, false)
        case .gone(let since, let mistaken):
            // Give back the time it's been gone, and the answer if it wasn't one.
            if mistaken, counted { met.removeLast() }
            left = min(Self.length, left + time - since)
            return stop()
        case nil: break
        }
        if let when = leaves, time >= when {
            leaves = nil
            // Nobody sets off if it'll be over before they get here.
            if left > arrives - time { news.append(.next) }
        }
        if !here, !away, time >= arrives {
            (here, arrives) = (true, time)
            news.append(.here)
        }
        let second = Int(left.rounded(.up))
        if left > 0, second < told {
            told = second
            news.append(.last(second))
        }
        // If they're halfway through a nod, let them finish it.
        guard left <= 0, abs(tipped) < 20 || left < -0.4 else { return news }
        if here { met.append(Met(who: now, got: false)) }
        (phase, left, raise) = (.over, 0, Raise())
        return news + [.over]
    }

    private mutating func answer(_ got: Bool, at time: TimeInterval) -> [News] {
        guard here else { return [] }
        met.append(Met(who: now, got: got))
        (here, leaves, arrives) = (false, time + Self.going, time + Self.coming)
        return [got ? .got : .missed]
    }

    private mutating func stop() -> [News] {
        (phase, raise, here, leaves) = (.paused, Raise(), false, nil)
        told = min(11, Int(left.rounded(.up)))
        return [.paused]
    }
}
