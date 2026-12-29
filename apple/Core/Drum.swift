import Foundation

/// Two thumbs, and what the horse makes of them. He tires at a steady rate, so what counts is keeping it up.
/// How loud you are is how hard he tries and how bright your phone is. It's all one number.
struct Drum: Sendable {
    /// From nothing to everything you've got.
    private(set) var loud = 0.0
    /// How many of those have reached him. He forgets at the rate the television says he does.
    private(set) var given = 0.0
    private var beats = 0.0
    private var clock: TimeInterval?
    private var last = -TimeInterval.infinity
    private var sent = -TimeInterval.infinity

    /// About a second's worth of drumming is what counts as how you're doing now.
    private static let memory = 0.9
    /// Two thumbs that land together are one beat, and so is the flat of your hand.
    private static let together = 0.035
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
        loud = Self.loud(beats)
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
        loud = Self.loud(beats)
    }

    /// Five a second is what a child can do, and it's worth most of it. Eight's a grown-up, and there's not much to be had after that.
    private static func loud(_ beats: Double) -> Double { 1 - exp(-pow(beats / 4.2, 1.3)) }
}
