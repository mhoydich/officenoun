import SwiftUI

// MARK: - El Segundo Jam

struct JamScreen: View {
    let snapshot: JamSnapshot
    let players: [PlayerIdentity]
    let localPlayer: PlayerIdentity
    let isControllerMode: Bool
    let library: StationLibrary
    let layout: Layout
    let onAction: (ArcadeAction) -> Void
    let onExit: () -> Void

    var body: some View {
        if isControllerMode {
            JamController(snapshot: snapshot, players: players, localPlayer: localPlayer, library: library,
                          layout: layout, onAction: onAction, onExit: onExit)
        } else {
            JamStage(snapshot: snapshot, players: players, localPlayer: localPlayer, library: library,
                     layout: layout, onAction: onAction, onExit: onExit)
        }
    }
}

enum JamPalette {
    static let accent = Color(rgb: ArcadeGameID.jam.accentHex)
    static let tracks: [Color] = [.coral, .gold, .surf, Color(rgb: 0xb8b8ef), Color(rgb: 0xff9fb0)]
    static let voices = ["Bell", "Lead", "Bass", "Marimba"]

    static func track(_ index: Int) -> Color {
        tracks[((index % tracks.count) + tracks.count) % tracks.count]
    }

    static func scale(_ snapshot: JamSnapshot) -> JamScale {
        JamScale(rawValue: snapshot.scaleIndex) ?? .pentatonic
    }
}

// MARK: - TV / host stage

private struct JamStage: View {
    let snapshot: JamSnapshot
    let players: [PlayerIdentity]
    let localPlayer: PlayerIdentity
    let library: StationLibrary
    let layout: Layout
    let onAction: (ArcadeAction) -> Void
    let onExit: () -> Void
    @State private var liveVoice = 1
    @State private var keyTaps = 0

    private var scale: JamScale { JamPalette.scale(snapshot) }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: layout.gap * 0.7) {
                ArcadeTopBar(kicker: "El Segundo Jam · \(snapshot.bpm) BPM · \(scale.title)", title: "Groovebox",
                             accent: JamPalette.accent, layout: layout, badge: snapshot.isPlaying ? "Playing" : "Paused", onExit: onExit)
                JamBandStage(snapshot: snapshot, players: players, library: library, layout: layout)
                JamMatrix(snapshot: snapshot, players: players, layout: layout, compact: false) { track, step in
                    onAction(.jamToggleStep(track: track, step: step))
                }
                transport
                synthStrip
            }
            .frame(width: layout.width)
            .padding(.vertical, layout.television ? 36 : 18)
            .frame(maxWidth: .infinity)
        }
        #if os(iOS)
        .sensoryFeedback(.impact(weight: .light), trigger: keyTaps)
        #endif
    }

    private var transport: some View {
        VStack(alignment: .leading, spacing: 10 * layout.scale) {
            HStack(spacing: 10 * layout.scale) {
                Button { onAction(.jamTogglePlay) } label: {
                    Label(snapshot.isPlaying ? "Pause" : "Play", systemImage: snapshot.isPlaying ? "pause.fill" : "play.fill")
                }
                .buttonStyle(StationButton(active: snapshot.isPlaying, compact: true))
                HStack(spacing: 6) {
                    Button { onAction(.jamSetTempo(snapshot.bpm - 4)) } label: { Image(systemName: "minus") }
                        .buttonStyle(ChipButton(tint: JamPalette.accent))
                        .disabled(snapshot.bpm <= ArcadeEngine.jamMinBPM)
                        .accessibilityLabel("Slower")
                    Text("\(snapshot.bpm) BPM")
                        .font(.system(layout.television ? .title3 : .subheadline, design: .monospaced, weight: .black))
                        .foregroundStyle(Color.paper)
                        .frame(minWidth: layout.television ? 150 : 86)
                        .contentTransition(.numericText())
                    Button { onAction(.jamSetTempo(snapshot.bpm + 4)) } label: { Image(systemName: "plus") }
                        .buttonStyle(ChipButton(tint: JamPalette.accent))
                        .disabled(snapshot.bpm >= ArcadeEngine.jamMaxBPM)
                        .accessibilityLabel("Faster")
                }
                Spacer(minLength: 0)
                Button { onAction(.jamClear) } label: { Label("Clear", systemImage: "eraser") }
                    .buttonStyle(ChipButton(tint: .coral))
            }
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8 * layout.scale) {
                    Kicker("Scale", tint: .silver)
                    ForEach(JamScale.allCases, id: \.rawValue) { item in
                        Button(item.title) { onAction(.jamSetScale(item.rawValue)) }
                            .buttonStyle(ChipButton(active: scale == item, tint: JamPalette.accent))
                    }
                    Rectangle().fill(Color.rule).frame(width: 1, height: 22).padding(.horizontal, 4)
                    Kicker("Grooves", tint: .silver)
                    ForEach(Array(JamGroove.presets.enumerated()), id: \.offset) { index, groove in
                        Button(groove.name) { onAction(.jamLoadPreset(index)) }
                            .buttonStyle(ChipButton(active: snapshot.steps == groove.steps, tint: .gold))
                    }
                }
            }
        }
        .arcadePanel()
    }

    private var synthStrip: some View {
        VStack(alignment: .leading, spacing: 10 * layout.scale) {
            HStack(spacing: 8 * layout.scale) {
                Kicker("Live synth", tint: JamPalette.accent)
                Spacer()
                ForEach(0..<4, id: \.self) { voice in
                    Button(JamPalette.voices[voice]) { liveVoice = voice }
                        .buttonStyle(ChipButton(active: liveVoice == voice, tint: JamPalette.accent))
                }
            }
            HStack(spacing: 6 * layout.scale) {
                ForEach(0..<8, id: \.self) { degree in
                    Button {
                        keyTaps += 1
                        onAction(.jamPlayNote(voice: liveVoice, note: degree, velocity: 0.85))
                    } label: {
                        VStack(spacing: 4) {
                            Text(scale.noteNames[degree])
                                .font(.system(layout.television ? .title2 : .subheadline, design: .rounded, weight: .black))
                            Circle().fill(Color.paper.opacity(0.5)).frame(width: 6, height: 6)
                        }
                        .frame(maxWidth: .infinity)
                        .frame(height: layout.television ? 110 : 64)
                    }
                    .buttonStyle(ArcadePadStyle(tint: JamPalette.track(degree % 5), radius: 14))
                    .accessibilityLabel("Play \(scale.noteNames[degree]) on \(JamPalette.voices[liveVoice])")
                }
            }
        }
        .arcadePanel(tint: JamPalette.accent)
    }
}

