import SwiftUI

// MARK: - Desk Bell Choir

struct BellChoirScreen: View {
    let snapshot: BellChoirSnapshot
    let players: [PlayerIdentity]
    let localPlayer: PlayerIdentity
    let isControllerMode: Bool
    let library: StationLibrary
    let layout: Layout
    let onAction: (ArcadeAction) -> Void
    let onExit: () -> Void

    static let accent = Color(rgb: ArcadeGameID.bells.accentHex)
    static let bellTints: [Color] = [.coral, .gold, .surf, Color(rgb: 0xb8b8ef), Color(rgb: 0xff9fb0), Color(rgb: 0x9de07c)]

    var body: some View {
        if isControllerMode {
            BellController(snapshot: snapshot, players: players, localPlayer: localPlayer, library: library,
                           layout: layout, onAction: onAction, onExit: onExit)
        } else {
            BellStage(snapshot: snapshot, players: players, localPlayer: localPlayer, library: library,
                      layout: layout, onAction: onAction, onExit: onExit)
        }
    }

    static func phaseLabel(_ phase: BellChoirSnapshot.Phase) -> String {
        switch phase {
        case .idle: "Ready"
        case .listening: "Listen"
        case .playing: "Your turn"
        case .celebrating: "Bravo"
        case .missed: "Missed"
        }
    }
}

private struct BellStage: View {
    let snapshot: BellChoirSnapshot
    let players: [PlayerIdentity]
    let localPlayer: PlayerIdentity
    let library: StationLibrary
    let layout: Layout
    let onAction: (ArcadeAction) -> Void
    let onExit: () -> Void
    @State private var rings = 0

    private func ringers(for bell: Int) -> [PlayerIdentity] {
        players.filter { snapshot.bellAssignments[$0.id]?.contains(bell) == true }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: layout.gap * 0.7) {
                ArcadeTopBar(kicker: "Desk Bell Choir · Round \(max(1, snapshot.round))", title: "Concert Shelf",
                             accent: BellChoirScreen.accent, layout: layout, badge: BellChoirScreen.phaseLabel(snapshot.phase), onExit: onExit)
                hud
                shelf
                controls
            }
            .frame(width: layout.width)
            .padding(.vertical, layout.television ? 36 : 18)
            .frame(maxWidth: .infinity)
        }
        #if os(iOS)
        .sensoryFeedback(.impact(weight: .medium), trigger: rings)
        #endif
    }

    private var hud: some View {
        HStack(spacing: layout.television ? 36 : 18) {
            stat("Round", "\(max(1, snapshot.round))")
            stat("Streak", "\(snapshot.streak)")
            stat("Best", "\(snapshot.bestStreak)")
            Rectangle().fill(Color.rule).frame(width: 1, height: layout.television ? 56 : 36)
            Text(snapshot.message)
                .font(layout.television ? .system(size: 28, weight: .bold, design: .rounded) : .system(.subheadline, design: .rounded, weight: .bold))
                .foregroundStyle(Color.paper)
                .lineLimit(2).minimumScaleFactor(0.7)
                .frame(maxWidth: .infinity, alignment: .leading)
                .contentTransition(.opacity)
                .animation(.easeInOut(duration: 0.2), value: snapshot.message)
        }
        .arcadePanel(tint: BellChoirScreen.accent, padding: layout.television ? 22 : 14)
    }

    private func stat(_ label: String, _ value: String) -> some View {
        VStack(spacing: 2) {
            Text(value)
                .font(.system(layout.television ? .largeTitle : .title2, design: .rounded, weight: .black))
                .foregroundStyle(Color.paper)
                .monospacedDigit()
                .contentTransition(.numericText())
            Kicker(label, tint: .silver)
        }
        .accessibilityElement(children: .combine)
    }

    private var shelf: some View {
        VStack(spacing: 0) {
            HStack(alignment: .bottom, spacing: layout.television ? 22 : 8) {
                ForEach(0..<ArcadeEngine.bellCount, id: \.self) { index in
                    VStack(spacing: 8) {
                        Button {
                            rings += 1
                            onAction(.bellRing(index))
                        } label: {
                            DeskBell(tint: BellChoirScreen.bellTints[index], highlighted: snapshot.highlightedBell == index,
                                     size: layout.television ? 150 : (layout.wide ? 110 : 56))
                        }
                        .buttonStyle(.plain)
                        .disabled(snapshot.phase != .playing)
                        .accessibilityLabel("Bell \(ArcadeEngine.bellNoteNames[index])")
                        Text(ArcadeEngine.bellNoteNames[index])
                            .font(.system(layout.television ? .title2 : .subheadline, design: .rounded, weight: .black))
                            .foregroundStyle(snapshot.highlightedBell == index ? BellChoirScreen.bellTints[index] : Color.paper)
                        HStack(spacing: -6) {
                            ForEach(ringers(for: index).prefix(3)) { player in
                                ArcadeAvatar(player: player, library: library, size: layout.television ? 40 : 24)
                            }
                        }
                        .frame(height: layout.television ? 40 : 24)
                    }
                    .frame(maxWidth: .infinity)
                }
            }
            .padding(.horizontal, layout.television ? 30 : 10)
            .padding(.bottom, 10)
            RoundedRectangle(cornerRadius: 6, style: .continuous)
                .fill(LinearGradient(colors: [Color(rgb: 0x9a5a2e), Color(rgb: 0x6b3a1c)], startPoint: .top, endPoint: .bottom))
                .frame(height: layout.television ? 24 : 14)
                .overlay(alignment: .top) { Rectangle().fill(Color(rgb: 0xc47a45)).frame(height: 2) }
                .accessibilityHidden(true)
            melodyDots
        }
        .padding(.top, layout.television ? 36 : 20)
        .padding(.horizontal, layout.television ? 20 : 8)
        .background(
            LinearGradient(colors: [Color(rgb: 0x1b2652), Color(rgb: 0x101938)], startPoint: .top, endPoint: .bottom),
            in: RoundedRectangle(cornerRadius: 22, style: .continuous)
        )
        .overlay(RoundedRectangle(cornerRadius: 22, style: .continuous).strokeBorder(Color.rule, lineWidth: 1))
    }

    private var melodyDots: some View {
        HStack(spacing: 8) {
            ForEach(Array(snapshot.sequence.enumerated()), id: \.offset) { index, bell in
                let revealed = snapshot.phase != .listening || (snapshot.highlightedBell == bell && index < snapshot.entered.count + 1)
                let done = index < snapshot.entered.count
                Circle()
                    .fill(done ? BellChoirScreen.bellTints[bell] : Color.well)
                    .overlay(Circle().strokeBorder(revealed && !done ? Color.silver : Color.rule, lineWidth: 1.5))
                    .frame(width: layout.television ? 22 : 12, height: layout.television ? 22 : 12)
            }
            if snapshot.sequence.isEmpty {
                Text("Melody appears here").font(.caption2).foregroundStyle(Color.silver.opacity(0.6))
            }
        }
        .padding(.vertical, layout.television ? 18 : 12)
        .accessibilityLabel("\(snapshot.entered.count) of \(snapshot.sequence.count) bells rung")
    }

    @ViewBuilder private var controls: some View {
        HStack(spacing: 12) {
            if snapshot.phase == .idle {
                Button { onAction(.bellStart) } label: { Label("Start the Choir", systemImage: "play.fill") }
                    .buttonStyle(StationButton(prominent: true))
            } else if snapshot.phase == .missed {
                Button { onAction(.bellStart) } label: { Label("Start Over", systemImage: "arrow.counterclockwise") }
                    .buttonStyle(StationButton(compact: true))
                Text("…or wait, the same round replays on its own.")
                    .font(.footnote).foregroundStyle(Color.silver)
            } else if snapshot.phase == .listening {
                LiveBadge(label: "Listen", color: .gold)
            } else if snapshot.phase == .playing {
                LiveBadge(label: "Ring it back", color: .surf)
            }
            Spacer()
            if snapshot.bellAssignments.count > 1 {
                Text("\(snapshot.bellAssignments.count) ringers sharing 6 bells")
                    .font(.caption).foregroundStyle(Color.silver)
            }
        }
    }
}

