import SwiftUI

/// Sunset Downs. There's a race every five minutes, all day and all night, and everybody sees the same one.
/// Touch a horse and you're the one on it. You can feel it run, and it runs harder the further up it is. There's nothing to win and nothing to pay.
struct Trackside: View {
    let roster: Roster
    let today: Int
    /// Whoever you'd ask to ring you.
    let lobby: Lobby?
    let onClose: () -> Void

    private let clock: () -> Date
    @State private var race: Track?
    /// Which stall you're in.
    @State private var mine: Int?
    @State private var touch = Touch()
    /// When you set off for the desk. The horse stays here.
    @State private var left = Date.distantPast
    /// You've read some of the way down, so a pull is for the page.
    @State private var down = false
    @State private var from: CGPoint?
    @State private var pulls = true
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.dynamicTypeSize) private var type
    @Environment(\.scenePhase) private var phase

    init(roster: Roster, today: Int, lobby: Lobby? = nil, clock: @escaping () -> Date = Date.init, onClose: @escaping () -> Void) {
        (self.roster, self.today, self.lobby, self.clock, self.onClose) = (roster, max(1, today), lobby, clock, onClose)
    }

    /// One moment of one race, for a picture.
    init(roster: Roster, today: Int, lobby: Lobby? = nil, race: Track, mine: Int? = nil, clock: @escaping () -> Date) {
        self.init(roster: roster, today: today, lobby: lobby, clock: clock) {}
        (_race, _mine) = (State(initialValue: race), State(initialValue: mine))
    }

    private static let dark = Color(rgb: 0x10231c)
    /// Any flatter than this and you can't tell who's in front. It's this high when the page scrolls too, so nothing jumps if that starts half way through a race.
    private var least: CGFloat { type.isAccessibilitySize ? 200 : type > .large ? 150 : 120 }
    private var running: Bool { race.map { let into = clock().timeIntervalSince(Track.start($0.number)) - Track.off; return into > 0 && into < 70 } ?? false }

    var body: some View {
        GeometryReader { space in
            let inset: CGFloat = space.size.width < 350 ? 18 : 22, page = space.margin(inset), compact = space.size.height < 640, glass = space.glass, clear = space.clear
            let least = self.least * Self.near(glass)
            TimelineView(.periodic(from: .now, by: 0.5)) { _ in
                let now = clock()
                if let race {
                    let moment = race.moment(at: now)
                    VStack(spacing: 0) {
                        masthead(Downs.status(race, at: now), inset, WayOut.level(under: space.safeAreaInsets.top))
                        // If the lettering's big and the phone isn't, the whole page goes up and down, so there's always a race to look at.
                        ViewThatFits(in: .vertical) {
                            if !type.isAccessibilitySize {
                                VStack(spacing: 0) { course(race, glass, clear).frame(minHeight: least, maxHeight: .infinity); under(race, moment, now, page, compact) }
                            }
                            ScrollView {
                                VStack(spacing: 0) { course(race, glass, clear).frame(height: least); under(race, moment, now, page, compact) }
                                    .onGeometryChange(for: Bool.self) { $0.frame(in: .scrollView(axis: .vertical)).minY < -1 } action: { down = $0 }
                            }
                            .onDisappear { down = false }
                        }
                    }
                }
            }
        }
        .wayOut(act: out)
        .background(Self.dark.ignoresSafeArea())
        .foregroundStyle(Look.cream)
        .preferredColorScheme(.dark)
        .onAppear { if race == nil { race = Track(number: Track.number(at: clock())) } }
        .task(id: phase == .background) { if phase != .background { await follow() } }
        .task(id: mine) { await gallop() }
        .accessibilityAction(.escape, out)
    }

    private func out() {
        left = .now
        onClose()
    }

    // MARK: Keeping up with it

    /// How they run comes from a number that doesn't exist until a second before the gates open, so somebody has to keep asking.
    private func follow() async {
        let store = TrackStore()
        while !Task.isCancelled {
            let now = clock(), before = race, next = await store.race(at: now)
            if next.number != before?.number { mine = nil }
            if next.number != before?.number || known(next) != before.map(known) { race = next }
            let into = now.timeIntervalSince(Track.start(next.number))
            tell(next, from: into)
            try? await Task.sleep(for: .seconds(into > Track.off - 5 && !known(next) ? 0.25 : 1))
        }
    }
    private func known(_ race: Track) -> Bool { race.moment(at: Track.release(race.number).addingTimeInterval(1)).known }

    @State private var told = 0
    /// Twice a race, for anybody who's listening: they're off, and who it was.
    private func tell(_ race: Track, from into: TimeInterval) {
        let moment = race.moment(at: clock()), part = into < Track.off ? 0 : moment.result == nil ? 1 : 2
        guard part != told else { return }
        told = part
        if part == 1, into < Track.off + 10 { AccessibilityNotification.Announcement("they’re off").post() }
        if part == 2, moment.scene == "ground" || moment.scene == "photo", let result = moment.result { AccessibilityNotification.Announcement("\(Downs.name(result[0])), first").post() }
    }

    /// Three feet down and then nothing, over and over.
    private func gallop() async {
        guard let mine else { return }
        while !Task.isCancelled {
            if running, phase == .active, Date.now.timeIntervalSince(left) > 1, let race {
                let place = race.moment(at: clock()).order.firstIndex(of: mine) ?? 7, hard = Float(0.62 - Double(place) * 0.06)
                touch.feel([.init(strength: hard * 0.55, sharpness: 0.15), .init(at: 0.075, strength: hard * 0.7, sharpness: 0.15), .init(at: 0.16, strength: hard, sharpness: 0.1)])
            }
            try? await Task.sleep(for: .seconds(0.42))
        }
    }

    // MARK: The top, and the course

    private func masthead(_ status: String, _ inset: CGFloat, _ level: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("the track").font(Look.bold(24, .title2)).accessibilityAddTraits(.isHeader)
            Text(status).font(Look.medium(13, .caption)).monospacedDigit().lineLimit(2).minimumScaleFactor(0.5).foregroundStyle(Look.gilt).accessibilityAddTraits(.updatesFrequently)
        }
        .frame(maxWidth: .infinity, minHeight: 48, alignment: .leading)
        .padding(.trailing, WayOut.wide)
        .padding(.horizontal, inset)
        .padding(.top, level)
        .padding(.bottom, 8)
    }

    /// Whoever's clocked in lately is riding, and if you've picked one that's you.
    private func rider(_ stall: Int) -> Int { stall == mine ? today : max(1, today - 1 - stall) }

    /// How far down to the rail you've come. On an iPad everything's drawn twice the size, or they'd be specks in a field.
    private static func near(_ glass: CGSize) -> CGFloat { glass.roomy ? 2 : 1 }

    /// It goes from one side of the glass to the other, behind the clock and the camera if that's where they are.
    private func course(_ race: Track, _ glass: CGSize, _ clear: CGRect) -> some View {
        Course(race: race, clock: clock, mine: mine, today: today, rider: rider, still: still, near: Self.near(glass))
            .frame(width: glass.width)
            .clipped()
            .contentShape(Rectangle())
            .simultaneousGesture(DragGesture(minimumDistance: 30)
                .onChanged { if from != $0.startLocation { (from, pulls) = ($0.startLocation, !down) } }
                .onEnded { if pulls, $0.translation.height > 90, abs($0.translation.width) < 80 { out() } })
            .accessibilityHidden(true)
            .offset(x: -clear.minX)
            .frame(width: clear.width, alignment: .leading)
            .overlay(alignment: .topLeading) { company }
    }

    /// Now and then there are eight from out of town. It's up in the sky, where there's room, and it's put away while they're running.
    @ViewBuilder private var company: some View {
        if let lobby, !running, let show = Brief.guests(at: clock()) {
            HStack(spacing: 0) {
                Text("company, \(Brief.when(show, from: clock()))").font(Look.bold(14, .footnote)).monospacedDigit().lineLimit(type.isAccessibilitySize ? 2 : 1).minimumScaleFactor(0.6)
                Bell(on: lobby.calls.wants(show), name: "ring me when there’s \(show.title)") {
                    touch.feel(lobby.calls.wants(show) ? Touch.off : Touch.glass)
                    Task { await lobby.ring(about: show) }
                }
            }
            .foregroundStyle(Look.cream)
            .padding(.leading, 12)
            .background { RoundedRectangle(cornerRadius: 4).fill(Self.dark.opacity(0.72)) }
            .padding(.leading, 12)
            .padding(.top, 10)
            .transition(.opacity)
        }
    }

    // MARK: Who's in it

    private func under(_ race: Track, _ moment: Track.Moment, _ now: Date, _ inset: CGFloat, _ compact: Bool) -> some View {
        let says = lobby?.word ?? Downs.call(race, at: now), over = moment.result != nil && moment.scene != "ground" && moment.scene != "wide"
        let stalls = over ? moment.order : Array(moment.runs.indices), one = type.isAccessibilitySize
        return VStack(alignment: .leading, spacing: compact ? 8 : 12) {
            Lap(moment: moment, mine: mine).frame(height: 14)
            Text(says).font(Look.medium(compact ? 17 : 20)).minimumScaleFactor(0.6)
                .frame(maxWidth: .infinity, minHeight: compact ? 42 : 54, maxHeight: one ? nil : compact ? 42 : 54, alignment: .topLeading)
                .id(says)
                .transition(.said(still: still))
                .animation(.easeInOut(duration: 0.3), value: says)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: one ? 1 : 2), spacing: 6) {
                ForEach(stalls, id: \.self) { runner($0, moment, race, now, over, compact) }
            }
            .animation(still ? nil : .spring(response: 0.45, dampingFraction: 0.85), value: over)
            Text(mine == nil ? "touch one and you’re on it." : over ? "that’s you, home. there’s another one in a minute." : "that’s you. hang on.")
                .font(Look.medium(14, .footnote)).foregroundStyle(Look.cream.opacity(0.7)).lineLimit(one ? nil : 1).minimumScaleFactor(0.9).fixedSize(horizontal: false, vertical: true)
        }
        .padding(.horizontal, inset)
        .padding(.top, compact ? 8 : 12)
        .padding(.bottom, compact ? 8 : 12)
    }

    private func runner(_ stall: Int, _ moment: Track.Moment, _ race: Track, _ now: Date, _ over: Bool, _ compact: Bool) -> some View {
        let horse = moment.runs[stall], on = stall == mine, place = Downs.yours(race, stall: stall, at: now)
        return Button {
            touch.feel(on ? Touch.off : Touch.lamp)
            mine = on ? nil : stall
        } label: {
            HStack(spacing: 7) {
                if let face = Horse.face(horse) { Image(decorative: face, scale: 1).resizable().interpolation(.none).frame(width: 32, height: 32) }
                VStack(alignment: .leading, spacing: 0) {
                    // As big as there's the room for, and never smaller than what's under it. After that it's two lines.
                    ViewThatFits(in: .horizontal) {
                        ForEach([15, 14, 13, 12], id: \.self) { size in Text(Downs.name(horse)).font(Look.bold(size, .subheadline)).lineLimit(1) }
                        Text(Downs.name(horse)).font(Look.bold(type.isAccessibilitySize ? 15 : 13, .subheadline)).lineLimit(2).minimumScaleFactor(0.9)
                    }
                    Text(over ? [place, moment.times.map { Downs.time($0[stall]) }].compactMap(\.self).joined(separator: ", ") : place ?? "stall \(Tally.word(stall + 1))")
                        .font(Look.medium(12, .subheadline)).monospacedDigit().opacity(0.72).lineLimit(1).minimumScaleFactor(0.7)
                }
                Spacer(minLength: 0)
            }
            .padding(.leading, 6)
            .padding(.trailing, 6)
            .frame(maxWidth: .infinity, minHeight: compact ? 40 : 46, maxHeight: .infinity)
            .background { RoundedRectangle(cornerRadius: 4).fill(.white.opacity(on ? 0.16 : 0.07)) }
            .overlay(alignment: .leading) { UnevenRoundedRectangle(topLeadingRadius: 4, bottomLeadingRadius: 4).fill(Color(rgb: Horse.coat(horse).body)).frame(width: 4) }
            .overlay { if on { RoundedRectangle(cornerRadius: 4).strokeBorder(Look.gilt, lineWidth: 1.5) } }
            .contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
        .accessibilityLabel(Downs.name(horse) + ", " + (place ?? "stall \(Tally.word(stall + 1))"))
        .accessibilityHint(on ? "Gets off" : "Gets on, and you feel it run")
        .accessibilityAddTraits(on ? .isSelected : [])
    }
}

