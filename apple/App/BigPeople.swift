import SwiftUI

/// Somebody who's come in: them, the phone in their hand, and their name on the floor in front.
/// The phone's lit in the colour the television gave it, and so's the real one in their real hand. It's how they find themselves.
struct BigGuest: View {
    let player: PlayerIdentity
    let evening: Evening
    var square: CGFloat = 6
    var eyes = Horse.Eyes.ahead
    /// When it's off, there's their glasses and there's their phone.
    var lit = true
    var turned = false
    /// Change it and they hop.
    var hops = 0
    /// How much room there is for the name. Nothing says no name at all.
    var room: CGFloat? = 216

    private var remote: Bool { player.id == evening.me.id }

    var body: some View {
        VStack(spacing: 10) {
            ZStack(alignment: .topLeading) {
                BigPerson(day: player.nounDay, square: square, eyes: eyes, lit: lit, turned: turned, hops: hops, still: evening.still)
                BigPhone(tint: remote ? nil : player.colorHex, square: square).offset(x: square * (turned ? 23 : 3), y: square * 21)
            }
            if let room {
                Text(evening.name(player.id)).font(Big.bold(40)).foregroundStyle(Look.cream.opacity(lit ? 1 : 0.55)).lineLimit(1).minimumScaleFactor(0.66).truncationMode(.tail)
                    .frame(width: room, height: 48)
                    .animation(.lamp(lit), value: lit)
            }
        }
        .accessibilityElement()
        .accessibilityLabel(evening.name(player.id))
    }
}

/// What they're holding. Whoever's got the remote has got the remote.
struct BigPhone: View {
    let tint: UInt32?
    var square: CGFloat = 6

    var body: some View {
        ZStack {
            if let tint {
                BigGlow(size: CGSize(width: square * 30, height: square * 30), lit: true, color: Color(rgb: tint), strength: 0.7)
                Color(rgb: 0x0b0b10).frame(width: square * 6, height: square * 10)
                Color(rgb: Horse.mix(tint, 0xffffff, 0.25)).frame(width: square * 4, height: square * 8)
            } else {
                Color(rgb: 0x0b0b10).frame(width: square * 4, height: square * 11)
                Look.cream.frame(width: square * 2, height: square * 2).offset(y: square * -3.5)
            }
        }
        .frame(width: square * 6, height: square * 10)
        .accessibilityHidden(true)
    }
}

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

/// Somebody's won. All the lights are on, and they're the colour of the phone in the winner's hand, so with the curtains shut that's the colour of the whole room.
struct BigWinner<Who: View>: View {
    let evening: Evening
    let name: String
    /// What the owl's got to say about it.
    let line: String
    let tint: UInt32
    /// Where whoever it is is, across the sheet, because that's where the light goes.
    var at: CGFloat = Big.size.width / 2
    @ViewBuilder let who: Who
    /// Everybody's had a good look, so there's a moment for whoever's only just come.
    @State private var seen = false

    /// White where the bulb is, then their colour, then a deeper one.
    private var fall: [Gradient.Stop] {
        let deep = Horse.mix(tint, 0x000000, 0.22)
        return (0...14).map { i in
            let far = Double(i) / 14, hot = exp(-9 * far * far)
            return .init(color: Color(rgb: Horse.mix(Horse.mix(tint, 0xfffaf0, 0.82 * hot), deep, min(1, max(0, (far - 0.45) / 0.55)))), location: far)
        }
    }

    /// It goes in the middle, unless that'd put the end of it under the number.
    private var place: CGRect {
        let tall: CGFloat = 210, room = Big.size.width - Big.side * 2 - (evening.door == nil ? 0 : BigNumber.room)
        let wide = min(room, Nameplate(text: name).path(in: CGRect(x: 0, y: 0, width: 9000, height: tall)).boundingRect.width)
        return CGRect(x: min(Big.size.width / 2, Big.side + room - wide / 2) - wide / 2, y: Big.edge, width: wide, height: tall)
    }

    var body: some View {
        let place = place
        ZStack {
            Color(rgb: Horse.mix(tint, 0x000000, 0.22)).padding(-Big.spill)
            EllipticalGradient(stops: fall, center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5).frame(width: 3250, height: 1690).offset(x: at - Big.size.width / 2, y: 26)
                .frame(width: Big.size.width + Big.spill * 2, height: Big.size.height + Big.spill * 2).clipped()
            Color(rgb: Horse.mix(tint, 0x000000, Self.shade)).frame(width: Big.size.width + Big.spill * 2, height: Big.spill).offset(y: Big.floor - Big.size.height / 2 + Big.spill / 2)
            who
            BigWords(text: name, size: place.size, color: Look.ink).offset(x: place.midX - Big.size.width / 2, y: place.midY - Big.size.height / 2)
            Text(line).font(Big.medium(54)).foregroundStyle(Look.cream).lineLimit(1).minimumScaleFactor(0.7)
                .frame(width: 1240, height: 80, alignment: .leading).offset(x: Big.side + 620 - Big.size.width / 2, y: Big.foot - Big.size.height / 2)
            BigNumber(evening: evening, ink: true).opacity(seen ? 1 : 0).animation(.easeOut(duration: 0.4), value: seen)
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .task { try? await Task.sleep(for: .seconds(1.8)); seen = true }
        .saidAloud("\(name). \(line)")
    }

    /// How much darker the floor is than the room. Anything less and you couldn't read cream on the pale ones.
    static var shade: Double { 0.55 }
}
