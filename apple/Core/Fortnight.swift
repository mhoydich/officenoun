import Foundation

/// Fourteen days, and which of them have a cross in. One a day, and a day's whatever the phone says it is.
struct Fortnight: Equatable, Sendable {
    static let count = 14
    /// The days with a cross, in the order they went in. They're numbers off a calendar and not off a clock,
    /// so a day is still the same day in another time zone, however long it was.
    private(set) var days: [Int] = []
    /// What day the phone says it is.
    private(set) var today: Int
    /// Somebody's had another go at a day that's done.
    private(set) var tried = false
    /// Nothing goes in on this day or any day before it. It's the last one that got a cross, unless the phone was wrong about that.
    private var since = 0

    /// What was saved might be anything, so it only keeps what makes sense.
    init(saved: String = "", today: Int = Self.day()) {
        self.today = today
        let parts = saved.split(separator: "|", omittingEmptySubsequences: false).map { $0.split(separator: ",").compactMap { Int($0) }.filter { (1..<100_000).contains($0) } }
        for day in parts.first ?? [] where days.count < Self.count && !days.contains(day) { days.append(day) }
        since = (parts.count > 1 ? parts[1].first : nil) ?? days.max() ?? 0
    }

    var saved: String { days.map(String.init).joined(separator: ",") + (since == days.max() ?? 0 ? "" : "|\(since)") }

    /// Every day has a number, and tomorrow's is one more. Midnight's wherever the phone thinks it is.
    static func day(at time: Date = .now, in zone: TimeZone = .autoupdatingCurrent) -> Int {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = zone
        let date = calendar.dateComponents([.year, .month, .day], from: time)
        // The same date somewhere that never changes its clocks, where a day is always as long as a day.
        calendar.timeZone = .gmt
        return Int(((calendar.date(from: date) ?? time).timeIntervalSince1970 / 86_400).rounded(.down))
    }

    /// It's this day now.
    mutating func wake(on day: Int = Self.day()) { if day != today { (today, tried) = (day, false) } }

    var full: Bool { days.count == Self.count }
    /// You've had your day off, so there's a clean sheet if you want one. The old one stays up until you do.
    private var again: Bool { full && today > since + 1 }
    /// Today's got its cross, or the phone says it's a day that's been and gone.
    var done: Bool { today <= since || days.contains(today) }

    /// Puts today's cross in. It won't go in twice.
    mutating func mark() -> Bool {
        if again { days = [] }
        guard !full, !done else {
            tried = true
            // Flying can take you back two days and no more. Further than that and the phone had it wrong last time, so carry on from here tomorrow.
            if today < since - 2 { since = today }
            return false
        }
        days.append(today)
        (since, tried) = (today, false)
        return true
    }

    private static let numbers = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen"]
    var says: String {
        if full { return again ? "fourteen. there’s plenty of pencil left." : "fourteen. take tomorrow off." }
        if tried { return "that’s today done." }
        guard done, !days.isEmpty else { return "the pencil’s on the string." }
        switch days.count {
        case 1: return "one. the pencil works. come back tomorrow."
        case 7: return "seven. halfway."
        default: return Self.numbers[days.count] + ". see you tomorrow."
        }
    }

    /// The cross in a box, the way it came out on the day.
    func cross(in box: Int) -> Cross { Cross(UInt32(truncatingIfNeeded: days[box]) &* 31 &+ UInt32(box)) }

    /// Two goes with a pencil at a box that's one across and one down. No two are the same, and the same one's there tomorrow.
    struct Cross: Equatable, Sendable {
        struct Dot: Equatable, Sendable { let x: Double, y: Double, press: Double }
        /// They go over the edge now and then, but never by more than this.
        static let reach = -0.08...1.08
        let strokes: [[Dot]]

        init(_ number: UInt32) {
            var dice = Dice(number)
            func off(_ most: Double) -> Double { Double(dice.between(-1000, 1000)) / 1000 * most }
            // Corner to corner, more or less, a bit tilted, and a bit over the edge now and then.
            let tilt = off(0.07), big = 1 + off(0.1), x = 0.5 + off(0.05), y = 0.5 + off(0.05)
            strokes = [1.0, -1.0].map { way in
                let from = (x: x - way * (0.31 * big + off(0.05)) + tilt, y: y - 0.33 * big + off(0.05))
                let to = (x: x + way * (0.32 * big + off(0.06)) - tilt, y: y + 0.34 * big + off(0.07))
                // A wrist goes round, so nothing it draws is quite straight.
                let bow = 0.035 + off(0.055), shake = Double(dice.between(0, 628)) / 100, heavy = 0.86 + off(0.12)
                let dx = to.x - from.x, dy = to.y - from.y
                return (0...28).map { i in
                    let t = Double(i) / 28, out = 4 * bow * t * (1 - t) + 0.006 * sin(shake + t * 17)
                    // Down hard, and off quickly.
                    let press = heavy * min(1, 0.55 + t * 5) * min(1, 0.3 + (1 - t) * 3.2)
                    return Dot(x: from.x + dx * t - dy * out, y: from.y + dy * t + dx * out, press: press)
                }
            }
        }
    }
}