/// Once round, from the gate to the post, with somebody's color for each of them.
private struct Lap: View {
    let moment: Track.Moment
    let mine: Int?

    var body: some View {
        GeometryReader { space in
            let wide = space.size.width - 14
            ZStack(alignment: .leading) {
                Capsule().fill(.white.opacity(0.14)).frame(height: 3)
                Rectangle().fill(Look.cream).frame(width: 2, height: 14).offset(x: wide + 11)
                ForEach(Array(moment.positions.enumerated()).sorted { ($0.offset == mine ? 1 : 0) < ($1.offset == mine ? 1 : 0) }, id: \.offset) { stall, far in
                    let me = stall == mine
                    Circle().fill(Color(rgb: Horse.coat(moment.runs[stall]).body)).overlay { if me { Circle().strokeBorder(Look.cream, lineWidth: 2) } }
                        .frame(width: me ? 14 : 9, height: me ? 14 : 9)
                        .offset(x: wide * min(1, max(0, far / 405)) + (me ? -2 : 0.5))
                }
            }
            .frame(height: space.size.height)
        }
        .accessibilityHidden(true)
    }
}

/// The grass, the sea behind it, and all eight of them. It's drawn from the time and nothing else, so it's the same for everybody.
private struct Course: View {
    let race: Track
    let clock: () -> Date
    let mine: Int?
    let today: Int
    let rider: (Int) -> Int
    let still: Bool
    let near: CGFloat
    @State private var camera = Camera()
    @Environment(\.displayScale) private var scale

