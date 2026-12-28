import SwiftUI

struct LiveScreen: View {
    @ObservedObject var model: StationModel
    let layout: Layout
    @AppStorage(StationPreferenceKey.dynamicSky) private var dynamicSky = true
    private var portraitTablet: Bool {
        layout.wide && layout.size.height >= 820 && layout.size.height > layout.size.width
    }
    #if os(tvOS)
    @Namespace private var channels
    #endif

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: layout.gap) {
                if !layout.television {
                    officeClockStrip
                }
                if !model.offline.isEmpty && model.offline.count == Channel.allCases.count {
                    offlineBanner
                }
                let columns = layout.wide ? AnyLayout(HStackLayout(alignment: .top, spacing: layout.gap))
                                         : AnyLayout(VStackLayout(spacing: layout.gap))
                columns {
                    ForEach(Channel.allCases) { channel in
                        channelPanel(channel)
                    }
                }
                if !layout.television {
                    Rule()
                    extraLinks(columns)
                    if hasShelfItems {
                        shelfSummaryStrip
                    }
                }
            }
            .frame(width: layout.width)
            .padding(.top, layout.television ? 42 : (layout.wide ? 22 : 14))
            .padding(.bottom, 30)
            .frame(maxWidth: .infinity)
        }
        .refreshable {
            await model.update()
        }
        #if os(tvOS)
        .focusScope(channels)
        #endif
    }

    private var hasShelfItems: Bool {
        !model.savedDays.days.isEmpty || model.completedLessons.count > 0 || model.savedReminders.count > 0
    }

    private var officeClockStrip: some View {
        HStack(spacing: 8) {
            Image(systemName: model.skyMood.symbol)
                .font(.caption.weight(.bold))
                .foregroundStyle(model.skyMood == .night ? Color.surf : Color.gold)
            Text("EL SEGUNDO  ·  \(OfficeCalendar.pacificTimeLabel(at: model.now).uppercased())  ·  \(model.skyMood.label.uppercased())")
                .font(.system(.caption2, design: .monospaced, weight: .bold))
                .tracking(1.0)
                .foregroundStyle(Color.silver)
                .lineLimit(1)
                .minimumScaleFactor(0.8)
            Spacer(minLength: 4)
            if model.updating {
                ProgressView().controlSize(.mini)
            }
        }
    }

    private var offlineBanner: some View {
        HStack(spacing: 12) {
            Image(systemName: "wifi.slash").foregroundStyle(Color.gold)
            VStack(alignment: .leading, spacing: 2) {
                Text(model.guide.channels.isEmpty ? "Guide offline" : "Showing saved guide")
                    .font(.system(.subheadline, design: .rounded, weight: .bold))
                Text("Live streams may still play.")
                    .font(.caption).foregroundStyle(Color.silver)
            }
            Spacer()
            Button("Retry") { Task { await model.update() } }
                .buttonStyle(ChipButton(active: true, tint: .gold))
                .disabled(model.updating)
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 10)
        .background(Color.surface, in: RoundedRectangle(cornerRadius: 12))
        .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(Color.gold.opacity(0.35), lineWidth: 1))
    }

    private func channelPanel(_ channel: Channel) -> some View {
        let current = model.guide.current(channel, at: model.now)
        let next = model.guide.next(channel, at: model.now)
        let saved = model.offline.contains(channel)
        let color: Color = channel == .office ? .gold : .surf
        let scale = layout.scale
        let radius: CGFloat = layout.television ? 28 : 17
        let mood: SkyMood = dynamicSky ? model.skyMood : .golden
        return VStack(alignment: .leading, spacing: 0) {
            Button { model.tune(channel) } label: {
                StationArt(
                    channel: channel,
                    mascot: model.library.art(channel == .office ? "Office.png" : "Owl.png"),
                    mood: channel == .office ? mood : .golden
                )
                .clipShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
                .overlay(
                    RoundedRectangle(cornerRadius: radius, style: .continuous)
                        .strokeBorder(Color.white.opacity(0.08), lineWidth: 1)
                )
                .shadow(color: .black.opacity(0.28), radius: 14, y: 7)
            }
            .buttonStyle(PosterButton(radius: radius))
            #if os(tvOS)
            .prefersDefaultFocus(channel == .office, in: channels)
            #endif
            .accessibilityLabel("Watch \(channel.name) live, channel \(channel.number)")
            .accessibilityHint("Plays the broadcast full screen")
            .accessibilityIdentifier("watch-" + channel.id)
            .padding(.bottom, 13 * scale)

            HStack(alignment: .center, spacing: 8 * scale) {
                if let current {
                    if saved {
                        Kicker("Saved", tint: color)
                    } else {
                        LiveBadge(label: "On air", color: color)
                    }
                    ProgressTrack(fraction: current.progress(at: model.now), tint: color)
                    Text(current.remainingLabel(at: model.now))
                        .font(layout.television ? .system(size: 22, weight: .semibold, design: .monospaced) : .system(.caption, design: .monospaced, weight: .semibold))
                        .foregroundStyle(Color.silver)
                        .monospacedDigit()
                        .fixedSize()
                } else {
                    Kicker(saved ? "No listing available" : (model.updating ? "Updating guide" : "Channel \(channel.number)"), tint: color)
                }
            }
            Text(current?.title ?? channel.description)
                .font(layout.television ? .system(size: 38, weight: .bold, design: .rounded) : .system(.title2, design: .rounded, weight: .bold))
                .fixedSize(horizontal: false, vertical: true)
                .lineLimit((layout.wide ? 2 : 1)...)
                .padding(.top, 6 * scale)
                .frame(maxWidth: .infinity, alignment: .leading)

            Button { model.schedule(for: channel) } label: {
                HStack(spacing: 7 * scale) {
                    if let next {
                        Text("Next").fontWeight(.bold).foregroundStyle(color)
                        if !layout.television {
                            Text(next.start, style: .time)
                                .font(.caption.monospacedDigit())
                                .foregroundStyle(Color.silver)
                        }
                        Text(next.title).foregroundStyle(Color.silver).lineLimit(1)
                    } else {
                        Text("Programme guide").foregroundStyle(color)
                    }
                    Spacer(minLength: 0)
                    Image(systemName: "chevron.right").fontWeight(.bold).foregroundStyle(color)
                }
                .font(layout.television ? .system(size: 29, design: .rounded) : .system(.subheadline, design: .rounded))
                .frame(maxWidth: .infinity, minHeight: layout.buttonHeight)
                .contentShape(Rectangle())
            }
            .buttonStyle(PosterButton(radius: 10))
            .accessibilityLabel("Open the guide for \(channel.name)" + (next.map { ". Next, " + $0.title } ?? ""))
        }
        .frame(maxWidth: .infinity, alignment: .topLeading)
    }

    private func extraLinks(_ columns: AnyLayout) -> some View {
        let noun = model.library.roster.noun(on: model.today)
        let savedToday = model.savedDays.days.contains(model.today)
        let countdown = OfficeCalendar.countdownToNextDay(at: model.now)
        let lessonClock = LessonClock(date: model.now, count: model.library.lessons.count)
        let lessonIndex = lessonClock.index
        let lesson = model.library.lessons[lessonIndex]
        return columns {
            VStack(alignment: .leading, spacing: 10) {
                Button {
                    model.rosterSavedOnly = false
                    model.selectedDay = nil
                    model.section = .roster
                } label: {
                    teaser(
                        "Today’s Noun  ·  Next in \(countdown)",
                        title: "Day \(model.today) · \(noun.department)",
                        subtitle: noun.traits,
                        fill: Color(rgb: 0xd7dae8)
                    ) {
                        PixelArt(image: model.library.roster.portrait(noun, side: portraitTablet ? 1024 : 256))
                    }
                }
                .buttonStyle(PosterButton(radius: 12))
                if !portraitTablet {
                    HStack {
                        Button {
                            model.toggleSavedNoun(model.today)
                        } label: {
                            Label(savedToday ? "Saved today" : "Save Day \(model.today)", systemImage: savedToday ? "bookmark.fill" : "bookmark")
                        }
                        .buttonStyle(ChipButton(active: savedToday, tint: .gold))
                        Spacer()
                    }
                }
            }
            VStack(alignment: .leading, spacing: 10) {
                Button {
                    model.selectedLesson = lessonIndex
                    model.section = .school
                } label: {
                    teaser(
                        "School  ·  \(lessonClock.phase.rawValue)",
                        title: lesson.title,
                        subtitle: "\(model.completedLessons.count) of \(model.library.lessons.count) completed",
                        fill: .well
                    ) {
                        LessonImage(library: model.library, lesson: lesson, maxPixels: portraitTablet ? 1100 : 460)
                    }
                }
                .buttonStyle(PosterButton(radius: 12))
                if !portraitTablet {
                    HStack(spacing: 10) {
                        ProgressTrack(fraction: lessonClock.lessonProgress, tint: .surf)
                        Text("\(lessonClock.remaining)s")
                            .font(.system(.caption2, design: .monospaced, weight: .semibold))
                            .foregroundStyle(Color.silver)
                            .monospacedDigit()
                            .fixedSize()
                    }
                    .frame(minHeight: 31)
                }
            }
        }
    }

    private var shelfSummaryStrip: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 10) {
                if !model.savedDays.days.isEmpty {
                    Button {
                        model.rosterSavedOnly = true
                        model.section = .roster
                    } label: {
                        Label("\(model.savedDays.days.count) saved Noun\(model.savedDays.days.count == 1 ? "" : "s")", systemImage: "bookmark.fill")
                    }
                    .buttonStyle(ChipButton(active: false, tint: .gold))
                }
                if model.savedReminders.count > 0 {
                    Button {
                        model.guideFilterReminders = true
                        model.section = .guide
                    } label: {
                        Label("\(model.savedReminders.count) reminder\(model.savedReminders.count == 1 ? "" : "s")", systemImage: "bell.fill")
                    }
                    .buttonStyle(ChipButton(active: false, tint: .coral))
                }
                if model.completedLessons.count > 0 {
                    Button {
                        model.section = .school
                    } label: {
                        Label("\(model.completedLessons.count)/\(model.library.lessons.count) lessons", systemImage: "checkmark.circle.fill")
                    }
                    .buttonStyle(ChipButton(active: false, tint: .surf))
                }
            }
        }
    }

    private func teaser(_ label: String, title: String, subtitle: String, fill: Color, @ViewBuilder art: () -> some View) -> some View {
        let flow = portraitTablet ? AnyLayout(VStackLayout(alignment: .leading, spacing: 16))
                                  : AnyLayout(HStackLayout(spacing: 15))
        return flow {
            if portraitTablet {
                art().frame(height: min(320, layout.size.height * 0.27, (layout.width - layout.gap) / 2))
                    .frame(maxWidth: .infinity)
                    .background(fill, in: RoundedRectangle(cornerRadius: 16))
            } else {
                art().background(fill).frame(width: 68, height: 74).clipShape(RoundedRectangle(cornerRadius: 9))
            }
            HStack(alignment: .center) {
                VStack(alignment: .leading, spacing: 4) {
                    Kicker(label, tint: .gold)
                    Text(title).font(.system(portraitTablet ? .title2 : .headline, design: .rounded, weight: .bold))
                        .multilineTextAlignment(.leading)
                        .lineLimit(2)
                    Text(subtitle)
                        .font(.caption)
                        .foregroundStyle(Color.silver)
                        .lineLimit(1)
                }
                Spacer(minLength: 2)
                Image(systemName: "arrow.up.right").foregroundStyle(Color.silver)
            }
        }
        .foregroundStyle(Color.paper)
        .frame(maxWidth: .infinity, alignment: .leading)
        .contentShape(Rectangle())
    }
}

struct ProgressTrack: View {
    let fraction: Double
    let tint: Color
    @Environment(\.stationTV) private var tv
    var body: some View {
        GeometryReader { geo in
            Capsule().fill(Color.rule)
                .overlay(alignment: .leading) {
                    Capsule().fill(tint).frame(width: max(0, geo.size.width * min(1, max(0, fraction))))
                }
        }
        .frame(height: tv ? 6 : 4)
        .accessibilityHidden(true)
    }
}
