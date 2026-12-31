import SwiftUI

/// The way in, every time but the first. It's dark, a time card comes up with whoever you are today on it, the clock stamps it,
/// and they step down off the card into the room as the lamp comes on.
/// The museum's opening up underneath all the while and doesn't know this is here. Touch it anywhere and it's over.
struct ClockIn: View {
    let arrival: TimeCard.Arrival
    let roster: Roster
    let still: Bool
    /// What's on, asked for at the last moment, because we may only just have heard.
    let line: () -> String
    var onStamp: () -> Void = {}
    /// They're standing where you'll find them, so whoever's really there can take over.
    var onLanding: () -> Void = {}
    let onDone: () -> Void
    @State private var began = Date.now
    @State private var left: Double?
    @State private var says: String?
    @ScaledMetric(relativeTo: .body) private var type: CGFloat = 1

    var body: some View {
        GeometryReader { space in
            let plan = Plan(size: space.glass, top: space.safeAreaInsets.top, bottom: space.safeAreaInsets.bottom, type: min(2.2, type), clear: space.clear)
            TimelineView(.animation) { time in scene(sight(time.date.timeIntervalSince(began)), plan) }.ignoresSafeArea()
        }
        .contentShape(Rectangle())
        .gesture(DragGesture(minimumDistance: 0).onChanged { _ in hurry() })
        .accessibilityHidden(true) // anybody who's listening is told instead
        .onAppear { began = .now }
        .task {
            guard await wait(until: Opening.speaks) else { return }
            says = line()
            // On the stamp and not a moment later. If you touch the card a hair after it lands, you still hear it.
            guard await wait(until: Opening.stamps), left ?? .infinity >= Opening.stamps else { return }
            onStamp()
        }
        .task(id: left) {
            // There's no use him finding the switch while there's still a card in front of it. If nothing's to move, the light comes up under the card as that goes.
            let over = Opening.ends(left: left)
            guard await wait(until: still ? left ?? Opening.leaves : over - 0.1) else { return }
            onLanding()
            guard await wait(until: over) else { return }
            onDone()
        }
    }

    private func sight(_ age: Double) -> Opening.Sight {
        var sight = Opening.sight(age, left: left, missed: arrival.missed != nil, still: still)
        if let left, left < Opening.hush + 0.8 { sight.step = 0 }
        return sight
    }
    private func hurry() { if left == nil { left = max(0, Date.now.timeIntervalSince(began)) } }
    private func wait(until age: Double) async -> Bool {
        try? await Task.sleep(for: .seconds(max(0, age - Date.now.timeIntervalSince(began))))
        return !Task.isCancelled
    }

    // MARK: What there is to see

    /// Everybody's drawn in squares, so the window on the card's exactly twice the size they'll be in the room.
    struct Place {
        let plan: Plan
        /// Bigger type wants the space more than the picture does.
        let big: Bool
        var side: CGFloat { big ? plan.person : plan.person * 2 }
        var card: CGRect {
            let wide = min(max(side + 40, 272), plan.clear.width - 40)
            return CGRect(x: plan.clear.midX - wide / 2, y: plan.top + max(8, (plan.size.height - plan.top - 640) * 0.24), width: wide, height: 0)
        }
        /// Where the window is on the card, once the top line's had its room.
        var head: CGFloat { 40 * min(1.5, plan.type) }
        var window: CGRect { CGRect(x: plan.clear.midX - side / 2, y: card.minY + head, width: side, height: side) }
    }

    private func scene(_ sight: Opening.Sight, _ plan: Plan) -> some View {
        let at = Place(plan: plan, big: plan.type > 1.6 || (arrival.missed != nil && plan.size.height < 600)), drop = still ? 0 : (1 - sight.card) * (plan.size.height - at.card.minY + 40), there = still ? sight.card : 1
        return ZStack(alignment: .topLeading) {
            Color(rgb: 0x030409).opacity(sight.dark)
            // He hasn't found the switch yet.
            Figure(poses: Cast.owl, side: plan.person, walking: false, lit: false, asleep: true, still: still, hops: false).position(x: plan.owl.midX, y: plan.owl.midY).opacity(sight.dark)
            EllipticalGradient(colors: [Look.bulb.opacity(0.2), Look.bulb.opacity(0.06), .clear]).frame(width: plan.size.width * 1.7, height: plan.size.height * 0.9)
                .position(x: plan.clear.midX, y: at.card.minY + plan.size.height * 0.2).opacity(sight.card * sight.dark * sight.lit)
            // Nobody's stepping down off this one, so they come up with the light, and the card goes down in front of them.
            if sight.step == 0, sight.dark < 1, left ?? 1 >= Opening.hush { stepping(1, at).opacity(1 - sight.dark) }
            Timecard(arrival: arrival, roster: roster, sight: sight, at: at, still: still).offset(x: at.card.minX, y: at.card.minY + drop + 4 * sight.give).opacity(there * sight.lit)
            if sight.step > 0 { stepping(sight.step, at) }
            words(plan).opacity(sight.line)
        }
        .frame(width: plan.size.width, height: plan.size.height, alignment: .topLeading)
        .clipped()
    }

