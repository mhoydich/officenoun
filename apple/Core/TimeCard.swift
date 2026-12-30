import Foundation

/// Today's time card. You're somebody new every day, so there's a new one every day, and it's stamped each time you come in.
/// It stays on this phone.
struct TimeCard: Codable, Equatable, Sendable {
    /// The last day you were in, counted the way the office counts them. Nought is never.
    private(set) var day = 0
    /// When you came in, today only.
    private(set) var stamps: [Date] = []
    /// How many times you've been in, ever.
    private(set) var visits = 0
    /// Room on a card for this many. After that the first ones have to go.
    static let most = 12

    /// What there is to say about it, once.
    struct Arrival: Equatable, Sendable {
        let day: Int
        let stamps: [Date]
        /// The days nobody saw you, oldest first. Somebody clocked in on every one of them.
        let missed: ClosedRange<Int>?
        /// Everybody who's new since you were last here, and today's is one of them.
        var new: Int { (missed?.count ?? 0) + 1 }
    }

    /// You've just come in.
    mutating func stamp(at now: Date) -> Arrival {
        let today = OfficeCalendar.day(at: now), last = day
        // A clock that's gone backwards hasn't made anybody miss anything.
        let missed = last > 0 && today - last > 1 ? (last + 1)...(today - 1) : nil
        if today != last { stamps = [] }
        day = today
        stamps = Array((stamps + [now]).suffix(Self.most))
        visits += 1
        return Arrival(day: today, stamps: stamps, missed: missed)
    }

    /// Nobody's asked for anything the first time they come in.
    var isNew: Bool { visits < 2 }

    /// The time on the office wall, the way a time clock prints it.
    static func time(_ stamp: Date) -> String {
        let parts = OfficeCalendar.calendar.dateComponents([.hour, .minute], from: stamp), hour = parts.hour ?? 0
        return "\(hour % 12 == 0 ? 12 : hour % 12):" + String(format: "%02d", parts.minute ?? 0) + (hour < 12 ? " am" : " pm")
    }
}

/// Who gets a card on the way in, and when they don't.
/// It's once each time you come in out of nowhere, and never if somebody sent you: a link's for something, and you'd like to get to it.
struct Doorstep: Equatable, Sendable {
    private(set) var shown = false
    private(set) var sent = false

    /// A link, or a call from the desk. It can turn up a moment before you do.
    mutating func sentFor() { sent = true }
    /// You've gone, so the next time's another time.
    mutating func gone() { self = Doorstep() }

    /// True if there's a card. The first time you ever come in it's dark, he finds the switch, and that's the opening.
    /// If you're listening instead of looking, you're told, and there's nothing in your way.
    mutating func knock(regular: Bool, dark: Bool, listening: Bool) -> Bool {
        guard regular, dark, !listening, !sent, !shown else { return false }
        shown = true
        return true
    }
}

/// Under three seconds, all of it: a card in the dark, somebody on it, a stamp, and then the lamp.
/// It's worked out from the time and nothing else, so it can't run on, and touching it only ever makes it shorter.
enum Opening {
    /// How much of everything there is to see.
    struct Sight: Equatable, Sendable {
        /// The card, up from under the floor.
        var card = 0.0
        /// How much light there is on it. If you've sent it away, that goes first, so nothing on it races past you.
        var lit = 1.0
        /// How far they've walked into its window.
        var walk = 0.0
        /// Which of the people you missed is in the window. Nought is the first, and one is today's.
        var flick = 1.0
        /// The stamp, coming down and then there, and how far the card's given under it.
        var stamp = 0.0, give = 0.0
        /// The line about what's on.
        var line = 0.0
        /// From the card to their place on the floor.
        var step = 0.0
        /// How dark the room is behind it.
        var dark = 1.0
    }

    /// Long enough for a link to say it's coming. There's nothing to see until then but a pair of glasses.
    static let hush = 0.3
    static let speaks = 0.85
    /// When the clock hits the card, which is when you hear it and feel it.
    static let stamps = 1.22
    /// When it's all been said and they step down off the card.
    static let leaves = 2.3
    static let handover = 0.62
    static let whole = leaves + handover
    /// If you'd rather not wait.
    static let hurried = 0.34

    /// What it looks like `age` seconds in. `left` is when somebody touched it, if anybody did.
    static func sight(_ age: Double, left: Double? = nil, missed: Bool = false, still: Bool = false) -> Sight {
        let going = min(left ?? leaves, leaves), length = left == nil || going == leaves ? handover : hurried
        let off = part(age, going, length)
        var sight = Sight()
        if still {
            // Nothing moves. It's there, and then it's gone.
            let there = part(age, hush, 0.2) * (1 - off)
            sight = Sight(card: there, walk: 1, flick: 1, stamp: 1, line: there * (1 - part(age, going, length * 0.5)), step: 0, dark: 1 - off)
            return sight
        }
        sight.card = going < hush ? 0 : out(part(age, hush, 0.42)) * (1 - into(off))
        sight.lit = going == leaves ? 1 : 1 - smooth(part(age, going, length * 0.5))
        sight.walk = part(age, hush + 0.3, 0.5)
        sight.flick = missed ? part(age, hush + 0.2, 0.55) : 1
        // If you've already sent the card away, the clock's got nothing to hit.
        if going > stamps {
            sight.stamp = into(part(age, stamps - 0.06, 0.06))
            // Down at once, and back up slower. It's a heavy clock and a small card, so nothing bounces.
            sight.give = age < stamps ? 0 : min(part(age, stamps - 0.01, 0.03), 1 - smooth(part(age, stamps + 0.03, 0.18)))
        }
        sight.line = part(age, speaks, 0.3) * (1 - part(age, going, length * 0.5))
        sight.step = smooth(off)
        sight.dark = 1 - smooth(part(age, going + length * 0.3, length * 0.7))
        return sight
    }
    /// When it's all over, and somebody's standing in the room.
    static func ends(left: Double? = nil) -> Double {
        let going = min(left ?? leaves, leaves)
        return going + (left == nil || going == leaves ? handover : hurried)
    }
    static func isOver(_ age: Double, left: Double?) -> Bool { age >= ends(left: left) }

    private static func part(_ age: Double, _ from: Double, _ length: Double) -> Double { min(1, max(0, (age - from) / length)) }
    private static func smooth(_ x: Double) -> Double { x * x * (3 - 2 * x) }
    private static func out(_ x: Double) -> Double { 1 - pow(1 - x, 3) }
    private static func into(_ x: Double) -> Double { x * x }
}