/// A brass desk bell drawn with paths. Rings of light ripple out when it chimes.
private struct DeskBell: View {
    let tint: Color
    let highlighted: Bool
    let size: CGFloat
    @State private var pulse = 0
    @Environment(\.isFocused) private var focused
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        ZStack {
            ForEach(0..<3, id: \.self) { ring in
                Circle()
                    .strokeBorder(tint, lineWidth: 2)
                    .frame(width: size * 0.7, height: size * 0.7)
                    .phaseAnimator([0, 1, 2], trigger: pulse) { content, phase in
                        content
                            .scaleEffect(phase == 2 ? 1.7 + CGFloat(ring) * 0.3 : 0.9)
                            .opacity(phase == 1 ? 0.75 - Double(ring) * 0.2 : 0)
                    } animation: { phase in
                        switch phase {
                        case 1: .linear(duration: 0.01)
                        case 2: .easeOut(duration: 0.7 + Double(ring) * 0.15)
                        default: nil
                        }
                    }
                    .allowsHitTesting(false)
            }
            Canvas { context, canvasSize in
                let w = canvasSize.width
                let h = canvasSize.height
                let brass = highlighted ? Color(rgb: 0xffe08a) : Color(rgb: 0xd9a441)
                let shadow = highlighted ? Color(rgb: 0xc98a1f) : Color(rgb: 0x8a5d12)
                // Base plate.
                context.fill(Path(ellipseIn: CGRect(x: w * 0.08, y: h * 0.8, width: w * 0.84, height: h * 0.16)), with: .color(shadow))
                context.fill(Path(ellipseIn: CGRect(x: w * 0.12, y: h * 0.78, width: w * 0.76, height: h * 0.14)), with: .color(brass))
                // Dome.
                var dome = Path()
                dome.move(to: CGPoint(x: w * 0.14, y: h * 0.8))
                dome.addCurve(to: CGPoint(x: w * 0.5, y: h * 0.22), control1: CGPoint(x: w * 0.14, y: h * 0.5), control2: CGPoint(x: w * 0.3, y: h * 0.22))
                dome.addCurve(to: CGPoint(x: w * 0.86, y: h * 0.8), control1: CGPoint(x: w * 0.7, y: h * 0.22), control2: CGPoint(x: w * 0.86, y: h * 0.5))
                dome.closeSubpath()
                context.fill(dome, with: .linearGradient(Gradient(colors: [brass, shadow]), startPoint: CGPoint(x: w * 0.3, y: h * 0.3), endPoint: CGPoint(x: w * 0.8, y: h * 0.8)))
                // Highlight.
                context.fill(Path(ellipseIn: CGRect(x: w * 0.3, y: h * 0.36, width: w * 0.14, height: h * 0.22)), with: .color(Color.white.opacity(0.45)))
                // Plunger button.
                context.fill(Path(CGRect(x: w * 0.46, y: h * 0.12, width: w * 0.08, height: h * 0.12)), with: .color(shadow))
                context.fill(Path(ellipseIn: CGRect(x: w * 0.38, y: h * 0.04, width: w * 0.24, height: h * 0.12)), with: .color(highlighted ? tint : brass))
            }
            .frame(width: size, height: size)
            .shadow(color: highlighted ? tint.opacity(0.9) : .black.opacity(0.3), radius: highlighted ? size * 0.22 : 6, y: 4)
            .scaleEffect(highlighted && !reduceMotion ? 1.08 : 1)
            .animation(reduceMotion ? nil : .spring(response: 0.2, dampingFraction: 0.55), value: highlighted)
            .overlay(alignment: .bottom) {
                Capsule().fill(tint).frame(width: size * 0.5, height: max(3, size * 0.05)).offset(y: size * 0.06)
            }
            .overlay {
                if focused {
                    Circle().strokeBorder(Color.white, lineWidth: 3).frame(width: size * 1.1, height: size * 1.1)
                }
            }
        }
        .frame(width: size * 1.15, height: size * 1.15)
        .onChange(of: highlighted) { _, lit in
            if lit && !reduceMotion { pulse += 1 }
        }
    }
}

