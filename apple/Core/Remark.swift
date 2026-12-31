#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// What the owl's got to say about it. He'd rather you were looking at the television, so it's never much.
enum Remark {
    private static let places = ["first.", "second.", "third.", "fourth.", "fifth.", "sixth.", "seventh.", "eighth."]
    static func place(_ place: Int) -> String { places.indices.contains(place - 1) ? places[place - 1] : "home." }

    /// About a horse who's come home. `race` is so he doesn't say the same thing twice running.
    static func home(_ place: Int, race: Int) -> String {
        let lines: [[String]] = [
            ["he’ll be unbearable.", "he’d like you to know it was easy.", "he wants to see that again."],
            ["he held the door for somebody.", "so close he could smell it."],
            ["there’s a ribbon for that.", "he thought there were two."],
            ["he had a nice time.", "he ran his own race.", "he says he likes a steady beat."],
            ["he stopped to say hello.", "he saw a friend.", "he says he likes a steady beat."],
            ["nobody told him it was a race.", "he’s only here for the grass.", "he says he likes a steady beat."]
        ]
        let some = lines[min(max(1, place), lines.count) - 1]
        return some[abs(race) % some.count]
    }

    /// Who else was in it: whoever beat you, or, when it's all over, whoever you beat. If there was only you, there's nothing to say.
    static func rival(_ world: ArcadeWorldSnapshot, you: UUID) -> String? {
        switch world.room.activeGame {
        case .derby: rival(world.derby, world.room.players, you)
        case .quiz: rival(world.quiz, world.room.players, you)
        case .jam, .bells: nil
        }
    }

    private static func rival(_ race: DerbySnapshot, _ players: [PlayerIdentity], _ you: UUID) -> String? {
        guard let mine = race.picks[you], let place = race.standings.firstIndex(of: mine) else { return nil }
        /// The people behind the first of these that's got any.
        func behind(_ horses: ArraySlice<Int>) -> [String]? {
            horses.lazy.map { horse in players.filter { $0.id != you && !$0.isBot && race.picks[$0.id] == horse }.map(who) }.first { !$0.isEmpty }
        }
        if let them = behind(race.standings[..<place]) { return "\(all(them)) got there first." }
        guard race.phase == .finished, let them = behind(race.standings[(place + 1)...]) else { return nil }
        return place > 0 ? "you beat \(all(them)), though." : again(them)
    }

    private static func rival(_ quiz: QuizSnapshot, _ players: [PlayerIdentity], _ you: UUID) -> String? {
        guard quiz.phase == .podium else { return nil }
        let points = quiz.scores[you] ?? 0, others = quiz.playing(players).filter { $0.id != you }.map { (name: who($0), points: quiz.scores[$0.id] ?? 0) }
        guard let best = others.map(\.points).max() else { return nil }
        let them = others.filter { $0.points == best }.map(\.name)
        return best > points ? "\(all(them)) knew more." : best == points ? "\(all(them)) knew just as much." : again(them)
    }

    private static func again(_ names: [String]) -> String { "\(all(names)) want\(names.count > 1 ? "" : "s") another go." }
    private static func all(_ names: [String]) -> String {
        let numbers = ["two", "three", "four", "five", "six"]
        return switch names.count {
        case ...1: names.first ?? "nobody"
        case 2: names[0] + " and " + names[1]
        default: names[0] + " and " + (numbers.indices.contains(names.count - 3) ? numbers[names.count - 3] + " others" : "everybody else")
        }
    }

    /// What he calls people. Whoever's got the remote is the remote, because that's what it says on the television.
    static func who(_ somebody: PlayerIdentity) -> String {
        guard !somebody.isHost else { return "the remote" }
        let name = PlayerIdentity.sanitizedName(somebody.name, fallback: "somebody").lowercased().replacing("'", with: "’")
        // It's a department, not a thing.
        return name == "it" ? "i.t." : name
    }

    /// What it says on his card, the way the owl would read it out.
    static func card(_ horse: Int) -> String { RaceHorse.horse(horse).bio.lowercased().replacing("'", with: "’") }
    static func name(_ horse: Int) -> String { RaceHorse.horse(horse).name.lowercased() }

    static let letters = ["a", "b", "c", "d"]
    /// About an answer.
    static func answer(yours: Int?, right: Int, round: Int) -> String {
        let letter = letters.indices.contains(right) ? letters[right] : "none of them"
        guard let yours else { return "it was \(letter). you were thinking." }
        if yours == right { return ["you knew that.", "look at you.", "that’s right.", "you’ve been reading the labels."][abs(round) % 4] }
        return ["it was \(letter).", "it was \(letter). i’d have said that too.", "it was \(letter). nobody saw.", "it was \(letter). it’s a big museum."][abs(round) % 4]
    }

    /// About all of them.
    static func podium(_ place: Int, of many: Int) -> String {
        if many < 2 { return "you’re the best in the room." }
        return switch place {
        case 1: "you can hold the torch next time."
        case 2: "that’s nearly all of them."
        case many: "you were very good company."
        default: "that’s better than i did."
        }
    }
}
#endif
