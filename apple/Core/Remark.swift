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
            ["he had a nice time.", "he ran his own race."],
            ["he stopped to say hello.", "he saw a friend."],
            ["nobody told him it was a race.", "he’s only here for the grass."]
        ]
        let some = lines[min(max(1, place), lines.count) - 1]
        return some[abs(race) % some.count]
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
