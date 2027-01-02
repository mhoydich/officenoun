import SwiftUI

struct LessonImage: View {
    let library: StationLibrary
    let lesson: Lesson
    var maxPixels = 460
    var body: some View {
        if let image = library.art("cards/" + lesson.card, maxPixels: maxPixels) {
            Image(decorative: image, scale: 1).resizable().scaledToFit()
                .accessibilityLabel(lesson.title)
        } else {
            Image(systemName: "book").accessibilityLabel("Picture unavailable")
        }
    }
}

struct SchoolScreen: View {
    private enum StatusFilter: String, CaseIterable, Identifiable {
        case all = "All"
        case unread = "Unread"
        case done = "Completed"
        var id: Self { self }
    }

    @ObservedObject var model: StationModel
    let layout: Layout
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.accessibilityVoiceOverEnabled) private var voiceOver
    @FocusState private var lessonControlFocused: Bool
    @State private var search = ""
    @State private var filter: StatusFilter = .all
    @State private var zoomedLesson: Lesson?
    @State private var liveClockIndex = 0

    private var lessons: [Lesson] { model.library.lessons }
    private var count: Int { lessons.count }
    private var completed: CompletedLessons { model.completedLessons }

    private var filteredIndices: [Int] {
        lessons.indices.filter { index in
            let lesson = lessons[index]
            let isDone = completed.contains(lesson.slug)
            if filter == .unread && isDone { return false }
            if filter == .done && !isDone { return false }
            return lesson.matches(search)
        }
    }

    var body: some View {
        ScrollViewReader { reader in
            ScrollView {
                VStack(alignment: .leading, spacing: layout.gap) {
                    TimelineView(.periodic(from: .now, by: 1)) { context in
                        let clock = LessonClock(date: context.date, count: count)
                        let index = model.selectedLesson ?? clock.index
                        let current = lessons[index]
                        let flow = layout.wide ? AnyLayout(HStackLayout(alignment: .top, spacing: layout.gap * 1.5))
                                               : AnyLayout(VStackLayout(alignment: .leading, spacing: 22))
                        flow {
                            card(current)
                            details(current, index: index, clock: clock)
                        }
                        .onChange(of: clock.index) { _, updated in
                            if liveClockIndex != updated { liveClockIndex = updated }
                        }
                        .onAppear {
                            if liveClockIndex != clock.index { liveClockIndex = clock.index }
                        }
                    }
                    .id("projector")
                    Rule()
                    curriculumShelf(reader: reader)
                }
                .frame(width: layout.width)
                .padding(.vertical, layout.television ? 40 : 22)
                .frame(maxWidth: .infinity)
            }
        }
        .sheet(item: $zoomedLesson) { lesson in
            ZoomedLessonCard(library: model.library, lesson: lesson) {
                zoomedLesson = nil
            }
        }
        .onAppear {
            if (reduceMotion || voiceOver) && model.selectedLesson == nil {
                model.selectedLesson = LessonClock(date: model.now, count: count).index
            }
        }
    }

    private func card(_ lesson: Lesson) -> some View {
        let width = layout.wide ? min(layout.width * 0.39, layout.television ? 465 : 326) : min(layout.width * 0.68, 252)
        return Button {
            zoomedLesson = lesson
        } label: {
            LessonImage(library: model.library, lesson: lesson, maxPixels: 1250)
                .frame(width: width)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                .shadow(color: .black.opacity(0.32), radius: 16, y: 8)
                .overlay(alignment: .bottomTrailing) {
                    if !layout.television {
                        Image(systemName: "arrow.up.left.and.arrow.down.right")
                            .font(.caption2.bold())
                            .foregroundStyle(Color.paper)
                            .padding(7)
                            .background(Color.night.opacity(0.75), in: Circle())
                            .padding(10)
                            .accessibilityHidden(true)
                    }
                }
        }
        .buttonStyle(PosterButton(radius: 12))
        .frame(maxWidth: layout.wide ? width : .infinity)
        .accessibilityLabel("Inspect \(lesson.title) card full screen")
    }

    private func details(_ lesson: Lesson, index: Int, clock: LessonClock) -> some View {
        let synced = model.selectedLesson == nil
        let isDone = completed.contains(lesson.slug)
        return VStack(alignment: .leading, spacing: layout.television ? 20 : 12) {
            HStack(spacing: 8) {
                Kicker(lesson.kicker(index: index, count: count), tint: .surf)
                if isDone {
                    Label("Read", systemImage: "checkmark.circle.fill")
                        .font(.caption2.bold())
                        .foregroundStyle(Color.surf)
                }
            }
            Text(lesson.title)
                .font(layout.television ? .system(size: 52, weight: .heavy, design: .rounded) : .system(.largeTitle, design: .rounded, weight: .heavy))
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityAddTraits(.isHeader)
            Text(lesson.short)
                .font(layout.television ? .system(size: 30) : .title3)
                .foregroundStyle(synced && clock.phase != .story && !reduceMotion ? Color.paper.opacity(0.76) : Color.paper)
                .fixedSize(horizontal: false, vertical: true)
            VStack(alignment: .leading, spacing: 5) {
                Kicker("Try this", tint: .gold)
                Text(lesson.challenge)
                    .font(layout.television ? .system(size: 28) : .body)
                    .foregroundStyle(synced && clock.phase == .challenge ? Color.paper : Color.silver)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .padding(layout.television ? 18 : 12)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.surface, in: RoundedRectangle(cornerRadius: 12))
            .overlay(
                RoundedRectangle(cornerRadius: 12)
                    .strokeBorder(synced && clock.phase == .challenge ? Color.gold.opacity(0.6) : Color.rule.opacity(0.4), lineWidth: 1)
            )

            if synced {
                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 6) {
                        ForEach(LessonClock.Phase.allCases, id: \.self) { phase in
                            VStack(alignment: .leading, spacing: 4) {
                                ProgressTrack(fraction: clock.phaseProgress(phase), tint: phase == clock.phase ? .surf : .gold.opacity(0.55))
                                Text(phase.rawValue.uppercased())
                                    .font(.system(size: layout.television ? 16 : 9, weight: .bold, design: .monospaced))
                                    .foregroundStyle(phase == clock.phase ? Color.surf : Color.silver.opacity(0.7))
                            }
                        }
                        Text("\(clock.remaining)s")
                            .monospacedDigit()
                            .font(.caption.weight(.bold))
                            .foregroundStyle(Color.silver)
                            .frame(minWidth: 34, alignment: .trailing)
                            .accessibilityHidden(true)
                    }
                }
            }

            HStack(spacing: 10 * layout.scale) {
                Button { model.selectedLesson = (index + count - 1) % count } label: {
                    Image(systemName: "chevron.left")
                }.accessibilityLabel("Previous lesson")
                Button { model.selectedLesson = synced ? index : nil } label: {
                    Label(synced ? "Hold" : "Join class", systemImage: synced ? "pause.fill" : "play.fill")
                }
                .buttonStyle(StationButton(active: synced, compact: true))
                .focused($lessonControlFocused)
                .accessibilityHint(synced ? "Keep this lesson on screen" : "Join the shared 32-second lesson cycle")
                Button { model.selectedLesson = (index + 1) % count } label: {
                    Image(systemName: "chevron.right")
                }.accessibilityLabel("Next lesson")
            }
            .buttonStyle(StationButton(compact: true))

            HStack(spacing: 10 * layout.scale) {
                Button {
                    model.toggleLessonComplete(lesson)
                } label: {
                    Label(isDone ? "Completed" : "Mark complete", systemImage: isDone ? "checkmark.circle.fill" : "checkmark.circle")
                }
                .buttonStyle(StationButton(active: isDone, compact: !layout.wide))

                #if !os(tvOS)
                ShareLink(item: CardExporter.lessonShareText(lesson, index: index, count: count)) {
                    Image(systemName: "square.and.arrow.up")
                }
                .accessibilityLabel("Share lesson")
                .buttonStyle(StationButton(compact: true))
                #endif
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func curriculumShelf(reader: ScrollViewProxy) -> some View {
        let visible = filteredIndices
        return VStack(alignment: .leading, spacing: 14 * layout.scale) {
            HStack(alignment: .center, spacing: 10) {
                Kicker("University of El Segundo  ·  \(completed.count) of \(count) completed", tint: .surf)
                Spacer()
                if let nextUnread = completed.firstUnreadIndex(in: lessons) {
                    Button("Next unread") {
                        model.selectedLesson = nextUnread
                        reader.scrollTo("projector", anchor: .top)
                    }
                    .buttonStyle(ChipButton(active: false, tint: .surf))
                }
            }
            ProgressTrack(fraction: Double(completed.count) / Double(max(1, count)), tint: .surf)

            HStack(spacing: 8 * layout.scale) {
                ForEach(StatusFilter.allCases) { item in
                    Button(item.rawValue) { filter = item }
                        .buttonStyle(ChipButton(active: filter == item, tint: .gold))
                }
            }

            #if !os(tvOS)
            HStack(spacing: 10) {
                Image(systemName: "magnifyingglass").foregroundStyle(Color.silver)
                TextField("Search lessons, eras or challenges", text: $search)
                    .textFieldStyle(.plain)
                    .autocorrectionDisabled()
                if !search.isEmpty {
                    Button { search = "" } label: {
                        Image(systemName: "xmark.circle.fill").frame(width: 34, height: 34)
                    }
                    .buttonStyle(.plain).accessibilityLabel("Clear search")
                }
            }
            .padding(.horizontal, 14)
            .frame(minHeight: 44)
            .background(Color.well, in: RoundedRectangle(cornerRadius: 12))
            .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(Color.rule.opacity(0.6), lineWidth: 1))
            #endif

            if visible.isEmpty {
                Text(filter == .done ? "Mark a lesson complete to keep track here." : "No lessons match that filter.")
                    .foregroundStyle(Color.silver)
                    .padding(.vertical, 8)
            } else {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: layout.television ? 200 : 112), spacing: layout.gap)],
                          spacing: layout.gap) {
                    ForEach(visible, id: \.self) { index in
                        let lesson = lessons[index]
                        let isDone = completed.contains(lesson.slug)
                        Button {
                            model.selectedLesson = index
                            reader.scrollTo("projector", anchor: .top)
                            if layout.television { lessonControlFocused = true }
                        } label: {
                            LessonImage(library: model.library, lesson: lesson)
                                .clipShape(RoundedRectangle(cornerRadius: 8))
                                .overlay {
                                    let active = (model.selectedLesson ?? liveClockIndex) == index
                                    if active {
                                        RoundedRectangle(cornerRadius: 8).strokeBorder(Color.gold, lineWidth: 3)
                                    }
                                }
                                .overlay(alignment: .topTrailing) {
                                    if isDone {
                                        Image(systemName: "checkmark.circle.fill")
                                            .font(layout.television ? .title3 : .caption)
                                            .foregroundStyle(Color.night, Color.surf)
                                            .padding(6)
                                    }
                                }
                        }
                        .buttonStyle(PosterButton(radius: 9))
                        .accessibilityLabel("Lesson \(index + 1), \(lesson.title)\(isDone ? ", completed" : "")")
                    }
                }
            }
        }
    }
}

