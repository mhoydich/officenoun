import SwiftUI

// MARK: - Shared arcade chrome

/// A player's pixel Noun in a tinted ring. Used by every arcade screen.
struct ArcadeAvatar: View {
    let player: PlayerIdentity
    let library: StationLibrary
    var size: CGFloat = 36
    var ring = true

    var body: some View {
        let tint = Color(rgb: player.colorHex)
        PixelArt(image: library.roster.portrait(library.roster.noun(on: player.nounDay), side: size > 48 ? 128 : 64))
            .frame(width: size, height: size)
            .background(tint.opacity(0.22), in: Circle())
            .overlay {
                if ring {
                    Circle().strokeBorder(tint, lineWidth: max(1.5, size * 0.06))
                }
            }
            .overlay(alignment: .bottomTrailing) {
                if player.isVerified && !player.isBot {
                    Image(systemName: "checkmark.seal.fill")
                        .font(.system(size: max(8, size * 0.28), weight: .bold))
                        .foregroundStyle(Color.night, Color.surf)
                        .offset(x: size * 0.08, y: size * 0.08)
                }
            }
            .accessibilityLabel(player.name)
    }
}

/// Title strip shared by the four arcade games: kicker, title, live badge and a Leave button.
struct ArcadeTopBar: View {
    let kicker: String
    let title: String
    let accent: Color
    let layout: Layout
    var badge: String? = nil
    let onExit: () -> Void

    var body: some View {
        HStack(alignment: .center, spacing: 12 * layout.scale) {
            VStack(alignment: .leading, spacing: 4) {
                Kicker(kicker, tint: accent)
                Text(title)
                    .font(layout.television ? .system(size: 46, weight: .heavy, design: .rounded)
                                            : .system(.title, design: .rounded, weight: .heavy))
                    .foregroundStyle(Color.paper)
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                    .accessibilityAddTraits(.isHeader)
            }
            Spacer(minLength: 8)
            if let badge {
                LiveBadge(label: badge, color: accent, pulsing: false)
            }
            Button(action: onExit) {
                Label("Leave", systemImage: "arrow.uturn.left")
            }
            .buttonStyle(StationButton(compact: true))
            .accessibilityHint("Back to the arcade lobby")
        }
    }
}

/// Soft card surface used for panels in the arcade.
struct ArcadePanel: ViewModifier {
    var tint: Color = .rule
    var padding: CGFloat = 16
    func body(content: Content) -> some View {
        content
            .padding(padding)
            .background(Color.surface, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous).strokeBorder(tint.opacity(0.45), lineWidth: 1))
    }
}

extension View {
    func arcadePanel(tint: Color = .rule, padding: CGFloat = 16) -> some View {
        modifier(ArcadePanel(tint: tint, padding: padding))
    }
}

/// Big tactile pad for phones and remotes. Flashes when pressed, grows when focused on tvOS.
struct ArcadePadStyle: ButtonStyle {
    var tint: Color = .gold
    var active = false
    var radius: CGFloat = 20
    @Environment(\.isFocused) private var focused
    @Environment(\.isEnabled) private var enabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeBody(configuration: Configuration) -> some View {
        let lit = configuration.isPressed || active || focused
        return configuration.label
            .foregroundStyle(lit ? Color.night : Color.paper)
            .background(
                RoundedRectangle(cornerRadius: radius, style: .continuous)
                    .fill(lit ? (focused ? Color.white : tint) : tint.opacity(0.18))
            )
            .overlay(
                RoundedRectangle(cornerRadius: radius, style: .continuous)
                    .strokeBorder(focused ? Color.surf : tint.opacity(lit ? 0 : 0.7), lineWidth: focused ? 4 : 2)
            )
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.95 : (focused && !reduceMotion ? 1.03 : 1))
            .shadow(color: lit ? tint.opacity(0.45) : .clear, radius: 14, y: 6)
            .animation(reduceMotion ? nil : .spring(response: 0.18, dampingFraction: 0.7), value: configuration.isPressed)
            .animation(reduceMotion ? nil : .easeOut(duration: 0.14), value: focused)
            .opacity(enabled ? 1 : 0.4)
            .contentShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
    }
}

/// Ordinal like "1st", "2nd".
func arcadeOrdinal(_ place: Int) -> String {
    let suffix: String
    switch place % 100 {
    case 11, 12, 13: suffix = "th"
    default:
        switch place % 10 {
        case 1: suffix = "st"
        case 2: suffix = "nd"
        case 3: suffix = "rd"
        default: suffix = "th"
        }
    }
    return "\(place)\(suffix)"
}

// MARK: - Sunset Downs

struct DerbyScreen: View {
    let snapshot: DerbySnapshot
    let players: [PlayerIdentity]
    let localPlayer: PlayerIdentity
    let isControllerMode: Bool
    let library: StationLibrary
    let layout: Layout
    let onAction: (ArcadeAction) -> Void
    let onExit: () -> Void

    private let accent = Color(rgb: ArcadeGameID.derby.accentHex)

    var body: some View {
        if isControllerMode {
            DerbyController(snapshot: snapshot, players: players, localPlayer: localPlayer, library: library,
                            layout: layout, onAction: onAction, onExit: onExit)
        } else {
            stage
        }
    }

    private var phaseBadge: String {
        switch snapshot.phase {
        case .paddock: "Paddock"
        case .countdown: "Gates"
        case .racing: "Racing"
        case .finished: "Result"
        }
    }

