import SwiftUI

/// Whoever won it, and him. Everybody else comes in behind, in the order they came.
struct RaceHome: View {
    let evening: Evening

    private struct Place: Identifiable { let id: Int, people: [PlayerIdentity] }

    var body: some View {
        let derby = evening.world.derby, order = derby.standings, first = derby.winnerHorseID ?? order.first ?? 0, on = evening.behind(first)
        let rest = order.filter { $0 != first }.map { Place(id: $0, people: evening.behind($0)) }.filter { !$0.people.isEmpty }
        let says = Remark.home(1, race: derby.raceNumber), horse = Remark.name(first)
        ZStack {
            if let one = on.first {
                // Past three of them their names won't go up there, so it's his, and theirs are over their heads.
                let all = on.map { evening.name($0.id) }, names = all.count > 1 ? all.dropLast().joined(separator: ", ") + " and " + all.last! : all[0], theirs = on.count < 4 && names.count < 45
                BigWinner(name: theirs ? names : horse, line: theirs ? "on \(horse). \(says)" : "\(Self.many[min(8, on.count)]) of you had him. \(says)", tint: one.colorHex) { field(first, on, rest, named: !theirs, dark: false) }
            } else {
                // It isn't anybody's colour. It's one lamp and one horse.
                ZStack {
                    BigWall(paint: 0x100d12)
                    BigGlow(size: CGSize(width: 1150, height: 1250), lit: true, strength: 0.42).offset(x: 1496 - 960, y: 80)
                    BigLamp(width: 420, lit: true).offset(x: 1496 - 960, y: 300 - 540)
                }
                .frame(width: Big.size.width, height: Big.size.height)
                field(first, [], rest, named: false, dark: true)
                BigWords(text: "nobody saw it coming", size: CGSize(width: 1040, height: 150)).position(x: Big.side + 520, y: Big.edge + 75)
                Text("\(horse). \(says)").font(Big.medium(54)).foregroundStyle(Look.cream).lineLimit(1).minimumScaleFactor(0.7)
                    .frame(width: 1040, height: 80, alignment: .leading).position(x: Big.side + 520, y: 1000)
                    .saidAloud("Nobody saw it coming. \(horse). \(says)")
            }
            BigButton(name: "race.again", says: "Again", first: true, act: { evening.send(.derbyReset) }) { BigPlate(text: "again") }
                .frame(width: Big.size.width - Big.side * 2, alignment: .trailing).position(x: Big.size.width / 2, y: 1000)
        }
        .frame(width: Big.size.width, height: Big.size.height)
    }

    private static let many = ["none", "one", "two", "three", "four", "five", "six", "seven", "all"]

