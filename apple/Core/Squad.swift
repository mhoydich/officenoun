import Foundation

/// Who's sat down at the long table, who's on the way in and who's on the way home.
/// There are six chairs down each side. At the far end there's room for somebody to stand.
struct Squad: Equatable, Sendable {
    static let chairs = 12
    /// Where the thirteenth goes, seeing as nobody's kept him a chair.
    static let end = 12
    /// You're whoever the museum's visitor is today, and you always sit down first.
    static let you = "you"

    struct Guest: Equatable, Sendable {
        let name: String
        let place: Int
        /// How long it is before you see him, how long he's walking, and how long it takes him to get up on the chair. All in seconds.
        let late: Double, walk: Double, climb: Double
        /// He's here, or he means to be. If he isn't staying he's going.
        fileprivate(set) var staying = true
        /// When he last changed his mind, and how far along he was.
        fileprivate(set) var since: Double
        fileprivate var was = 0.0

        var long: Double { late + walk + climb }
        /// When he'll have sat down, or did.
        var arrives: Double { since + long - was }
        /// When you've seen the last of him.
        var leaves: Double { since + was - late }

        /// How far he's got: nought is nowhere near, and `long` is sat down. Whichever way he's going, he's only ever somewhere along it.
        func along(at now: Double) -> Double {
            let since = max(0, now - since)
            return staying ? min(long, was + since) : max(0, was - since)
        }
        func seated(at now: Double) -> Bool { staying && now >= arrives }
        /// Still on the stairs, or already back on them.
        func unseen(at now: Double) -> Bool { !seated(at: now) && along(at: now) <= late }

        fileprivate mutating func turn(at now: Double) { (was, since, staying) = (along(at: now), now, !staying) }
        fileprivate mutating func hurry(at now: Double) { (was, since) = (late, now) }
    }

    private(set) var guests: [Guest] = []
    /// Everybody who's been asked, and the last one last.
    private var asked: [String] = []
    /// He's been sent away, and he can take a hint. He'll try again once a chair's been touched.
    private var hinted = false

    /// What the table's said to be, as soon as it's decided. They might not all have sat down.
    var count: Int { guests.filter(\.staying).count }
    func guest(_ place: Int) -> Guest? { guests.first { $0.place == place } }

    // MARK: Touching things

    /// A finger on a chair, or on whoever's in it. `day` is for whose turn it is, and `everybody` is who could come.
    mutating func touch(_ place: Int, at now: Double, day: Int, everybody: [String], still: Bool = false) {
        guests.removeAll { !$0.staying && $0.unseen(at: now) }
        if place != Self.end { hinted = false }
        if let i = guests.firstIndex(where: { $0.place == place }) {
            // Touch it again before he's shown his face and he gets a move on.
            if guests[i].staying, guests[i].unseen(at: now) { return guests[i].hurry(at: now) }
            guests[i].turn(at: now)
            if place == Self.end { hinted = !guests[i].staying }
        } else if place != Self.end {
            sit(somebody(place, day, everybody), place, at: now, late: count == 5 ? 0.75 : 0, walk: still ? 0 : 0.5, climb: still ? 0 : 0.2)
        }
    }

    /// Somebody's turned the page. By the time they're back, everybody's where they were going.
    mutating func finish(at now: Double) { for i in guests.indices { guests[i].since = min(guests[i].since, now - guests[i].long - 1) } }

    /// When somebody with no chair comes to see what's going on, if they've all got one and he hasn't been told.
    var next: Double? {
        let sat = guests.filter { $0.staying }
        return !hinted && sat.count == Self.chairs && sat.allSatisfy { $0.place != Self.end } ? sat.map(\.arrives).max().map { $0 + 2.2 } : nil
    }

    /// And here he is.
    mutating func thirteenth(at now: Double, day: Int, everybody: [String], still: Bool = false) {
        guard next != nil else { return }
        guests.removeAll { !$0.staying && $0.unseen(at: now) }
        if let i = guests.firstIndex(where: { $0.place == Self.end }) { return guests[i].turn(at: now) }
        sit(somebody(Self.end, day, everybody), Self.end, at: now, late: 0, walk: still ? 0 : 1.3, climb: 0)
    }

