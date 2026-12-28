import SwiftUI

struct LiveScreen: View {
    @ObservedObject var model: StationModel
    let layout: Layout
    private var portraitTablet: Bool {
        layout.wide && layout.size.height >= 820 && layout.size.height > layout.size.width
    }
    #if os(tvOS)
    @Namespace private var channels
    #endif

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: layout.gap) {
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
                }
            }
            .frame(width: layout.width)
            .padding(.top, layout.television ? 46 : (layout.wide ? 32 : 20))
            .padding(.bottom, 30)
            .frame(maxWidth: .infinity)
        }
        #if os(tvOS)
        .focusScope(channels)
        #endif
    }

    private func channelPanel(_ channel: Channel) -> some View {
        let current = model.guide.current(channel, at: model.now)
        let next = model.guide.next(channel, at: model.now)
        let saved = model.offline.contains(channel)
        let color: Color = channel == .office ? .gold : .surf
        let scale = layout.scale
        let radius: CGFloat = layout.television ? 28 : 17
        return VStack(alignment: .leading, spacing: 0) {
            Button { model.playing = channel } label: {
                StationArt(channel: channel, mascot: model.library.art(channel == .office ? "Office.png" : "Owl.png"))
                    .clipShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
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
                    Kicker(saved ? "Saved guide" : "Now", tint: color)
                    ProgressTrack(fraction: current.progress(at: model.now), tint: color)
                    Text(current.end, style: .time)
                        .font(layout.television ? .system(size: 23, weight: .medium, design: .monospaced) : .system(.footnote, design: .monospaced, weight: .medium))
                        .foregroundStyle(Color.silver)
                        .accessibilityLabel("Ends \(current.end.formatted(date: .omitted, time: .shortened))")
                } else {
                    Kicker(saved ? "No listing available" : (model.updating ? "Updating guide" : "Channel \(channel.number)"), tint: color)
                }
            }
            Text(current?.title ?? channel.description)
                .font(layout.television ? .system(size: 39, weight: .bold, design: .rounded) : .system(.title2, design: .rounded, weight: .bold))
                .fixedSize(horizontal: false, vertical: true)
                .lineLimit((layout.wide ? 2 : 1)...)
                .padding(.top, 5 * scale)
                .frame(maxWidth: .infinity, alignment: .leading)

            Button { model.schedule(for: channel) } label: {
                HStack(spacing: 7 * scale) {
                    if let next {
                        Text("Next").fontWeight(.bold).foregroundStyle(color)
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
        let index = (model.today - 1) % model.library.lessons.count
        let lesson = model.library.lessons[index]
        return columns {
            Button {
                model.selectedDay = nil
                model.section = .roster
            } label: {
                teaser("Today’s Noun", title: "Day \(model.today) · \(noun.department)", fill: Color(rgb: 0xd7dae8)) {
                    PixelArt(image: model.library.roster.portrait(noun, side: portraitTablet ? 1024 : 256))
                }
            }
            .buttonStyle(PosterButton(radius: 10))
            Button {
                model.selectedLesson = index
                model.section = .school
            } label: {
                teaser("Picture lesson", title: lesson.title, fill: .well) {
                    LessonImage(library: model.library, lesson: lesson, maxPixels: portraitTablet ? 1100 : 460)
                }
            }
            .buttonStyle(PosterButton(radius: 10))
        }
    }

    private func teaser(_ label: String, title: String, fill: Color, @ViewBuilder art: () -> some View) -> some View {
        let flow = portraitTablet ? AnyLayout(VStackLayout(alignment: .leading, spacing: 16))
                                  : AnyLayout(HStackLayout(spacing: 15))
        return flow {
            if portraitTablet {
                art().frame(height: min(350, layout.size.height * 0.29, (layout.width - layout.gap) / 2))
                    .frame(maxWidth: .infinity)
                    .background(fill, in: RoundedRectangle(cornerRadius: 16))
            } else {
                art().background(fill).frame(width: 62, height: 68).clipShape(RoundedRectangle(cornerRadius: 7))
            }
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Kicker(label)
                    Text(title).font(.system(portraitTablet ? .title2 : .headline, design: .rounded, weight: .bold))
                        .multilineTextAlignment(.leading)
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
                    Capsule().fill(tint).frame(width: geo.size.width * min(1, max(0, fraction)))
                }
        }
        .frame(height: tv ? 6 : 4)
        .accessibilityHidden(true)
    }
}
