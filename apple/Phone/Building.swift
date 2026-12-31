import SwiftUI

/// The rest of the building with the front off, so you can see who's in. Four rooms, and what's going on in each of them is what's really going on.
struct Building: View {
    let house: House
    let now: Date
    /// How tall a room is.
    let tall: CGFloat
    /// How many there are side by side.
    let across: Int
    let there: Bool
    let go: (NextDoor) -> Void

    /// Above, below and between them.
    nonisolated static let beam: CGFloat = 5
    /// The gilt round the inside of each one.
    static let line = Look.gilt.opacity(0.55)
    /// One on top of another, for bigger type. Then the words are on the wall above everybody, and not behind them.
    private var one: Bool { across == 1 }

    var body: some View {
        let rooms = NextDoor.allCases
        VStack(spacing: Self.beam) {
            ForEach(Array(stride(from: 0, to: rooms.count, by: across)), id: \.self) { first in
                HStack(spacing: Self.beam) { ForEach(rooms[first..<min(rooms.count, first + across)]) { room($0) } }
            }
        }
        .padding(Self.beam)
        .background {
            Rectangle().fill(Look.wood)
                .overlay { Rectangle().strokeBorder(Look.edge, lineWidth: 1) }
                .shadow(color: .black.opacity(0.5), radius: 10, y: 6)
        }
    }

    private func room(_ door: NextDoor) -> some View {
        let status = status(door)
        return Button { go(door) } label: {
            ZStack(alignment: .topLeading) {
                Inside(door: door, house: house, now: now, there: there, stage: one ? 88 : tall)
                VStack(alignment: .leading, spacing: 0) {
                    Text(door.name).font(Look.bold(17, .headline)).foregroundStyle(Look.cream).lineLimit(1).minimumScaleFactor(0.6)
                    Text(status).font(Look.medium(13, .caption)).monospacedDigit().foregroundStyle(Look.cream.opacity(0.8)).lineLimit(one ? 4 : 2).minimumScaleFactor(0.7).multilineTextAlignment(.leading).fixedSize(horizontal: false, vertical: one)
                }
                .shadow(color: .black.opacity(0.7), radius: 3, y: 1)
                .padding(.horizontal, 9)
                .padding(.top, 6)
                .padding(.trailing, one ? 0 : door == .lecture ? Inside.slide(tall) + 12 : 6) // and nothing over the slide
                .padding(.bottom, one ? 80 : 0)
            }
            .frame(maxWidth: .infinity, alignment: .topLeading)
            .frame(height: one ? nil : tall)
            .clipped()
            .overlay { Rectangle().strokeBorder(Self.line, lineWidth: 1) }
            .contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(door.name), \(status)")
        .accessibilityHint("Goes in")
        .accessibilityAddTraits(.isButton)
        .accessibilityAction { go(door) }
        .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { house.doors.places[door] = $0 }
    }

    private func status(_ door: NextDoor) -> String {
        switch door {
        case .colleagues: return house.day > 1 ? "\(house.day - 1) before you" : "you’re the first"
        case .lecture: return Inside.lesson(house, now)?.title ?? "class is on"
        case .films: return house.lobby.bill.map { $0.films.isEmpty ? "nothing on tonight" : "\(Tally.word($0.films.count)) showing" } ?? "short ones, made here"
        case .track:
            let race = Brief.race(at: now)
            if race <= 0 { return "they’re off" }
            return race < 16 ? "in the gate" : "off in \(Int(race) / 60):" + String(format: "%02d", Int(race) % 60)
        }
    }
}

extension NextDoor {
    var name: String {
        switch self {
        case .colleagues: "colleagues"
        case .lecture: "lecture hall"
        case .films: "films"
        case .track: "the track"
        }
    }

    /// What it's painted, whichever side of the door you're on.
    var paint: SIMD3<Double> {
        switch self {
        case .colleagues: Look.wall(.animal)
        case .lecture: Look.wall(.place)
        case .films: Look.wall(.present)
        case .track: Look.wall(.frog)
        }
    }
}

/// The wall you saw from the desk, now you're in front of it. It's the same paint with the light low, and one lamp's worth of light coming down it. For a film the lamp's turned down.
/// There's writing on it, some of it gilt, and some of it moves. So nowhere on it's any brighter than you can read gilt against. Anything that has to be brighter brings its own light.
struct Indoors: View {
    let door: NextDoor

    /// Right under the lamp.
    nonisolated static func brightest(_ door: NextDoor) -> SIMD3<Double> { door.paint * (door == .films ? 0.79 : 0.96) }

