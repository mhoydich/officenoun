import SwiftUI

/// The office paper, opened out. What's been going on, newest first, under whoever was in that day.
/// There aren't any photographs. The website's have small print in them that isn't for in here, and nobody's reading those before they go up.
struct Newspaper: View {
    let wire: Wire?
    let roster: Roster
    let channels: [Channel]
    var now = Date.now
    /// Somewhere in here that a story's about.
    let go: (Errand) -> Void
    @Environment(\.dismiss) private var dismiss
    @Environment(\.dynamicTypeSize) private var type

    /// Everything from the one day.
    private struct Day: Identifiable {
        /// Counted the way the office counts them, and nought's the ones that don't say.
        let id: Int
        var stories: [Wire.Item]
    }
    private var days: [Day] {
        (wire?.items ?? []).reduce(into: []) { days, story in
            let day = story.published.map { max(1, OfficeCalendar.day(at: $0)) } ?? 0
            if days.last?.id == day { days[days.count - 1].stories.append(story) } else { days.append(Day(id: day, stories: [story])) }
        }
    }

    var body: some View {
        let days = days
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                masthead
                ForEach(Array(days.enumerated()), id: \.offset) { place, day in
                    if day.id > 0 { header(day).padding(.top, place == 0 ? 14 : 30) }
                    ForEach(Array(day.stories.enumerated()), id: \.element.id) { row, story in
                        if row > 0 { Rectangle().fill(Look.ink.opacity(0.2)).frame(height: 1) }
                        item(story, first: place == 0 && row == 0)
                    }
                }
                if days.isEmpty {
                    Text("it hasn’t come yet. there’s no signal, or the dog’s got it.").font(Look.medium(17)).foregroundStyle(Look.pencil).padding(.vertical, 40)
                }
            }
            .padding(.horizontal, 20)
            .padding(.top, 22)
            .padding(.bottom, 34)
        }
        .foregroundStyle(Look.ink)
        .background(Look.paper.ignoresSafeArea())
        .environment(\.colorScheme, .light)
    }

    private var masthead: some View {
        let today = OfficeCalendar.day(at: now), style = Date.FormatStyle(locale: Locale(identifier: "en_US"), timeZone: OfficeCalendar.calendar.timeZone)
        let line = type.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading, spacing: 0)) : AnyLayout(HStackLayout(spacing: 8))
        return VStack(alignment: .leading, spacing: 7) {
            HStack(alignment: .firstTextBaseline) {
                Text("the office paper").font(Look.bold(30, .title)).lineLimit(1).minimumScaleFactor(0.5).layoutPriority(1).accessibilityAddTraits(.isHeader)
                Spacer()
                Button("close") { dismiss() }.font(Look.medium(16)).foregroundStyle(Look.pencil).frame(minHeight: 44).fixedSize()
            }
            VStack(spacing: 2) { Rectangle().fill(Look.ink).frame(height: 2); Rectangle().fill(Look.ink).frame(height: 0.75) }
            line {
                Text("el segundo, " + now.formatted(style.weekday(.wide).month(.wide).day()).lowercased())
                if !type.isAccessibilitySize { Spacer(minLength: 0) }
                Text("no. \(today)").monospacedDigit()
            }
            .font(Look.medium(14, .footnote))
            .foregroundStyle(Look.pencil)
            Rectangle().fill(Look.ink).frame(height: 0.75)
        }
    }

    /// Whoever had clocked in, standing on the line.
    private func header(_ day: Day) -> some View {
        let noun = roster.noun(on: day.id), date = OfficeCalendar.date(for: day.id), side: CGFloat = 56
        return VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .bottom, spacing: 9) {
                if let face = roster.portrait(noun, side: 256) { Image(decorative: face, scale: 1).resizable().interpolation(.none).frame(width: side, height: side) }
                VStack(alignment: .leading, spacing: 0) {
                    Text(Self.day(date, now)).font(Look.bold(17, .headline))
                    Text("\(PassCopy.quiet(noun.headLabel)) was in.").font(Look.medium(14, .footnote)).foregroundStyle(Look.pencil)
                }
                .padding(.bottom, 7)
                Spacer(minLength: 0)
            }
            Rectangle().fill(Look.ink).frame(height: 1.5)
        }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isHeader)
    }

    private func item(_ story: Wire.Item, first: Bool) -> some View {
        // The headline's often the first thing it says as well.
        let words = story.text.components(separatedBy: "\n\n").filter { $0 != story.title }.joined(separator: "\n\n")
        let place = [story.externalURL, story.url].lazy.compactMap { $0 }.compactMap { Errand(page: $0, channels: channels) }.first
        return VStack(alignment: .leading, spacing: 8) {
            Text(story.title).font(Look.bold(first ? 28 : 20, first ? .title : .title3)).lineSpacing(first ? -3 : -1).fixedSize(horizontal: false, vertical: true)
            if !words.isEmpty { Text(words).font(Look.medium(17)).lineSpacing(3).fixedSize(horizontal: false, vertical: true) }
            if let place {
                Button { go(place) } label: { HStack(spacing: 5) { Text("see for yourself"); Image(systemName: "chevron.right").font(.system(size: 13, weight: .bold)) }.font(Look.bold(16)).foregroundStyle(Look.rust).frame(minHeight: 44).contentShape(Rectangle()) }
                    .buttonStyle(Pressed())
                    .accessibilityHint("Goes there")
            }
        }
        .padding(.top, first ? 14 : 13)
        .padding(.bottom, place == nil ? 15 : 5)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// The way you'd say it.
    static func day(_ date: Date, _ now: Date) -> String {
        let calendar = OfficeCalendar.calendar, days = calendar.dateComponents([.day], from: calendar.startOfDay(for: date), to: calendar.startOfDay(for: now)).day ?? 0
        if days == 0 { return "today" }
        if days == 1 { return "yesterday" }
        var style = Date.FormatStyle(locale: Locale(identifier: "en_US"), timeZone: calendar.timeZone)
        style = (2..<7).contains(days) ? style.weekday(.wide) : style.month(.wide).day()
        return date.formatted(style).lowercased()
    }
}