    /// Where we're looking. It stays with whoever's in front until you're on one, and then it swings round to you.
    private final class Camera {
        private var off = 0.0, last = Date.distantPast
        func swing(to wanted: Double, at now: Date) -> Double {
            let gone = now.timeIntervalSince(last)
            off = gone > 0.5 || gone < 0 ? wanted : off + (wanted - off) * (1 - exp(-gone * 5))
            last = now
            return off
        }
    }

    /// One of them, somewhere.
    private struct Runner { let stall: Int, x: Double, lane: Double, pose: Horse.Pose; var big = 1.0, up = 0.0 }

    private var into: TimeInterval { clock().timeIntervalSince(Track.start(race.number)) }

    var body: some View {
        // A lot happens in seventy seconds, and not much does the rest of the time.
        let busy = into > Track.off - 1 && into < Track.off + 90
        TimelineView(.animation(minimumInterval: still ? 2.5 : busy ? 1 / 60 : 1 / 12)) { _ in
            // All of it, whatever shows. On your way in through the door, only the part you could see from the desk would be drawn, and it would stay like that until you'd stopped.
            Canvas { context, size in
                context.scaleBy(x: near, y: near)
                draw(&context, CGSize(width: size.width / near, height: size.height / near))
            }
            .compositingGroup()
        }
    }

