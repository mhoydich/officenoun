#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// Who you are on the television: somebody from one of the museum's days, and what to call them.
struct Badge: Codable, Equatable, Sendable {
    static let letters = 18
    var day: Int
    /// What you typed. If you never have, you go by your department.
    var typed: String?

    init(day: Int, typed: String? = nil) { (self.day, self.typed) = (max(1, day), typed.flatMap(Self.tidy)) }

    var department: String { Roster.departments[(day - 1) % Roster.departments.count] }
    var name: String { typed ?? department }

    /// Everybody's somebody different, so a phone picks one for itself the first time and remembers.
    static func new(today: Int, avoiding taken: Set<String> = [], using dice: inout some RandomNumberGenerator) -> Badge {
        let days = Array(1...max(Roster.departments.count, today)), free = days.filter { !taken.contains(Badge(day: $0).department) }
        return Badge(day: (free.isEmpty ? days : free).randomElement(using: &dice) ?? 1)
    }

    /// Whoever's next along. After today it's the first day again.
    func next(_ way: Int, today: Int) -> Badge {
        let days = max(Roster.departments.count, today)
        return Badge(day: ((day - 1 + way) % days + days) % days + 1, typed: typed)
    }

    func called(_ name: String) -> Badge { Badge(day: day, typed: name) }

    /// The way the television would tidy it up, or nothing if there's nothing left.
    static func tidy(_ name: String) -> String? {
        let tidy = PlayerIdentity.sanitizedName(name, fallback: "").trimmingCharacters(in: .whitespaces)
        return tidy.isEmpty ? nil : tidy
    }
}
#endif