private struct BellController: View {
    let snapshot: BellChoirSnapshot
    let players: [PlayerIdentity]
    let localPlayer: PlayerIdentity
    let library: StationLibrary
    let layout: Layout
    let onAction: (ArcadeAction) -> Void
    let onExit: () -> Void
    @State private var rings = 0

    private var mine: [Int] { snapshot.bellAssignments[localPlayer.id] ?? [] }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                ArcadeTopBar(kicker: "Desk Bell Choir · Round \(max(1, snapshot.round))", title: "Your Bells",
                             accent: BellChoirScreen.accent, layout: layout, badge: BellChoirScreen.phaseLabel(snapshot.phase), onExit: onExit)
                HStack(spacing: 14) {
                    VStack(alignment: .leading, spacing: 2) {
                        Kicker("Streak", tint: .silver)
                        Text("\(snapshot.streak) · best \(snapshot.bestStreak)")
                            .font(.system(.headline, design: .rounded, weight: .black)).foregroundStyle(Color.paper)
                    }
                    Rectangle().fill(Color.rule).frame(width: 1, height: 30)
                    Text(snapshot.message)
                        .font(.system(.subheadline, design: .rounded, weight: .bold)).foregroundStyle(Color.paper)
                        .lineLimit(3).minimumScaleFactor(0.8)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                .arcadePanel(tint: BellChoirScreen.accent, padding: 12)
                if mine.isEmpty {
                    Text("Bells are shared out when the round starts. Every bell works on every phone — yours are highlighted.")
                        .font(.caption).foregroundStyle(Color.silver)
                } else {
                    Text("Your bells: \(mine.map { ArcadeEngine.bellNoteNames[$0] }.joined(separator: ", ")). Anyone can ring any bell — ring yours in time.")
                        .font(.caption).foregroundStyle(Color.silver)
                }
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                    ForEach(0..<ArcadeEngine.bellCount, id: \.self) { index in
                        let assigned = mine.contains(index)
                        let lit = snapshot.highlightedBell == index
                        Button {
                            rings += 1
                            onAction(.bellRing(index))
                        } label: {
                            VStack(spacing: 6) {
                                Image(systemName: "bell.fill").font(.system(size: 34, weight: .bold))
                                Text(ArcadeEngine.bellNoteNames[index]).font(.system(size: 30, weight: .black, design: .rounded))
                                if assigned {
                                    Text("YOURS").font(.system(size: 10, weight: .black, design: .monospaced)).tracking(1.2)
                                }
                            }
                            .frame(maxWidth: .infinity).frame(height: 128)
                            .opacity(assigned || mine.isEmpty ? 1 : 0.55)
                        }
                        .buttonStyle(ArcadePadStyle(tint: BellChoirScreen.bellTints[index], active: lit, radius: 20))
                        .disabled(snapshot.phase != .playing)
                        .accessibilityLabel("Bell \(ArcadeEngine.bellNoteNames[index])\(assigned ? ", yours" : "")")
                    }
                }
                if snapshot.phase == .idle || snapshot.phase == .missed {
                    Button { onAction(.bellStart) } label: {
                        Label(snapshot.phase == .idle ? "Start the Choir" : "Start Over", systemImage: "play.fill")
                    }
                    .buttonStyle(StationButton(prominent: snapshot.phase == .idle))
                    .frame(maxWidth: .infinity)
                }
            }
            .frame(width: layout.width)
            .padding(.vertical, 16)
            .frame(maxWidth: .infinity)
        }
        #if os(iOS)
        .sensoryFeedback(.impact(weight: .heavy), trigger: rings)
        #endif
    }
}

