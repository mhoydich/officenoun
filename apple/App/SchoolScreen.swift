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
    @ObservedObject var model: StationModel
    let layout: Layout
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.accessibilityVoiceOverEnabled) private var voiceOver
    @FocusState private var lessonControlFocused: Bool
    private var lessons: [Lesson] { model.library.lessons }
    private var count: Int { lessons.count }

    var body: some View {
        ScrollViewReader { reader in
            ScrollView {
                VStack(alignment: .leading, spacing: layout.gap) {
                    TimelineView(.periodic(from: .now, by: 1)) { context in
                        let clock = LessonClock(date: context.date, count: count)
                        let index = model.selectedLesson ?? clock.index
                        let current = lessons[index]
                        let flow = layout.wide ? AnyLayout(HStackLayout(spacing: layout.gap * 1.6))
                                               : AnyLayout(VStackLayout(alignment: .leading, spacing: 22))
                        flow {
                            card(current)
                            details(current, index: index, clock: clock)
                        }
                    }
                    .id("projector")
                    Rule()
                    Kicker("University of El Segundo  ·  \(count) picture lessons")
                    LazyVGrid(columns: [GridItem(.adaptive(minimum: layout.television ? 200 : 110), spacing: layout.gap)],
                              spacing: layout.gap) {
                        ForEach(lessons.indices, id: \.self) { index in
                            Button {
                                model.selectedLesson = index
                                reader.scrollTo("projector", anchor: .top)
                                if layout.television { lessonControlFocused = true }
                            } label: {
                                LessonImage(library: model.library, lesson: lessons[index])
                                    .clipShape(RoundedRectangle(cornerRadius: 8))
                                    .overlay {
                                        if model.selectedLesson == index {
                                            RoundedRectangle(cornerRadius: 8).strokeBorder(Color.gold, lineWidth: 3)
                                        }
                                    }
                            }
                            .buttonStyle(PosterButton(radius: 9))
                            .accessibilityLabel("Lesson \(index + 1), " + lessons[index].title)
                        }
                    }
                }
                .frame(width: layout.width)
                .padding(.vertical, layout.television ? 42 : 24)
                .frame(maxWidth: .infinity)
            }
        }
        .onAppear {
            if (reduceMotion || voiceOver) && model.selectedLesson == nil {
                model.selectedLesson = LessonClock(date: model.now, count: count).index
            }
        }
    }

    private func card(_ lesson: Lesson) -> some View {
        let width = layout.wide ? min(layout.width * 0.39, layout.television ? 465 : 326) : min(layout.width * 0.68, 249)
        return LessonImage(library: model.library, lesson: lesson, maxPixels: 1250)
            .frame(width: width)
            .clipShape(RoundedRectangle(cornerRadius: 12))
            .frame(maxWidth: layout.wide ? width : .infinity)
    }

    private func details(_ lesson: Lesson, index: Int, clock: LessonClock) -> some View {
        let synced = model.selectedLesson == nil
        return VStack(alignment: .leading, spacing: layout.television ? 22 : 13) {
            Kicker("Lesson \(index + 1) of \(count)  ·  " + lesson.when, tint: .surf)
            Text(lesson.title)
                .font(layout.television ? .system(size: 54, weight: .heavy, design: .rounded) : .system(.largeTitle, design: .rounded, weight: .heavy))
                .fixedSize(horizontal: false, vertical: true)
                .accessibilityAddTraits(.isHeader)
            Text(lesson.short).font(layout.television ? .system(size: 31) : .title3).fixedSize(horizontal: false, vertical: true)
            VStack(alignment: .leading, spacing: 5) {
                Kicker("Try this", tint: .gold)
                Text(lesson.challenge).font(layout.television ? .system(size: 29) : .body).foregroundStyle(Color.silver).fixedSize(horizontal: false, vertical: true)
            }
            if synced {
                HStack(spacing: 12) {
                    ProgressTrack(fraction: Double(32 - clock.remaining) / 32, tint: .surf)
                    Text("Next in \(clock.remaining)s").monospacedDigit().font(.caption)
                        .foregroundStyle(Color.silver).accessibilityHidden(true)
                }
            }
            HStack(spacing: 12 * layout.scale) {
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
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