    private func draw(_ context: inout GraphicsContext, _ size: CGSize) {
        let now = clock(), into = now.timeIntervalSince(Track.start(race.number)), moment = race.moment(at: now), light = Daylight(at: now)
        // Whole dots, and smaller on a small phone.
        let square = max(1, (min(1.5, size.height / 190) * scale).rounded()) / scale, unit = square * 30, horizon = (size.height * 0.36).rounded()
        let photo = moment.scene == "photo", over = moment.scene == "result" || moment.scene == "five", nobody = moment.scene == "nobody"
        var runners: [Runner] = [], look = 0.0, middle = 0.64
        if over, let result = moment.result.map({ _ in moment.order }) {
            // Whoever was first is out in front. The other two are pleased for them.
            runners = [(1, -2.5, 1.15), (2, 2.6, 1.15), (0, 0.0, 1.55)].map { place, x, big in Runner(stall: result[place], x: x, lane: place == 0 ? 0 : 2.4, pose: .standing, big: big) }
            (look, middle) = (-0.55, 0.5)
        } else if into < Track.off || over || nobody {
            // They stand about, and then they walk round to the gate.
            let walk = into > Track.off ? 0 : min(1, max(0, (into - 70) / 32)), there = walk * walk * (3 - 2 * walk)
            runners = moment.runs.indices.map { i in
                let from = -8.4 + Double((i * 5 + race.number) % 8) * 1.12, bob = there > 0 && there < 1 && !still ? Double((Int(into * 5) + i) % 2) : 0
                return Runner(stall: i, x: from * (1 - there), lane: Double(i), pose: .standing, up: bob)
            }
            (look, middle) = (-4.9 * (1 - there) + 0.4 * there, 0.5 + 0.14 * there)
        } else {
            let at = photo ? race.moment(at: Track.start(race.number).addingTimeInterval(moment.home)).positions : moment.positions
            let front = at.max() ?? 0, wanted = photo ? 0 : mine.map { at[$0] - front } ?? 0
            runners = at.indices.map { i in Runner(stall: i, x: at[i], lane: Double(i), pose: .running(Int(at[i] * 1.75 + Double(i) * 1.3))) }
            look = photo ? 404.4 : front + (still ? wanted : camera.swing(to: wanted, at: now))
            middle = photo ? 0.72 : 0.66 - 0.12 * min(1, max(0, -wanted / 3))
        }
        func along(_ x: Double, _ near: Double = 1) -> CGFloat { CGFloat((x - look) * unit * near) + size.width * middle }

        if photo { context.addFilter(.grayscale(1)) }
        sky(&context, size, horizon, light, look)
        stand(&context, size, horizon, light, along, square)
        turf(&context, size, horizon, light, along)
        rail(&context, y: horizon + 4, high: 13, light, size, along: { along($0) })
        for post in [5.0, 405.0] where abs(along(post) - size.width / 2) < size.width { line(&context, at: along(post), size, horizon) }
        if into > 96, into < Track.off + 3, !over { gate(&context, at: along(0) - unit * 0.1, open: into > Track.off, size, horizon) }

        let floor = size.height - max(22, size.height * 0.11), step = (floor - horizon - 22 * square) / 8
        for one in runners.sorted(by: { $0.lane > $1.lane }) {
            let x = along(one.x), y = floor - one.lane * step, dot = square * one.big
            guard x > -60 * dot, x < size.width + 60 * dot, let drawn = Horse.picture(moment.runs[one.stall], rider: rider(one.stall), one.pose) else { continue }
            context.fill(Path(ellipseIn: CGRect(x: x - 34 * dot, y: y - 3 * dot, width: 32 * dot, height: 5 * dot)), with: .color(.black.opacity(0.22)))
            // His nose is where he is. That's how it's judged.
            let box = CGRect(x: x - 42 * dot, y: y - 45 * dot - one.up * dot, width: 42 * dot, height: 48 * dot)
            context.draw(Image(decorative: drawn, scale: 1).interpolation(.none), in: box)
            if one.stall == mine {
                var arrow = Path()
                arrow.addLines([CGPoint(x: box.minX + 17 * dot, y: box.minY - 13), CGPoint(x: box.minX + 17 * dot + 14, y: box.minY - 13), CGPoint(x: box.minX + 17 * dot + 7, y: box.minY - 4)])
                arrow.closeSubpath()
                context.fill(arrow, with: .color(Look.gilt))
            }
        }
        rail(&context, y: size.height - 17, high: 17, light, size, along: { along($0, 1.18) })
        if photo {
            context.fill(Path(CGRect(x: along(405) - 0.75, y: 0, width: 1.5, height: size.height)), with: .color(.white))
            context.stroke(Path(CGRect(origin: .zero, size: size).insetBy(dx: 3, dy: 3)), with: .color(.white), lineWidth: 6)
        }
    }