// MARK: - Office Blitz

struct QuizScreen: View {
    let snapshot: QuizSnapshot
    let players: [PlayerIdentity]
    let localPlayer: PlayerIdentity
    let isControllerMode: Bool
    let library: StationLibrary
    let layout: Layout
    let onAction: (ArcadeAction) -> Void
    let onExit: () -> Void

    static let accent = Color(rgb: ArcadeGameID.quiz.accentHex)
    static let tileTints: [Color] = [.coral, .gold, .surf, Color(rgb: 0xb8b8ef)]
    static let letters = ["A", "B", "C", "D"]

    var body: some View {
        if isControllerMode {
            QuizController(snapshot: snapshot, players: players, localPlayer: localPlayer, library: library,
                           layout: layout, onAction: onAction, onExit: onExit)
        } else {
            QuizStage(snapshot: snapshot, players: players, localPlayer: localPlayer, library: library,
                      layout: layout, onAction: onAction, onExit: onExit)
        }
    }

    /// Lesson cards and canon portraits that would give the answer away wait for the reveal.
    static func showsMediaDuringQuestion(_ question: QuizQuestion) -> Bool {
        ["Picture Lesson", "Timeline", "Noun Roster"].contains(question.category)
    }

    static func phaseLabel(_ phase: QuizSnapshot.Phase) -> String {
        switch phase {
        case .lobby: "Lobby"
        case .question: "Live"
        case .reveal: "Answer"
        case .podium: "Podium"
        }
    }

    static func ranking(_ snapshot: QuizSnapshot, players: [PlayerIdentity]) -> [(PlayerIdentity, Int)] {
        players.filter { !$0.isBot || snapshot.scores[$0.id] != nil }
            .map { ($0, snapshot.scores[$0.id] ?? 0) }
            .sorted { lhs, rhs in lhs.1 == rhs.1 ? lhs.0.name < rhs.0.name : lhs.1 > rhs.1 }
    }
}

private struct QuizMedia: View {
    let question: QuizQuestion
    let library: StationLibrary
    let revealed: Bool
    let size: CGFloat

    var body: some View {
        let visible = revealed || QuizScreen.showsMediaDuringQuestion(question)
        Group {
            if visible, let card = question.lessonCard, let lesson = library.lessons.first(where: { $0.card == card }) {
                LessonImage(library: library, lesson: lesson, maxPixels: 900)
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            } else if visible, let day = question.nounDay {
                PixelArt(image: library.roster.portrait(library.roster.noun(on: day), side: 256))
                    .background(Color.well, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                    .accessibilityLabel("Noun Day \(day)")
            } else {
                ZStack {
                    RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Color.well)
                    VStack(spacing: 8) {
                        Image(systemName: question.lessonCard != nil ? "questionmark.square.dashed" : (question.nounDay != nil ? "person.crop.square.badge.questionmark" : "sparkles"))
                            .font(.system(size: size * 0.22, weight: .bold))
                            .foregroundStyle(QuizScreen.accent)
                        Text(question.category.uppercased())
                            .font(.system(size: max(9, size * 0.06), weight: .black, design: .monospaced)).tracking(1.2)
                            .foregroundStyle(Color.silver)
                    }
                }
                .accessibilityHidden(true)
            }
        }
        .frame(width: size, height: size)
        .shadow(color: .black.opacity(0.35), radius: 14, y: 8)
    }
}