    private var stage: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: layout.gap * 0.75) {
                ArcadeTopBar(kicker: "Sunset Downs · Race \(snapshot.raceNumber)", title: "Office Noun Derby",
                             accent: accent, layout: layout, badge: phaseBadge, onExit: onExit)
                ZStack {
                    DerbyTrack(snapshot: snapshot, players: players, library: library)
                        .aspectRatio(layout.television ? 16.0 / 5.4 : (layout.wide ? 16.0 / 7.2 : 4.0 / 3.4), contentMode: .fit)
                        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                        .overlay(RoundedRectangle(cornerRadius: 22, style: .continuous).strokeBorder(Color.rule, lineWidth: 1))
                    if snapshot.phase == .countdown {
                        countdownOverlay
                    }
                }
                .animation(.spring(response: 0.35, dampingFraction: 0.6), value: snapshot.countdown)
                calloutBanner
                switch snapshot.phase {
                case .paddock:
                    paddock
                case .countdown, .racing:
                    racingControls
                case .finished:
                    DerbyPodium(snapshot: snapshot, players: players, library: library, layout: layout) {
                        onAction(.derbyReset)
                    }
                }
            }
            .frame(width: layout.width)
            .padding(.vertical, layout.television ? 36 : 18)
            .frame(maxWidth: .infinity)
        }
    }

    private var countdownOverlay: some View {
        let text = snapshot.countdown > 0 ? "\(snapshot.countdown)" : "GO!"
        return Text(text)
            .font(.system(size: layout.television ? 220 : 110, weight: .black, design: .rounded))
            .foregroundStyle(snapshot.countdown > 0 ? Color.paper : Color.gold)
            .shadow(color: .black.opacity(0.6), radius: 20, y: 8)
            .id(snapshot.countdown)
            .transition(.scale(scale: 1.8).combined(with: .opacity))
            .accessibilityLabel("Countdown \(text)")
    }

    private var calloutBanner: some View {
        HStack(spacing: 12) {
            Image(systemName: "megaphone.fill")
                .font(layout.television ? .title2 : .body)
                .foregroundStyle(accent)
            Text(snapshot.callout)
                .font(layout.television ? .system(size: 30, weight: .bold, design: .rounded)
                                        : .system(.headline, design: .rounded, weight: .bold))
                .foregroundStyle(Color.paper)
                .lineLimit(2)
                .minimumScaleFactor(0.7)
                .contentTransition(.opacity)
                .animation(.easeInOut(duration: 0.25), value: snapshot.callout)
            Spacer(minLength: 0)
            if snapshot.phase == .racing || snapshot.phase == .finished {
                Text(String(format: "%05.2f", snapshot.elapsed))
                    .font(layout.television ? .system(size: 30, weight: .bold, design: .monospaced)
                                            : .system(.headline, design: .monospaced, weight: .bold))
                    .foregroundStyle(Color.silver)
                    .accessibilityLabel("Race clock \(String(format: "%.2f", snapshot.elapsed)) seconds")
            }
        }
        .arcadePanel(tint: accent, padding: layout.television ? 22 : 14)
        .accessibilityElement(children: .combine)
    }

    // MARK: Paddock

    private var paddock: some View {
        VStack(alignment: .leading, spacing: 14 * layout.scale) {
            HStack {
                Kicker("The Paddock · pick your runner", tint: .silver)
                Spacer()
                Text("\(snapshot.picks.count) of \(max(1, players.filter { !$0.isBot }.count)) picked")
                    .font(.system(.caption, design: .monospaced, weight: .bold))
                    .foregroundStyle(Color.silver)
            }
            LazyVGrid(columns: [GridItem(.adaptive(minimum: layout.television ? 500 : (layout.wide ? 330 : 280)), spacing: 14 * layout.scale)],
                      spacing: 14 * layout.scale) {
                ForEach(snapshot.runners) { runner in
                    PaddockCard(runner: runner, snapshot: snapshot, players: players, localPlayer: localPlayer,
                                library: library, layout: layout) {
                        onAction(.derbyPickHorse(runner.id))
                    }
                }
            }
            HStack {
                Spacer()
                Button {
                    onAction(.derbyStartRace)
                } label: {
                    Label("Open the Gates!", systemImage: "flag.checkered")
                }
                .buttonStyle(StationButton(prominent: true))
                .accessibilityHint("Start race \(snapshot.raceNumber)")
                Spacer()
            }
        }
    }

    // MARK: Racing

    private var racingControls: some View {
        let flow = layout.wide ? AnyLayout(HStackLayout(alignment: .top, spacing: layout.gap * 0.75))
                               : AnyLayout(VStackLayout(alignment: .leading, spacing: 14))
        return flow {
            DerbyOrderTicker(snapshot: snapshot, players: players, library: library, layout: layout)
                .frame(maxWidth: .infinity, alignment: .leading)
            if let pick = snapshot.picks[localPlayer.id] {
                DerbyCheerPad(snapshot: snapshot, horseID: pick, layout: layout, compact: layout.wide) {
                    onAction(.derbyCheer(1))
                }
                .frame(maxWidth: layout.wide ? layout.width * 0.36 : .infinity)
            } else {
                VStack(alignment: .leading, spacing: 8) {
                    Kicker("Grandstand", tint: .silver)
                    Text("You're watching from the rail this race. Pick a runner in the paddock next time to cheer them home.")
                        .font(layout.television ? .system(size: 26) : .subheadline)
                        .foregroundStyle(Color.silver)
                        .fixedSize(horizontal: false, vertical: true)
                }
                .arcadePanel()
                .frame(maxWidth: layout.wide ? layout.width * 0.36 : .infinity)
            }
        }
    }
}

// MARK: - Paddock card

private struct PaddockCard: View {
    let runner: DerbyRunnerState
    let snapshot: DerbySnapshot
    let players: [PlayerIdentity]
    let localPlayer: PlayerIdentity
    let library: StationLibrary
    let layout: Layout
    let onPick: () -> Void

    private var horse: RaceHorse { RaceHorse.horse(runner.id) }
    private var mine: Bool { snapshot.picks[localPlayer.id] == runner.id }
    private var supporters: [PlayerIdentity] { players.filter { runner.supporterIDs.contains($0.id) } }