    // MARK: Scenery

    private func sky(_ context: inout GraphicsContext, _ size: CGSize, _ horizon: CGFloat, _ light: Daylight, _ look: Double) {
        context.fill(Path(CGRect(x: 0, y: 0, width: size.width, height: horizon)), with: .linearGradient(Gradient(colors: light.sky), startPoint: .zero, endPoint: CGPoint(x: 0, y: horizon)))
        if light.stars > 0 {
            for i in 0..<46 {
                let a = (Double(i) * 0.618034).truncatingRemainder(dividingBy: 1), b = (Double(i) * 0.7548777).truncatingRemainder(dividingBy: 1), side: CGFloat = i % 7 == 0 ? 2 : 1.25
                context.fill(Path(CGRect(x: a * size.width, y: b * horizon * 0.8, width: side, height: side)), with: .color(.white.opacity(light.stars * (0.35 + 0.65 * a))))
            }
        }
        if let high = light.sun {
            let side = horizon * 0.34
            context.fill(Path(ellipseIn: CGRect(x: size.width * 0.74 - side / 2, y: horizon - 4 - high * horizon * 0.62 - side / 2, width: side, height: side)), with: .color(light.disc))
        }
        context.fill(Path(CGRect(x: 0, y: horizon - 9, width: size.width, height: 10)), with: .color(light.sea))
        // The palms are a long way off, so they hardly move.
        let far = look * 3.2
        for i in 0..<9 {
            let gap = 118.0, x = (Double(i) * gap - far).truncatingRemainder(dividingBy: gap * 9), at = x < -40 ? x + gap * 9 : x
            if let palm = Self.palm { context.draw(Image(decorative: palm, scale: 1).interpolation(.none), in: CGRect(x: at, y: horizon - 38 - Double(i * 37 % 9), width: 26, height: 40)) }
        }
    }
    private static let palm = Sheet(["....pp.pp....", "..ppp.p.ppp..", ".pp.ppppp.pp.", "pp.pp.p.pp.pp", "p.pp..p..pp.p", "..p...p...p..", "......p......", "......p......", "......p......", "......p......", ".....p.......", ".....p.......", ".....p.......", ".....p.......", ".....p.......", ".....p.......", "....p........", "....p........", "....p........", "....p........"], ["p": 0x1c2f33]).image()

