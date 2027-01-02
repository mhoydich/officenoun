import Foundation

/// Who's at the desk: the Office Noun for the day, the same one officenoun.xyz has on its front page.
/// These are the rules in public/ping/noun.js, and public/ping/vectors.json holds this file to them.
public enum DeskNoun {
    /// Day one, and the clock the office keeps. The day turns over at midnight in Los Angeles.
    public static let start = "2026-08-24"
    public static let zone = "America/Los_Angeles"
    public static let size = NounParts.size

    /// Where the Noun stands on the poster's 1080 by 1350 sheet, how big a square is, and where the desk's line starts beside it.
    public static let x = 81
    public static let y = 1234
    public static let cell = 3
    public static let line = 184

    /// The ink for each letter while nothing's happening, and while a ping is out.
    public static let pale: [Character: String] = ["0": "#e9dfca", "1": "#ddd3bd", "2": "#cfc5ae", "3": "#b9ae96", "g": "#efbcc4", "w": "#fbf6ea", "k": "#b9ae96"]
    public static let inked: [Character: String] = ["0": "#e2d8c3", "1": "#b5ab95", "2": "#5b5548", "3": "#25242a", "g": "#e8246f", "w": "#fbf6ea", "k": "#25242a"]

    /// One day's Noun: what it's wearing, for a screen reader, and 32 rows of 32 letters to print.
    public struct Noun: Equatable, Sendable {
        public let day: Int
        public let says: String
        public let rows: [String]
    }

    /// Which day of the office it is at `now`. Before day one it's still day one.
    public static func officeDay(_ now: Date) -> Int {
        var there = Calendar(identifier: .gregorian)
        there.timeZone = TimeZone(identifier: zone) ?? there.timeZone
        var plain = Calendar(identifier: .gregorian)
        plain.timeZone = TimeZone(secondsFromGMT: 0) ?? plain.timeZone
        let first = start.split(separator: "-").compactMap { Int($0) }
        let today = there.dateComponents([.year, .month, .day], from: now)
        guard first.count == 3,
              let from = plain.date(from: DateComponents(year: first[0], month: first[1], day: first[2])),
              let to = plain.date(from: DateComponents(year: today.year, month: today.month, day: today.day))
        else { return 1 }
        return max(1, Int((to.timeIntervalSince(from) / 86_400).rounded(.down)) + 1)
    }

    /// The same small shuffle the front page uses, so the same day deals the same Noun.
    private struct Dice {
        var state: UInt32

        mutating func roll() -> UInt32 {
            state = state &+ 0x6d2b_79f5
            var t = state
            t = (t ^ (t >> 15)) &* (t | 1)
            t ^= t &+ ((t ^ (t >> 7)) &* (t | 61))
            return t ^ (t >> 14)
        }

        mutating func pick(_ pool: [NounParts.Part]) -> NounParts.Part {
            pool[Int((UInt64(roll()) * UInt64(pool.count)) >> 32)]
        }
    }

    /// The Noun for an office day. It's always the whole Noun: body, then what it's wearing, then the head, then the noggles.
    /// Days one to ten were drawn by hand and can't be printed this way, so they're nil.
    public static func at(_ day: Int) -> Noun? {
        guard day > NounParts.heads.count else { return nil }
        var dice = Dice(state: UInt32(truncatingIfNeeded: UInt64(day) &* 2_654_435_761))
        let body = dice.pick(NounParts.bodies)
        let wearing = dice.pick(NounParts.accessories)
        let noggles = dice.pick(NounParts.glasses)
        let head = NounParts.heads[(day - 1) % NounParts.heads.count]

        var grid = [[Character]](repeating: [Character](repeating: ".", count: size), count: size)
        for part in [body, wearing, head, noggles] {
            for (r, row) in part.rows.enumerated() {
                for (c, letter) in row.enumerated() where letter != "." {
                    grid[part.top + r][part.left + c] = letter
                }
            }
        }
        let says = [head.label, noggles.label, wearing.label].filter { !$0.isEmpty }.joined(separator: ", ")
        return Noun(day: day, says: says, rows: grid.map { String($0) })
    }
}