    var body: some View {
        Button(action: onPick) {
            HStack(alignment: .top, spacing: 14) {
                ZStack(alignment: .bottomTrailing) {
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .fill(Color(rgb: horse.bodyHex))
                        .frame(width: layout.television ? 96 : 64, height: layout.television ? 96 : 64)
                        .overlay(alignment: .top) {
                            RoundedRectangle(cornerRadius: 3).fill(Color(rgb: horse.darkHex))
                                .frame(height: layout.television ? 18 : 12).padding(6)
                        }
                    PixelArt(image: library.roster.portrait(library.roster.noun(on: runner.jockeyDay), side: 64))
                        .frame(width: layout.television ? 60 : 40, height: layout.television ? 60 : 40)
                        .offset(x: 8, y: 8)
                }
                .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 5) {
                    HStack(spacing: 8) {
                        Text("\(runner.lane + 1)")
                            .font(.system(.caption, design: .monospaced, weight: .black))
                            .foregroundStyle(Color.night)
                            .padding(.horizontal, 7).padding(.vertical, 2)
                            .background(Color.paper, in: Capsule())
                        Text(horse.name)
                            .font(layout.television ? .system(size: 30, weight: .heavy, design: .rounded)
                                                    : .system(.headline, design: .rounded, weight: .heavy))
                            .foregroundStyle(Color.paper)
                            .lineLimit(1).minimumScaleFactor(0.7)
                    }
                    Text(horse.bio)
                        .font(layout.television ? .system(size: 22) : .footnote)
                        .foregroundStyle(Color.silver)
                        .fixedSize(horizontal: false, vertical: true)
                    Text("Jockey · Day \(runner.jockeyDay) \(library.roster.noun(on: runner.jockeyDay).department)")
                        .font(.system(.caption2, design: .monospaced, weight: .bold))
                        .foregroundStyle(Color(rgb: horse.bodyHex))
                    HStack(spacing: -6) {
                        ForEach(supporters.prefix(6)) { player in
                            ArcadeAvatar(player: player, library: library, size: layout.television ? 36 : 26)
                        }
                        if supporters.isEmpty {
                            Text(mine ? "Your pick" : "No backers yet")
                                .font(.caption2).foregroundStyle(Color.silver.opacity(0.7))
                        }
                    }
                    .padding(.top, 2)
                }
                Spacer(minLength: 0)
                Image(systemName: mine ? "checkmark.circle.fill" : "circle")
                    .font(layout.television ? .title : .title3)
                    .foregroundStyle(mine ? Color.gold : Color.rule)
                    .accessibilityHidden(true)
            }
            .padding(layout.television ? 20 : 14)
            .background(mine ? Color.gold.opacity(0.14) : Color.surface, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 18, style: .continuous)
                .strokeBorder(mine ? Color.gold : Color(rgb: horse.bodyHex).opacity(0.5), lineWidth: mine ? 2 : 1))
        }
        .buttonStyle(PosterButton(radius: 18))
        .accessibilityLabel("\(horse.name), lane \(runner.lane + 1). \(horse.bio)")
        .accessibilityValue(mine ? "Your pick" : (supporters.isEmpty ? "No backers" : "Backed by \(supporters.map(\.name).joined(separator: ", "))"))
        .accessibilityHint("Back this runner")
    }
}

// MARK: - Order of finish ticker

private struct DerbyOrderTicker: View {
    let snapshot: DerbySnapshot
    let players: [PlayerIdentity]
    let library: StationLibrary
    let layout: Layout

    private var ordered: [DerbyRunnerState] {
        let finished = snapshot.standings.compactMap { id in snapshot.runners.first { $0.id == id } }
        let running = snapshot.runners.filter { $0.finishSeconds == nil }.sorted { $0.progress > $1.progress }
        return finished + running
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8 * layout.scale) {
            Kicker("Order of running", tint: .silver)
            ForEach(Array(ordered.enumerated()), id: \.element.id) { place, runner in
                let horse = RaceHorse.horse(runner.id)
                HStack(spacing: 10) {
                    Text(arcadeOrdinal(place + 1))
                        .font(.system(layout.television ? .title3 : .caption, design: .monospaced, weight: .black))
                        .foregroundStyle(place == 0 ? Color.gold : Color.silver)
                        .frame(width: layout.television ? 56 : 34, alignment: .leading)
                    RoundedRectangle(cornerRadius: 3).fill(Color(rgb: horse.bodyHex))
                        .frame(width: layout.television ? 18 : 12, height: layout.television ? 18 : 12)
                    Text(horse.name)
                        .font(layout.television ? .system(size: 24, weight: .bold, design: .rounded) : .system(.subheadline, design: .rounded, weight: .bold))
                        .foregroundStyle(Color.paper)
                        .lineLimit(1)
                    Spacer(minLength: 4)
                    HStack(spacing: -5) {
                        ForEach(players.filter { runner.supporterIDs.contains($0.id) }.prefix(4)) { player in
                            ArcadeAvatar(player: player, library: library, size: layout.television ? 28 : 20, ring: false)
                        }
                    }
                    if let finish = runner.finishSeconds {
                        Text(String(format: "%.2fs", finish))
                            .font(.system(layout.television ? .title3 : .caption, design: .monospaced, weight: .bold))
                            .foregroundStyle(Color.surf)
                    } else {
                        ProgressTrack(fraction: runner.progress, tint: Color(rgb: horse.bodyHex))
                            .frame(width: layout.television ? 140 : 70)
                    }
                }
                .animation(.easeInOut(duration: 0.3), value: snapshot.standings)
            }
        }
        .arcadePanel()
    }
}

// MARK: - Cheer pad

private struct DerbyCheerPad: View {
    let snapshot: DerbySnapshot
    let horseID: Int
    let layout: Layout
    var compact = false
    let onCheer: () -> Void
    @State private var taps = 0
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private var horse: RaceHorse { RaceHorse.horse(horseID) }
    private var runner: DerbyRunnerState? { snapshot.runners.first { $0.id == horseID } }