    private func turf(_ context: inout GraphicsContext, _ size: CGSize, _ horizon: CGFloat, _ light: Daylight, _ along: (Double, Double) -> CGFloat) {
        context.fill(Path(CGRect(x: 0, y: horizon, width: size.width, height: size.height - horizon)), with: .color(light.turf))
        let from = Int((-90...480).lazy.map(Double.init).first { along($0, 1) > -200 } ?? 0) / 4
        for band in from...(from + 14) where band % 2 == 0 {
            let x = along(Double(band * 4), 1), wide = along(Double(band * 4 + 4), 1) - x
            context.fill(Path(CGRect(x: x, y: horizon, width: wide, height: size.height - horizon)), with: .color(.white.opacity(0.05)))
        }
        context.fill(Path(CGRect(x: 0, y: horizon, width: size.width, height: size.height - horizon)), with: .linearGradient(Gradient(colors: [.black.opacity(0.2), .clear]), startPoint: CGPoint(x: 0, y: horizon), endPoint: CGPoint(x: 0, y: horizon + 40)))
    }

    private func rail(_ context: inout GraphicsContext, y: CGFloat, high: CGFloat, _ light: Daylight, _ size: CGSize, along: (Double) -> CGFloat) {
        context.fill(Path(CGRect(x: 0, y: y, width: size.width, height: 3)), with: .color(light.rail))
        // There's a post every two lengths, all the way round.
        let gap = along(2) - along(0), first = along(0).truncatingRemainder(dividingBy: gap)
        for x in stride(from: first - gap, to: size.width + gap, by: gap) { context.fill(Path(CGRect(x: x, y: y, width: 3, height: high)), with: .color(light.rail)) }
    }

    /// The finishing post, and they go past it twice.
    private func line(_ context: inout GraphicsContext, at x: CGFloat, _ size: CGSize, _ horizon: CGFloat) {
        context.fill(Path(CGRect(x: x - 1.5, y: horizon + 7, width: 3, height: size.height - horizon)), with: .color(.white.opacity(0.75)))
        for i in 0..<6 { context.fill(Path(CGRect(x: x - 3, y: horizon - 44 + CGFloat(i) * 9, width: 6, height: 9)), with: .color(i % 2 == 0 ? Look.rust : Look.cream)) }
        context.fill(Path(ellipseIn: CGRect(x: x - 8, y: horizon - 60, width: 16, height: 16)), with: .color(Look.rust))
        context.fill(Path(ellipseIn: CGRect(x: x - 4, y: horizon - 56, width: 8, height: 8)), with: .color(Look.cream))
    }