// MARK: - Band stage

private struct JamBandStage: View {
    let snapshot: JamSnapshot
    let players: [PlayerIdentity]
    let library: StationLibrary
    let layout: Layout
    @State private var hops: [UUID: Int] = [:]
    @State private var seen = Set<UUID>()
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private func ownsCurrentStep(_ player: PlayerIdentity) -> Bool {
        let step = snapshot.currentStep
        for track in snapshot.steps.indices where snapshot.steps[track].indices.contains(step) && snapshot.steps[track][step] {
            if snapshot.stepAuthors.indices.contains(track), snapshot.stepAuthors[track].indices.contains(step),
               snapshot.stepAuthors[track][step] == player.id { return true }
        }
        return false
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Kicker("On stage", tint: .silver)
                Spacer()
                Text("Step \(snapshot.currentStep + 1) / 16")
                    .font(.system(.caption, design: .monospaced, weight: .bold))
                    .foregroundStyle(Color.silver)
                    .monospacedDigit()
            }
            if players.isEmpty {
                Text("Pair a phone to join the band.").font(.footnote).foregroundStyle(Color.silver)
            }
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(alignment: .bottom, spacing: layout.television ? 30 : 18) {
                    ForEach(players) { player in
                        let bouncing = (snapshot.isPlaying && ownsCurrentStep(player)) || (hops[player.id] ?? 0) > 0
                        VStack(spacing: 6) {
                            ArcadeAvatar(player: player, library: library, size: layout.television ? 96 : 58)
                                .offset(y: bouncing && !reduceMotion ? -10 : 0)
                                .scaleEffect(bouncing && !reduceMotion ? 1.08 : 1)
                                .animation(.spring(response: 0.22, dampingFraction: 0.5), value: bouncing)
                                .animation(.spring(response: 0.22, dampingFraction: 0.5), value: snapshot.currentStep)
                            Text(player.name)
                                .font(.system(layout.television ? .title3 : .caption, design: .rounded, weight: .bold))
                                .foregroundStyle(Color.paper)
                                .lineLimit(1)
                        }
                        .accessibilityElement(children: .combine)
                        .accessibilityLabel("\(player.name)\(bouncing ? ", playing" : "")")
                    }
                }
                .padding(.vertical, 6)
            }
        }
        .arcadePanel(padding: layout.television ? 20 : 12)
        .onChange(of: snapshot.recentNotes) { _, notes in
            for note in notes where !seen.contains(note.id) {
                seen.insert(note.id)
                hops[note.playerID, default: 0] += 1
                let player = note.playerID
                Task { @MainActor in
                    try? await Task.sleep(for: .milliseconds(160))
                    hops[player] = max(0, (hops[player] ?? 1) - 1)
                }
            }
            if seen.count > 200 { seen = Set(notes.map(\.id)) }
        }
    }
}