    var rankLine: String {
        guard let runner else { return "" }
        if let finish = runner.finishSeconds, let place = snapshot.standings.firstIndex(of: horseID) {
            return "\(arcadeOrdinal(place + 1)) · home in \(String(format: "%.2f", finish))s"
        }
        let ordered = snapshot.runners.sorted { lhs, rhs in
            if let a = lhs.finishSeconds, let b = rhs.finishSeconds { return a < b }
            if lhs.finishSeconds != nil { return true }
            if rhs.finishSeconds != nil { return false }
            return lhs.progress > rhs.progress
        }
        let place = (ordered.firstIndex { $0.id == horseID } ?? 0) + 1
        if place == 1, ordered.count > 1 {
            let gap = runner.progress - ordered[1].progress
            return "1st · \(gapPhrase(gap, runner.speed, ahead: true))"
        }
        let leader = ordered[0]
        let gap = leader.progress - runner.progress
        return "\(arcadeOrdinal(place)) · \(gapPhrase(gap, runner.speed, ahead: false))"
    }

    private func gapPhrase(_ gap: Double, _ speed: Double, ahead: Bool) -> String {
        let seconds = gap / max(0.02, speed)
        let size: String
        switch seconds {
        case ..<0.12: size = "a nose"
        case ..<0.3: size = "a neck"
        case ..<0.7: size = "half a length"
        case ..<1.3: size = "a length"
        default: size = "daylight"
        }
        return ahead ? "Ahead by \(size)!" : "\(size.prefix(1).uppercased() + size.dropFirst()) off the lead"
    }

    var body: some View {
        VStack(spacing: 12 * layout.scale) {
            Kicker("Your runner", tint: Color(rgb: horse.bodyHex))
            Text(rankLine)
                .font(layout.television ? .system(size: 26, weight: .bold, design: .rounded) : .system(.subheadline, design: .rounded, weight: .bold))
                .foregroundStyle(Color.paper)
                .lineLimit(1).minimumScaleFactor(0.7)
                .contentTransition(.numericText())
            Button {
                taps += 1
                onCheer()
            } label: {
                VStack(spacing: 6) {
                    Image(systemName: "hands.clap.fill")
                        .font(.system(size: compact ? 34 : 54, weight: .bold))
                    Text("CHEER FOR\n\(horse.name.uppercased())!")
                        .font(.system(size: compact ? 18 : 26, weight: .black, design: .rounded))
                        .multilineTextAlignment(.center)
                        .lineLimit(3)
                        .minimumScaleFactor(0.6)
                }
                .frame(maxWidth: .infinity)
                .frame(minHeight: compact ? 120 : 220)
                .padding(.horizontal, 12)
            }
            .buttonStyle(ArcadePadStyle(tint: Color(rgb: horse.bodyHex), radius: 26))
            .disabled(snapshot.phase != .racing || runner?.finishSeconds != nil)
            .accessibilityLabel("Cheer for \(horse.name)")
            .accessibilityHint("Tap in rhythm to boost cheer energy")
            #if os(iOS)
            .sensoryFeedback(.impact(weight: .heavy, intensity: 0.9), trigger: taps)
            #endif
            VStack(alignment: .leading, spacing: 4) {
                HStack {
                    Kicker("Cheer energy", tint: .silver)
                    Spacer()
                    Text("\(Int((runner?.cheerEnergy ?? 0) * 100))%")
                        .font(.system(.caption, design: .monospaced, weight: .bold))
                        .foregroundStyle(Color.silver)
                }
                ProgressTrack(fraction: runner?.cheerEnergy ?? 0, tint: Color(rgb: horse.bodyHex))
                    .animation(reduceMotion ? nil : .linear(duration: 0.12), value: runner?.cheerEnergy ?? 0)
            }
        }
        .arcadePanel(tint: Color(rgb: horse.bodyHex))
    }
}

// MARK: - Podium

private struct DerbyPodium: View {
    let snapshot: DerbySnapshot
    let players: [PlayerIdentity]
    let library: StationLibrary
    let layout: Layout
    let onNext: () -> Void

    private func runner(_ id: Int) -> DerbyRunnerState? { snapshot.runners.first { $0.id == id } }

    var body: some View {
        VStack(spacing: 16 * layout.scale) {
            Kicker("Photo finish · official result", tint: .gold)
            HStack(alignment: .bottom, spacing: 10 * layout.scale) {
                ForEach([1, 0, 2], id: \.self) { place in
                    if snapshot.standings.indices.contains(place) {
                        step(place: place, horseID: snapshot.standings[place])
                    }
                }
            }
            .frame(maxWidth: .infinity)
            if let winner = snapshot.winnerHorseID, let state = runner(winner) {
                let backers = players.filter { state.supporterIDs.contains($0.id) }
                HStack(spacing: 10) {
                    Image(systemName: "trophy.fill").foregroundStyle(Color.gold)
                    if backers.isEmpty {
                        Text("Nobody backed \(RaceHorse.horse(winner).name). The grandstand is speechless.")
                    } else {
                        HStack(spacing: -6) {
                            ForEach(backers.prefix(6)) { ArcadeAvatar(player: $0, library: library, size: layout.television ? 40 : 28) }
                        }
                        Text("\(backers.map(\.name).joined(separator: ", ")) called it!")
                    }
                }
                .font(layout.television ? .system(size: 26, weight: .bold, design: .rounded) : .system(.subheadline, design: .rounded, weight: .bold))
                .foregroundStyle(Color.paper)
                .multilineTextAlignment(.center)
            }
            Button(action: onNext) {
                Label("Next Race", systemImage: "arrow.right.circle.fill")
            }
            .buttonStyle(StationButton(prominent: true))
        }
        .frame(maxWidth: .infinity)
        .arcadePanel(tint: .gold, padding: layout.television ? 28 : 18)
    }