    /// Down off the card, across the floor, and round to face the picture.
    private func stepping(_ part: Double, _ at: Place) -> some View {
        let from = at.window, to = at.plan.visitor, side = from.width + (to.width - from.width) * part
        return Group {
            if let you = Cast.visitor(on: arrival.day)?.standing { Image(decorative: you, scale: 1).resizable().interpolation(.none) }
        }
        .frame(width: side, height: side)
        .scaleEffect(x: part > 0.6 ? -1 : 1, y: 1)
        .position(x: from.midX + (to.midX - from.midX) * part, y: from.midY + (to.midY - from.midY) * part - sin(part * .pi) * 26)
    }

    /// Where he always says it.
    private func words(_ plan: Plan) -> some View {
        ZStack(alignment: .bottomLeading) {
            // With the biggest lettering a card with a slip on it needs his bit of the wall, and he says the same at the desk.
            if let says, plan.type <= 1.6 || (arrival.missed == nil && plan.size.width > 350) { Spoken(text: says, size: plan.loud, still: true) }
        }
        .frame(width: plan.breath, height: plan.speech, alignment: .bottomLeading)
        .offset(x: plan.inner.minX, y: plan.speechBottom - plan.speech)
    }
}

/// Today's card, off the rack by the door. One corner's cut off so it only goes in the clock one way round.
private struct Timecard: View {
    let arrival: TimeCard.Arrival
    let roster: Roster
    let sight: Opening.Sight
    let at: ClockIn.Place
    let still: Bool

