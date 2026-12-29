import SwiftUI

/// Six of them, looking over their doors in the dark. Wherever the remote is there's a lamp on, and wherever somebody's chosen there's a lamp on and there's them.
struct RaceStable: View {
    let evening: Evening
    @FocusState private var going: Bool

    private var derby: DerbySnapshot { evening.world.derby }

    var body: some View {
        let chosen = derby.runners.map { evening.behind($0.id) }, ready = chosen.contains { !$0.isEmpty }
        ZStack {
            RaceBarn()
            HStack(spacing: 0) {
                ForEach(Array(derby.runners.prefix(6).enumerated()), id: \.element.id) { i, one in
                    BigButton(name: "race.horse.\(one.id)", says: says(one.id, chosen[i]), first: i == 0, act: { evening.send(.derbyPickHorse(one.id)) }) {
                        RaceStall(horse: one.id, place: i, chosen: !chosen[i].isEmpty, still: evening.still)
                    }
                }
            }
            .frame(width: Self.wide * 6, height: Self.tall).position(x: Big.size.width / 2, y: Self.top + Self.tall / 2)
            ForEach(Array(derby.runners.prefix(6).enumerated()), id: \.element.id) { i, _ in people(chosen, i) }
            // From the right, so whoever's nearest the plate gets the first line.
            RaceNames(signs: derby.runners.prefix(6).enumerated().reversed().map { i, one in .init(id: one.id, x: stand(chosen, i).middle, y: Self.feet + 4, names: chosen[i].map { evening.name($0.id) }) }, size: 40, up: false,
                      not: ready ? [CGRect(x: 1540, y: 934, width: 284, height: 84)] : [])
                .animation(.easeOut(duration: 0.25), value: chosen)
            HStack {
                Spacer()
                if ready {
                    BigButton(name: "race.go", says: "They’re off. Starts the race for everybody.", act: { evening.send(.derbyStartRace) }) { BigPlate(text: "they’re off") }
                        .focused($going)
                        .transition(.opacity)
                }
            }
            .frame(width: Big.size.width - Big.side * 2, height: 84)
            // It's in the corner, and down gets you there from anywhere.
            .focusSection()
            .position(x: Big.size.width / 2, y: Big.size.height - Big.edge + 2 - 42)
            .animation(.easeOut(duration: 0.25), value: ready)
            BigNumber(evening: evening)
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .saidAloud(evening.said(derby.callout))
        .onChange(of: derby.picks[evening.me.id]) { _, mine in
            guard mine != nil else { return }
            // Once you've got a horse there's only one more thing to do.
            Task { try? await Task.sleep(for: .milliseconds(450)); going = true }
        }
    }

    static let wide: CGFloat = 288, top: CGFloat = 292, tall: CGFloat = 484, door: CGFloat = 186, feet: CGFloat = 812
    private func middle(_ i: Int) -> CGFloat { Big.side + Self.wide * (CGFloat(i) + 0.5) }

    private func says(_ horse: Int, _ some: [PlayerIdentity]) -> String {
        let him = RaceHorse.horse(horse), names = some.map { evening.name($0.id) }
        return "\(him.name). \(him.bio)" + (names.isEmpty ? "" : " Chosen by \(names.formatted(.list(type: .and))).")
    }

    /// They're at his door, with their phone in their hand. If there's a lot of them they spread out until they get to somebody else's.
    private func stand(_ chosen: [[PlayerIdentity]], _ i: Int) -> (middle: CGFloat, apart: CGFloat) {
        let taken = chosen.indices.filter { !chosen[$0].isEmpty }, many = CGFloat(chosen[i].count - 1)
        let low = taken.last { $0 < i }.map { (middle($0) + middle(i)) / 2 } ?? Big.side + 20, high = taken.first { $0 > i }.map { (middle($0) + middle(i)) / 2 } ?? Big.size.width - Big.side
        let apart = many > 0 ? min(124, (high - low - 120) / many) : 0, half = apart * many / 2 + 60
        return (min(high - half, max(low + half, middle(i))), apart)
    }
    private func people(_ chosen: [[PlayerIdentity]], _ i: Int) -> some View {
        let (middle, apart) = stand(chosen, i)
        return ZStack {
            ForEach(Array(chosen[i].enumerated()), id: \.element.id) { j, one in Arrival(player: one, evening: evening).position(x: middle + apart * (CGFloat(j) - CGFloat(chosen[i].count - 1) / 2), y: Self.feet - 96) }
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    /// The lamp comes on, and there they are.
    private struct Arrival: View {
        let player: PlayerIdentity
        let evening: Evening
        @State private var here = false

        var body: some View {
            BigGuest(player: player, evening: evening, lit: here, hops: here ? 1 : 0, room: nil)
                .transition(.opacity)
                .task { here = true }
        }
    }
}

/// One horse, one door and one lamp. The rest of the house is asleep.
private struct RaceStall: View {
    let horse: Int, place: Int
    let chosen: Bool, still: Bool
    @Environment(\.aimed) private var aimed
    @Environment(\.pushed) private var pushed
    @State private var blink = false

    private let square: CGFloat = 12

    var body: some View {
        // Somebody's lamp stays on, but it's never as bright as the one the remote's on.
        let him = RaceHorse.horse(horse), lit = aimed || chosen, much = aimed ? 1 : chosen ? 0.6 : 0, wide = RaceStable.wide, tall = RaceStable.tall, door = RaceStable.door
        ZStack(alignment: .bottom) {
            ZStack {
                Color(rgb: 0x0c090b)
                ZStack {
                    LinearGradient(colors: [Color(rgb: 0x2a1d13), Color(rgb: 0x0d0a0b)], startPoint: .top, endPoint: .bottom)
                    RadialGradient(stops: Self.fall, center: UnitPoint(x: 0.5, y: 0), startRadius: 0, endRadius: tall * 0.74)
                }
                .opacity(much)
            }
            .frame(width: wide - 28, height: tall)
            // He's resting his chin on it with his nose out past the post, and he looks up when it's him you want. That's when you can see he's got a neck.
            Color(rgb: Horse.mix(him.bodyHex, him.darkHex, 0.7)).frame(width: square * 10, height: door + square * 3).opacity(lit ? 1 : 0)
            ZStack {
                drawn(Horse.face(horse, eyes: blink && lit ? .shut : .ahead)).opacity(lit ? 1 : 0)
                drawn(RaceGallop.glasses(horse)).opacity(lit ? 0 : 1)
            }
            .offset(x: square, y: -door + square * (10 - (aimed ? 1 : 0) - (pushed ? 1 : 0)))
            .frame(width: wide + 28, height: tall, alignment: .bottom).clipped()
            RaceDoor(much: much).frame(width: wide - 28, height: door)
        }
        .frame(width: wide, height: tall)
        .background {
            fallen(560, 640, 0.32 * much).offset(y: -170)
            // And what gets out over the door.
            fallen(620, 210, 0.28 * much).offset(y: tall / 2 + 34)
        }
        .overlay(alignment: .top) { BigLamp(width: 170, lit: lit).overlay { RaceBarn.paint.opacity(lit ? 0 : 0.4) }.offset(y: -46) }
        .overlay(alignment: place < 3 ? .topLeading : .topTrailing) { card.offset(y: -RaceStable.top + Big.edge - 14) }
        .animation(.lamp(lit), value: lit)
        .animation(.easeOut(duration: 0.12), value: aimed)
        .task(id: still) {
            while !still, !Task.isCancelled {
                try? await Task.sleep(for: .seconds(.random(in: 1.8...6)))
                blink = true
                try? await Task.sleep(for: .milliseconds(130))
                blink = false
            }
        }
    }

    /// It's on top of something dark, so it only has to be laid over it. There are twelve of them.
    private func fallen(_ wide: CGFloat, _ high: CGFloat, _ much: Double) -> some View {
        ZStack { if let falls = RaceLight.falls { Image(decorative: falls, scale: 1).renderingMode(.template).resizable().interpolation(.medium).foregroundStyle(Color(rgb: 0xffc98a).opacity(much)) } }.frame(width: wide, height: high)
    }

    /// White where the bulb is, then brass, then nothing, and no edge to it anywhere.
    private static let fall: [Gradient.Stop] = (0...10).map { i in
        let far = Double(i) / 10
        return .init(color: Color(rgb: Horse.mix(0xffecb4, 0xc98a3e, min(1, far * 1.6))).opacity(i == 10 ? 0 : 0.62 * exp(-4.2 * far * far)), location: far)
    }

    private func drawn(_ image: CGImage?) -> some View {
        ZStack { if let image { Image(decorative: image, scale: 1).resizable().interpolation(.none).contentTransition(.identity) } }.frame(width: square * 32, height: square * 32)
    }

    /// What he's called, and what it says on his card. It's right over his lamp, and it goes whichever way there's room.
    private var card: some View {
        let near = place < 3, words = Remark.card(horse), room: CGFloat = near ? 1440 - CGFloat(place) * RaceStable.wide : min(1440, CGFloat(place + 1) * RaceStable.wide)
        // One of them's got a lot to say, and he backs up for it.
        let long = words.count > 60 ? max(room, 1080) : room
        return VStack(alignment: near ? .leading : .trailing, spacing: -2) {
            Text(Remark.name(horse)).font(Big.bold(92)).lineLimit(1).minimumScaleFactor(0.7).fixedSize(horizontal: false, vertical: true).frame(height: 108)
            Text(words).font(Big.medium(40)).opacity(0.75).lineLimit(1).minimumScaleFactor(0.9)
        }
        .foregroundStyle(Look.cream)
        .frame(width: long, alignment: near ? .topLeading : .topTrailing)
        .offset(x: near ? room - long : place == 5 ? -RaceStable.wide : 0)
        .opacity(aimed ? 1 : 0)
        // The last one's gone before this one comes.
        .animation(aimed ? .easeOut(duration: 0.16).delay(0.07) : .linear(duration: 0.07), value: aimed)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// The bottom half of a door. It's the phone's.
private struct RaceDoor: View {
    let much: Double

    var body: some View {
        ZStack(alignment: .top) {
            Color(rgb: 0x2a180f)
            HStack(spacing: 3) { ForEach(0..<6, id: \.self) { i in LinearGradient(colors: [Color(rgb: i % 2 == 0 ? 0x7a4e2c : 0x71472a), Color(rgb: 0x46291a)], startPoint: .top, endPoint: .bottom) } }
            LinearGradient(colors: [Color(rgb: 0xb07a48), Color(rgb: 0x7a4e2c)], startPoint: .top, endPoint: .bottom).frame(height: 18)
        }
        .overlay { Color(rgb: 0x0c090b).opacity(0.84 * (1 - much)) }
    }
}

/// The wall they're all in, and the floor in front of it.
private struct RaceBarn: View {
    static let paint = Color(rgb: 0x14100f)
    /// There's some straw about, mostly by the doors.
    private static let straw: CGImage? = {
        var some = RaceGrid(320, 42), dice = ArcadeRandom(seed: 23)
        for _ in 0..<170 {
            let x = Int(dice.range(0, 316)), y = Int(pow(dice.unit(), 3) * 41), long = 2 + Int(dice.next() % 4), color: UInt32 = [0x42311d, 0x4e3b22, 0x37291b][Int(dice.next() % 3)]
            for i in 0..<long { some.put(color, x + i, y + (dice.unit() < 0.18 ? 1 : 0)) }
        }
        return some.image(3)
    }()

    var body: some View {
        let floor = RaceStable.top + RaceStable.tall
        ZStack {
            BigWall(paint: 0x14100f, floor: floor)
            if let straw = Self.straw { Image(decorative: straw, scale: 1).resizable().interpolation(.none).frame(width: 1920, height: 252).position(x: 960, y: floor + 131) }
            // Posts between the stalls.
            ForEach(0..<7, id: \.self) { i in Color(rgb: 0x241911).frame(width: 28, height: RaceStable.tall).position(x: Big.side + RaceStable.wide * CGFloat(i), y: RaceStable.top + RaceStable.tall / 2) }
            Color(rgb: 0x2b1e14).frame(width: RaceStable.wide * 6 + 28, height: 14).position(x: Big.size.width / 2, y: RaceStable.top - 7)
        }
        .accessibilityHidden(true)
    }
}