    private func step(place: Int, horseID: Int) -> some View {
        let horse = RaceHorse.horse(horseID)
        let state = runner(horseID)
        let heights: [CGFloat] = layout.television ? [150, 110, 86] : [96, 72, 56]
        let medal: [Color] = [.gold, .silver, Color(rgb: 0xc46a35)]
        return VStack(spacing: 8) {
            if let state {
                PixelArt(image: library.roster.portrait(library.roster.noun(on: state.jockeyDay), side: 128))
                    .frame(width: layout.television ? 96 : 60, height: layout.television ? 96 : 60)
                    .accessibilityHidden(true)
            }
            Text(horse.name)
                .font(layout.television ? .system(size: 24, weight: .heavy, design: .rounded) : .system(.footnote, design: .rounded, weight: .heavy))
                .foregroundStyle(Color.paper)
                .lineLimit(2).minimumScaleFactor(0.6)
                .multilineTextAlignment(.center)
            if let finish = state?.finishSeconds {
                Text(String(format: "%.2fs", finish))
                    .font(.system(layout.television ? .title3 : .caption2, design: .monospaced, weight: .bold))
                    .foregroundStyle(Color.silver)
            }
            RoundedRectangle(cornerRadius: 10, style: .continuous)
                .fill(Color(rgb: horse.bodyHex))
                .frame(height: heights[place])
                .overlay(alignment: .top) {
                    Text(arcadeOrdinal(place + 1))
                        .font(.system(layout.television ? .largeTitle : .title3, design: .rounded, weight: .black))
                        .foregroundStyle(Color.night)
                        .padding(.top, 8)
                }
                .overlay(RoundedRectangle(cornerRadius: 10, style: .continuous).strokeBorder(medal[place], lineWidth: 3))
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(arcadeOrdinal(place + 1)) place, \(horse.name)\(state?.finishSeconds.map { String(format: ", %.2f seconds", $0) } ?? "")")
    }
}

// MARK: - Phone controller

private struct DerbyController: View {
    let snapshot: DerbySnapshot
    let players: [PlayerIdentity]
    let localPlayer: PlayerIdentity
    let library: StationLibrary
    let layout: Layout
    let onAction: (ArcadeAction) -> Void
    let onExit: () -> Void
    @State private var pickTaps = 0

    private let accent = Color(rgb: ArcadeGameID.derby.accentHex)
    private var myPick: Int? { snapshot.picks[localPlayer.id] }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                ArcadeTopBar(kicker: "Sunset Downs · Race \(snapshot.raceNumber)", title: "Controller", accent: accent,
                             layout: layout, onExit: onExit)
                switch snapshot.phase {
                case .paddock, .countdown:
                    paddockList
                case .racing:
                    racing
                case .finished:
                    finished
                }
            }
            .frame(width: layout.width)
            .padding(.vertical, 16)
            .frame(maxWidth: .infinity)
        }
        #if os(iOS)
        .sensoryFeedback(.selection, trigger: pickTaps)
        #endif
    }

    private var paddockList: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(snapshot.phase == .countdown ? "Gates are loading — last chance to pick." : "Pick a runner, then cheer them home from this phone.")
                .font(.subheadline).foregroundStyle(Color.silver)
            ForEach(snapshot.runners) { runner in
                let horse = RaceHorse.horse(runner.id)
                let mine = myPick == runner.id
                HStack(spacing: 12) {
                    ZStack(alignment: .bottomTrailing) {
                        RoundedRectangle(cornerRadius: 10, style: .continuous).fill(Color(rgb: horse.bodyHex))
                            .frame(width: 52, height: 52)
                        PixelArt(image: library.roster.portrait(library.roster.noun(on: runner.jockeyDay), side: 64))
                            .frame(width: 34, height: 34).offset(x: 6, y: 6)
                    }
                    .accessibilityHidden(true)
                    VStack(alignment: .leading, spacing: 3) {
                        Text(horse.name).font(.system(.headline, design: .rounded, weight: .heavy)).foregroundStyle(Color.paper)
                        Text(horse.bio).font(.caption).foregroundStyle(Color.silver).fixedSize(horizontal: false, vertical: true)
                    }
                    Spacer(minLength: 4)
                    Button {
                        pickTaps += 1
                        onAction(.derbyPickHorse(runner.id))
                    } label: {
                        Text(mine ? "Your Pick ✓" : "Pick")
                            .font(.system(.subheadline, design: .rounded, weight: .black))
                            .padding(.horizontal, 14).frame(minHeight: 48)
                    }
                    .buttonStyle(ArcadePadStyle(tint: Color(rgb: horse.bodyHex), active: mine, radius: 14))
                    .accessibilityLabel(mine ? "\(horse.name), your pick" : "Pick \(horse.name)")
                }
                .padding(12)
                .background(mine ? Color(rgb: horse.bodyHex).opacity(0.12) : Color.surface, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).strokeBorder(mine ? Color(rgb: horse.bodyHex) : Color.rule.opacity(0.5), lineWidth: mine ? 2 : 1))
            }
            if localPlayer.isHost {
                Button { onAction(.derbyStartRace) } label: { Label("Open the Gates!", systemImage: "flag.checkered") }
                    .buttonStyle(StationButton(prominent: true))
                    .disabled(snapshot.phase != .paddock)
                    .frame(maxWidth: .infinity)
            }
        }
    }

    @ViewBuilder private var racing: some View {
        if let pick = myPick {
            DerbyCheerPad(snapshot: snapshot, horseID: pick, layout: layout) { onAction(.derbyCheer(1)) }
            orderStrip
        } else {
            VStack(alignment: .leading, spacing: 10) {
                Kicker("Spectating", tint: .silver)
                Text("No pick this race. Watch the TV and get in early next time.").foregroundStyle(Color.silver)
            }
            .arcadePanel()
            orderStrip
        }
        HStack(spacing: 10) {
            Image(systemName: "megaphone.fill").foregroundStyle(accent)
            Text(snapshot.callout).font(.system(.subheadline, design: .rounded, weight: .bold)).foregroundStyle(Color.paper)
        }
        .arcadePanel(tint: accent, padding: 12)
    }

    private var orderStrip: some View {
        let ordered = snapshot.runners.sorted { lhs, rhs in
            if let a = lhs.finishSeconds, let b = rhs.finishSeconds { return a < b }
            if lhs.finishSeconds != nil { return true }
            if rhs.finishSeconds != nil { return false }
            return lhs.progress > rhs.progress
        }
        return HStack(spacing: 6) {
            ForEach(Array(ordered.enumerated()), id: \.element.id) { place, runner in
                let horse = RaceHorse.horse(runner.id)
                VStack(spacing: 3) {
                    Text(arcadeOrdinal(place + 1)).font(.system(size: 10, weight: .black, design: .monospaced)).foregroundStyle(Color.silver)
                    RoundedRectangle(cornerRadius: 4).fill(Color(rgb: horse.bodyHex)).frame(height: 10)
                }
                .frame(maxWidth: .infinity)
                .accessibilityLabel("\(arcadeOrdinal(place + 1)) \(horse.name)")
            }
        }
        .padding(.horizontal, 4)
    }

    private var finished: some View {
        let winner = snapshot.winnerHorseID
        let won = winner != nil && myPick == winner
        let place = myPick.flatMap { id in snapshot.standings.firstIndex(of: id) }.map { $0 + 1 }
        return VStack(spacing: 14) {
            Image(systemName: won ? "trophy.fill" : "flag.checkered")
                .font(.system(size: 56, weight: .bold))
                .foregroundStyle(won ? Color.gold : Color.silver)
                .accessibilityHidden(true)
            if let winner {
                Text(won ? "\(RaceHorse.horse(winner).name) wins — you called it!" : "\(RaceHorse.horse(winner).name) takes race \(snapshot.raceNumber).")
                    .font(.system(.title2, design: .rounded, weight: .heavy))
                    .foregroundStyle(Color.paper)
                    .multilineTextAlignment(.center)
            }
            if let place, let pick = myPick, !won {
                Text("Your runner \(RaceHorse.horse(pick).name) came home \(arcadeOrdinal(place)).")
                    .font(.subheadline).foregroundStyle(Color.silver).multilineTextAlignment(.center)
            }
            Text(snapshot.callout).font(.footnote).foregroundStyle(Color.silver).multilineTextAlignment(.center)
            Button {
                onAction(.derbyReset)
            } label: {
                Label(localPlayer.isHost ? "Next Race" : "Ready for Next Race", systemImage: "arrow.right.circle.fill")
            }
            .buttonStyle(StationButton(prominent: true))
        }
        .frame(maxWidth: .infinity)
        .arcadePanel(tint: won ? .gold : .rule, padding: 22)
    }
}