    var body: some View {
        GeometryReader { space in
            let glass = space.glass, lit = Self.brightest(door), low = Look.color(lit * 0.375)
            ZStack {
                low
                EllipticalGradient(colors: [Look.color(lit), Look.color(lit * 0.73), low.opacity(0)])
                    .frame(width: glass.width * 1.9, height: glass.height * 0.95)
                    .position(x: space.clear.midX, y: glass.height * 0.32)
                if let plaster = Look.plaster { Image(decorative: plaster, scale: 3).resizable(resizingMode: .tile).blendMode(.overlay).opacity(0.1) }
            }
            .frame(width: glass.width, height: glass.height)
            .clipped()
            .ignoresSafeArea()
        }
        .accessibilityHidden(true)
    }

    /// What a page on this wall leaves under its last line.
    nonisolated static let hem: CGFloat = 26
}

extension View {
    /// For a page that may be longer than the room there is for it. Its foot fades, so you can see there's more, and its last line stops above that. Nothing's cut through the middle, and the light on the wall goes on past the sides.
    func hemmed() -> some View {
        scrollClipDisabled().mask {
            VStack(spacing: 0) {
                LinearGradient(colors: [.clear, .black], startPoint: .top, endPoint: .bottom).frame(height: 8)
                Rectangle()
                LinearGradient(colors: [.black, .clear], startPoint: .top, endPoint: .bottom).frame(height: Indoors.hem)
            }
            .padding(.horizontal, -200)
        }
    }
}

/// One room, from across the street.
private struct Inside: View {
    let door: NextDoor
    let house: House
    let now: Date
    let there: Bool
    /// How much of it's for whoever's in there. They stand at the bottom.
    let stage: CGFloat

    static func lesson(_ house: House, _ now: Date) -> Lesson? {
        let lessons = house.library.lessons
        return lessons.isEmpty ? nil : lessons[LessonClock(date: now, count: lessons.count).index]
    }

    var body: some View {
        GeometryReader { space in
            let whole = space.size, size = CGSize(width: whole.width, height: min(stage, whole.height)), floor: CGFloat = 11
            Color.clear
                .frame(width: whole.width, height: whole.height)
                .overlay(alignment: .bottomTrailing) {
                    switch door {
                    case .colleagues: people(size)
                    case .lecture: slide(size, floor)
                    case .films: screen(size)
                    case .track: horse(size)
                    }
                }
                .background { if door == .track { outside(whole, size.height) } else { indoors(whole, floor) } }
        }
        .accessibilityHidden(true)
    }

    /// Paint, one lamp, and floorboards.
    private func indoors(_ size: CGSize, _ floor: CGFloat) -> some View {
        Look.color(door.paint * 0.62)
            .overlay { EllipticalGradient(colors: [Look.color(door.paint * 1.5 + 0.05), Look.color(door.paint * 0.62).opacity(0)]).frame(width: size.width * 1.1, height: size.height * 1.7).offset(x: size.width * 0.22, y: -size.height * 0.12) }
            .overlay(alignment: .bottom) {
                Rectangle().fill(LinearGradient(colors: [Color(rgb: 0x4a3226), Look.boards], startPoint: .top, endPoint: .bottom)).frame(height: floor).overlay(alignment: .top) { Rectangle().fill(.black.opacity(0.35)).frame(height: 1.5) }
            }
            .frame(width: size.width, height: size.height)
            .clipped()
    }

    private func face(_ day: Int, _ side: CGFloat) -> some View {
        Group { if day > 0, let face = house.library.roster.portrait(house.library.roster.noun(on: day), side: 128) { Image(decorative: face, scale: 1).resizable().interpolation(.none) } }.frame(width: side, height: side)
    }

    /// Everybody's bigger in a room on an iPad, because there's a lot more of it over their heads.
    private static let high: CGFloat = 150

    /// Whoever's been in this week, newest at the front.
    private func people(_ size: CGSize) -> some View {
        let side: CGFloat = size.height > Self.high ? 96 : size.height > 100 ? 64 : 46
        return HStack(spacing: -side * 0.44) { ForEach((1...(size.height > 100 ? 4 : 3)).reversed(), id: \.self) { ago in face(house.day - ago, side) } }.padding(.trailing, 2).offset(y: 4)
    }

    /// How wide a slide comes out. They're all four by five, over the floorboards.
    static func slide(_ tall: CGFloat) -> CGFloat { (tall - 27) * 0.8 }