// MARK: - 16-step matrix

/// Five tracks by sixteen steps. Pads glow in their author's colour and the playhead sweeps down the columns.
struct JamMatrix: View {
    let snapshot: JamSnapshot
    let players: [PlayerIdentity]
    let layout: Layout
    var compact: Bool
    let onToggle: (Int, Int) -> Void
    @State private var toggles = 0

    private func tint(track: Int, step: Int) -> Color {
        if snapshot.stepAuthors.indices.contains(track), snapshot.stepAuthors[track].indices.contains(step),
           let author = snapshot.stepAuthors[track][step], let player = players.first(where: { $0.id == author }) {
            return Color(rgb: player.colorHex)
        }
        return JamPalette.track(track)
    }

    var body: some View {
        let labelWidth: CGFloat = compact ? 30 : (layout.television ? 96 : 54)
        let padHeight: CGFloat = compact ? 24 : (layout.television ? 60 : 36)
        let gap: CGFloat = compact ? 3 : (layout.television ? 8 : 5)
        VStack(spacing: gap) {
            HStack(spacing: gap) {
                Color.clear.frame(width: labelWidth, height: compact ? 8 : 14)
                ForEach(0..<ArcadeEngine.jamSteps, id: \.self) { step in
                    Rectangle()
                        .fill(step == snapshot.currentStep && snapshot.isPlaying ? JamPalette.accent : (step % 4 == 0 ? Color.silver.opacity(0.6) : Color.rule))
                        .frame(height: compact ? 3 : 5)
                        .frame(maxWidth: .infinity)
                }
            }
            .accessibilityHidden(true)
            ForEach(0..<ArcadeEngine.jamTracks, id: \.self) { track in
                HStack(spacing: gap) {
                    Text(compact ? JamTrack(rawValue: track)?.shortTitle ?? "" : JamTrack(rawValue: track)?.title ?? "")
                        .font(.system(size: compact ? 8 : (layout.television ? 18 : 11), weight: .black, design: .monospaced))
                        .foregroundStyle(JamPalette.track(track))
                        .frame(width: labelWidth, alignment: .leading)
                        .lineLimit(1).minimumScaleFactor(0.6)
                    ForEach(0..<ArcadeEngine.jamSteps, id: \.self) { step in
                        let active = snapshot.steps.indices.contains(track) && snapshot.steps[track].indices.contains(step) && snapshot.steps[track][step]
                        let playing = snapshot.isPlaying && step == snapshot.currentStep
                        Button {
                            toggles += 1
                            onToggle(track, step)
                        } label: {
                            RoundedRectangle(cornerRadius: compact ? 4 : 7, style: .continuous)
                                .fill(active ? tint(track: track, step: step) : (step % 4 == 0 ? Color.well : Color.well.opacity(0.6)))
                                .overlay {
                                    RoundedRectangle(cornerRadius: compact ? 4 : 7, style: .continuous)
                                        .strokeBorder(playing ? Color.paper : Color.rule.opacity(0.5), lineWidth: playing ? 2 : 1)
                                }
                                .overlay {
                                    if playing {
                                        RoundedRectangle(cornerRadius: compact ? 4 : 7, style: .continuous).fill(Color.paper.opacity(active ? 0.35 : 0.12))
                                    }
                                }
                                .shadow(color: active ? tint(track: track, step: step).opacity(playing ? 0.8 : 0.3) : .clear, radius: playing ? 10 : 3)
                                .frame(height: padHeight)
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(JamPadButtonStyle())
                        .accessibilityLabel("\(JamTrack(rawValue: track)?.title ?? "") step \(step + 1)")
                        .accessibilityValue(active ? "On" : "Off")
                    }
                }
            }
        }
        .padding(compact ? 8 : (layout.television ? 22 : 12))
        .background(Color(rgb: 0x0c1330), in: RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 20, style: .continuous).strokeBorder(Color.rule, lineWidth: 1))
        #if os(iOS)
        .sensoryFeedback(.impact(weight: .light), trigger: toggles)
        #endif
    }
}

