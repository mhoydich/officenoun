#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// There are only a million numbers, and a machine could try every one of them before the end of the evening. So wrong ones cost time.
struct Brake: Sendable {
    /// This many in a minute are only thumbs. After that the wait goes up a second at a time, and never to more than this many.
    static let thumbs = 5, most = 5
    private var wrong: [ContinuousClock.Instant] = []

    /// How long somebody waits for their answer. The right number waits as long as a wrong one would have, or the waiting would give it away.
    mutating func wait(right: Bool, at now: ContinuousClock.Instant = .now) -> Duration {
        wrong.removeAll { now - $0 >= .seconds(60) }
        let wait = min(Self.most, max(0, wrong.count - Self.thumbs + 1))
        if !right { wrong = wrong.suffix(Self.thumbs + Self.most - 2) + [now] }
        return .seconds(wait)
    }
}
#endif
