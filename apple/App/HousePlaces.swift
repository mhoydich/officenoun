import Foundation

/// Where everybody is on the wall, from -0.7 on the left to 0.7 on the right, so that's where they're heard from.
/// It never goes further than that, because somebody's always got the wrong end of the sofa.
/// The pictures know all this better than anybody. These are their numbers, so if somebody's moved in a picture, move them here.
enum HousePlaces {
    /// A sheet's 1920 across.
    static func side(_ x: Double) -> Float { Float(max(-0.7, min(0.7, (x - 960) / 960))) }

    /// The door on the front page: everybody comes in and goes out by it. It's where the museum's heard from as well. (`BigRoomFloor.door`, square 104, six to a square.)
    static let door = side(624)

    /// The owl. He's on the door at first (`BigRoomOwl`), and behind his desk for the bells (`BigBells`).
    static func owl(_ game: ArcadeGameID?) -> Float {
        switch game {
        case nil: side(744)
        case .bells: side(864)
        case .derby, .jam, .quiz: 0
        }
    }

    /// One of the six bells. They're in a row, about 280 apart, and everybody's own are together. (`BigBellsPlan`)
    static func bell(_ bell: Int, among players: [PlayerIdentity]) -> Float {
        let shares = Shares.phones(players).map { Shares.bells(for: $0.id, among: players) }
        // Bells are next to whichever others the same person's got, and the lowest are on the left.
        let first = (0..<ArcadeEngine.bellCount).map { bell in shares.filter { $0.contains(bell) }.compactMap(\.first).min() ?? bell }
        let order = first.indices.sorted { (first[$0], $0) < (first[$1], $1) }
        return side(960 + (Double(order.firstIndex(of: bell) ?? 0) - 2.5) * 280)
    }

    /// One of the sixteen windows on a floor of the building. (`BigLightsFront`)
    static func window(_ step: Int) -> Float { side(96 + (Double(step) + 0.5) * 108) }

    /// Somebody who's playing. Nobody in particular is in the middle.
    static func side(of who: UUID?, in world: ArcadeWorldSnapshot, _ game: ArcadeGameID?) -> Float {
        let players = world.room.players
        guard let who, let game else { return 0 }
        switch game {
        case .derby:
            // At the door of whichever horse they've picked. The doors are 288 wide, and two people at one of them are at most 124 apart. (`BigRaceStable`)
            guard let door = world.derby.runners.firstIndex(where: { $0.supporterIDs.contains(who) }) else { return 0 }
            let there = world.derby.runners[door].supporterIDs.filter { one in players.contains { $0.id == one } }
            return side(96 + 288 * (Double(door) + 0.5) + row(there.firstIndex(of: who) ?? 0, of: there.count, 124, within: 330))
        case .jam, .quiz:
            // Along the roof, in the order they came in. (`BigLightsRoof`.) The questions are the same until somebody's drawn them.
            let phones = Shares.phones(players).map(\.id)
            return side(964 + (phones.firstIndex(of: who).map { row($0, of: phones.count, 250, within: 1180) } ?? 0))
        case .bells:
            let own = Shares.bells(for: who, among: players)
            return own.isEmpty ? 0 : own.reduce(0) { $0 + bell($1, among: players) } / Float(own.count)
        }
    }

    /// How far from the middle somebody in a row is.
    private static func row(_ place: Int, of count: Int, _ gap: Double, within: Double) -> Double {
        (Double(place) - Double(count - 1) / 2) * min(gap, within / Double(max(1, count - 1)))
    }

    /// Everybody with a horse, from left to right.
    static func rail(_ world: ArcadeWorldSnapshot) -> [UUID] { world.derby.runners.flatMap(\.supporterIDs) }
}
