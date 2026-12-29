import SwiftUI

/// Everybody's name, on the floor under whoever it belongs to. If they won't all go in one row they go in two, and they shuffle along to make room.
/// It's only if that isn't enough that anybody's gets shorter, and it's never any smaller, because then nobody could read it.
@MainActor
enum BigNames {
    static let size: CGFloat = 40, high: CGFloat = 48
    /// How far down the sheet the middle of it is, on its own and when there's another row.
    static func down(_ sign: Sign) -> CGFloat { sign.row.map { 961 + 41 * CGFloat($0) } ?? 972 }

    struct Sign: Equatable {
        var text = "", x: CGFloat = 0, room: CGFloat = 0
        /// Which one it's in, if there are two.
        var row: Int?
    }

    /// They come in the order they're standing in. `apart` is how far from one to the next, if they're still on their way there.
    static func set(_ people: [(id: UUID, name: String, x: CGFloat)], from left: CGFloat, to right: CGFloat, apart: CGFloat? = nil) -> [UUID: Sign] {
        let air: CGFloat = 24, wides = people.map { Big.wide($0.name, size) + 4 }
        // It can be a little to one side of them, but not so far that you'd wonder.
        let tight = zip(people.indices, people.indices.dropFirst()).reduce(0) { $0 + max(0, (wides[$1.0] + wides[$1.1]) / 2 + air - (apart ?? abs(people[$1.0].x - people[$1.1].x))) } > 64
        var signs: [UUID: Sign] = [:]
        for row in tight ? [0, 1] : [0] {
            let some = people.indices.filter { !tight || $0 % 2 == row }.sorted { people[$0].x < people[$1].x }
            var names = some.map { people[$0].name }, xs = some.map { people[$0].x }, rooms = some.map { wides[$0] }
            let room = right - left - air * CGFloat(max(0, some.count - 1))
            // Whoever's got the longest does without a word of it, until there's room for all of them. After that there's nothing for it but to cut it short.
            while rooms.reduce(0, +) > room, let i = names.indices.filter({ shorter(names[$0]) != nil }).max(by: { rooms[$0] < rooms[$1] }), let less = shorter(names[i]) { (names[i], rooms[i]) = (less, Big.wide(less, size) + 4) }
            var most = rooms.max() ?? 0
            while most > 80, rooms.reduce(0, { $0 + min($1, most) }) > room { most -= 4 }
            rooms = rooms.map { min($0, most) }
            // They all shuffle along a bit, and then nobody goes past the ends.
            for _ in 0..<8 {
                for i in xs.indices.dropFirst() {
                    let short = (rooms[i - 1] + rooms[i]) / 2 + air - (xs[i] - xs[i - 1])
                    if short > 0 { xs[i - 1] -= short / 2; xs[i] += short / 2 }
                }
            }
            var edge = left
            for i in xs.indices { xs[i] = max(xs[i], edge + rooms[i] / 2); edge = xs[i] + rooms[i] / 2 + air }
            edge = right
            for i in xs.indices.reversed() { xs[i] = min(xs[i], edge - rooms[i] / 2); edge = xs[i] - rooms[i] / 2 - air }
            for (i, who) in some.enumerated() { signs[people[who].id] = Sign(text: names[i], x: xs[i].rounded(), room: rooms[i], row: tight ? row : nil) }
        }
        return signs
    }

    /// As much of it as there's room for, in whole words.
    static func fit(_ name: String, _ room: CGFloat) -> String {
        var name = name
        while Big.wide(name, size) > room, let less = shorter(name) { name = less }
        return name
    }

    /// If there's a word to do without, it's “the” or “mr.”, and then it's the last one.
    private static func shorter(_ name: String) -> String? {
        let words = name.split(separator: " ")
        guard words.count > 1 else { return nil }
        return (words[0] == "the" || words[0].hasSuffix(".") ? words.dropFirst() : words.dropLast()).joined(separator: " ")
    }
}