// MARK: - Canvas racetrack

/// The track scene is drawn in a 360-wide coordinate system and scaled to fit, like `StationArt`.
private struct DerbyTrack: View {
    let snapshot: DerbySnapshot
    let players: [PlayerIdentity]
    let library: StationLibrary

    private static let sky = [Color(rgb: 0x2b1a4e), Color(rgb: 0x8f3a63), Color(rgb: 0xff704e), Color(rgb: 0xffc446)]
    private static let crowd: [UInt32] = [0xffc446, 0x81ddc7, 0xff704e, 0xb8b8ef, 0x82baf2, 0xff9fb0, 0xfff3d8, 0x9de07c]

    var body: some View {
        let jockeys = Dictionary(snapshot.runners.map { runner in
            (runner.id, library.roster.portrait(library.roster.noun(on: runner.jockeyDay), side: 64))
        }, uniquingKeysWith: { first, _ in first })
        let supporterTints = Dictionary(players.map { ($0.id, (Color(rgb: $0.colorHex), $0.name)) }, uniquingKeysWith: { first, _ in first })
        Canvas(rendersAsynchronously: false) { context, size in
            let unit = size.width / 360
            context.scaleBy(x: unit, y: unit)
            let height = size.height / unit
            draw(&context, height: height, jockeys: jockeys, tints: supporterTints)
        }
        .background(Color(rgb: 0x1d6b43))
        .accessibilityLabel(trackDescription)
    }

    private var trackDescription: String {
        let order = snapshot.runners.sorted { $0.progress > $1.progress }.map { RaceHorse.horse($0.id).name }
        return "Sunset Downs racetrack. Running order: \(order.joined(separator: ", "))."
    }

