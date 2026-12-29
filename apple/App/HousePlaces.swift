import Foundation

/// Where everybody is on the wall, from -0.7 on the left to 0.7 on the right, so that's where they're heard from.
/// It never goes further than that, because somebody's always got the wrong end of the sofa.
/// The pictures know all this better than anybody. These are their numbers, so if somebody's moved in a picture, move them here.
enum HousePlaces {
    /// A sheet's 1920 across.
    static func side(_ x: Double) -> Float { Float(max(-0.7, min(0.7, (x - 960) / 960))) }

    /// The door on the front page: everybody comes in and goes out by it. It's where the museum's heard from as well. (`BigRoomFloor.door`, square 104, six to a square.)
    static let door = side(624)

    /// The owl. He's on the door at first (`BigRoomKeeper`), and behind his desk for the bells (`BigBells`).
    /// For the questions he's big, and off to one side, and once they've started he's at the left end of the row (`BigQuiz`).
    static func owl(_ game: ArcadeGameID?, in world: ArcadeWorldSnapshot) -> Float {
        switch game {
        case nil: side(744)
        case .bells: side(864)
        case .quiz: side(world.quiz.phase == .lobby ? 275 : questions(answering(world), world.quiz.scores).owl)
        case .derby, .jam: 0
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
            return stable(who, in: world)
        case .jam:
            // Along the roof, in the order they came in. If there's a lot of them they start further left, to keep out of the way of the number. (`BigLightsRoof`)
            let phones = Shares.phones(players), wide = min(250 * Double(phones.count - 1), 1150)
            return phones.firstIndex { $0.id == who }.map { side(min(964, 1500 - wide / 2) + row($0, of: phones.count, 250, within: 1150)) } ?? 0
        case .bells:
            let own = Shares.bells(for: who, among: players)
            return own.isEmpty ? 0 : own.reduce(0) { $0 + bell($1, among: players) } / Float(own.count)
        case .quiz:
            let all = answering(world)
            guard let place = all.firstIndex(of: who) else { return 0 }
            guard world.quiz.phase == .lobby else { return side(questions(all, world.quiz.scores).people[place]) }
            // Until he's asked them something they're standing to one side of him. (`BigQuizPlaces`)
            let square = all.count < 6 ? 8.0 : all.count < 8 ? 7 : 6
            return side(1182 + row(place, of: all.count, square * 31, within: 1284 - square * 23))
        }
    }

    /// At the door of whichever horse they've picked, and that's where they stay when he's running. The doors are 288 wide, and people are at most 124 apart.
    /// If there's a lot of them they spread out until they get to somebody else's. (`RaceStable.stand`)
    private static func stable(_ who: UUID, in world: ArcadeWorldSnapshot) -> Float {
        let here = Set(world.room.players.map(\.id)), doors = world.derby.runners.prefix(6).map { $0.supporterIDs.filter(here.contains) }
        guard let door = doors.firstIndex(where: { $0.contains(who) }), let place = doors[door].firstIndex(of: who) else { return 0 }
        func middle(_ i: Int) -> Double { 96 + 288 * (Double(i) + 0.5) }
        let taken = doors.indices.filter { !doors[$0].isEmpty }, many = doors[door].count
        let low = taken.last { $0 < door }.map { (middle($0) + middle(door)) / 2 } ?? 116, high = taken.first { $0 > door }.map { (middle($0) + middle(door)) / 2 } ?? 1824
        let room = high - low - 120, half = min(124 * Double(many - 1), room) / 2 + 60
        return side(min(high - half, max(low + half, middle(door))) + row(place, of: many, 124, within: room))
    }

    /// Everybody with a horse, from left to right.
    static func rail(_ world: ArcadeWorldSnapshot) -> [UUID] { world.derby.runners.flatMap(\.supporterIDs) }

    /// Whoever's answering, and whoever's winning is next to the owl. The remote's only one of them if it's said something, or there's nobody else. (`BigQuizNight`)
    private static func answering(_ world: ArcadeWorldSnapshot) -> [UUID] {
        let quiz = world.quiz, alone = Shares.phones(world.room.players).isEmpty
        let some = world.room.players.filter { !$0.isBot && (!$0.isHost || alone || quiz.answers[$0.id] != nil || quiz.streaks[$0.id] != nil) }.map(\.id)
        return some.enumerated().sorted { a, b in
            let (one, other) = (quiz.scores[a.element] ?? 0, quiz.scores[b.element] ?? 0)
            return one == other ? a.offset < b.offset : one > other
        }.map(\.element)
    }

    /// The owl, and then everybody. Two people who are level stand a bit closer together, unless everybody's level. (`BigQuizPlaces`)
    private static func questions(_ all: [UUID], _ scores: [UUID: Int]) -> (owl: Double, people: [Double]) {
        let square = all.count < 8 ? 8.0 : 7, half = square * 11.5, first = 104 + half + square * (all.count < 7 ? 5 : 3)
        let level = zip(all, all.dropFirst()).map { scores[$0] ?? 0 == scores[$1] ?? 0 }, gaps = level.map { $0 && level.contains(false) ? 0.8 : 1 }, wide = gaps.reduce(0, +)
        let apart = min(square * 31, (1648 - first - half) / max(1, wide)), owl = 1040 - (80 + first + wide * apart + half) / 2
        return (owl, gaps.reduce(into: [owl + first]) { $0.append($0[$0.count - 1] + $1 * apart) })
    }

    /// How far from the middle somebody in a row is.
    private static func row(_ place: Int, of count: Int, _ gap: Double, within: Double) -> Double {
        (Double(place) - Double(count - 1) / 2) * min(gap, within / Double(max(1, count - 1)))
    }
}
