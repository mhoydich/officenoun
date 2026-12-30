import SwiftUI

/// El Segundo Jam. An office block on a warm night, and every window with a light on in it is a note.
/// A light goes along the front of it once a bar, and whoever's in the window it gets to is up on their feet.
struct BigLights: View {
    let evening: Evening
    @State private var clock = Clock()
    @State private var house = House()
    @State private var torch = Torch()
    @State private var notes = Notes()
    @State private var roll = Roll()
    /// The last tune anybody put on, and whether its name's still up.
    @State private var tune = 0
    @State private var titled = false
    @State private var shut: Int?
    @FocusState private var held: Place?

    private struct Beat: Equatable { let playing: Bool, step: Int }

    var body: some View {
        let jam = evening.world.jam, people = evening.playing(false), still = evening.still
        ZStack {
            Behind(still: still, quiet: !notes.busy).equatable()
            Overhead(notes: notes, roll: roll, colors: colors, still: still)
            Rooftop(people: people, me: evening.me.id, notes: notes, roll: roll, still: still)
            Outside(words: words).equatable()
            Rooms(lit: house.settled).equatable()
            Moving(clock: clock, house: house, torch: torch, notes: notes, roll: roll, colors: colors, playing: jam.isPlaying, still: still, words: words, shut: shut)
            keys
            BigNumber(evening: evening).opacity(evening.phones.isEmpty ? 1 : 0.8)
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .onAppear {
            notes.already(jam.recentNotes)
            arrive(quietly: true)
            look(quietly: true)
            hear(already: true)
        }
        .onChange(of: Beat(playing: jam.isPlaying, step: jam.currentStep)) { hear() }
        .onChange(of: jam.steps) { look() }
        .onChange(of: jam.stepAuthors) { look() }
        .onChange(of: jam.recentNotes.last?.id) { played() }
        .onChange(of: evening.phones.map(\.id)) { arrive() }
        .onChange(of: held) { old, new in
            // Straight down to the street and straight back up again is the window you came from.
            guard case .word(let word) = old, case .window = new, case .window(_, let step) = torch.way, new != torch.way, word.steps.contains(step) else { return }
            Task { held = torch.way }
        }
        .task(id: titled ? tune : nil) {
            guard titled else { return }
            try? await Task.sleep(for: .seconds(3))
            if !Task.isCancelled { titled = false }
        }
        .task(id: still) { await blink() }
        #if os(tvOS)
        .onPlayPauseCommand { evening.send(.jamTogglePlay) }
        #endif
        .saidAloud(titled ? "\(JamGroove.presets[tune].name). \(jam.bpm) beats a minute." : evening.who(roll.up).map { "\($0.name)’s on the roof." } ?? "")
    }

    // MARK: What it's told

    private func hear(already: Bool = false) {
        let jam = evening.world.jam, now = CACurrentMediaTime()
        guard jam.isPlaying else {
            clock.stop(at: now)
            house.stop(at: now)
            return
        }
        clock.hear(jam.currentStep, bpm: jam.bpm, at: now, already: already)
        house.hear(jam.currentStep, at: now)
    }

    private func look(quietly: Bool = false) {
        let jam = evening.world.jam
        house.look(jam, at: CACurrentMediaTime(), once: !jam.isPlaying || evening.still) { id in evening.phones.first { $0.id == id }?.colorHex }
        if let known = JamGroove.presets.firstIndex(where: { $0.steps == jam.steps }), known != tune { (tune, titled) = (known, !quietly) }
    }

    private func played() {
        let jam = evening.world.jam, colors = colors
        notes.hear(jam.recentNotes, scale: JamScale(rawValue: jam.scaleIndex) ?? .pentatonic, at: CACurrentMediaTime(), size: Roof.size(colors.count)) { who in
            if let x = roll.x(who), let color = colors[who] { (Roof.phone(x), color) } else { nil }
        }
    }

    /// Somebody's come up, or gone home. Whatever they're going to play is drawn before they've touched anything.
    private func arrive(quietly: Bool = false) {
        let phones = evening.phones, size = Roof.size(phones.count)
        roll.look(Dictionary(phones.enumerated().map { i, who in (who.id, Roof.place(i, of: phones.count)) }) { first, _ in first }, quietly: quietly, still: evening.still)
        for who in phones {
            let kind = Kind(Shares.instrument(for: who.id, among: evening.people))
            Halo.ready(who.colorHex)
            Burst.ready(kind, color: who.colorHex, size: size * kind.size)
        }
    }

    private var colors: [UUID: UInt32] { Dictionary(evening.phones.map { ($0.id, $0.colorHex) }) { first, _ in first } }

    /// Now and then, one of the ones with a light on. If there aren't any, it's whoever you're at.
    private func blink() async {
        while !evening.still, !Task.isCancelled {
            let on = house.windows.indices.filter { house.windows[$0].on }
            try? await Task.sleep(for: .seconds(on.isEmpty ? .random(in: 2.2...4) : .random(in: 0.4...1.1)))
            shut = on.randomElement() ?? torch.window.number
            try? await Task.sleep(for: .milliseconds(120))
            shut = nil
        }
    }

    // MARK: What there is to press

    private var words: [Word: String] {
        let jam = evening.world.jam
        return [.tune: titled ? JamGroove.presets[tune].name.lowercased() : "another tune", .slower: jam.bpm <= ArcadeEngine.jamMinBPM ? "dead slow" : "slower", .play: jam.isPlaying ? "stop" : "go",
                .faster: jam.bpm >= ArcadeEngine.jamMaxBPM ? "flat out" : "faster", .out: "lights out"]
    }

    private var keys: some View {
        let jam = evening.world.jam
        return ZStack {
            ForEach(0..<Plan.floors * Plan.steps, id: \.self) { i in
                let floor = Plan.floors - 1 - i / Plan.steps, step = i % Plan.steps, on = jam.steps[floor][step], place = Place.window(floor, step)
                Key(place: place, says: "\(JamTrack(rawValue: floor)?.title ?? ""), \(step + 1) of \(Plan.steps). The light’s \(on ? "on" : "off").", torch: torch, held: $held) { press(floor, step) }.equatable()
                    .frame(width: Plan.across, height: Plan.up)
                    .position(x: Plan.along(Double(step)), y: Plan.foot - (CGFloat(floor) + 0.5) * Plan.up)
            }
            ForEach(Word.allCases, id: \.self) { word in
                Key(place: .word(word), says: says(word), torch: torch, held: $held) { press(word) }.equatable()
                    .frame(width: Word.each, height: Word.tall)
                    .position(x: word.middle.x, y: Plan.foot + Word.tall / 2)
            }
        }
    }

    private func says(_ word: Word) -> String {
        let jam = evening.world.jam
        switch word {
        case .tune: return "Another tune. This one’s \(JamGroove.presets[tune].name)."
        case .slower: return jam.bpm <= ArcadeEngine.jamMinBPM ? "That’s as slow as it goes." : "Slower. It’s at \(jam.bpm) beats a minute."
        case .play: return jam.isPlaying ? "Stop" : "Go"
        case .faster: return jam.bpm >= ArcadeEngine.jamMaxBPM ? "That’s as fast as it goes." : "Faster. It’s at \(jam.bpm) beats a minute."
        case .out: return "Turn all the lights out"
        }
    }

    private func press(_ floor: Int, _ step: Int) {
        house.open(floor * Plan.steps + step, at: CACurrentMediaTime())
        notes.nod(evening.me.id, at: CACurrentMediaTime())
        evening.send(.jamToggleStep(track: floor, step: step))
    }

    private func press(_ word: Word) {
        let jam = evening.world.jam
        switch word {
        case .tune:
            let next = (tune + 1) % JamGroove.presets.count
            (tune, titled) = (next, true)
            evening.send(.jamLoadPreset(next))
        case .slower: evening.send(.jamSetTempo(jam.bpm - 4))
        case .play: evening.send(.jamTogglePlay)
        case .faster: evening.send(.jamSetTempo(jam.bpm + 4))
        case .out: evening.send(.jamClear)
        }
    }

    /// A window, or a word. There's nothing to see: it only tells the torch where to look.
    private struct Key: View, Equatable {
        let place: Place
        let says: String
        let torch: Torch
        let held: FocusState<Place?>.Binding
        let act: () -> Void
        nonisolated static func == (a: Key, b: Key) -> Bool { a.place == b.place && a.says == b.says }

        var body: some View {
            BigButton(name: place.name, says: says, first: place == Torch.first, act: act) { Spot(place: place, torch: torch) }.focused(held, equals: place)
        }
    }

    private struct Spot: View {
        let place: Place
        let torch: Torch
        @Environment(\.aimed) private var aimed
        @Environment(\.pushed) private var pushed

        var body: some View {
            Color.clear
                .onChange(of: aimed, initial: true) { aimed ? torch.point(place) : torch.leave(place) }
                .onChange(of: pushed) { torch.push(pushed) }
        }
    }
}
