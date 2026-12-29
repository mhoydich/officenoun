import Foundation

/// What the owl says about it afterwards. He's been on nights for years and he's no good with names either.
enum Verdict {
    private static let lines: [Int: [String]] = [
        0: ["nobody. and they were all wearing badges.", "nobody. they’ll remember you, though."],
        1: ["one. well, now you know somebody.", "one. that’s how it starts."],
        2: ["two. enough for a meeting.", "two. that’s the whole night shift."],
        3: ["three. that’s a carpool.", "three. it’s a big building."],
        4: ["four. that’s a lunch table.", "four. they could tell you were trying."],
        5: ["five. that’s one hand.", "five. somebody will save you a seat."],
        6: ["six. i only know five.", "six. you’ll get a birthday card."],
        7: ["seven. somebody’s been reading the badges.", "seven. that took me a month."],
        8: ["eight. it took me a year.", "eight. they’ll want you on reception."],
        9: ["nine. i still call most of them steve.", "nine. are you sure it’s your first day?"],
        10: ["ten. you should have my job.", "ten. you can have tomorrow night."],
        11: ["eleven. i’ll put a word in for you.", "eleven. did you peek?"],
        12: ["twelve. i’m running out of lamps.", "twelve. that’s everybody i know."]
    ]

    /// About somebody nobody got. Whoever was doing them is in the room.
    static func ask(_ name: String, go: Int) -> String {
        // There's only one of him.
        let them = name == "bigfoot" ? name : "the " + name
        return ["who was \(them)?", "even i got \(them).", "i’d like a word with \(them)."][abs(go) % 3]
    }

    /// `go` is how many there have been tonight, so he doesn't say the same thing twice running.
    static func line(got: Int, go: Int) -> String {
        if let known = lines[got] { return known[abs(go) % known.count] }
        let count = NumberFormatter()
        count.locale = Locale(identifier: "en_US")
        count.numberStyle = .spellOut
        return "\(count.string(from: got as NSNumber) ?? "\(got)"). and what was your name again?"
    }
}