private struct QuizStage: View {
    let snapshot: QuizSnapshot
    let players: [PlayerIdentity]
    let localPlayer: PlayerIdentity
    let library: StationLibrary
    let layout: Layout
    let onAction: (ArcadeAction) -> Void
    let onExit: () -> Void
    @State private var taps = 0

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: layout.gap * 0.7) {
                ArcadeTopBar(kicker: snapshot.phase == .lobby ? "Office Blitz · party trivia" : "Office Blitz · Question \(snapshot.roundIndex + 1) of \(snapshot.totalRounds)",
                             title: "Game Show Stage", accent: QuizScreen.accent, layout: layout,
                             badge: QuizScreen.phaseLabel(snapshot.phase), onExit: onExit)
                switch snapshot.phase {
                case .lobby:
                    lobby
                case .question, .reveal:
                    if let question = snapshot.question {
                        stage(question)
                    }
                case .podium:
                    QuizPodium(snapshot: snapshot, players: players, library: library, layout: layout) {
                        onAction(.quizStart)
                    }
                }
            }
            .frame(width: layout.width)
            .padding(.vertical, layout.television ? 36 : 18)
            .frame(maxWidth: .infinity)
        }
        #if os(iOS)
        .sensoryFeedback(.selection, trigger: taps)
        #endif
    }

    private var lobby: some View {
        VStack(alignment: .leading, spacing: 16 * layout.scale) {
            Text("Eight questions from the University of El Segundo, the Noun roster and Sunset Downs. Fifteen seconds each — fast answers score more, streaks stack a bonus.")
                .font(layout.television ? .system(size: 28) : .body)
                .foregroundStyle(Color.silver)
                .fixedSize(horizontal: false, vertical: true)
            HStack(spacing: 12) {
                ForEach(players.prefix(8)) { player in
                    VStack(spacing: 4) {
                        ArcadeAvatar(player: player, library: library, size: layout.television ? 80 : 48)
                        Text(player.name).font(.caption.bold()).foregroundStyle(Color.paper).lineLimit(1)
                    }
                }
                if players.isEmpty {
                    Text("Pair a phone or play from the couch.").font(.footnote).foregroundStyle(Color.silver)
                }
            }
            Button { onAction(.quizStart) } label: { Label("Start the Blitz", systemImage: "sparkles") }
                .buttonStyle(StationButton(prominent: true))
        }
        .arcadePanel(tint: QuizScreen.accent, padding: layout.television ? 28 : 18)
    }

    private func stage(_ question: QuizQuestion) -> some View {
        let revealed = snapshot.phase == .reveal
        let flow = layout.wide ? AnyLayout(HStackLayout(alignment: .top, spacing: layout.gap * 0.8))
                               : AnyLayout(VStackLayout(alignment: .leading, spacing: 16))
        return VStack(alignment: .leading, spacing: 14 * layout.scale) {
            flow {
                QuizMedia(question: question, library: library, revealed: revealed,
                          size: layout.wide ? min(layout.width * 0.3, layout.television ? 420 : 280) : min(layout.width * 0.6, 240))
                    .frame(maxWidth: layout.wide ? nil : .infinity)
                VStack(alignment: .leading, spacing: 12 * layout.scale) {
                    HStack {
                        Text(question.category.uppercased())
                            .font(.system(layout.television ? .title3 : .caption2, design: .monospaced, weight: .black)).tracking(1.4)
                            .foregroundStyle(Color.night)
                            .padding(.horizontal, 10).padding(.vertical, 5)
                            .background(QuizScreen.accent, in: Capsule())
                        Spacer()
                        Text("\(snapshot.secondsRemaining)s")
                            .font(.system(layout.television ? .title : .title3, design: .monospaced, weight: .black))
                            .foregroundStyle(snapshot.secondsRemaining <= 5 && !revealed ? Color.coral : Color.paper)
                            .contentTransition(.numericText(countsDown: true))
                            .animation(.default, value: snapshot.secondsRemaining)
                    }
                    Text(question.prompt)
                        .font(layout.television ? .system(size: 40, weight: .heavy, design: .rounded) : .system(.title2, design: .rounded, weight: .heavy))
                        .foregroundStyle(Color.paper)
                        .fixedSize(horizontal: false, vertical: true)
                    ProgressTrack(fraction: Double(snapshot.secondsRemaining) / Double(ArcadeEngine.quizSeconds),
                                  tint: snapshot.secondsRemaining <= 5 ? .coral : QuizScreen.accent)
                        .animation(.linear(duration: 1), value: snapshot.secondsRemaining)
                    if revealed {
                        VStack(alignment: .leading, spacing: 4) {
                            Kicker("Answer · \(QuizScreen.letters[question.correctIndex]) · \(question.options[question.correctIndex])", tint: .surf)
                            Text(question.explanation)
                                .font(layout.television ? .system(size: 24) : .subheadline)
                                .foregroundStyle(Color.silver)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                        .transition(.opacity.combined(with: .move(edge: .bottom)))
                    }
                    lockIns(question)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            tiles(question)
            HStack {
                Spacer()
                if revealed {
                    Button { onAction(.quizNext) } label: {
                        Label(snapshot.roundIndex + 1 >= snapshot.totalRounds ? "To the Podium" : "Next Question", systemImage: "arrow.right.circle.fill")
                    }
                    .buttonStyle(StationButton(prominent: true))
                } else {
                    Button { onAction(.quizNext) } label: { Label("Reveal now", systemImage: "eye") }
                        .buttonStyle(StationButton(compact: true))
                }
            }
        }
        .animation(.easeInOut(duration: 0.25), value: snapshot.phase)
    }

    private func lockIns(_ question: QuizQuestion) -> some View {
        let revealed = snapshot.phase == .reveal
        return ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                ForEach(players.filter { !$0.isBot }) { player in
                    let answer = snapshot.answers[player.id]
                    let correct = answer == question.correctIndex
                    HStack(spacing: 6) {
                        ArcadeAvatar(player: player, library: library, size: layout.television ? 34 : 22, ring: false)
                        Text(player.name).font(.system(layout.television ? .body : .caption, design: .rounded, weight: .bold)).lineLimit(1)
                        if let answer {
                            Text(revealed ? QuizScreen.letters[answer] : "✓")
                                .font(.system(layout.television ? .body : .caption, design: .monospaced, weight: .black))
                                .foregroundStyle(revealed ? (correct ? Color.night : Color.paper) : Color.night)
                                .padding(.horizontal, 6).padding(.vertical, 2)
                                .background(revealed ? (correct ? Color.surf : Color.coral) : Color.gold, in: Capsule())
                        } else {
                            Text(revealed ? "—" : "…").font(.caption.bold()).foregroundStyle(Color.silver)
                        }
                        if let streak = snapshot.streaks[player.id], streak >= 2, revealed {
                            Text("🔥\(streak)").font(.caption2.bold())
                        }
                    }
                    .foregroundStyle(Color.paper)
                    .padding(.horizontal, 10).padding(.vertical, 6)
                    .background(answer == nil ? Color.well : Color.surface, in: Capsule())
                    .overlay(Capsule().strokeBorder(answer == nil ? Color.rule : Color(rgb: player.colorHex), lineWidth: 1.5))
                    .accessibilityElement(children: .combine)
                    .accessibilityLabel("\(player.name) \(answer == nil ? "has not answered" : (revealed ? (correct ? "correct" : "incorrect") : "locked in"))")
                }
            }
        }
    }

    private func tiles(_ question: QuizQuestion) -> some View {
        let revealed = snapshot.phase == .reveal
        let mine = snapshot.answers[localPlayer.id]
        return LazyVGrid(columns: [GridItem(.flexible(), spacing: 12 * layout.scale), GridItem(.flexible(), spacing: 12 * layout.scale)],
                         spacing: 12 * layout.scale) {
            ForEach(Array(question.options.enumerated()), id: \.offset) { index, option in
                let correct = index == question.correctIndex
                Button {
                    taps += 1
                    onAction(.quizAnswer(index))
                } label: {
                    HStack(spacing: 12) {
                        Text(QuizScreen.letters[index])
                            .font(.system(layout.television ? .title : .title3, design: .rounded, weight: .black))
                            .frame(width: layout.television ? 56 : 38, height: layout.television ? 56 : 38)
                            .background(Color.black.opacity(0.18), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                        Text(option)
                            .font(layout.television ? .system(size: 28, weight: .bold, design: .rounded) : .system(.headline, design: .rounded, weight: .bold))
                            .multilineTextAlignment(.leading)
                            .fixedSize(horizontal: false, vertical: true)
                        Spacer(minLength: 0)
                        if revealed && correct {
                            Image(systemName: "checkmark.circle.fill").font(layout.television ? .title : .title2)
                        } else if mine == index {
                            Image(systemName: "lock.fill").font(.callout)
                        }
                    }
                    .padding(layout.television ? 20 : 14)
                    .frame(maxWidth: .infinity, minHeight: layout.television ? 110 : 70, alignment: .leading)
                    .opacity(revealed && !correct ? 0.4 : 1)
                }
                .buttonStyle(ArcadePadStyle(tint: QuizScreen.tileTints[index], active: (revealed && correct) || (!revealed && mine == index), radius: 18))
                .disabled(revealed || mine != nil)
                .accessibilityLabel("\(QuizScreen.letters[index]): \(option)")
                .accessibilityValue(revealed ? (correct ? "Correct answer" : "Incorrect") : (mine == index ? "Locked in" : ""))
            }
        }
    }
}

private struct QuizPodium: View {
    let snapshot: QuizSnapshot
    let players: [PlayerIdentity]
    let library: StationLibrary
    let layout: Layout
    let onPlayAgain: () -> Void
    @State private var grown = false
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        let ranking = QuizScreen.ranking(snapshot, players: players)
        let top = ranking.first?.1 ?? 1
        return VStack(spacing: 18 * layout.scale) {
            Kicker("Final standings · couch podium", tint: .gold)
            if ranking.isEmpty {
                Text("Nobody kept score this round. Start again with a phone paired.").foregroundStyle(Color.silver)
            }
            HStack(alignment: .bottom, spacing: 12 * layout.scale) {
                ForEach(Array(ranking.prefix(6).enumerated()), id: \.element.0.id) { place, entry in
                    let fraction = max(0.18, Double(entry.1) / Double(max(1, top)))
                    VStack(spacing: 6) {
                        ArcadeAvatar(player: entry.0, library: library, size: layout.television ? 84 : 48)
                        Text(entry.0.name).font(.system(layout.television ? .title3 : .caption, design: .rounded, weight: .heavy))
                            .foregroundStyle(Color.paper).lineLimit(1)
                        Text("\(entry.1)").font(.system(layout.television ? .title3 : .caption, design: .monospaced, weight: .bold))
                            .foregroundStyle(Color.silver)
                        RoundedRectangle(cornerRadius: 10, style: .continuous)
                            .fill(place == 0 ? Color.gold : (place == 1 ? Color.silver : (place == 2 ? Color(rgb: 0xc46a35) : Color.well)))
                            .frame(height: (grown || reduceMotion ? CGFloat(fraction) : 0.1) * (layout.television ? 220 : 130))
                            .overlay(alignment: .top) {
                                Text(arcadeOrdinal(place + 1))
                                    .font(.system(layout.television ? .title2 : .footnote, design: .rounded, weight: .black))
                                    .foregroundStyle(place < 3 ? Color.night : Color.paper)
                                    .padding(.top, 6)
                            }
                            .animation(reduceMotion ? nil : .spring(response: 0.6, dampingFraction: 0.7).delay(Double(place) * 0.08), value: grown)
                    }
                    .frame(maxWidth: .infinity)
                    .accessibilityElement(children: .combine)
                    .accessibilityLabel("\(arcadeOrdinal(place + 1)) \(entry.0.name), \(entry.1) points")
                }
            }
            Button(action: onPlayAgain) { Label("Play Again", systemImage: "arrow.counterclockwise") }
                .buttonStyle(StationButton(prominent: true))
        }
        .frame(maxWidth: .infinity)
        .arcadePanel(tint: .gold, padding: layout.television ? 28 : 18)
        .onAppear { grown = true }
    }
}