    /// The lesson that's on, for everybody, and somebody at the front pointing at it.
    private func slide(_ size: CGSize, _ floor: CGFloat) -> some View {
        ZStack(alignment: .bottomTrailing) {
            if let lesson = Self.lesson(house, now), let picture = house.library.art("cards/" + lesson.card, maxPixels: 520) {
                Image(decorative: picture, scale: 1).resizable().interpolation(.high).scaledToFit()
                    .frame(maxWidth: size.width * 0.42, maxHeight: size.height - floor - 16, alignment: .bottomTrailing) // hard against the side, so the words know where it starts
                    .shadow(color: Look.bulb.opacity(0.55), radius: 9)
                    .padding(.trailing, 9)
                    .padding(.bottom, floor + 8)
                    .id(lesson.slug)
                    .transition(.opacity)
            }
        }
        .animation(.easeInOut(duration: house.museum.still ? 0 : 0.5), value: Self.lesson(house, now)?.slug)
    }

    /// The first thing on the bill, and the backs of three people's heads.
    private func screen(_ size: CGSize) -> some View {
        let wide = min(size.width * 0.44, (size.height - 22) / 0.5625), side: CGFloat = size.height > Self.high ? 64 : size.height > 100 ? 40 : 32
        return ZStack(alignment: .bottom) {
            Group {
                if let poster = house.lobby.poster { Image(decorative: poster, scale: 1).resizable().interpolation(.high).scaledToFill() }
                else { LinearGradient(colors: [Color(rgb: 0xfff3d8), Color(rgb: 0xd9c9a8)], startPoint: .top, endPoint: .bottom) }
            }
            .frame(width: wide, height: wide * 0.5625)
            .clipped()
            .shadow(color: Look.bulb.opacity(0.5), radius: 10)
            .padding(.bottom, size.height - 9 - wide * 0.5625)
            HStack(spacing: -4) { ForEach([9, 20, 33], id: \.self) { ago in face(max(1, house.day - ago), side).colorMultiply(Color(rgb: 0x0a0508)) } }.offset(y: side * 0.3)
        }
        .padding(.trailing, 9)
    }

    // MARK: Out the back

    /// Whatever the light's like out there now.
    private func outside(_ size: CGSize, _ stage: CGFloat) -> some View {
        let light = Daylight(at: now), grass = stage * 0.32
        return ZStack(alignment: .bottom) {
            LinearGradient(colors: light.sky, startPoint: .top, endPoint: .bottom)
            Color.black.opacity(0.16) // there's writing on it
            if let high = light.sun { Circle().fill(light.disc).frame(width: 24, height: 24).position(x: max(102, size.width * 0.56), y: size.height - grass - 2 - high * (stage - grass - 26)) }
            Rectangle().fill(light.sea).frame(height: grass + 5)
            Rectangle().fill(light.turf).frame(height: grass)
        }
        .frame(width: size.width, height: size.height)
    }

    /// Whoever's in front, with you on their back. They're only running when they're running.
    private func horse(_ size: CGSize) -> some View {
        let running = Brief.race(at: now) <= 0 && !house.museum.still, side: CGFloat = size.height > Self.high ? 2.5 : size.height > 100 ? 1.5 : 1.25, who = house.day
        return ZStack(alignment: .bottomTrailing) {
            TimelineView(.animation(minimumInterval: 0.09, paused: !running || !there)) { time in
                let beat = Int(time.date.timeIntervalSinceReferenceDate / 0.09), along = running ? (time.date.timeIntervalSinceReferenceDate * 120).truncatingRemainder(dividingBy: 26) : 0
                ZStack(alignment: .bottomTrailing) {
                    // The rail goes by. He doesn't, or we'd lose him.
                    HStack(spacing: 23) { ForEach(0..<(Int(size.width) / 26 + 3), id: \.self) { _ in Rectangle().fill(Color(rgb: 0xf4ead4)).frame(width: 3, height: 13) } }.offset(x: along)
                        .background(alignment: .top) { Rectangle().fill(Color(rgb: 0xf4ead4)).frame(height: 3) }
                        .padding(.bottom, size.height * 0.22) // any higher and it goes through the words
                    if let drawn = Horse.picture(who % 12, rider: who, running ? .running(beat) : .standing) {
                        Image(decorative: drawn, scale: 1).resizable().interpolation(.none).frame(width: CGFloat(Horse.wide) * side, height: CGFloat(Horse.tall) * side).padding(.trailing, 6).offset(y: CGFloat(Horse.tall - 31) * side * 0.5)
                    }
                }
            }
        }
        .frame(width: size.width, height: size.height, alignment: .bottomTrailing)
    }
}
