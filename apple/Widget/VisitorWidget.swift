import SwiftUI
import WidgetKit

#if !STATION_RENDER
@main
#endif
struct OfficeNounWidgets: WidgetBundle {
    var body: some Widget { VisitorWidget() }
}

struct VisitorWidget: Widget {
    static let kind = "xyz.officenoun.visitor"
    init() { WidgetRoster.registerFonts() }

    private var families: [WidgetFamily] {
        #if os(iOS)
        [.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline]
        #else
        [.systemSmall, .systemMedium]
        #endif
    }

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: Self.kind, provider: VisitorProvider()) { entry in
            VisitorWidgetView(entry: entry, roster: WidgetRoster.shared)
        }
        .configurationDisplayName("visitor’s pass")
        .description("who you are today, until midnight in el segundo.")
        .supportedFamilies(families)
        .contentMarginsDisabled()
    }
}

enum WidgetRoster {
    static let shared: Roster? = {
        let url = Bundle.main.url(forResource: "Roster", withExtension: "json")
            ?? Bundle.main.url(forResource: "Roster", withExtension: "json", subdirectory: "Station")
        guard let url, let data = try? Data(contentsOf: url),
              let roster = try? JSONDecoder().decode(Roster.self, from: data),
              (try? roster.validate()) != nil else { return nil }
        return roster
    }()

    static func registerFonts() {
        if let folder = Bundle.main.resourceURL { Look.bringFonts(from: folder) }
    }
}

struct VisitorEntry: TimelineEntry {
    let date: Date
    let day: Int
    let nextMidnight: Date
    let noun: Noun?
}

struct VisitorProvider: TimelineProvider {
    private static func make(at date: Date, day: Int) -> VisitorEntry {
        VisitorEntry(date: date, day: day, nextMidnight: OfficeCalendar.date(for: day + 1), noun: WidgetRoster.shared?.noun(on: day))
    }

    func placeholder(in context: Context) -> VisitorEntry { Self.make(at: OfficeCalendar.date(for: 1), day: 1) }