private struct ZoomedLessonCard: View {
    let library: StationLibrary
    let lesson: Lesson
    let close: () -> Void
    @State private var scale: CGFloat = 1

    var body: some View {
        VStack(spacing: 18) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(lesson.title).font(.headline)
                    if !lesson.when.isEmpty {
                        Text(lesson.when).font(.caption).foregroundStyle(Color.silver)
                    }
                }
                Spacer()
                Button("Done", action: close).buttonStyle(StationButton(active: true, compact: true))
            }
            Spacer(minLength: 0)
            LessonImage(library: library, lesson: lesson, maxPixels: 1600)
                .scaleEffect(scale)
                .clipShape(RoundedRectangle(cornerRadius: 16))
                #if !os(tvOS)
                .gesture(
                    MagnificationGesture()
                        .onChanged { value in scale = max(1, min(3, value)) }
                        .onEnded { _ in withAnimation { scale = max(1, min(3, scale)) } }
                )
                .onTapGesture(count: 2) {
                    withAnimation { scale = scale > 1.2 ? 1 : 2 }
                }
                #endif
            Spacer(minLength: 0)
        }
        .padding(24)
        .background(Color.night.ignoresSafeArea())
        .foregroundStyle(Color.paper)
        #if os(macOS)
        .frame(minWidth: 460, idealWidth: 580, minHeight: 620, idealHeight: 740)
        #endif
    }
}