    private func draw(_ context: inout GraphicsContext, height: CGFloat, jockeys: [Int: CGImage?], tints: [UUID: (Color, String)]) {
        let skyH = height * 0.26
        let standH = height * 0.13
        let turfTop = skyH + standH
        let turfH = height - turfTop
        let startX: CGFloat = 46
        let finishX: CGFloat = 334

        // Sky and sun.
        context.fill(Path(CGRect(x: 0, y: 0, width: 360, height: skyH)),
                     with: .linearGradient(Gradient(colors: Self.sky), startPoint: .zero, endPoint: CGPoint(x: 0, y: skyH)))
        let sunR = skyH * 0.34
        context.fill(Path(ellipseIn: CGRect(x: 268 - sunR, y: skyH - sunR * 1.1, width: sunR * 2, height: sunR * 2)),
                     with: .color(Color(rgb: 0xffe08a)))
        for band in 0..<3 {
            let y = skyH - sunR * 0.9 + CGFloat(band) * sunR * 0.55
            context.fill(Path(CGRect(x: 268 - sunR - 6, y: y, width: sunR * 2 + 12, height: 1.6)), with: .color(Color(rgb: 0xff704e).opacity(0.55)))
        }
        // Skyline: refinery stacks, water tower and palms.
        let ink = Color(rgb: 0x1a1030)
        for (x, w, h) in [(14, 6, 26), (24, 4, 34), (40, 10, 16), (96, 3, 22), (120, 14, 12)] as [(CGFloat, CGFloat, CGFloat)] {
            context.fill(Path(CGRect(x: x, y: skyH - h, width: w, height: h)), with: .color(ink))
        }
        context.fill(Path(CGRect(x: 184, y: skyH - 30, width: 2, height: 30)), with: .color(ink))
        context.fill(Path(CGRect(x: 194, y: skyH - 30, width: 2, height: 30)), with: .color(ink))
        context.fill(Path(ellipseIn: CGRect(x: 178, y: skyH - 40, width: 24, height: 14)), with: .color(ink))
        for palm in [(312, 24), (340, 20)] as [(CGFloat, CGFloat)] {
            context.fill(Path(CGRect(x: palm.0, y: skyH - palm.1, width: 2, height: palm.1)), with: .color(ink))
            for (dx, dy, w) in [(-9, -4, 10), (0, -6, 9), (2, -2, 11), (-6, 0, 8)] as [(CGFloat, CGFloat, CGFloat)] {
                context.fill(Path(CGRect(x: palm.0 + dx, y: skyH - palm.1 + dy, width: w, height: 2)), with: .color(ink))
            }
        }

        // Grandstand: striped roof then rows of pixel spectators.
        let roofH = standH * 0.3
        context.fill(Path(CGRect(x: 0, y: skyH, width: 360, height: standH)), with: .color(Color(rgb: 0x172347)))
        var stripe: CGFloat = 0
        var index = 0
        while stripe < 360 {
            context.fill(Path(CGRect(x: stripe, y: skyH, width: 10, height: roofH)),
                         with: .color(index % 2 == 0 ? Color(rgb: 0xff704e) : Color(rgb: 0xfff3d8)))
            stripe += 10
            index += 1
        }
        let maxCheer = snapshot.runners.map(\.cheerEnergy).max() ?? 0
        let rows = 3
        let rowH = (standH - roofH) / CGFloat(rows)
        for row in 0..<rows {
            var x: CGFloat = 3 + CGFloat(row % 2) * 3
            var seat = 0
            while x < 356 {
                let hash = (seat &* 7919 &+ row &* 104_729) & 0xffff
                let tint = Self.crowd[hash % Self.crowd.count]
                let excited = snapshot.phase == .racing && (hash % 5 == 0) && maxCheer > 0.3
                let bounce: CGFloat = excited ? -(1.5 + CGFloat(snapshot.runners.first?.strideFrame ?? 0) * 0.5) : 0
                let y = skyH + roofH + CGFloat(row) * rowH + rowH * 0.35 + bounce
                context.fill(Path(CGRect(x: x, y: y, width: 2.2, height: rowH * 0.6)), with: .color(Color(rgb: tint)))
                context.fill(Path(CGRect(x: x + 0.4, y: y - 1.6, width: 1.4, height: 1.6)), with: .color(Color(rgb: 0xfff3d8)))
                x += 6
                seat += 1
            }
        }
        // Rail.
        context.fill(Path(CGRect(x: 0, y: turfTop - 1.5, width: 360, height: 1.5)), with: .color(Color.paper))
        for post in stride(from: 0, through: 360, by: 24) {
            context.fill(Path(CGRect(x: CGFloat(post), y: turfTop - 4, width: 1.2, height: 4)), with: .color(Color.paper))
        }

        // Turf with alternating lane shading.
        let lanes = max(1, snapshot.runners.count)
        let laneH = turfH / CGFloat(lanes)
        for lane in 0..<lanes {
            let y = turfTop + laneH * CGFloat(lane)
            context.fill(Path(CGRect(x: 0, y: y, width: 360, height: laneH)),
                         with: .color(lane % 2 == 0 ? Color(rgb: 0x2f8f5b) : Color(rgb: 0x2a8252)))
        }
        // Furlong markers.
        for furlong in 1..<8 {
            let x = startX + (finishX - startX) * CGFloat(furlong) / 8
            var y = turfTop + 2
            while y < height {
                context.fill(Path(CGRect(x: x, y: y, width: 0.9, height: 3)), with: .color(Color.paper.opacity(0.35)))
                y += 6
            }
            context.draw(Text("\(furlong)F").font(.system(size: 5.5, weight: .bold, design: .monospaced)).foregroundStyle(Color.paper.opacity(0.7)),
                         at: CGPoint(x: x, y: turfTop + 5), anchor: .top)
        }
        // Finish line.
        let cell: CGFloat = 3
        var cy = turfTop
        var rowIndex = 0
        while cy < height {
            for column in 0..<2 {
                let dark = (rowIndex + column) % 2 == 0
                context.fill(Path(CGRect(x: finishX + CGFloat(column) * cell, y: cy, width: cell, height: cell)),
                             with: .color(dark ? Color(rgb: 0x101938) : Color.paper))
            }
            cy += cell
            rowIndex += 1
        }
        context.fill(Path(CGRect(x: finishX + 1, y: turfTop - 14, width: 1.5, height: 14)), with: .color(Color.paper))
        context.fill(Path(CGRect(x: finishX + 2.5, y: turfTop - 14, width: 10, height: 6)), with: .color(Color.coral))

        // Starting gates.
        if snapshot.phase == .paddock || snapshot.phase == .countdown {
            context.fill(Path(CGRect(x: startX - 2, y: turfTop, width: 2.5, height: turfH)), with: .color(Color(rgb: 0x344265)))
            for lane in 0...lanes {
                context.fill(Path(CGRect(x: startX - 8, y: turfTop + laneH * CGFloat(lane) - 0.6, width: 8, height: 1.2)),
                             with: .color(Color(rgb: 0x344265)))
            }
        }

        // Horses, back lane first so leaders overlap cleanly.
        let px = laneH / 19
        for runner in snapshot.runners.sorted(by: { $0.lane < $1.lane }) {
            let horse = RaceHorse.horse(runner.id)
            let progress = min(1.06, max(0, runner.progress))
            let x = startX + (finishX - startX) * progress - 22 * px
            let laneTop = turfTop + laneH * CGFloat(runner.lane)
            let top = laneTop + laneH * 0.32
            // Shadow and dust.
            context.fill(Path(ellipseIn: CGRect(x: x + 4 * px, y: top + 15.5 * px, width: 17 * px, height: 2 * px)),
                         with: .color(Color.black.opacity(0.22)))
            if snapshot.phase == .racing, runner.speed > 0.05, runner.finishSeconds == nil {
                for puff in 0..<3 {
                    let offset = CGFloat(puff + runner.strideFrame) * 2.4 * px
                    let radius = (1.6 + CGFloat(puff) * 0.6) * px
                    context.fill(Path(ellipseIn: CGRect(x: x - offset - radius, y: top + 13 * px - radius * 0.5 - CGFloat(puff) * px, width: radius * 2, height: radius * 1.4)),
                                 with: .color(Color.paper.opacity(0.28 - Double(puff) * 0.07)))
                }
            }
            HorseSprite.draw(&context, origin: CGPoint(x: x, y: top), px: px, body: Color(rgb: horse.bodyHex),
                             dark: Color(rgb: horse.darkHex), frame: runner.strideFrame)
            // Jockey riding on the back.
            if let image = jockeys[runner.id] ?? nil {
                let bob: CGFloat = runner.strideFrame == 1 || runner.strideFrame == 2 ? -0.7 : 0
                let side = 9.5 * px
                context.draw(Image(decorative: image, scale: 1).interpolation(.none),
                             in: CGRect(x: x + 9 * px, y: top - 6.5 * px + bob * px, width: side, height: side))
            }
            // Supporter badge pills.
            let supporters = runner.supporterIDs.compactMap { tints[$0] }
            if !supporters.isEmpty {
                let pillY = top - 9.5 * px
                let dot = 2.4 * px
                var dx = x + 4 * px
                for (tint, _) in supporters.prefix(5) {
                    context.fill(Path(ellipseIn: CGRect(x: dx, y: pillY, width: dot, height: dot)), with: .color(tint))
                    dx += dot + 0.6 * px
                }
                if supporters.count == 1 {
                    context.draw(Text(supporters[0].1).font(.system(size: 5, weight: .bold, design: .rounded)).foregroundStyle(Color.paper),
                                 at: CGPoint(x: dx + px, y: pillY + dot / 2), anchor: .leading)
                }
            }
            // Finish rank tag.
            if runner.finishSeconds != nil, let place = snapshot.standings.firstIndex(of: runner.id) {
                let tag = arcadeOrdinal(place + 1)
                let rect = CGRect(x: x + 24 * px, y: top + 2 * px, width: 13, height: 7)
                context.fill(Path(roundedRect: rect, cornerRadius: 3.5), with: .color(place == 0 ? Color.gold : Color.paper))
                context.draw(Text(tag).font(.system(size: 5, weight: .black, design: .monospaced)).foregroundStyle(Color.night),
                             at: CGPoint(x: rect.midX, y: rect.midY))
            }
            // Lane number at the rail.
            context.draw(Text("\(runner.lane + 1)").font(.system(size: 5.5, weight: .black, design: .monospaced)).foregroundStyle(Color.paper.opacity(0.6)),
                         at: CGPoint(x: 5, y: laneTop + laneH / 2))
        }
    }
}