private struct JamPadButtonStyle: ButtonStyle {
    @Environment(\.isFocused) private var focused
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .overlay {
                if focused {
                    RoundedRectangle(cornerRadius: 7, style: .continuous).strokeBorder(Color.white, lineWidth: 3)
                }
            }
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.9 : (focused && !reduceMotion ? 1.1 : 1))
            .animation(reduceMotion ? nil : .spring(response: 0.15, dampingFraction: 0.6), value: configuration.isPressed)
            .animation(reduceMotion ? nil : .easeOut(duration: 0.12), value: focused)
            .contentShape(Rectangle())
    }
}

// MARK: - Phone controller

private struct JamController: View {
    private enum Mode: String, CaseIterable, Identifiable {
        case pads = "Pads", keys = "Keys", grid = "Grid"
        var id: Self { self }
        var icon: String {
            switch self {
            case .pads: "square.grid.2x2.fill"
            case .keys: "pianokeys"
            case .grid: "waveform.path"
            }
        }
    }

    let snapshot: JamSnapshot
    let players: [PlayerIdentity]
    let localPlayer: PlayerIdentity
    let library: StationLibrary
    let layout: Layout
    let onAction: (ArcadeAction) -> Void
    let onExit: () -> Void
    @State private var mode: Mode = .pads
    @State private var voice = 1
    @State private var flashes: [Int: Int] = [:]
    @State private var taps = 0

