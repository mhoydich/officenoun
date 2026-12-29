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
                let names = on.map { evening.name($0.id) }
                BigWinner(name: on.count > 2 ? horse : names.joined(separator: " and "), line: on.count > 2 ? "\(on.count) of you had him. \(says)" : "on \(horse). \(says)", tint: one.colorHex) { field(first, on, rest, dark: false) }
            } else {
                // It isn't anybody's colour. It's one lamp and one horse.
                ZStack {
                    BigWall(paint: 0x100d12)
                    BigGlow(size: CGSize(width: 1150, height: 1250), lit: true, strength: 0.42).offset(x: 1496 - 960, y: 80)
                    BigLamp(width: 420, lit: true).offset(x: 1496 - 960, y: 300 - 540)
                }
                .frame(width: Big.size.width, height: Big.size.height)
                field(first, [], rest, dark: true)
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

    /// The first of them's as big as he'll go, and all of them together are in the middle of the light.
    private func field(_ first: Int, _ on: [PlayerIdentity], _ rest: [Place], dark: Bool) -> some View {
        let q: CGFloat = 14, floor: CGFloat = 936, big = 42 * q + (on.count > 1 ? 13 * q : 2 * q), space = Big.size.width - Big.side * 2 - big - 24
        let each = min(280, space / CGFloat(max(1, rest.count))), small: CGFloat = each >= 226 ? 5 : 4, all = big + each * CGFloat(rest.count)
        let nose = dark ? 1804 : (Big.size.width + all) / 2 - (rest.isEmpty ? 0 : 10), back = nose - big
        func x(_ i: Int) -> CGFloat { back - each * (CGFloat(i) + 0.5) }
        return ZStack {
            RaceMount(horse: first, riders: on.prefix(4).map(\.nounDay), lights: evening.lights(on), square: q, still: evening.still, hops: true).position(x: nose - 21 * q, y: floor - 21 * q)
            ForEach(Array(rest.enumerated()), id: \.element.id) { i, place in
                RaceMount(horse: place.id, riders: place.people.prefix(4).map(\.nounDay), lights: evening.lights(place.people), square: small, still: evening.still, dark: dark).position(x: x(i), y: floor - 21 * small)
            }
            // The second one's name goes down first, so it's the ones at the back that have to climb.
            RaceNames(signs: rest.enumerated().map { i, place in .init(id: place.id, x: x(i) + small * 2, y: floor - 47 * small - 8, names: place.people.map { evening.name($0.id) }) }, size: 40, color: dark ? Look.cream : Look.ink, within: Big.side...max(Big.side + 1, back - 8))
        }
        .frame(width: Big.size.width, height: Big.size.height)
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
            pen.mount(c, horse, nil, riders, lights, q: q, nose: room + wide, ground: room + (45 - Double(up)) * q, rise: Double(up), beat: up > 0 ? 1 : 0, air: dark ? Color(rgb: 0x0b0912).opacity(0.5) : nil, halo: dark ? 0.55 : 0, shut: blink)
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
