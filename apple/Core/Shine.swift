#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// How bright the light in your hand is. It goes up all at once and comes down slowly, and however much is going on, it never goes up more than three times in a second.
struct Shine: Sendable {
    struct Flare: Equatable, Sendable {
        /// How bright it gets, and how long before it's gone.
        let much: Double, lasts: TimeInterval
        /// Somebody else's colour, if it was somebody else's doing.
        var color: UInt32?
        /// How many more of them are coming. It's how a win goes on for a bit.
        var more = 0
    }
    struct Lit: Equatable, Sendable {
        /// From dark to as bright as it goes.
        var much = 0.0
        /// How much of that has only just happened.
        var hot = 0.0
        var color: UInt32?
        var stepped: Lit { Lit(much: (much * 400).rounded() / 400, hot: (hot * 400).rounded() / 400, color: color) }
    }

    /// Where it settles when nothing's happening.
    var rests = 0.0
    /// Everything slower and softer, for people who'd rather.
    var calm = false
    private var rest = 0.0
    private var clock: TimeInterval?
    private var now: Flare?, since = -TimeInterval.infinity
    private var next: Flare?
    /// What was still left of the last one when this one started, so it never dips on the way up.
    private var left = (much: 0.0, hot: 0.0)
    static let apart = 0.4, again = 0.68

    init() {}

    mutating func flare(_ flare: Flare, at time: TimeInterval) {
        // Too soon after the last one, so the best of them waits its turn.
        guard time - since >= Self.apart else {
            if flare.much > (next?.much ?? 0) { next = flare }
            return
        }
        left = glow(at: time)
        (now, since, next) = (flare, time, nil)
    }

    mutating func lit(at time: TimeInterval) -> Lit {
        let gone = min(0.25, max(0, time - (clock ?? time)))
        clock = max(clock ?? time, time)
        rest += (rests - rest) * (1 - exp(-gone / (rests > rest ? 0.3 : 0.6)))
        if let next, time - since >= Self.apart { flare(next, at: time) }
        if let now, now.more > 0, time - since >= Self.again { flare(Flare(much: now.much, lasts: now.lasts, color: now.color, more: now.more - 1), at: time) }
        let glow = glow(at: time)
        return Lit(much: min(1, rest + glow.much), hot: glow.hot, color: now?.color)
    }

    /// How far above where it rests, and how much of it's new.
    private func glow(at time: TimeInterval) -> (much: Double, hot: Double) {
        guard let now else { return (0, 0) }
        let soft = calm ? 0.35 : 1, up = calm ? 0.3 : 0.04, age = time - since
        func swell(_ from: Double, _ to: Double) -> Double {
            let top = max(from, to)
            return age < up ? from + (top - from) * max(0, age) / up : top * exp(-3 * (age - up) / now.lasts)
        }
        return (swell(left.much, (now.much - rest) * soft), swell(left.hot, now.much * soft))
    }

    /// How much light there is in a bar or a bell this long after it was hit. It's a third of a second before it starts to go,
    /// so however hard anybody's slapping it, that can't flash more than three times in a second either.
    static func struck(_ ago: TimeInterval, held: Bool = false, lasts: TimeInterval) -> Double {
        let left = ago < 0.34 ? 1 - 0.25 * max(0, ago) : 0.915 * exp((0.34 - ago) / lasts)
        return max(held ? 0.62 : 0, left < 0.01 ? 0 : left)
    }
}

extension Part {
    /// How bright it is to be here, with nothing going on. While you're drumming, that's up to you.
    func rests(loud: Double = 0) -> Double {
        switch self {
        case .stable, .quiz: 0.2
        case .paddock: 0.4
        case .gate: 0.1
        case .race: 0.2 + 0.74 * loud
        case .home(_, let place, _), .podium(let place, _): place == 1 ? 0.88 : 0.32
        case .rail, .nothing: 0.3
        case .glass: 0.24
        case .bells(_, let how):
            switch how {
            case .quiet: 0.26
            case .listen: 0.08
            case .ring: 0.5
            case .lovely: 0.75
            case .oops: 0.04
            }
        case .plates(let plates): plates.right != nil && plates.right == plates.yours ? 0.7 : 0.12
        }
    }

    /// There's so much light that anything written on it has to be dark.
    var bright: Bool { rests() > 0.6 }
}

extension Spark {
    /// What it does to the light.
    var flare: Shine.Flare? {
        switch self {
        case .game: .init(much: 0.55, lasts: 0.7)
        case .knock(let count): .init(much: 0.8 - 0.14 * Double(count), lasts: 0.6)
        case .gate: .init(much: 1, lasts: 1.1)
        case .surge: .init(much: 1, lasts: 0.9)
        case .front: .init(much: 0.95, lasts: 0.7)
        case .home(let place), .podium(let place): place == 1 ? .init(much: 1, lasts: 1.2, more: 2) : .init(much: 0.7, lasts: 0.8)
        case .bell: .init(much: 0.5, lasts: 0.55)
        case .yours: .init(much: 0.75, lasts: 0.8)
        case .lovely, .right: .init(much: 1, lasts: 1.1)
        case .beat: .init(much: 0.38, lasts: 0.4)
        case .note: .init(much: 0.3, lasts: 0.4)
        case .question: .init(much: 0.5, lasts: 0.6)
        case .hurry: .init(much: 0.35, lasts: 0.4)
        case .oops, .wrong: nil
        }
    }
}
#endif