/// Four-frame pixel gallop, 24 x 16 cells, facing right. `B` body, `D` mane/tail/hooves, `W` eye.
private enum HorseSprite {
    static let body: [String] = [
        "...................DDD..",
        "..................DBBBD.",
        "............DDD...BBBBBB",
        "...........BBBBBBDBBBWB.",
        ".D........BBBBBBBBBBBBB.",
        ".DD......BBBBBBBBBBBBB..",
        "..DD....BBBBBBBBBBBBB...",
        "...DDBBBBBBBBBBBBBBB....",
        "....BBBBBBBBBBBBBBB.....",
        ".....BBBBBBBBBBBBB......"
    ]

    static let legs: [[String]] = [
        [
            "......BB.......BB.......",
            "......BB.......BB.......",
            ".....BB.........BB......",
            ".....D...........D......",
            "....D.............D.....",
            "........................"
        ],
        [
            "....BB.........BBB......",
            "...BB...........BB......",
            "..BB.............BB.....",
            ".BB...............BB....",
            ".D.................D....",
            "D...................D..."
        ],
        [
            ".......BBB....BBB.......",
            ".......BB......BB.......",
            "........BB....BB........",
            "........D......D........",
            "........................",
            "........................"
        ],
        [
            "......BB.......BB.......",
            ".......BB.......BB......",
            "........BB.......BB.....",
            "........D.........D.....",
            ".........D.........D....",
            "........................"
        ]
    ]

    static func draw(_ context: inout GraphicsContext, origin: CGPoint, px: CGFloat, body: Color, dark: Color, frame: Int) {
        let rows = Self.body + legs[((frame % 4) + 4) % 4]
        for (rowIndex, row) in rows.enumerated() {
            var run: (start: Int, char: Character)?
            let chars = Array(row)
            for column in 0...chars.count {
                let char: Character = column < chars.count ? chars[column] : "."
                if let current = run, current.char != char {
                    fill(&context, origin: origin, px: px, row: rowIndex, from: current.start, to: column, char: current.char, body: body, dark: dark)
                    run = nil
                }
                if run == nil, char != "." {
                    run = (column, char)
                }
            }
        }
    }

    private static func fill(_ context: inout GraphicsContext, origin: CGPoint, px: CGFloat, row: Int, from: Int, to: Int,
                             char: Character, body: Color, dark: Color) {
        let color: Color
        switch char {
        case "B": color = body
        case "D": color = dark
        case "W": color = .white
        default: return
        }
        let rect = CGRect(x: origin.x + CGFloat(from) * px, y: origin.y + CGFloat(row) * px,
                          width: CGFloat(to - from) * px + 0.05, height: px + 0.05)
        context.fill(Path(rect), with: .color(color))
    }
}
