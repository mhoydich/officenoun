import SwiftUI

/// The University of El Segundo lecture hall.
/// Thirty-six picture lessons turn over every thirty-two seconds for everybody at once, by the shared clock.
struct Lecture: View {
    let library: StationLibrary
    let onClose: () -> Void

    private let clock: () -> Date
    @State private var browsingIndex: Int?
    @State private var slideForward = true
    @State private var showingSyllabus = false
    @State private var zoomedLesson: Lesson?
    @State private var swipeOffset: CGFloat = 0
    /// When you were last pushing the slides along. Letting go of one isn't touching it.
    @State private var slid = Date.distantPast
    @GestureState private var touching = false
    @State private var touch = Touch()

    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.dynamicTypeSize) private var typeSize

    /// Opens the hall in sync with everyone else on the shared thirty-two-second clock. The door on the desk goes by the same one, so it's the lesson you saw through it.
    init(library: StationLibrary, clock: @escaping () -> Date = Date.init, onClose: @escaping () -> Void) {
        self.library = library
        self.onClose = onClose
        self.clock = clock
        _browsingIndex = State(initialValue: nil)
    }

    /// Internal convenience for deterministic renders in previews.
    init(library: StationLibrary, at date: Date?, browsing: Int? = nil, onClose: @escaping () -> Void) {
        self.library = library
        self.onClose = onClose
        self.clock = { date ?? Date() }
        _browsingIndex = State(initialValue: browsing)
    }

    private var lessons: [Lesson] { library.lessons }
    private var count: Int { max(1, lessons.count) }
    private var synced: Bool { browsingIndex == nil }
    /// The dark end of the wall, for anything that isn't on it.
    fileprivate static let hall = Look.color(NextDoor.lecture.paint * 0.32)
    private static let slate = Color.black.opacity(0.28)
    private static let slideTick = [Touch.Bump(strength: 0.3, sharpness: 0.72)]

    var body: some View {
        TimelineView(.periodic(from: .now, by: 1)) { _ in
            let clock = LessonClock(date: clock(), count: count)
            let activeIndex = browsingIndex.map { ($0 % count + count) % count } ?? clock.index
            let lesson = lessons[activeIndex]

            GeometryReader { space in
                let inset: CGFloat = space.size.width < 350 ? 18 : 22, page = space.margin(inset)
                let compact = space.size.height < 640
                VStack(spacing: 0) {
                    masthead(activeIndex: activeIndex, clock: clock, inset: inset, compact: compact, level: WayOut.level(under: space.safeAreaInsets.top))
                    progressLine(clock: clock, inset: page)
                    slideStage(lesson: lesson, activeIndex: activeIndex, clock: clock, space: space.size, roomy: space.glass.roomy, inset: page, compact: compact)
                    dock(activeIndex: activeIndex, clock: clock, inset: page, compact: compact)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            .sheet(isPresented: $showingSyllabus) {
                SyllabusSheet(
                    library: library,
                    liveIndex: clock.index,
                    activeIndex: activeIndex
                ) { chosen in
                    showingSyllabus = false
                    if chosen == clock.index && synced { return }
                    stepOut(to: chosen, forward: chosen >= activeIndex)
                } onReturn: {
                    showingSyllabus = false
                    returnToClass(liveIndex: clock.index, currentIndex: activeIndex)
                }
                .presentationDetents([.medium, .large])
                .presentationBackground(Self.hall)
                .presentationDragIndicator(.visible)
                .presentationCornerRadius(6)
            }
        }
        .wayOut(act: onClose)
        .background { Indoors(door: .lecture) }
        .foregroundStyle(Look.cream)
        .accessibilityAction(.escape, onClose)
        .preferredColorScheme(.dark)
        .sheet(item: $zoomedLesson) { lesson in
            ZoomedSlide(library: library, lesson: lesson)
                .presentationBackground(Self.hall)
                .presentationDragIndicator(.visible)
                .presentationCornerRadius(6)
        }
    }

    // MARK: Masthead & Clock Line

    private func masthead(activeIndex: Int, clock: LessonClock, inset: CGFloat, compact: Bool, level: CGFloat) -> some View {
        VStack(spacing: compact ? 8 : 10) {
            ViewThatFits(in: .horizontal) {
                HStack(alignment: .center, spacing: 8) {
                    hallTitle(activeIndex: activeIndex)
                    Spacer(minLength: 8)
                    syllabusButton.padding(.trailing, WayOut.wide)
                }
                VStack(alignment: .leading, spacing: 6) {
                    hallTitle(activeIndex: activeIndex).padding(.trailing, WayOut.wide)
                    syllabusButton.padding(.leading, -10)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            Rectangle().fill(Look.cream.opacity(0.16)).frame(height: 1)
        }
        .padding(.horizontal, inset)
        .padding(.top, level)
    }

    private func hallTitle(activeIndex: Int) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("lecture hall")
                .font(Look.bold(24, .title2))
                .foregroundStyle(Look.cream)
                .lineLimit(1)
                .minimumScaleFactor(0.5)
                .accessibilityAddTraits(.isHeader)
            HStack(spacing: 6) {
                Image(systemName: synced ? "circle.fill" : "pause.fill")
                    .font(.system(size: 7))
                    .foregroundStyle(synced ? Look.gilt : Look.cream.opacity(0.68))
                    .accessibilityHidden(true)
                Text(synced ? "in class · \(activeIndex + 1) of \(count)" : "browsing · \(activeIndex + 1) of \(count)")
                    .font(Look.medium(13, .caption))
                    .monospacedDigit()
                    .foregroundStyle(synced ? Look.gilt : Look.cream.opacity(0.68))
                    .lineLimit(1)
                    .minimumScaleFactor(0.5)
            }
        }
    }

    private var syllabusButton: some View {
        Button {
            showingSyllabus = true
        } label: {
            Text("all \(count)")
                .font(Look.medium(14, .subheadline))
                .monospacedDigit()
                .foregroundStyle(Look.cream.opacity(0.82))
                .padding(.horizontal, 10)
                .frame(minWidth: 44, minHeight: 44)
                .contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
        .accessibilityLabel("all \(count) lessons")
        .accessibilityHint("opens the full list of lessons")
    }

    /// Slim projector progress line counting down the shared thirty-two-second turn.
    private func progressLine(clock: LessonClock, inset: CGFloat) -> some View {
        let fraction = min(1, max(0, Double(clock.elapsedInLesson + 1) / 32.0))
        return VStack(alignment: .leading, spacing: 6) {
            GeometryReader { bar in
                let width = max(1, bar.size.width)
                ZStack(alignment: .leading) {
                    Rectangle().fill(Look.cream.opacity(0.12))
                    Rectangle()
                        .fill(synced ? Look.gilt : Look.cream.opacity(0.32))
                        .frame(width: width * fraction)
                        .animation(still ? nil : .linear(duration: 0.95), value: clock.elapsedInLesson)
                    // Subtle ticks at 9s and 23s where the projector shifts between look, story and try it.
                    Rectangle().fill(Self.hall.opacity(0.8)).frame(width: 1.5).offset(x: width * (9.0 / 32.0))
                    Rectangle().fill(Self.hall.opacity(0.8)).frame(width: 1.5).offset(x: width * (23.0 / 32.0))
                }
            }
            .frame(height: 3)

            ViewThatFits(in: .horizontal) {
                HStack(spacing: 12) {
                    if synced {
                        HStack(spacing: 10) {
                            ForEach(LessonClock.Phase.allCases, id: \.self) { phase in
                                let active = phase == clock.phase
                                Text(phase.rawValue.lowercased())
                                    .font(active ? Look.bold(12, .caption2) : Look.medium(12, .caption2))
                                    .foregroundStyle(active ? Look.cream : Look.cream.opacity(0.64))
                                    .underline(active, color: Look.gilt)
                            }
                        }
                        Spacer(minLength: 8)
                        Text("next in \(clock.remaining)s")
                            .font(Look.medium(12, .caption2))
                            .monospacedDigit()
                            .foregroundStyle(Look.cream.opacity(0.68))
                    } else {
                        Text("class is on no. \(clock.index + 1) · \(clock.remaining)s to the turn")
                            .font(Look.medium(12, .caption2))
                            .monospacedDigit()
                            .foregroundStyle(Look.cream.opacity(0.68))
                        Spacer(minLength: 0)
                    }
                }
                Text(synced ? "\(clock.phase.rawValue.lowercased()) · next in \(clock.remaining)s" : "class is on no. \(clock.index + 1)")
                    .font(Look.medium(12, .caption2))
                    .monospacedDigit()
                    .foregroundStyle(Look.cream.opacity(0.68))
                    .lineLimit(1)
                    .minimumScaleFactor(0.5)
            }
        }
        .padding(.horizontal, inset)
        .padding(.top, 10)
        .padding(.bottom, 6)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(synced
            ? "lesson turns in \(clock.remaining) seconds, now on \(clock.phase.rawValue.lowercased())"
            : "class is currently on lesson \(clock.index + 1), turning in \(clock.remaining) seconds")
    }

    // MARK: Projected Slide

    private func slideStage(lesson: Lesson, activeIndex: Int, clock: LessonClock, space: CGSize, roomy: Bool, inset: CGFloat, compact: Bool) -> some View {
        let slideTransition: AnyTransition = still
            ? .identity
            : .asymmetric(
                insertion: .move(edge: slideForward ? .trailing : .leading).combined(with: .opacity),
                removal: .move(edge: slideForward ? .leading : .trailing).combined(with: .opacity)
            )

        return ZStack {
            ScrollView(.vertical) {
                VStack(alignment: .leading, spacing: compact ? 12 : 15) {
                    cardPicture(lesson: lesson, space: space, roomy: roomy, compact: compact)

                    VStack(alignment: .leading, spacing: 4) {
                        if !lesson.when.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                            Text(lesson.when.lowercased())
                                .font(Look.medium(13, .caption))
                                .foregroundStyle(Look.gilt)
                        }
                        Text(lesson.title)
                            .font(Look.bold(space.width < 350 ? 22 : 26, .title2))
                            .foregroundStyle(Look.cream)
                            .fixedSize(horizontal: false, vertical: true)
                            .accessibilityAddTraits(.isHeader)
                    }

                    Text(lesson.short)
                        .font(Look.medium(17, .body))
                        .foregroundStyle(Look.cream.opacity(0.9))
                        .lineSpacing(3)
                        .fixedSize(horizontal: false, vertical: true)

                    challengeCard(lesson: lesson, highlighted: synced && clock.phase == .challenge)
                }
                .padding(.horizontal, inset)
                .padding(.top, compact ? 6 : 10)
                .padding(.bottom, Indoors.hem)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .scrollIndicators(.hidden)
            .scrollBounceBehavior(.basedOnSize)
            .hemmed()
            .id(lesson.slug)
            .transition(slideTransition)
            .offset(x: still ? 0 : swipeOffset * 0.25)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .clipped()
        .animation(still ? nil : .spring(response: 0.46, dampingFraction: 0.88), value: activeIndex)
        .simultaneousGesture(
            DragGesture(minimumDistance: 22)
                .updating($touching) { _, on, _ in on = true }
                .onChanged { move in
                    guard abs(move.translation.width) > abs(move.translation.height) * 1.2 else { return }
                    swipeOffset = max(-80, min(80, move.translation.width))
                }
                .onEnded { move in
                    slid = .now
                    let dx = move.predictedEndTranslation.width
                    withAnimation(still ? nil : .spring(response: 0.32, dampingFraction: 0.85)) {
                        swipeOffset = 0
                    }
                    guard abs(move.translation.width) > abs(move.translation.height) * 1.2 else { return }
                    if dx < -70 {
                        stepOut(to: (activeIndex + 1) % count, forward: true)
                    } else if dx > 70 {
                        stepOut(to: (activeIndex + count - 1) % count, forward: false)
                    }
                }
        )
        .onChange(of: touching) { if !touching, swipeOffset != 0 { withAnimation(still ? nil : .spring(response: 0.32, dampingFraction: 0.85)) { swipeOffset = 0 } } }
        .accessibilityAdjustableAction { direction in
            if direction == .increment {
                stepOut(to: (activeIndex + 1) % count, forward: true)
            } else if direction == .decrement {
                stepOut(to: (activeIndex + count - 1) % count, forward: false)
            }
        }
    }

    private func cardPicture(lesson: Lesson, space: CGSize, roomy: Bool, compact: Bool) -> some View {
        let maxHeight = typeSize.isAccessibilitySize
            ? min(210, space.height * 0.30)
            : compact ? min(186, space.height * 0.30) : roomy ? min(480, space.height * 0.36) : min(268, space.height * 0.32)
        return Button {
            guard swipeOffset == 0, Date.now.timeIntervalSince(slid) > 0.3 else { return }
            zoomedLesson = lesson
        } label: {
            Group {
                if let art = library.art("cards/" + lesson.card, maxPixels: 1250) {
                    Image(decorative: art, scale: 1)
                        .resizable()
                        .scaledToFit()
                        .frame(maxWidth: .infinity, maxHeight: maxHeight)
                        .shadow(color: Look.bulb.opacity(0.34), radius: 20)
                } else {
                    Rectangle()
                        .fill(Self.slate)
                        .frame(height: 180)
                        .overlay(Text("no picture").font(Look.medium(14, .caption)).foregroundStyle(Look.cream.opacity(0.5)))
                }
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 4)
        }
        .buttonStyle(Pressed())
        .accessibilityLabel("\(lesson.title), picture card")
        .accessibilityHint("opens the card larger")
    }

    private func challengeCard(lesson: Lesson, highlighted: Bool) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 6) {
                Image(systemName: "hand.point.right")
                    .font(.system(size: 12, weight: .semibold))
                    .foregroundStyle(Look.gilt)
                    .accessibilityHidden(true)
                Text("try it")
                    .font(Look.bold(13, .caption))
                    .tracking(0.7)
                    .foregroundStyle(Look.gilt)
            }
            Text(lesson.challenge)
                .font(Look.medium(16, .subheadline))
                .foregroundStyle(Look.cream.opacity(0.92))
                .lineSpacing(2)
                .fixedSize(horizontal: false, vertical: true)
        }
        .padding(.vertical, 13)
        .padding(.horizontal, 15)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Self.slate)
        .overlay(alignment: .leading) {
            Rectangle()
                .fill(highlighted ? Look.gilt : Look.brass.opacity(0.7))
                .frame(width: 3)
        }
        .overlay {
            Rectangle()
                .strokeBorder(highlighted ? Look.gilt.opacity(0.7) : Look.edge.opacity(0.55), lineWidth: 1)
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel("try it. \(lesson.challenge)")
    }

    // MARK: Bottom Dock

    private func dock(activeIndex: Int, clock: LessonClock, inset: CGFloat, compact: Bool) -> some View {
        let liveLesson = lessons[clock.index]
        return VStack(spacing: 0) {
            Rectangle().fill(Look.cream.opacity(0.14)).frame(height: 1)
            ViewThatFits(in: .horizontal) {
                HStack(spacing: 6) {
                    stepButton(systemName: "chevron.left", label: "previous lesson") {
                        stepOut(to: (activeIndex + count - 1) % count, forward: false)
                    }
                    Spacer(minLength: 4)
                    centerControl(activeIndex: activeIndex, clock: clock, liveLesson: liveLesson)
                    Spacer(minLength: 4)
                    stepButton(systemName: "chevron.right", label: "next lesson") {
                        stepOut(to: (activeIndex + 1) % count, forward: true)
                    }
                }
                VStack(spacing: 8) {
                    centerControl(activeIndex: activeIndex, clock: clock, liveLesson: liveLesson)
                    HStack {
                        stepButton(systemName: "chevron.left", label: "previous lesson") {
                            stepOut(to: (activeIndex + count - 1) % count, forward: false)
                        }
                        Spacer()
                        stepButton(systemName: "chevron.right", label: "next lesson") {
                            stepOut(to: (activeIndex + 1) % count, forward: true)
                        }
                    }
                }
            }
            .padding(.horizontal, inset)
            .padding(.vertical, compact ? 8 : 12)
        }
    }

    @ViewBuilder
    private func centerControl(activeIndex: Int, clock: LessonClock, liveLesson: Lesson) -> some View {
        if synced {
            Button {
                stepOut(to: activeIndex, forward: true)
            } label: {
                HStack(spacing: 6) {
                    Image(systemName: "pause.fill")
                        .font(.system(size: 12, weight: .semibold))
                    Text("hold slide")
                        .font(Look.medium(15, .subheadline))
                }
                .foregroundStyle(Look.cream.opacity(0.92))
                .padding(.horizontal, 18)
                .frame(minHeight: 44)
                .background(Self.slate, in: Capsule(style: .circular))
                .overlay(Capsule(style: .circular).strokeBorder(Look.cream.opacity(0.28), lineWidth: 1))
            }
            .buttonStyle(Pressed())
            .accessibilityLabel("hold this slide")
            .accessibilityHint("steps out of the shared clock so you can read at your own pace")
        } else {
            Button {
                returnToClass(liveIndex: clock.index, currentIndex: activeIndex)
            } label: {
                HStack(spacing: 7) {
                    Image(systemName: "clock.arrow.circlepath")
                        .font(.system(size: 13, weight: .bold))
                    Text("back to class")
                        .font(Look.bold(15, .subheadline))
                }
                .foregroundStyle(Look.ink)
                .padding(.horizontal, 20)
                .frame(minHeight: 44)
                .background(Look.cream, in: Capsule())
            }
            .buttonStyle(Pressed())
            .accessibilityLabel("back to class, now on lesson \(clock.index + 1), \(liveLesson.title)")
            .accessibilityHint("returns to the shared thirty-two-second projector")
        }
    }

    private func stepButton(systemName: String, label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Image(systemName: systemName)
                .font(.system(size: 16, weight: .semibold))
                .foregroundStyle(Look.cream.opacity(0.86))
                .frame(width: 46, height: 44)
                .contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
        .accessibilityLabel(label)
    }

    // MARK: Transitions

    private func stepOut(to index: Int, forward: Bool) {
        slideForward = forward
        touch.feel(Self.slideTick)
        if still {
            browsingIndex = index
        } else {
            withAnimation(.spring(response: 0.42, dampingFraction: 0.88)) {
                browsingIndex = index
            }
        }
    }

    private func returnToClass(liveIndex: Int, currentIndex: Int) {
        slideForward = liveIndex >= currentIndex
        touch.feel(Touch.closer)
        if still {
            browsingIndex = nil
        } else {
            withAnimation(.spring(response: 0.42, dampingFraction: 0.88)) {
                browsingIndex = nil
            }
        }
    }
}

