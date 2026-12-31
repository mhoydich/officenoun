#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// Never more notes than a hand could mean. A handful at once is a chord, and after that it's ten a second.
struct Strum: Sendable {
    private var left = 5.0
    private var clock: TimeInterval?
    private var last: [Int: TimeInterval] = [:]
    private static let handful = 5.0, pace = 10.0, again = 0.07

    mutating func lets(_ bar: Int, at time: TimeInterval) -> Bool {
        left = min(Self.handful, left + Self.pace * max(0, time - (clock ?? time)))
        clock = time
        guard left >= 1, time - (last[bar] ?? -.infinity) >= Self.again else { return false }
        left -= 1
        last[bar] = time
        return true
    }
}
#endif