    var body: some View {
        let noun = roster.noun(on: arrival.day)
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                Text("time card").font(Look.medium(14, .footnote)).foregroundStyle(Look.pencil)
                Spacer(minLength: 8)
                Text("no. \(arrival.day)").font(Look.bold(17, .subheadline)).monospacedDigit().foregroundStyle(Look.rust)
            }
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .padding(.trailing, 14) // clear of the corner
            .frame(height: at.head)
            window.frame(maxWidth: .infinity).frame(height: at.side).clipped()
                .background(Look.pencil.opacity(0.1))
                .overlay { Rectangle().strokeBorder(Look.ink, lineWidth: 1) }
            // If a long name has to be smaller, so does what's under it. And it's not printed until it's them in the window.
            ViewThatFits(in: .horizontal) {
                ForEach([1, 0.92, 0.84, 0.77, 0.7, 0.64, 0.58, 0.52, 0.46, 0.4], id: \.self) { much in
                    VStack(alignment: .leading, spacing: -2) {
                        Text(PassCopy.quiet(noun.headLabel)).font(Look.bold(26 * much)).foregroundStyle(Look.ink)
                        Text(PassCopy.quiet(noun.department)).font(Look.medium(16 * much, .subheadline)).foregroundStyle(Look.pencil)
                    }
                    .lineLimit(1)
                }
            }
            .padding(.top, 9)
            .opacity(sight.flick < 1 ? 0 : 1)
            Rectangle().fill(Look.ink.opacity(0.22)).frame(height: 1).padding(.top, 9)
            stamps.padding(.top, 9)
        }
        .padding(.horizontal, 16)
        .padding(.bottom, arrival.missed == nil ? 14 : 22)
        .frame(width: at.card.width, alignment: .leading)
        .background { Paperwork(cut: 20).fill(LinearGradient(colors: [Color(rgb: 0xfdf5e2), Color(rgb: 0xeee0c5)], startPoint: .top, endPoint: .bottom)).shadow(color: .black.opacity(0.6), radius: 16, y: 10) }
        .overlay(alignment: .bottom) { if let missed = arrival.missed { Slip(missed: missed, roster: roster, big: at.plan.type > 1.6).rotationEffect(.degrees(-2)).offset(x: 12, y: Slip.height - 7) } }
        .dynamicTypeSize(...DynamicTypeSize.accessibility3)
    }

    /// Whoever's in it. If you've been away, everybody you missed goes by first.
    @ViewBuilder private var window: some View {
        if let missed = arrival.missed, sight.flick < 1 {
            let last = Array(missed.suffix(4)), who = last[min(last.count - 1, Int(sight.flick * Double(last.count)))]
            face(who)
        } else if sight.step == 0 {
            let far = (at.card.width - 32 + at.side) / 2, square = at.side / 32
            // They walk the way everybody here walks: a square at a time, and a square up on every other step.
            let gone = still ? 1 : sight.walk, beat = Int(gone * 6)
            face(arrival.day).offset(x: ((gone - 1) * far / square).rounded() * square, y: gone < 1 && !beat.isMultiple(of: 2) ? -square : 0)
        } else {
            Color.clear
        }
    }

    private func face(_ day: Int) -> some View {
        Group { if let face = roster.portrait(roster.noun(on: day), side: 512) { Image(decorative: face, scale: 1).resizable().interpolation(.none) } }.frame(width: at.side, height: at.side)
    }

    /// When you've been in today, and then the clock comes down on it.
    private var stamps: some View {
        let before = arrival.stamps.dropLast().suffix(2).map(TimeCard.time).joined(separator: ", "), now = arrival.stamps.last.map(TimeCard.time) ?? ""
        return HStack(spacing: 10) {
            // In big type there's only room for the one that's just gone on.
            if !at.big { Text(before.isEmpty ? "in" : "in \(before)").font(Look.medium(15, .footnote)).foregroundStyle(Look.pencil).lineLimit(1).minimumScaleFactor(0.5) }
            Spacer(minLength: 0)
            Text(now).font(Look.bold(19, .subheadline)).monospacedDigit().foregroundStyle(Look.rust).lineLimit(1).fixedSize()
                .padding(.horizontal, 9).padding(.vertical, 1)
                .overlay { RoundedRectangle(cornerRadius: 3).strokeBorder(Look.rust, lineWidth: 2) }
                .rotationEffect(.degrees(-3))
                .scaleEffect(still ? 1 : 1.6 - 0.6 * sight.stamp)
                .opacity(sight.stamp > 0 ? 0.92 : 0)
        }
    }
}

/// A bit of card with a corner off.
struct Paperwork: Shape {
    let cut: CGFloat
    func path(in rect: CGRect) -> Path {
        Path { path in
            path.addLines([rect.origin, CGPoint(x: rect.maxX - cut, y: rect.minY), CGPoint(x: rect.maxX, y: rect.minY + cut), CGPoint(x: rect.maxX, y: rect.maxY), CGPoint(x: rect.minX, y: rect.maxY)])
            path.closeSubpath()
        }
    }
}

/// The pink one that somebody leaves on your desk.
private struct Slip: View {
    let missed: ClosedRange<Int>
    let roster: Roster
    /// Bigger type wants the space more than their faces do.
    let big: Bool

    static let height: CGFloat = 64

    var body: some View {
        let some = Array(missed.suffix(big ? 0 : 3))
        HStack(spacing: 8) {
            VStack(alignment: .leading, spacing: 0) {
                Text("while you were out").font(Look.bold(16, .subheadline)).foregroundStyle(Look.ink)
                Text(Brief.missed(missed.count)).font(Look.medium(14, .footnote)).foregroundStyle(Look.ink.opacity(0.75))
            }
            .lineLimit(1)
            .minimumScaleFactor(0.3)
            Spacer(minLength: 0)
            // The last few of them, as far down as their ties.
            HStack(spacing: -14) {
                ForEach(some, id: \.self) { day in
                    if let face = roster.portrait(roster.noun(on: day), side: 128) { Image(decorative: face, scale: 1).resizable().interpolation(.none).frame(width: 48, height: 48) }
                }
            }
            .frame(height: 48, alignment: .bottom)
            .offset(y: 11)
        }
        .padding(.leading, 13)
        .padding(.trailing, 5)
        .frame(width: 268, height: Self.height)
        .clipped()
        .background { Rectangle().fill(LinearGradient(colors: [Color(rgb: 0xf6c6cf), Color(rgb: 0xeab2be)], startPoint: .top, endPoint: .bottom)).shadow(color: .black.opacity(0.45), radius: 7, y: 5) }
    }
}