private struct QuizController: View {
    let snapshot: QuizSnapshot
    let players: [PlayerIdentity]
    let localPlayer: PlayerIdentity
    let library: StationLibrary
    let layout: Layout
    let onAction: (ArcadeAction) -> Void
    let onExit: () -> Void
    @State private var taps = 0

    private var myAnswer: Int? { snapshot.answers[localPlayer.id] }
    private var myScore: Int { snapshot.scores[localPlayer.id] ?? 0 }
    private var myStreak: Int { snapshot.streaks[localPlayer.id] ?? 0 }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                ArcadeTopBar(kicker: snapshot.phase == .lobby ? "Office Blitz" : "Office Blitz · Q\(snapshot.roundIndex + 1) of \(snapshot.totalRounds)",
                             title: "Buzzer", accent: QuizScreen.accent, layout: layout, badge: QuizScreen.phaseLabel(snapshot.phase), onExit: onExit)
                scoreStrip
                switch snapshot.phase {
                case .lobby:
                    VStack(spacing: 12) {
                        Text("Waiting for the host to start. Answer fast — speed earns up to 500 bonus points.")
                            .font(.subheadline).foregroundStyle(Color.silver).multilineTextAlignment(.center)
                        if localPlayer.isHost {
                            Button { onAction(.quizStart) } label: { Label("Start the Blitz", systemImage: "sparkles") }
                                .buttonStyle(StationButton(prominent: true))
                        }
                    }
                    .frame(maxWidth: .infinity)
                    .arcadePanel()
                case .question:
                    if let question = snapshot.question { answerPad(question) }
                case .reveal:
                    if let question = snapshot.question { result(question) }
                case .podium:
                    podium
                }
            }
            .frame(width: layout.width)
            .padding(.vertical, 16)
            .frame(maxWidth: .infinity)
        }
        #if os(iOS)
        .sensoryFeedback(.impact(weight: .heavy), trigger: taps)
        #endif
    }

    private var scoreStrip: some View {
        HStack(spacing: 12) {
            ArcadeAvatar(player: localPlayer, library: library, size: 40)
            VStack(alignment: .leading, spacing: 2) {
                Text(localPlayer.name).font(.system(.subheadline, design: .rounded, weight: .heavy)).foregroundStyle(Color.paper)
                Text("\(myScore) pts").font(.system(.caption, design: .monospaced, weight: .bold)).foregroundStyle(Color.silver)
                    .contentTransition(.numericText())
            }
            Spacer()
            if myStreak >= 2 {
                Text("🔥 \(myStreak) streak")
                    .font(.system(.caption, design: .rounded, weight: .black))
                    .foregroundStyle(Color.night)
                    .padding(.horizontal, 10).padding(.vertical, 5)
                    .background(Color.gold, in: Capsule())
            }
            if snapshot.phase == .question {
                Text("\(snapshot.secondsRemaining)s")
                    .font(.system(.title3, design: .monospaced, weight: .black))
                    .foregroundStyle(snapshot.secondsRemaining <= 5 ? Color.coral : Color.paper)
                    .contentTransition(.numericText(countsDown: true))
            }
        }
        .arcadePanel(tint: QuizScreen.accent, padding: 12)
    }

    private func answerPad(_ question: QuizQuestion) -> some View {
        VStack(spacing: 12) {
            Text(question.category.uppercased()).font(.system(.caption2, design: .monospaced, weight: .black)).tracking(1.2).foregroundStyle(QuizScreen.accent)
            Text(question.prompt).font(.system(.headline, design: .rounded, weight: .bold)).foregroundStyle(Color.paper)
                .multilineTextAlignment(.center).fixedSize(horizontal: false, vertical: true)
            ProgressTrack(fraction: Double(snapshot.secondsRemaining) / Double(ArcadeEngine.quizSeconds), tint: snapshot.secondsRemaining <= 5 ? .coral : QuizScreen.accent)
                .animation(.linear(duration: 1), value: snapshot.secondsRemaining)
            ForEach(Array(question.options.enumerated()), id: \.offset) { index, option in
                Button {
                    taps += 1
                    onAction(.quizAnswer(index))
                } label: {
                    HStack(spacing: 12) {
                        Text(QuizScreen.letters[index]).font(.system(size: 28, weight: .black, design: .rounded))
                            .frame(width: 44, height: 44)
                            .background(Color.black.opacity(0.18), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                        Text(option).font(.system(.headline, design: .rounded, weight: .bold)).multilineTextAlignment(.leading)
                            .fixedSize(horizontal: false, vertical: true)
                        Spacer(minLength: 0)
                        if myAnswer == index { Image(systemName: "lock.fill") }
                    }
                    .padding(14)
                    .frame(maxWidth: .infinity, minHeight: 84, alignment: .leading)
                    .opacity(myAnswer == nil || myAnswer == index ? 1 : 0.45)
                }
                .buttonStyle(ArcadePadStyle(tint: QuizScreen.tileTints[index], active: myAnswer == index, radius: 18))
                .disabled(myAnswer != nil)
                .accessibilityLabel("\(QuizScreen.letters[index]): \(option)")
            }
            if let myAnswer {
                Label("Locked in: \(QuizScreen.letters[myAnswer])", systemImage: "checkmark.seal.fill")
                    .font(.system(.subheadline, design: .rounded, weight: .black))
                    .foregroundStyle(Color.surf)
                    .transition(.scale.combined(with: .opacity))
            }
        }
        .animation(.spring(response: 0.3, dampingFraction: 0.7), value: myAnswer)
    }

    private func result(_ question: QuizQuestion) -> some View {
        let correct = myAnswer == question.correctIndex
        return VStack(spacing: 12) {
            Image(systemName: myAnswer == nil ? "clock.badge.xmark" : (correct ? "checkmark.circle.fill" : "xmark.circle.fill"))
                .font(.system(size: 54, weight: .bold))
                .foregroundStyle(myAnswer == nil ? Color.silver : (correct ? Color.surf : Color.coral))
                .accessibilityHidden(true)
            Text(myAnswer == nil ? "Out of time" : (correct ? "Correct!" : "Not this time"))
                .font(.system(.title2, design: .rounded, weight: .heavy)).foregroundStyle(Color.paper)
            Text("\(QuizScreen.letters[question.correctIndex]) · \(question.options[question.correctIndex])")
                .font(.system(.subheadline, design: .rounded, weight: .bold)).foregroundStyle(Color.surf)
                .multilineTextAlignment(.center)
            Text(question.explanation).font(.footnote).foregroundStyle(Color.silver).multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
            QuizMedia(question: question, library: library, revealed: true, size: min(layout.width * 0.5, 200))
            if localPlayer.isHost {
                Button { onAction(.quizNext) } label: { Label("Next", systemImage: "arrow.right.circle.fill") }
                    .buttonStyle(StationButton(compact: true))
            } else {
                Text("Next question coming up…").font(.caption).foregroundStyle(Color.silver)
            }
        }
        .frame(maxWidth: .infinity)
        .arcadePanel(tint: correct ? .surf : .rule, padding: 18)
    }

    private var podium: some View {
        let ranking = QuizScreen.ranking(snapshot, players: players)
        let place = (ranking.firstIndex { $0.0.id == localPlayer.id } ?? 0) + 1
        return VStack(spacing: 12) {
            Image(systemName: place == 1 ? "trophy.fill" : "rosette").font(.system(size: 54, weight: .bold))
                .foregroundStyle(place == 1 ? Color.gold : Color.silver).accessibilityHidden(true)
            Text(place == 1 ? "You won the Blitz!" : "You finished \(arcadeOrdinal(place))")
                .font(.system(.title2, design: .rounded, weight: .heavy)).foregroundStyle(Color.paper)
            Text("\(myScore) points").font(.system(.subheadline, design: .monospaced, weight: .bold)).foregroundStyle(Color.silver)
            ForEach(Array(ranking.prefix(8).enumerated()), id: \.element.0.id) { index, entry in
                HStack(spacing: 10) {
                    Text(arcadeOrdinal(index + 1)).font(.system(.caption, design: .monospaced, weight: .black)).foregroundStyle(Color.silver).frame(width: 34, alignment: .leading)
                    ArcadeAvatar(player: entry.0, library: library, size: 26, ring: false)
                    Text(entry.0.name).font(.system(.subheadline, design: .rounded, weight: .bold)).foregroundStyle(Color.paper)
                    Spacer()
                    Text("\(entry.1)").font(.system(.subheadline, design: .monospaced, weight: .bold)).foregroundStyle(Color.paper)
                }
            }
            if localPlayer.isHost {
                Button { onAction(.quizStart) } label: { Label("Play Again", systemImage: "arrow.counterclockwise") }
                    .buttonStyle(StationButton(prominent: true))
            }
        }
        .frame(maxWidth: .infinity)
        .arcadePanel(tint: place == 1 ? .gold : .rule, padding: 18)
    }
}