    private var scale: JamScale { JamPalette.scale(snapshot) }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                ArcadeTopBar(kicker: "El Segundo Jam · \(snapshot.bpm) BPM", title: scale.title, accent: JamPalette.accent,
                             layout: layout, badge: snapshot.isPlaying ? "Playing" : "Paused", onExit: onExit)
                HStack(spacing: 8) {
                    ForEach(Mode.allCases) { item in
                        Button {
                            mode = item
                        } label: {
                            Label(item.rawValue, systemImage: item.icon).frame(maxWidth: .infinity).frame(minHeight: 44)
                        }
                        .buttonStyle(ArcadePadStyle(tint: JamPalette.accent, active: mode == item, radius: 12))
                    }
                }
                switch mode {
                case .pads: pads
                case .keys: keys
                case .grid: grid
                }
            }
            .frame(width: layout.width)
            .padding(.vertical, 16)
            .frame(maxWidth: .infinity)
        }
        #if os(iOS)
        .sensoryFeedback(.impact(weight: .medium, intensity: 0.8), trigger: taps)
        #endif
    }

    private func flash(_ index: Int) {
        taps += 1
        flashes[index, default: 0] += 1
        Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(130))
            flashes[index] = max(0, (flashes[index] ?? 1) - 1)
        }
    }

    private var pads: some View {
        let drums: [(String, String, Int)] = [("Kick", "circle.fill", 0), ("Snare", "burst.fill", 1), ("Hi-Hat", "sparkle", 2),
                                              ("Tom", "circle.circle.fill", 3), ("Clap", "hands.clap.fill", 4)]
        let chords: [(String, [Int])] = [("I", [0, 2, 4]), ("IV", [3, 5, 7]), ("V", [4, 6, 8])]
        return LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
            ForEach(Array(drums.enumerated()), id: \.offset) { index, drum in
                Button {
                    flash(index)
                    onAction(.jamPlayNote(voice: ArcadeEngine.jamDrumVoiceBase + drum.2, note: 0, velocity: 0.9))
                } label: {
                    VStack(spacing: 8) {
                        Image(systemName: drum.1).font(.system(size: 30, weight: .bold))
                        Text(drum.0.uppercased()).font(.system(.subheadline, design: .rounded, weight: .black))
                    }
                    .frame(maxWidth: .infinity).frame(height: 104)
                }
                .buttonStyle(ArcadePadStyle(tint: JamPalette.track(index), active: (flashes[index] ?? 0) > 0, radius: 18))
                .accessibilityLabel("\(drum.0) pad")
            }
            ForEach(Array(chords.enumerated()), id: \.offset) { offset, chord in
                let index = 10 + offset
                Button {
                    flash(index)
                    for degree in chord.1 {
                        onAction(.jamPlayNote(voice: 3, note: degree, velocity: 0.75))
                    }
                } label: {
                    VStack(spacing: 6) {
                        Text(chord.0).font(.system(size: 30, weight: .black, design: .rounded))
                        Text(chord.1.map { scale.noteNames[$0 % 8] }.joined(separator: " · "))
                            .font(.system(.caption2, design: .monospaced, weight: .bold))
                    }
                    .frame(maxWidth: .infinity).frame(height: 104)
                }
                .buttonStyle(ArcadePadStyle(tint: JamPalette.accent, active: (flashes[index] ?? 0) > 0, radius: 18))
                .accessibilityLabel("Chord \(chord.0)")
            }
        }
    }

    private var keys: some View {
        VStack(spacing: 12) {
            HStack(spacing: 8) {
                ForEach(0..<4, id: \.self) { item in
                    Button(JamPalette.voices[item]) { voice = item }
                        .buttonStyle(ChipButton(active: voice == item, tint: JamPalette.accent))
                }
            }
            LazyVGrid(columns: [GridItem(.flexible(), spacing: 8), GridItem(.flexible(), spacing: 8)], spacing: 8) {
                ForEach(0..<8, id: \.self) { degree in
                    let index = 20 + degree
                    Button {
                        flash(index)
                        onAction(.jamPlayNote(voice: voice, note: degree, velocity: 0.85))
                    } label: {
                        HStack {
                            Text(scale.noteNames[degree]).font(.system(size: 26, weight: .black, design: .rounded))
                            Spacer()
                            Text("\(degree + 1)").font(.system(.caption, design: .monospaced, weight: .bold)).opacity(0.7)
                        }
                        .padding(.horizontal, 18)
                        .frame(maxWidth: .infinity).frame(height: 78)
                    }
                    .buttonStyle(ArcadePadStyle(tint: JamPalette.track(degree % 5), active: (flashes[index] ?? 0) > 0, radius: 16))
                    .accessibilityLabel("Key \(scale.noteNames[degree])")
                }
            }
        }
    }

    private var grid: some View {
        VStack(spacing: 12) {
            JamMatrix(snapshot: snapshot, players: players, layout: layout, compact: true) { track, step in
                onAction(.jamToggleStep(track: track, step: step))
            }
            HStack(spacing: 8) {
                Button { onAction(.jamTogglePlay) } label: {
                    Label(snapshot.isPlaying ? "Pause" : "Play", systemImage: snapshot.isPlaying ? "pause.fill" : "play.fill")
                }
                .buttonStyle(StationButton(active: snapshot.isPlaying, compact: true))
                Button { onAction(.jamSetTempo(snapshot.bpm - 4)) } label: { Image(systemName: "minus") }
                    .buttonStyle(ChipButton(tint: JamPalette.accent)).accessibilityLabel("Slower")
                Text("\(snapshot.bpm)").font(.system(.subheadline, design: .monospaced, weight: .black)).foregroundStyle(Color.paper)
                    .frame(minWidth: 40)
                Button { onAction(.jamSetTempo(snapshot.bpm + 4)) } label: { Image(systemName: "plus") }
                    .buttonStyle(ChipButton(tint: JamPalette.accent)).accessibilityLabel("Faster")
                Spacer()
                Button { onAction(.jamClear) } label: { Image(systemName: "eraser") }
                    .buttonStyle(ChipButton(tint: .coral)).accessibilityLabel("Clear pattern")
            }
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(Array(JamGroove.presets.enumerated()), id: \.offset) { index, groove in
                        Button(groove.name) { onAction(.jamLoadPreset(index)) }
                            .buttonStyle(ChipButton(active: snapshot.steps == groove.steps, tint: .gold))
                    }
                    ForEach(JamScale.allCases, id: \.rawValue) { item in
                        Button(item.title) { onAction(.jamSetScale(item.rawValue)) }
                            .buttonStyle(ChipButton(active: scale == item, tint: JamPalette.accent))
                    }
                }
            }
            Text("Steps you place light up in your colour on the TV.")
                .font(.caption).foregroundStyle(Color.silver)
        }
    }
}