    /// He's as big as he'll go, with two of them up on him and anybody else who chose him standing behind, and then the others. All of them together are in the middle of the light.
    private func field(_ first: Int, _ on: [PlayerIdentity], _ rest: [Place], named: Bool, dark: Bool) -> some View {
        let q: CGFloat = 14, floor: CGFloat = 936, up = on.prefix(2), friends = Array(on.dropFirst(2)), big = 42 * q + (up.count > 1 ? 13 * q : 2 * q)
        let less = min(1, (Big.size.width - Big.side * 2 - big - (friends.isEmpty ? 24 : 48)) / max(1, CGFloat(friends.count) * 230 + CGFloat(rest.count) * 280)), each = 280 * less, next = 230 * less
        let small: CGFloat = each >= 226 ? 5 : 4, person: CGFloat = next >= 200 ? 10 : next >= 150 ? 8 : 6, all = big + next * CGFloat(friends.count) + each * CGFloat(rest.count)
        let nose = dark ? 1804 : (Big.size.width + all) / 2 - (all > big ? 10 : 0), back = nose - big, end = back - next * CGFloat(friends.count)
        func x(_ i: Int) -> CGFloat { end - each * (CGFloat(i) + 0.5) }
        func beside(_ i: Int) -> CGFloat { back - next * (CGFloat(i) + 0.5) }
        var signs = rest.enumerated().map { i, place in RaceNames.Sign(id: place.id, x: x(i) + small * 2, y: floor - (place.people.count > 2 ? 61 : 47) * small - 8, names: place.people.map { evening.name($0.id) }) }
        if named {
            signs = up.enumerated().map { i, one in .init(id: -1 - i, x: nose - (28 + CGFloat(i) * 13) * q, y: floor - (41 + CGFloat(i) * 1.5) * q - 8, names: [evening.name(one.id)]) } + friends.enumerated().map { i, one in .init(id: -3 - i, x: beside(i), y: floor - 28 * person - 8, names: [evening.name(one.id)]) } + signs
        }
        return ZStack {
            RaceMount(horse: first, riders: up.map(\.nounDay), lights: evening.lights(Array(up)), square: q, still: evening.still, hops: true).position(x: nose - 21 * q, y: floor - 21 * q)
            ForEach(Array(friends.enumerated()), id: \.element.id) { i, one in
                BigGuest(player: one, evening: evening, square: person, hops: 1, room: nil).position(x: beside(i), y: floor - 16 * person)
            }
            ForEach(Array(rest.enumerated()), id: \.element.id) { i, place in
                RaceMount(horse: place.id, riders: place.people.prefix(4).map(\.nounDay), lights: evening.lights(place.people), square: small, still: evening.still, dark: dark).position(x: x(i), y: floor - 21 * small)
            }
            RaceNames(signs: signs, size: 40, color: dark ? Look.cream : Look.ink, within: Big.side...max(Big.side + 1, named ? nose - 12 * q : back - 8))
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .background {
            // It's all one colour in here and he might be the same one, so there's a bit more light behind him. The pale ones don't want it.
            if !dark, let falls = RaceLight.falls, ![4, 5].contains(first) {
                Image(decorative: falls, scale: 1).renderingMode(.template).resizable().interpolation(.medium).foregroundStyle(Color(rgb: 0xfffaf0).opacity(0.8))
                    .frame(width: 1900, height: 1500).position(x: Big.spill + nose - 20 * q, y: Big.spill + floor - 20 * q)
                    .frame(width: Big.size.width + Big.spill * 2, height: Big.spill + floor).clipped().offset(y: (floor - Big.spill - Big.size.height) / 2)
            }
        }
    }
}

/// One horse standing still, and whoever's on him.
struct RaceMount: View {
    let horse: Int
    let riders: [Int], lights: [RaceReel.Light]
    let square: CGFloat
    let still: Bool
    /// He's very pleased.
    var hops = false
    var dark = false
    @State private var blink = false
    @State private var up = 0

    private struct Pen: RaceInk { let left: Double, right: Double }

    var body: some View {
        let q = Double(square), wide = 42 * q, tall = 48 * q, room = 20 * q
        Canvas { c, size in
            let pen = Pen(left: 0, right: size.width)
            pen.stamp(c, RaceLight.falls, .black.opacity(0.6), room, room + 43 * q, 40 * q, 5 * q, smooth: true)
            let seat = RaceSeat(square: q, nose: room + wide, ground: room + (45 - Double(up)) * q, rise: Double(up), beat: up > 0 ? 1 : 0)
            if dark { pen.shine(c, lights, seat, 0.55) }
            pen.mount(c, horse, nil, riders, lights, seat, air: dark ? Color(rgb: 0x0b0912).opacity(0.5) : nil, halo: dark ? 0.3 : 0, shut: blink)
        }
        .frame(width: wide + room * 2, height: tall + room * 2)
        // It's measured from the ground, and there's room round it for the light.
        .frame(width: wide, height: 42 * q, alignment: .bottom).offset(y: CGFloat(room + 3 * q))
        .task {
            guard hops, !still else { return }
            for _ in 0..<2 {
                for height in [1, 2, 3, 3, 2, 1, 0] { up = height; try? await Task.sleep(for: .milliseconds(45)) }
                try? await Task.sleep(for: .milliseconds(160))
            }
        }
        .task {
            while !still, !Task.isCancelled {
                try? await Task.sleep(for: .seconds(.random(in: 2...5.5)))
                blink = true
                try? await Task.sleep(for: .milliseconds(130))
                blink = false
            }
        }
        .accessibilityHidden(true)
    }
}
