import QuartzCore
import SwiftUI

/// Sunset Downs. Six horses, and you're on one. They start in the dark and run out into the last of the sun, and by the time they're home the only light left on the track is yours.
struct BigRace: View {
    let evening: Evening
    @State private var reel = RaceReel()
    @State private var places: [RaceReel.Place] = []
    /// Everybody's had a look at the photograph.
    @State private var home = false

    private var derby: DerbySnapshot { evening.world.derby }
    private enum Part { case stable, run, home }
    private var part: Part {
        switch derby.phase {
        case .paddock: .stable
        // If you've only just come in there isn't a photograph.
        case .finished where home || reel.opened == nil: .home
        default: .run
        }
    }

    var body: some View {
        BigBlackout(scene: part, cut: part == .run) { part in
            switch part {
            case .stable: RaceStable(evening: evening)
            case .run: RaceRun(evening: evening, reel: reel, places: places)
            case .home: RaceHome(evening: evening)
            }
        }
        .onChange(of: derby, initial: true) { hear() }
        .onChange(of: evening.people) { hear() }
        .task(id: derby.raceNumber) { await RaceGallop.ready(derby.runners.map(\.id)) }
        .task(id: derby.phase) {
            home = false
            guard derby.phase == .finished else { return }
            // It stays up for a second at least, however quickly the rest of them come home.
            if let won = reel.won { try? await Task.sleep(for: .seconds(max(0, 1.5 - (CACurrentMediaTime() - won)))) }
            if !Task.isCancelled { home = true }
        }
    }

    private func hear() {
        reel.hear(derby, evening.people, still: evening.still, at: CACurrentMediaTime())
        if places != reel.places { places = reel.places }
    }
}

/// From the gate to the photograph. It's all one picture, and there's never more than a line of words on it.
private struct RaceRun: View {
    let evening: Evening
    let reel: RaceReel
    let places: [RaceReel.Place]

    var body: some View {
        let derby = evening.world.derby, taken = derby.winnerHorseID != nil, waiting = derby.phase == .countdown
        ZStack {
            Self.table.padding(-Big.spill)
            RaceTape(reel: reel, taken: taken)
                .frame(width: Big.size.width, height: Big.size.height)
                .overlay { if taken { edge.transition(.opacity) } }
                .scaleEffect(taken && !evening.still ? 0.86 : 1)
                .rotationEffect(.degrees(taken && !evening.still ? -2.2 : 0))
                .animation(evening.still ? .easeInOut(duration: 0.3) : .spring(response: 0.34, dampingFraction: 0.74), value: taken)
            // This is when you find yourself. They're over everybody's head for as long as the count takes.
            if waiting { RaceNames(signs: gate).animation(evening.still ? nil : .easeInOut(duration: 0.34), value: places).transition(.asymmetric(insertion: .opacity.animation(.easeOut(duration: 0.3)), removal: .opacity.animation(.easeOut(duration: 0.1)))) }
            // They're running out into the sun, and nobody needs telling. He starts when there's something to say.
            line(waiting || taken || derby.elapsed < 1.55 ? "" : evening.said(derby.callout))
            BigButton(name: "race.drum", says: says(derby), first: true, act: { evening.send(.derbyCheer(0.5)) }) { Color.clear.frame(width: Big.size.width, height: Big.size.height) }
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .saidAloud(waiting ? ["", "drum.", "up.", "look."][min(3, max(0, derby.countdown))] : evening.said(derby.callout))
    }

    /// White round it, and not quite straight, because somebody took it in a hurry. It's the table past that.
    private var edge: some View {
        let out: CGFloat = evening.still ? 0 : 26
        return ZStack {
            Rectangle().strokeBorder(Self.table, lineWidth: Big.spill).padding(-Big.spill - out)
            Rectangle().strokeBorder(Look.paper, lineWidth: 26).padding(-out)
        }
    }
    private static let table = Color(rgb: 0x0a080c)

    private var gate: [RaceNames.Sign] {
        places.prefix(6).enumerated().map { lane, one in
            // Over the top of whatever's highest, which is their phones unless there's somebody on their shoulders.
            let q = RaceReel.squares[lane], on = evening.behind(one.id), top = on.count > 2 ? 61 : 47 + RacePainter.held(0, of: 1, aim: one.aim).up
            return .init(id: one.id, x: one.nose - 14 * q, y: RacePainter.stalls[lane] - top * q - 8, names: on.map { evening.name($0.id) })
        }
    }

    private func says(_ derby: DerbySnapshot) -> String {
        guard let mine = derby.picks[evening.me.id] else { return "They’re running. None of them is yours." }
        return "Drum for \(RaceHorse.horse(mine).name)"
    }

    /// He says one thing at a time, over their heads.
    private func line(_ words: String) -> some View {
        ZStack {
            Text(words).font(Big.bold(54)).foregroundStyle(Look.cream).multilineTextAlignment(.center).lineLimit(2).minimumScaleFactor(0.67)
                // One goes before the other comes, or for a moment you can't read either of them.
                .id(words).transition(.asymmetric(insertion: .opacity.animation(.easeOut(duration: 0.2).delay(0.12)), removal: .opacity.animation(.linear(duration: 0.12))))
        }
        .frame(width: 1560, height: 116)
        .animation(.easeInOut(duration: 0.22), value: words)
        .offset(y: Big.edge + 36 - Big.size.height / 2)
        .accessibilityHidden(true)
    }
}

/// The canvas by itself, so that nothing else is worked out sixty times a second.
private struct RaceTape: View {
    let reel: RaceReel
    let taken: Bool
    #if os(tvOS)
    private let spill: CGFloat = 0
    #else
    private let spill = Big.spill
    #endif

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 60, paused: taken)) { _ in
            let _ = reel.step(to: CACurrentMediaTime()), painter = RacePainter(reel: reel, spill: Double(spill), clock: reel.clock)
            Canvas(opaque: true) { c, _ in painter.paint(c) }
        }
        .frame(width: Big.size.width + spill * 2, height: Big.size.height + spill * 2)
        .byItself()
        .accessibilityHidden(true)
    }
}
