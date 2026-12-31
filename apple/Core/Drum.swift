#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// Two thumbs, and what the horse makes of them. He tires at a steady rate, so what counts is keeping it up, and keeping time.
/// How loud you are is how hard he tries and how bright your phone is. It's all one number.
struct Drum: Sendable {
    /// From nothing to everything you've got.
    private(set) var loud = 0.0
    /// How evenly the last few came down, from any old how to like a clock.
    private(set) var steady = 0.0
    /// How many of those have reached him. He forgets at the rate the television says he does.
    private(set) var given = 0.0
    private var beats = 0.0
    private var clock: TimeInterval?
    private var last = -TimeInterval.infinity
    private var sent = -TimeInterval.infinity
    /// The last three, how long two of them take, and how far out you've been lately.
    private var landed: [TimeInterval] = [], pace = 0.0, off = 1.0

    /// About a second's worth of drumming is what counts as how you're doing now.
    private static let memory = 0.9
    /// Two thumbs that land together are one beat, and so is the flat of your hand.
    private static let together = 0.035
    /// If it's been this long you've stopped, and whatever time you were keeping has gone.
    private static let rest = 1.2
    /// What one full cheer's worth, and how fast it goes. They're the television's rules.
    private static let worth = 0.16, tires = 0.32
    /// However hard you're at it, the room only hears from you this often.
    static let often = 0.2

    /// A thumb's come down. Leaving it there does nothing.
    mutating func touch(at time: TimeInterval) {
        pass(to: time)
        guard time - last > Self.together else { return }
        last = time
        beats += 1 / Self.memory
        listen(at: time)
        loud = Self.loud(beats, steady)
    }

    /// Two at a time, so that long and short, long and short is as good a beat as any. That's what a gallop is.
    private mutating func listen(at time: TimeInterval) {
        if let before = landed.last, time - before > Self.rest { (landed, pace, off) = ([], 0, 1) }
        landed.append(time)
        if landed.count > 3 { landed.removeFirst() }
        guard landed.count == 3 else { return }
        let two = landed[2] - landed[0]
        guard pace > 0 else { pace = two; return }
        off += (min(1, abs(two - pace) / pace) - off) * 0.28
        pace += (two - pace) * 0.35
        steady = min(1, max(0, (0.16 - off) / 0.11))
    }

    /// Call this as often as you like. Now and then there's a cheer to send, and this is how big.
    mutating func cheer(at time: TimeInterval) -> Double? {
        pass(to: time)
        let short = loud - given
        guard short > 0.1, time - sent >= Self.often else { return nil }
        let much = min(1, short / Self.worth)
        (sent, given) = (time, given + much * Self.worth)
        return much
    }

    private mutating func pass(to time: TimeInterval) {
        let gone = max(0, time - (clock ?? time))
        clock = max(clock ?? time, time)
        beats *= exp(-gone / Self.memory)
        given = max(0, given - gone * Self.tires)
        if time - last > Self.rest { steady = 0 }
        loud = Self.loud(beats, steady)
    }

    /// Three a second is what a grandmother can do, and it's worth most of it. Five's a child, and there's not much to be had after that.
    /// The last fifth is for keeping time, so it isn't always whoever's got the quickest thumbs.
    private static func loud(_ beats: Double, _ steady: Double) -> Double { (1 - exp(-pow(beats / 2.2, 1.6))) * (0.8 + 0.2 * steady) }
}
#endif