    func getSnapshot(in context: Context, completion: @escaping (VisitorEntry) -> Void) {
        let now = Date(); completion(Self.make(at: now, day: OfficeCalendar.day(at: now)))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<VisitorEntry>) -> Void) {
        let now = Date(), today = OfficeCalendar.day(at: now)
        let entries = [Self.make(at: now, day: today)] + (1...7).map { Self.make(at: OfficeCalendar.date(for: today + $0), day: today + $0) }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

struct VisitorWidgetView: View {
    let entry: VisitorEntry
    let roster: Roster?
    @Environment(\.widgetFamily) private var family
    @Environment(\.widgetRenderingMode) private var renderingMode
    @Environment(\.showsWidgetContainerBackground) private var showsBackground

    var body: some View {
        VisitorWidgetCanvas(entry: entry, roster: roster, kind: VisitorWidgetKind(family), renderingMode: renderingMode, showsBackground: showsBackground)
            .widgetURL(URL(string: "officenoun://you"))
            .containerBackground(for: .widget) { renderingMode == .fullColor ? Look.paper : Color.clear }
    }
}

enum VisitorWidgetKind: Sendable {
    case small, medium, circular, rectangular, inline
    init(_ family: WidgetFamily) {
        switch family {
        case .systemSmall: self = .small
        case .systemMedium: self = .medium
        #if os(iOS)
        case .accessoryCircular: self = .circular
        case .accessoryRectangular: self = .rectangular
        case .accessoryInline: self = .inline
        #endif
        default: self = .small
        }
    }
}

struct VisitorWidgetCanvas: View {
    let entry: VisitorEntry
    let roster: Roster?
    let kind: VisitorWidgetKind
    let renderingMode: WidgetRenderingMode
    let showsBackground: Bool

    private var noun: Noun? { entry.noun ?? roster?.noun(on: entry.day) }
    private var isFullColor: Bool { renderingMode == .fullColor }
    private var isPaper: Bool { isFullColor && showsBackground }
    private var isStandBy: Bool { isFullColor && !showsBackground }
    private var ink: Color { isPaper ? Look.ink : (isStandBy ? Look.cream : .primary) }
    private var accent: Color { isPaper ? Look.rust : (isStandBy ? Look.gilt : .primary) }
    private var muted: Color { isPaper ? Look.pencil : (isStandBy ? Look.cream.opacity(0.75) : .secondary) }
    private var rule: Color { isPaper ? Look.ink.opacity(0.28) : (isStandBy ? Look.cream.opacity(0.28) : .primary.opacity(0.26)) }
    private var countdownRange: ClosedRange<Date> { entry.date...max(entry.date, entry.nextMidnight) }

    var body: some View {
        Group {
            switch kind {
            case .small: small
            case .medium: medium
            case .circular: circular
            case .rectangular: rectangular
            case .inline: inline
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(noun.map { "office noun, day \(entry.day), \(Self.quiet($0.headLabel)), \(Self.quiet($0.department)) department" } ?? "office noun, day \(entry.day)")
    }

    private var small: some View {
        VStack(spacing: 0) {
            HStack(alignment: .firstTextBaseline, spacing: 6) {
                Text("no. \(entry.day)").font(Look.bold(isStandBy ? 19 : 17, .headline)).monospacedDigit().foregroundStyle(accent).widgetAccentable()
                Spacer(minLength: 4)
                if let noun { Text(Self.quiet(noun.department)).font(Look.medium(isStandBy ? 13 : 12, .caption)).foregroundStyle(muted).lineLimit(1).minimumScaleFactor(0.75) }
            }.padding(.horizontal, isStandBy ? 10 : 14).padding(.top, isStandBy ? 8 : 10).padding(.bottom, 6)
            Rectangle().fill(isPaper ? Look.ink.opacity(0.55) : rule).frame(height: 1).padding(.horizontal, isPaper ? 0 : 10)
            ZStack(alignment: .bottom) {
                if isPaper { Rectangle().fill(Look.pencil.opacity(0.09)) }
                portrait(side: 384).frame(width: 128, height: 128)
            }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom)
        }.frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private var medium: some View {
        HStack(spacing: 14) {
            ZStack(alignment: .bottom) {
                if isPaper { Rectangle().fill(Look.pencil.opacity(0.09)) }
                portrait(side: 384).frame(width: 128, height: 128)
                Rectangle().strokeBorder(isPaper ? Look.ink : rule, lineWidth: 1)
            }.frame(width: 128, height: 128)
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text("no. \(entry.day)").font(Look.bold(15, .subheadline)).monospacedDigit().foregroundStyle(accent).widgetAccentable()
                    Spacer(minLength: 4)
                    if let noun { Text(Self.quiet(noun.department)).font(Look.medium(13, .caption)).foregroundStyle(muted).lineLimit(1) }
                }
                Rectangle().fill(rule).frame(height: 1).padding(.vertical, 7)
                if let noun {
                    Text(Self.quiet(noun.headLabel)).font(Look.bold(20, .headline)).foregroundStyle(ink)
                        .lineSpacing(-2).lineLimit(2).minimumScaleFactor(0.8).fixedSize(horizontal: false, vertical: true)
                }
                Spacer(minLength: 6)
                Rectangle().fill(rule).frame(height: 1).padding(.bottom, 6)
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text("midnight").font(Look.medium(12, .caption)).foregroundStyle(muted)
                    Spacer(minLength: 4)
                    Text(timerInterval: countdownRange, countsDown: true).font(Look.bold(13, .caption)).monospacedDigit()
                        .foregroundStyle(accent).widgetAccentable().multilineTextAlignment(.trailing)
                }
            }.frame(maxWidth: .infinity, maxHeight: 128, alignment: .leading)
        }.padding(.horizontal, 16).padding(.vertical, 14).frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private var circular: some View {
        ZStack {
            #if os(iOS)
            AccessoryWidgetBackground()
            #else
            Circle().fill(.primary.opacity(0.14))
            #endif
            portrait(side: 192, monochrome: true).aspectRatio(1, contentMode: .fit).padding(7).offset(y: 2)
        }.clipShape(Circle())
    }

    private var rectangular: some View {
        HStack(alignment: .center, spacing: 7) {
            portrait(side: 192, monochrome: true).frame(width: 64, height: 64)
            VStack(alignment: .leading, spacing: 1) {
                HStack(spacing: 4) {
                    Text("no. \(entry.day)").monospacedDigit().widgetAccentable()
                    if let noun { Text("· \(Self.quiet(noun.department))").foregroundStyle(.secondary) }
                }.font(Look.bold(12, .caption)).lineLimit(1).minimumScaleFactor(0.8)
                if let noun {
                    Text(Self.quiet(noun.headLabel)).font(Look.bold(13, .footnote)).lineSpacing(-2)
                        .lineLimit(2).minimumScaleFactor(0.85).fixedSize(horizontal: false, vertical: true)
                }
                Text("\(Text(timerInterval: countdownRange, countsDown: true)) left")
                    .font(Look.medium(11, .caption2)).monospacedDigit().foregroundStyle(.secondary).lineLimit(1)
            }.frame(maxWidth: .infinity, alignment: .leading)
        }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    private var inline: some View {
        ViewThatFits(in: .horizontal) {
            if let noun { Text("no. \(entry.day) · \(Self.quiet(noun.headLabel))"); Text("no. \(entry.day) · \(Self.quiet(noun.department))") }
            Text("no. \(entry.day)")
        }
    }

    @ViewBuilder
    private func portrait(side: Int, monochrome: Bool = false) -> some View {
        let clamped = min(512, side)
        if let roster, let noun {
            if monochrome || !isFullColor, let image = roster.glyphPortrait(noun, side: clamped) {
                Image(decorative: image, scale: 1).renderingMode(.template).resizable().interpolation(.none)
                    .foregroundStyle(.primary).widgetAccentable()
            } else if let image = roster.portrait(noun, side: clamped) {
                Image(decorative: image, scale: 1).resizable().interpolation(.none)
            }
        }
    }

    private static func quiet(_ text: String) -> String {
        guard text.count > 1 else { return text.lowercased() }
        return text[text.index(after: text.startIndex)].isUppercase ? text : text.prefix(1).lowercased() + text.dropFirst()
    }
}

private extension Roster {
    /// Continuous luminance-to-alpha template with carved dark pupils so eyes, frames and bodies stay distinct in accented/vibrant modes.
    @MainActor func glyphPortrait(_ noun: Noun, side: Int) -> CGImage? {
        let scale = side / 32
        guard scale >= 1, side.isMultiple(of: 32),
              let context = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: 0,
                                      space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
        else { return nil }
        for (index, pixel) in noun.pixels.enumerated() where pixel != 0 {
            let color = palette[Int(pixel)]
            let lum = 0.2126 * CGFloat((color >> 16) & 255) / 255 + 0.7152 * CGFloat((color >> 8) & 255) / 255 + 0.0722 * CGFloat(color & 255) / 255
            context.setFillColor(red: 1, green: 1, blue: 1, alpha: lum < 0.04 ? 0.08 : (0.20 + 0.80 * lum))
            context.fill(CGRect(x: index % 32 * scale, y: (31 - index / 32) * scale, width: scale, height: scale))
        }
        return context.makeImage()
    }
}
