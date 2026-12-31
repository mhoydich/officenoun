#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// What went wrong on the way in, or afterwards. The other end says it in its own words, and this is how to tell which it was.
enum Snag: Equatable, Sendable {
    case wrongNumber, full
    /// The television thinks you're still there from before.
    case twice
    /// There's no such room, or not any more.
    case missing
    /// You were in, and now you're not.
    case lost
    /// Somebody's said no to looking round the network.
    case notAllowed

    init(_ reason: String) {
        let said: [(String, Snag)] = [("PolicyDenied", .notAllowed), ("-65570", .notAllowed), ("PIN", .wrongNumber), ("full", .full), ("already in the room", .twice), ("find room", .missing)]
        self = said.first { reason.contains($0.0) }?.1 ?? .lost
    }
}
#endif