/// All thirty-six lessons, with the slide currently on the projector marked.
private struct SyllabusSheet: View {
    let library: StationLibrary
    let liveIndex: Int
    let activeIndex: Int
    let onSelect: (Int) -> Void
    let onReturn: () -> Void
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                VStack(alignment: .leading, spacing: 2) {
                    Text("thirty-six lessons")
                        .font(Look.bold(22, .title3))
                        .foregroundStyle(Look.cream)
                        .accessibilityAddTraits(.isHeader)
                    Text("university of el segundo")
                        .font(Look.medium(13, .caption))
                        .foregroundStyle(Look.cream.opacity(0.6))
                }
                Spacer()
                Button { dismiss() } label: {
                    Text("close").font(Look.medium(15, .subheadline)).foregroundStyle(Look.cream.opacity(0.65)).frame(minWidth: 44, minHeight: 44, alignment: .trailing).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 20)
            .padding(.top, 18)
            .padding(.bottom, 12)
            Rectangle().fill(Look.cream.opacity(0.16)).frame(height: 1)

            ScrollView {
                LazyVStack(spacing: 0) {
                    ForEach(Array(library.lessons.enumerated()), id: \.element.slug) { index, lesson in
                        let isLive = index == liveIndex
                        let isActive = index == activeIndex
                        Button {
                            if isLive { onReturn() } else { onSelect(index) }
                        } label: {
                            HStack(alignment: .center, spacing: 12) {
                                Text("\(index + 1)")
                                    .font(Look.bold(14, .footnote))
                                    .monospacedDigit()
                                    .foregroundStyle(isLive ? Look.gilt : Look.cream.opacity(0.6))
                                    .frame(width: 26, alignment: .leading)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(lesson.title)
                                        .font(isActive ? Look.bold(16, .body) : Look.medium(16, .body))
                                        .foregroundStyle(Look.cream)
                                        .multilineTextAlignment(.leading)
                                    if !lesson.when.isEmpty {
                                        Text(lesson.when.lowercased())
                                            .font(Look.medium(12, .caption))
                                            .foregroundStyle(Look.cream.opacity(0.62))
                                    }
                                }
                                Spacer(minLength: 8)
                                if isLive {
                                    Text("in class")
                                        .font(Look.bold(11, .caption2))
                                        .foregroundStyle(Look.ink)
                                        .padding(.horizontal, 8)
                                        .padding(.vertical, 3)
                                        .background(Look.gilt, in: Capsule())
                                }
                            }
                            .padding(.vertical, 12)
                            .padding(.horizontal, 20)
                            .frame(maxWidth: .infinity, minHeight: 48, alignment: .leading)
                            .background(isActive ? Look.cream.opacity(0.06) : .clear)
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel("lesson \(index + 1), \(lesson.title)\(isLive ? ", currently in class" : "")")
                        Rectangle().fill(Look.cream.opacity(0.08)).frame(height: 1).padding(.leading, 58)
                    }
                }
                .padding(.bottom, 24)
            }
        }
        .background(Lecture.hall.ignoresSafeArea())
        .preferredColorScheme(.dark)
    }
}

/// Full-size view of one lesson card for closer inspection.
private struct ZoomedSlide: View {
    let library: StationLibrary
    let lesson: Lesson
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(spacing: 12) {
            HStack {
                Text(lesson.title)
                    .font(Look.bold(18, .headline))
                    .foregroundStyle(Look.cream)
                    .lineLimit(2)
                Spacer(minLength: 8)
                Button { dismiss() } label: {
                    Text("done").font(Look.bold(15, .subheadline)).foregroundStyle(Look.gilt).frame(minWidth: 44, minHeight: 44, alignment: .trailing).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 20)
            .padding(.top, 16)
            Spacer(minLength: 0)
            if let art = library.art("cards/" + lesson.card, maxPixels: 1600) {
                Image(decorative: art, scale: 1)
                    .resizable()
                    .scaledToFit()
                    .padding(.horizontal, 16)
            }
            Spacer(minLength: 0)
        }
        .background(Lecture.hall.ignoresSafeArea())
        .preferredColorScheme(.dark)
    }
}
