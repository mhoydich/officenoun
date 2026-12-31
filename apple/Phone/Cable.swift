import Foundation

#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
/// What it takes to get in: the four letters the room goes by, and the six digits off the television.
struct Invitation: Codable, Equatable, Sendable {
    let code: String, number: String

    init(code: String, number: String) { (self.code, self.number) = (code, number) }
    /// The television shows them both as a square to point a camera at.
    init?(_ link: URL) {
        guard case .join(let code, let number)? = Route(url: link, today: 1, lessons: []) else { return nil }
        self.init(code: code, number: number)
    }
}

/// How it's going with the television.
enum Line: Equatable, Sendable { case quiet, looking, joining, on, off(Snag) }

/// What there is between this phone and the television. On the stage there's a made-up room on the other end of it.
@MainActor protocol Cable: AnyObject {
    var line: Line { get }
    /// Every television that's got a room open.
    var rooms: [DiscoveredHost] { get }
    /// Who the television says you are, in the colour it gave you.
    var me: PlayerIdentity { get }
    var world: ArcadeWorldSnapshot? { get }
    /// How many times it's told us how things are. Two in a row can be exactly the same, and they both count.
    var heard: Int { get }

    func look()
    func join(_ invitation: Invitation)
    /// Who you'd like to be.
    func called(_ badge: Badge)
    func send(_ action: ArcadeAction)
    func leave()
}
#else
/// The store's copy hasn't got the game on the television, so nobody's ever invited to it.
typealias Invitation = Never
#endif