    private mutating func sit(_ name: String?, _ place: Int, at now: Double, late: Double, walk: Double, climb: Double) {
        guard let name else { return }
        guests.append(Guest(name: name, place: place, late: late, walk: walk, climb: climb, since: now))
        asked.removeAll { $0 == name }
        asked.append(name)
    }

    /// The first chair that's sat on after a moment, so it can be heard.
    func sits(after moment: Double) -> Guest? { guests.filter { $0.staying && $0.arrives > moment }.min { $0.arrives < $1.arrives } }

    /// When everybody's where they're going.
    var settled: Double { guests.map { $0.staying ? $0.arrives : $0.leaves }.max() ?? 0 }

    // MARK: Who comes

    /// Who'd be the second to sit down, and the third, and so on up to the one who has to stand.
    static let suits = [
        ["mirror", "boxing glove", "goat", "tiger"],
        ["thumbs up", "crown", "crystal ball", "heart"],
        ["taxi", "car", "helicopter", "pirate ship", "ufo"],
        ["pizza", "burger", "hot dog", "birthday cake", "pie", "spaghetti"],
        ["shower", "pillow", "rabbit", "toothbrush", "lipstick", "wig"],
        ["laptop", "satellite", "camera", "video game", "mailbox"],
        ["bagpipes", "tuba", "chicken", "flamingo", "piano"],
        ["book", "maze", "brain", "wizard", "pencil"],
        ["tornado", "mosquito", "shark", "ghost", "black hole", "volcano"],
        ["basketball", "baseball", "kangaroo", "dog"],
        ["cactus", "whale", "puffer fish", "moose", "crab", "plane"],
        ["bar graph", "stapler", "robot", "cash register"]
    ]
    /// He's got doors to see to, on page 12.
    static let busy = ["cow"]

    /// Somebody who isn't at the table already, and who hasn't been for the longest.
    private func somebody(_ place: Int, _ day: Int, _ everybody: [String]) -> String? {
        let here = Set(guests.map(\.name))
        if !here.contains(Self.you), !guests.contains(where: { $0.staying && $0.place != Self.end }) { return Self.you }
        func pick(_ names: [String]) -> String? {
            guard !names.isEmpty else { return nil }
            let first = max(0, day) % names.count
            return (names[first...] + names[..<first]).filter { !here.contains($0) && everybody.contains($0) }.min { (asked.firstIndex(of: $0) ?? -1) < (asked.firstIndex(of: $1) ?? -1) }
        }
        let known = Set(Self.suits.joined() + Self.busy)
        return (count > 0 ? pick(Self.suits[min(place == Self.end ? 12 : 11, count) - 1]) : nil) ?? pick(everybody.filter { !known.contains($0) })
    }

    // MARK: What's said about it

    static let lines = [
        "touch a chair.", "just you. every vote’s unanimous.", "two. now it’s a tie.", "three. that settles it.", "four. one of them has a van.", "five. somebody should bring food.",
        "six. one’s always late.", "seven. there’s a group chat now.", "eight. that’s two conversations.", "nine. nobody’s read the plan.", "ten. who invited ten?",
        "eleven. that’s a soccer team.", "twelve. mind your elbows.", "thirteen. he has an agenda."
    ]
    var line: String { Self.lines[min(Self.lines.count - 1, count)] }

    /// The page off page 10, to paste into wherever everybody talks. It's for however many are at the table.
    func page(on date: Date, in zone: TimeZone = .current) -> String {
        let writing = DateFormatter()
        writing.locale = Locale(identifier: "en_US_POSIX")
        writing.timeZone = zone
        writing.dateFormat = "MMMM d, yyyy"
        let whom = count == 0 ? "us" : count == 1 ? "just me" : "\(count) of us"
        return """
            one page for \(whom)
            \(writing.string(from: date).lowercased())

            how does somebody leave?

            what are we making?

            who's in?

            when do we meet?

            (answer the first one before anybody puts money in.)
            """
    }
}
