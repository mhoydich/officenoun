import Foundation

/// The sign at the next door: what the room's called, what's in it and who made some of it.
/// There's only one while there's a door in front of you, so it can't still be up when you've gone through.
struct Placard: Equatable, Sendable {
    /// Some doors come at a time worth mentioning.
    enum Occasion: Equatable, Sendable {
        /// He gets to one at the top of every hour. Counted the way a clock does.
        case hour(Int)
        /// And at midnight somebody else clocks in.
        case midnight(day: Int)
    }

    let number: Int
    let of: Int
    let name: String
    /// What sort of thing each picture is, in the order you'll come to them.
    let kinds: [Picture.Kind]
    /// And the wall it's on.
    let walls: [UInt32]
    let makers: [String]
    let moving: Int
    /// What he says about the room, if it's one he's got something to say about.
    let door: String?
    let occasion: Occasion?

    /// `withOwl` is whether he's at this door as well. The hour's his, so without him it's only a door.
    init?(at stop: Int, in gallery: Gallery, withOwl: Bool = true) {
        guard Round.isDoor(stop) else { return nil }
        let pictures = (1...Round.perRoom).compactMap { gallery.picture(at: stop + $0) }, trip = Round.split(stop).trip
        guard !pictures.isEmpty else { return nil }
        (number, of) = gallery.room(at: stop)
        name = gallery.name(of: gallery.round.room(trip: trip))
        kinds = pictures.map(\.kind)
        walls = pictures.map(\.wall)
        door = gallery.titles?[number - 1].door
        // A name that was cut short is no way to thank anybody.
        makers = pictures.map(\.by).filter { !$0.isEmpty && !$0.contains("…") }.reduce(into: []) { if !$0.contains($1) { $0.append($1) } }
        moving = pictures.count { $0.moves }
        occasion = withOwl ? Self.occasion(Round.start(of: stop)) : nil
    }

    private static func occasion(_ time: Date) -> Occasion? {
        let clock = OfficeCalendar.calendar.dateComponents([.hour, .minute], from: time)
        guard clock.minute == 0, let hour = clock.hour else { return nil }
        return hour == 0 ? .midnight(day: OfficeCalendar.day(at: time)) : .hour(hour % 12 == 0 ? 12 : hour % 12)
    }

    // MARK: The words

    /// "two of nine"
    var place: String { "room \(Tally.word(number)) of \(Tally.word(of))" }

    /// What's at the top of it.
    var heading: String {
        switch occasion {
        case .hour(let hour): "the \(Tally.word(hour)) o’clock round"
        case .midnight: "midnight. somebody new’s clocked in"
        case nil: place
        }
    }

    /// "sixteen pictures, by HiNA, troshin, lucas and eleven more."
    var credits: String {
        if let door { return door }
        let many = "\(Tally.word(kinds.count)) picture\(kinds.count == 1 ? "" : "s")", more = makers.count - 3
        guard !makers.isEmpty else { return many + "." }
        return many + ", by " + (more > 0 ? makers.prefix(3).joined(separator: ", ") + " and \(Tally.word(more)) more." : Tally.list(makers) + ".")
    }

    /// The least of it, for a small phone: "by HiNA and thirteen more."
    var by: String? { door ?? makers.first.map { "by " + $0 + (makers.count > 1 ? " and \(Tally.word(makers.count - 1)) more." : ".") } }

    /// "four of them move."
    var extra: String? { moving == 0 ? nil : moving == kinds.count ? "they all move." : moving == 1 ? "one of them moves." : "\(Tally.word(moving)) of them move." }

    /// All of it, for anybody who's listening.
    var spoken: String {
        ([occasion == nil ? nil : heading, name, credits, extra].compactMap(\.self)).map { $0.hasSuffix(".") ? String($0.dropLast()) : $0 }.joined(separator: ". ")
    }
}

extension Picture.Kind {
    /// What you'd call a few of them.
    var many: String {
        switch self {
        case .frog: "frogs"
        case .cat: "cats"
        case .skeleton: "skeletons"
        case .dozen: "portraits"
        case .animal: "animals"
        case .place: "places"
        case .thing: "things"
        case .present: "presents"
        }
    }
}

extension Gallery {
    /// If nobody's named the rooms they go by what there's more of in there than anywhere else: "frogs and skeletons".
    /// It's only ever what's really on the walls, no two are the same, and a room keeps its name until it's rehung.
    func name(of room: Int) -> String {
        if let titles, titles.indices.contains(room) { return titles[room].name }
        guard rooms.indices.contains(room) else { return "pictures" }
        let all = Picture.Kind.allCases, many = rooms.map { pictures in all.map { kind in pictures.count { $0.kind == kind } } }
        let usual = all.indices.map { kind in max(0.5, Double(many.reduce(0) { $0 + $1[kind] }) / Double(rooms.count)) }
        var taken: [[Int]] = [], pair: [Int] = []
        // The rooms before this one had first pick.
        for count in many.prefix(room + 1) {
            pair = Self.pair(count, usual, besides: taken)
            taken.append(pair)
        }
        // Whatever there's most of comes first.
        let count = many[room]
        if pair.count == 2, count[pair[1]] > count[pair[0]] { pair.reverse() }
        return pair.isEmpty ? "pictures" : Tally.list(pair.map { all[$0].many })
    }

    /// The two that stand out the most, and that nobody else has got.
    private static func pair(_ count: [Int], _ usual: [Double], besides taken: [[Int]]) -> [Int] {
        // More than one of each, unless that's all there is.
        var kinds = count.indices.filter { count[$0] > 1 }
        if kinds.count < 2 { kinds = count.indices.filter { count[$0] > 0 } }
        guard kinds.count > 1 else { return kinds }
        var best: [Int] = [], most = -Double.infinity, spare: [Int] = [], some = -Double.infinity
        for (i, a) in kinds.enumerated() {
            for b in kinds[(i + 1)...] {
                let one = (Double(count[a]) - usual[a]) / usual[a].squareRoot(), two = (Double(count[b]) - usual[b]) / usual[b].squareRoot()
                let much: Double = one + two
                if much > some + 1e-9 { (spare, some) = ([a, b], much) }
                if much > most + 1e-9, !taken.contains([a, b]) { (best, most) = ([a, b], much) }
            }
        }
        return best.isEmpty ? spare : best
    }
}

/// Counting out loud.
enum Tally {
    private static let words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"]
    static func word(_ number: Int) -> String { words.indices.contains(number) ? words[number] : "\(number)" }
    /// "a, b and c"
    static func list(_ words: [String]) -> String { words.count < 2 ? words.first ?? "" : words.dropLast().joined(separator: ", ") + " and " + words.last! }
}