    /// It's a small room with a door at each end.
    private func gate(_ context: inout GraphicsContext, at x: CGFloat, open: Bool, _ size: CGSize, _ horizon: CGFloat) {
        let color = Color(rgb: 0x2c5f4c), high = size.height - horizon - 22
        context.fill(Path(CGRect(x: x + 3, y: horizon - 16, width: 7, height: high)), with: .color(color))
        context.fill(Path(CGRect(x: x - 92, y: horizon - 20, width: 102, height: 9)), with: .color(color))
        if !open { for i in 0..<4 { context.fill(Path(CGRect(x: x + 3, y: horizon + CGFloat(i) * high / 4.6, width: 7, height: 7)), with: .color(Look.gilt)) } }
    }

    /// Everybody who's clocked in, sat down in two rows. It's by the post, so you see it at the beginning and the end.
    private func stand(_ context: inout GraphicsContext, _ size: CGSize, _ horizon: CGFloat, _ light: Daylight, _ along: (Double, Double) -> CGFloat, _ square: CGFloat) {
        for post in [-1.0, 399.0] {
            let side = (square * 17).rounded(), wide = side * 11, x = along(post, 1) - wide / 2, high = min(horizon - 6, side * 2 + 26), top = horizon - high + 6
            guard x < size.width, x + wide > 0 else { continue }
            context.fill(Path(CGRect(x: x, y: top + 14, width: wide, height: high - 14)), with: .color(light.wood))
            for row in 0..<2 {
                for seat in 0..<10 {
                    let day = today - 9 - row * 10 - seat
                    guard day > 0, let face = Horse.noun(day, eyes: .ahead) else { continue }
                    context.draw(Image(decorative: face, scale: 1).interpolation(.none), in: CGRect(x: x + side * (0.35 + CGFloat(seat)) + (row == 0 ? side * 0.3 : 0), y: top + 13 + CGFloat(row) * side * 0.86, width: side, height: side))
                }
            }
            for i in 0..<11 { context.fill(Path(CGRect(x: x + CGFloat(i) * side, y: top, width: side, height: 14)), with: .color(i % 2 == 0 ? Look.rust : Look.cream)) }
        }
        if light.lamp > 0 { context.fill(Path(CGRect(x: 0, y: horizon - 60, width: size.width, height: 60)), with: .linearGradient(Gradient(colors: [.clear, Look.bulb.opacity(0.12 * light.lamp)]), startPoint: CGPoint(x: 0, y: horizon - 60), endPoint: CGPoint(x: 0, y: horizon))) }
    }
}

/// What it's like out over El Segundo, whatever time it is where you are.
struct Daylight {
    let sky: [Color], sea: Color, turf: Color, rail: Color, wood: Color, disc: Color
    let stars: Double, lamp: Double
    /// How far up the sun is, or nothing once it's gone in.
    let sun: CGFloat?

    init(at date: Date) {
        // The sun doesn't put its clock forward. It's up for just under ten hours at Christmas, and over fourteen in June.
        let local = date.timeIntervalSince1970 / 60 - 480, minute = local.truncatingRemainder(dividingBy: 1440)
        let season = sin((local / 1440 - 79).truncatingRemainder(dividingBy: 365.2425) / 365.2425 * 2 * .pi)
        let half = 365 + 68 * season, noon = 713.0, edge = half - abs(minute - noon)
        func smooth(_ x: Double) -> Double { let x = min(1, max(0, x)); return x * x * (3 - 2 * x) }
        let dusk = smooth((edge + 62) / 62), day = smooth((edge - 15) / 105)
        func mix(_ night: UInt32, _ gold: UInt32, _ noon: UInt32) -> Color { Color(rgb: Horse.mix(Horse.mix(night, gold, dusk), noon, day)) }
        sky = [mix(0x070d24, 0x2f3b78, 0x5fa0e0), mix(0x101a40, 0xb0607c, 0x96c6ee), mix(0x1d2a5c, 0xf3a463, 0xd9ecf5)]
        sea = mix(0x13244f, 0x8a6a86, 0x3f86bd)
        turf = mix(0x1e4a3c, 0x4b8050, 0x57a35f)
        rail = mix(0xaab6d0, 0xffeeda, 0xffffff)
        wood = mix(0x141a30, 0x4a2f33, 0x6b4a3a)
        disc = mix(0xf4ecd6, 0xffd08a, 0xfff4cc)
        stars = 1 - smooth((edge + 60) / 50)
        lamp = 1 - smooth((edge + 10) / 40)
        // At night it's the moon.
        sun = edge > -8 ? max(0, edge / half) : 0.72
    }
}
