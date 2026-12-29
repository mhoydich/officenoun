import SwiftUI

/// The table on page 9, twelve red chairs, and everybody who's been asked.
struct LongTable: View {
    let issue: Issue
    @State private var moving = false
    @State private var heard = 0.0
    @State private var held: Set<Int> = []
    @State private var blinking: String?
    @Environment(\.onTop) private var onTop
    @Environment(\.displayScale) private var dots
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        GeometryReader { room in
            let seating = Seating(room: room.size, dots: dots), width = CGFloat(seating.wide) * seating.square, height = CGFloat(seating.high) * seating.square
            ZStack(alignment: .topLeading) {
                TimelineView(.animation(minimumInterval: 1 / 60, paused: !moving || !onTop)) { _ in
                    if let drawn = drawn(seating, at: CACurrentMediaTime()).image {
                        Image(decorative: drawn, scale: 1).resizable().interpolation(.none).frame(width: width, height: height)
                    }
                }
                ForEach(0...Squad.chairs, id: \.self) { button($0, seating) }
            }
            .frame(width: width, height: height, alignment: .topLeading)
            // It stands on the foot of the page, and the ends of it go over the sides.
            .offset(x: -seating.over, y: room.size.height - height)
        }
        .accessibilityElement(children: .contain)
        .task(id: onTop ? issue.squad : nil) { await listen() }
        // One of them at a time, and the more there are the sooner it's somebody.
        .task(id: onTop) { if onTop { await Figure.blink(every: .random(in: 2...5) / Double(max(1, issue.squad.guests.count))) { blinking = $0 ? issue.squad.guests.randomElement()?.name : nil } } }
        .task(id: onTop) { if onTop { await issue.warm(["chair", "chair-out", "chair-back", "pen"]) } }
        .onChange(of: onTop) { if !onTop { issue.squad.finish(at: CACurrentMediaTime()) } }
    }

    // MARK: Fingers

    @ViewBuilder private func button(_ place: Int, _ seating: Seating) -> some View {
        let guest = issue.squad.guest(place), who = guest?.staying == true ? guest?.name : nil
        if place != Squad.end || there(place) {
            let reach = seating.reach(place, margin: Leaf.margin, taken: there)
            Button { touched(place) } label: { Color.clear.contentShape(Rectangle()) }
                .buttonStyle(Held(place: place, held: $held))
                .frame(width: reach.width, height: reach.height)
                .offset(x: reach.minX, y: reach.minY)
                .accessibilityLabel(place == Squad.end ? "\(who ?? "nobody"), standing, with a clipboard" : "chair \(place + 1), \(who ?? "empty")")
                .accessibilityHint(who == nil ? "somebody comes and sits" : place == Squad.end ? "sends him away" : "gets up and goes")
                // Down one side and up the other is no way to be read a table.
                .accessibilitySortPriority(Double(Squad.chairs - place))
        }
    }

    /// He's here, or on his way in, or you can still see the back of him.
    private func there(_ place: Int) -> Bool { issue.squad.guest(place).map { $0.staying || !$0.unseen(at: CACurrentMediaTime()) } ?? false }

    private func touched(_ place: Int) {
        let now = CACurrentMediaTime(), sat = issue.squad.guest(place)?.seated(at: now) == true
        issue.squad.touch(place, at: now, day: today, everybody: everybody, still: still)
        let side: Float = place == Squad.end ? 0 : place % 2 == 0 ? -0.4 : 0.4
        if sat, place != Squad.end {
            issue.band.play("chair-back", 0.6, bend: bend(place), side: side)
            issue.touch.feel(Touch.scrape)
        } else if issue.squad.guest(place)?.staying == true {
            issue.band.play("chair-out", 0.45, bend: bend(place), side: side)
        }
        AccessibilityNotification.Announcement(issue.squad.line).post()
    }

    // MARK: Things that happen by themselves

    /// The knock of each chair as it's sat on, and then the one nobody asked.
    private func listen() async {
        guard onTop else { return }
        let squad = issue.squad
        moving = true
        while let guest = squad.sits(after: max(heard, CACurrentMediaTime() - 0.05)) {
            guard await wait(until: guest.arrives) else { return }
            // Two of them at the same moment aren't twice as loud as one.
            let much = Float(min(1, 0.3 + (guest.arrives - heard) * 6))
            heard = guest.arrives
            if guest.place == Squad.end { issue.band.play("pen", 0.7) } else {
                issue.band.play("chair", 0.5 * much, bend: bend(guest.place), side: guest.place % 2 == 0 ? -0.4 : 0.4)
                issue.touch.feel(Touch.chair)
            }
        }
        guard await wait(until: max(CACurrentMediaTime(), squad.settled) + 0.4) else { return }
        moving = false
        guard let next = squad.next, await wait(until: max(next, CACurrentMediaTime() + 0.6)) else { return }
        issue.squad.thirteenth(at: CACurrentMediaTime(), day: today, everybody: everybody, still: still)
        AccessibilityNotification.Announcement(issue.squad.line).post()
    }

    private func wait(until moment: Double) async -> Bool {
        try? await Task.sleep(for: .seconds(max(0, moment - CACurrentMediaTime())))
        return !Task.isCancelled
    }

    // MARK: Drawing it

    private var today: Int { OfficeCalendar.day(at: .now) }
    /// Anybody in the office, apart from somebody with the same head on as you.
    private var everybody: [String] { let yours = issue.roster.noun(on: today).headLabel.lowercased(); return issue.everybody.filter { !yours.hasPrefix($0) } }
    /// No two chairs sound quite the same.
    private func bend(_ place: Int) -> Double { 1 + Double((place * 5) % 12 - 6) * 0.022 }

    private func drawn(_ seating: Seating, at now: Double) -> SquaredPaper {
        var paper = SquaredPaper(seating.wide, seating.high)
        let squad = issue.squad
        // From the far end to this one, so whoever's nearer is in front.
        if let last = squad.guest(Squad.end) { somebody(last, seating, now, on: &paper) }
        table(seating, on: &paper)
        for place in 0..<Squad.chairs {
            let guest = squad.guest(place)
            chair(place, out: guest.map { seating.out($0, at: now) } ?? (held.contains(place) ? 2 : 0), seating, on: &paper)
            if let guest { somebody(guest, seating, now, on: &paper) }
        }
        return paper
    }

    private func table(_ seating: Seating, on paper: inout SquaredPaper) {
        let across = seating.right - seating.left
        for leg in [seating.left + 2, seating.right - 5] { paper.fill(leg, seating.near, 3, Seating.legs + 1, Ink.shade) }
        paper.fill(seating.left, seating.far, across, seating.near - seating.far, Ink.wood)
        paper.fill(seating.left, seating.far, across, 1, Ink.edge)
        paper.fill(seating.left, seating.near - 1, across, 1, Ink.edge)
        paper.fill(seating.left, seating.near, across, 3, Ink.shade)
    }

    /// Seen from the side, with its back to the edge of the page.
    private func chair(_ place: Int, out: Int, _ seating: Seating, on paper: inout SquaredPaper) {
        let seat = seating.seat(place)
        func part(_ x: Int, _ y: Int, _ across: Int, _ down: Int) {
            paper.fill(seat.back ? seat.x + out + 32 - x - across : seat.x - out + x, seat.y + y, across, down, Ink.red)
        }
        part(5, 18, 3, 13)
        part(5, 31, 17, 2)
        part(5, 33, 3, Seating.legs - 1)
        part(19, 33, 3, Seating.legs - 1)
    }

    private func somebody(_ guest: Squad.Guest, _ seating: Seating, _ now: Double, on paper: inout SquaredPaper) {
        guard var spot = seating.spot(guest, at: now), let cutout = Cutouts.of(guest.name, issue) else { return }
        if guest.seated(at: now), !still { spot.y -= held.contains(guest.place) ? 1 : seating.jolt(guest.place, issue.squad, at: now) }
        paper.stick(spot.walking ? cutout.walking(guest.along(at: now)) : blinking == guest.name ? cutout.shut : cutout.standing, spot.x, spot.y, back: spot.back)
        if guest.place == Squad.end { paper.letters(Self.clipboard, spot.back ? spot.x + 6 : spot.x + 17, spot.y + 19, ["c": Ink.steel, "b": Ink.wood, "w": Ink.bright, "n": Ink.navy], back: spot.back) }
    }

    /// It's got one page on it.
    private static let clipboard = [
        "...ccc...",
        "bbcccccbb",
        "bwwwwwwwb",
        "bwnnnnnwb",
        "bwwwwwwwb",
        "bwnnnnwwb",
        "bwwwwwwwb",
        "bwnnnnnwb",
        "bwwwwwwwb",
        "bwnnnwwwb",
        "bwwwwwwwb",
        "bbbbbbbbb"
    ]
}

/// Everybody who's been cut out so far.
@MainActor
enum Cutouts {
    private static var made: [String: Cutout] = [:]

    static func of(_ name: String, _ issue: Issue) -> Cutout? {
        let day = OfficeCalendar.day(at: .now), key = name == Squad.you ? "\(name) \(day)" : name
        if let known = made[key] { return known }
        guard let cutout = Cutout(name == Squad.you ? Cast.visitor(on: day) : name == "owl" ? Cast.owl : issue.who(name)?.poses) else { return nil }
        made[key] = cutout
        return cutout
    }
}

/// Tells the drawing while a finger's down on something, so it can show it's been felt.
struct Held: ButtonStyle {
    let place: Int
    @Binding var held: Set<Int>
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.onChange(of: configuration.isPressed) { _, down in if down { held.insert(place) } else { held.remove(place) } }
    }
}

extension Touch {
    static let chair = [Bump(strength: 0.5, sharpness: 0.45)]
    static let scrape = [Bump(strength: 0.22, sharpness: 0.7), Bump(at: 0.06, strength: 0.16, sharpness: 0.7)]
}
