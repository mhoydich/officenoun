import ImageIO
import SwiftUI
import UniformTypeIdentifiers

/// The paper visitor's pass clipped to your jacket when you come in.
struct Pass: View {
    let roster: Roster
    let now: Date
    @State private var day: Int
    @State private var scrolledDay: Int?
    @Environment(\.dynamicTypeSize) private var typeSize

    init(roster: Roster, now: Date = .now, day: Int? = nil) {
        self.roster = roster
        self.now = now
        let start = min(OfficeCalendar.day(at: now), max(1, day ?? OfficeCalendar.day(at: now)))
        _day = State(initialValue: start)
        _scrolledDay = State(initialValue: start)
    }

    private var today: Int { OfficeCalendar.day(at: now) }

    var body: some View {
        GeometryReader { space in
            let inset: CGFloat = space.size.width < 350 ? 18 : 24
            let compact = space.size.height < 640
            let cap = typeSize.isAccessibilitySize ? min(192, space.size.width - inset * 2)
                : compact ? min(160, space.size.width - inset * 2) : min(space.size.width - inset * 2, space.size.height * 0.37)
            let portrait = max(128, min(320, floor(cap / 32) * 32))
            VStack(spacing: 0) {
                masthead(inset: inset, compact: compact)
                ScrollView(.horizontal) {
                    LazyHStack(spacing: 0) {
                        ForEach(1...today, id: \.self) { number in
                            PassPage(roster: roster, day: number, today: today, now: now, inset: inset, width: space.size.width, portraitSide: portrait, compact: compact, inlineFooter: typeSize.isAccessibilitySize) { delta in
                                let target = min(today, max(1, day + delta))
                                if target != day { day = target }
                            }
                            .id(number).containerRelativeFrame(.horizontal)
                        }
                    }.scrollTargetLayout()
                }
                .scrollIndicators(.hidden)
                .scrollTargetBehavior(.viewAligned(limitBehavior: .always))
                .scrollPosition(id: $scrolledDay)
                .defaultScrollAnchor(day == today ? .trailing : .leading)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                if !typeSize.isAccessibilitySize {
                    PassFooter(roster: roster, day: day, today: today, now: now, compact: compact)
                        .padding(.horizontal, inset).padding(.bottom, compact ? 12 : 16)
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity).background(Look.paper.ignoresSafeArea())
        }
        .background(Look.paper.ignoresSafeArea())
        .onChange(of: scrolledDay) { _, next in if let next, next != day { day = min(today, max(1, next)) } }
        .onChange(of: day) { _, next in if scrolledDay != next { scrolledDay = next } }
    }

    private func masthead(inset: CGFloat, compact: Bool) -> some View {
        VStack(spacing: compact ? 8 : 10) {
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Text("visitor’s pass").font(Look.medium(13, .caption)).foregroundStyle(Look.pencil).tracking(0.6)
                Spacer(minLength: 8)
                if day < today {
                    Button { withAnimation(.snappy(duration: 0.28)) { day = today } } label: {
                        HStack(spacing: 4) { Text("today"); Image(systemName: "arrow.right") }
                            .font(Look.bold(14, .subheadline)).foregroundStyle(Look.rust)
                    }.buttonStyle(.plain).accessibilityLabel("back to today, day \(today)")
                } else if !typeSize.isAccessibilitySize {
                    Text("office noun · el segundo").font(Look.medium(13, .caption)).foregroundStyle(Look.pencil)
                }
            }
            Rectangle().fill(Look.ink).frame(height: 1)
        }.padding(.horizontal, inset).padding(.top, compact ? 12 : 16)
    }
}

private struct PassPage: View {
    let roster: Roster
    let day, today: Int
    let now: Date
    let inset, width, portraitSide: CGFloat
    let compact, inlineFooter: Bool
    let onAdjust: (Int) -> Void
    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        let noun = roster.noun(on: day), isToday = day == today
        ScrollView(.vertical) {
            VStack(alignment: .leading, spacing: 0) {
                VStack(alignment: .leading, spacing: 0) {
                    PassFrame(image: roster.portrait(noun, side: 512), side: portraitSide).padding(.top, compact ? 12 : 20)
                    VStack(alignment: .leading, spacing: compact ? 2 : 4) {
                        pair(
                            Text("no. \(day)").font(Look.bold(15, .subheadline)).monospacedDigit().foregroundStyle(isToday ? Look.rust : Look.pencil),
                            Text(PassCopy.quiet(OfficeCalendar.caption(for: day))).font(Look.medium(14, .subheadline)).foregroundStyle(Look.pencil)
                        )
                        Text(PassCopy.quiet(noun.headLabel)).font(Look.bold(width < 350 ? 24 : 28, .title))
                            .foregroundStyle(Look.ink).fixedSize(horizontal: false, vertical: true)
                        if let traits = PassCopy.details(for: noun) {
                            Text(traits).font(Look.medium(15, .subheadline)).foregroundStyle(Look.pencil).fixedSize(horizontal: false, vertical: true)
                        }
                    }.padding(.top, compact ? 12 : 18)
                    Rectangle().fill(Look.ink.opacity(0.22)).frame(height: 1).padding(.vertical, compact ? 10 : 14)
                    row("department", PassCopy.quiet(noun.department), color: Look.ink, bold: true)
                    Rectangle().fill(Look.ink.opacity(0.14)).frame(height: 1).padding(.vertical, compact ? 8 : 11)
                    row(isToday ? "good until midnight in el segundo" : "expired at midnight in el segundo",
                        isToday ? "\(OfficeCalendar.countdownToNextDay(at: now)) left" : "past pass",
                        color: isToday ? Look.rust : Look.pencil, bold: isToday)
                }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(PassCopy.spoken(noun: noun, day: day, today: today, now: now))
                .accessibilityValue("day \(day) of \(today)")
                .accessibilityHint("swipe up or down to change day")
                .accessibilityAdjustableAction { direction in
                    if direction == .increment { onAdjust(1) } else if direction == .decrement { onAdjust(-1) }
                }
                if inlineFooter {
                    PassFooter(roster: roster, day: day, today: today, now: now, compact: compact).padding(.top, 18)
                }
            }.padding(.horizontal, inset).padding(.bottom, compact ? 12 : 18).frame(maxWidth: .infinity, alignment: .leading)
        }.scrollIndicators(.hidden).scrollBounceBehavior(.basedOnSize)
    }

    @ViewBuilder
    private func pair<A: View, B: View>(_ left: A, _ right: B) -> some View {
        if typeSize.isAccessibilitySize {
            VStack(alignment: .leading, spacing: 2) { left; right }.frame(maxWidth: .infinity, alignment: .leading)
        } else {
            HStack(alignment: .firstTextBaseline, spacing: 10) { left; Spacer(minLength: 8); right.multilineTextAlignment(.trailing) }
        }
    }

    private func row(_ label: String, _ value: String, color: Color, bold: Bool) -> some View {
        pair(
            Text(label).font(Look.medium(14, .footnote)).foregroundStyle(Look.pencil).fixedSize(horizontal: false, vertical: true),
            Text(value).font(bold ? Look.bold(15, .footnote) : Look.medium(14, .footnote)).monospacedDigit()
                .foregroundStyle(color).fixedSize(horizontal: false, vertical: true)
        )
    }
}

private struct PassFrame: View {
    let image: CGImage?
    let side: CGFloat

    var body: some View {
        ZStack(alignment: .bottom) {
            Rectangle().fill(Look.pencil.opacity(0.09))
            if let image { Image(decorative: image, scale: 1).resizable().interpolation(.none).frame(width: side, height: side) }
            Rectangle().strokeBorder(Look.ink, lineWidth: 1)
        }.frame(maxWidth: .infinity).frame(height: side)
    }
}

private struct PassFooter: View {
    let roster: Roster
    let day, today: Int
    let now: Date
    let compact: Bool
    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        let picture = PassPicture(roster: roster, day: day, now: now)
        let preview = roster.portrait(roster.noun(on: day), side: 256).map { Image(decorative: $0, scale: 1) }
        let label = HStack(spacing: 6) { Image(systemName: "square.and.arrow.up"); Text("share pass") }
            .font(Look.bold(15, .subheadline)).foregroundStyle(Look.ink).frame(minHeight: compact ? 34 : 40)
        let share = Group {
            if let preview { ShareLink(item: picture, preview: SharePreview("office noun · no. \(day)", image: preview)) { label } }
            else { ShareLink(item: picture, preview: SharePreview("office noun · no. \(day)")) { label } }
        }.buttonStyle(.plain)
        let others = Text(day == today ? (today > 1 ? "swipe for yesterday’s" : "") : day == today - 1 ? "yesterday" : "\(today - day) days ago").font(Look.medium(14, .footnote)).monospacedDigit().foregroundStyle(Look.pencil)
        VStack(alignment: .leading, spacing: compact ? 6 : 8) {
            Rectangle().fill(Look.ink).frame(height: 1)
            if typeSize.isAccessibilitySize { VStack(alignment: .leading, spacing: 6) { share; others } }
            else { HStack(alignment: .center, spacing: 12) { share; Spacer(minLength: 8); others } }
            Text("touch and hold the home screen to add the office noun widget.")
                .font(Look.medium(12, .caption)).foregroundStyle(Look.pencil).fixedSize(horizontal: false, vertical: true)
        }
    }
}

enum PassCopy {
    /// Lowercase prose without breaking acronyms like IT, RGB, or ID.
    static func quiet(_ text: String) -> String {
        guard text.count > 1 else { return text.lowercased() }
        return text[text.index(after: text.startIndex)].isUppercase ? text : text.prefix(1).lowercased() + text.dropFirst()
    }

    static func details(for noun: Noun) -> String? {
        let parts = [noun.glassesLabel, noun.accessoryLabel].compactMap { $0 }
            .filter { !$0.isEmpty && $0.lowercased() != "no accessory" }.map { quiet($0).replacingOccurrences(of: "noggles", with: "glasses") }
        return parts.isEmpty ? nil : parts.joined(separator: " · ")
    }

    static func spoken(noun: Noun, day: Int, today: Int, now: Date) -> String {
        let extras = details(for: noun).map { ". \($0)" } ?? ""
        let status = day == today ? "good until midnight in el segundo, \(OfficeCalendar.countdownToNextDay(at: now)) left." : "expired at midnight in el segundo."
        return "visitor's pass, day \(day), \(quiet(OfficeCalendar.caption(for: day))). \(quiet(noun.headLabel)), \(quiet(noun.department)) department\(extras). \(status)"
    }
}

/// Renders the pass as a 1200x1500 PNG on demand for the system share sheet.
struct PassPicture: Transferable, Sendable {
    let roster: Roster
    let day: Int
    let now: Date

    static var transferRepresentation: some TransferRepresentation {
        DataRepresentation(exportedContentType: .png) { item in try await MainActor.run { try item.pngData() } }
    }

    @MainActor func pngData() throws -> Data {
        let renderer = ImageRenderer(content: PassPrint(roster: roster, day: day, now: now))
        renderer.scale = 3
        guard let image = renderer.cgImage else { throw CocoaError(.fileWriteUnknown) }
        let data = NSMutableData()
        guard let dest = CGImageDestinationCreateWithData(data, UTType.png.identifier as CFString, 1, nil) else { throw CocoaError(.fileWriteUnknown) }
        CGImageDestinationAddImage(dest, image, nil)
        guard CGImageDestinationFinalize(dest) else { throw CocoaError(.fileWriteUnknown) }
        return data as Data
    }
}

/// 400x500 pt at 3x = 1200x1500 px print layout for sharing.
struct PassPrint: View {
    let roster: Roster
    let day: Int
    let now: Date

    var body: some View {
        let noun = roster.noun(on: day), isToday = day == OfficeCalendar.day(at: now)
        VStack(alignment: .leading, spacing: 0) {
            HStack { Text("visitor’s pass").tracking(0.6); Spacer(); Text("office noun · el segundo") }
                .font(Look.medium(11, .caption)).foregroundStyle(Look.pencil)
            Rectangle().fill(Look.ink).frame(height: 1).padding(.top, 8)
            PassFrame(image: roster.portrait(noun, side: 512), side: 256).padding(.top, 18)
            HStack(alignment: .firstTextBaseline) {
                Text("no. \(day)").font(Look.bold(14, .subheadline)).monospacedDigit().foregroundStyle(isToday ? Look.rust : Look.pencil)
                Spacer()
                Text(PassCopy.quiet(OfficeCalendar.caption(for: day))).font(Look.medium(13, .subheadline)).foregroundStyle(Look.pencil)
            }.padding(.top, 16)
            Text(PassCopy.quiet(noun.headLabel)).font(Look.bold(24, .title2)).foregroundStyle(Look.ink).padding(.top, 2)
            if let traits = PassCopy.details(for: noun) { Text(traits).font(Look.medium(13, .footnote)).foregroundStyle(Look.pencil).padding(.top, 3) }
            Spacer(minLength: 10)
            Rectangle().fill(Look.ink.opacity(0.22)).frame(height: 1)
            HStack(alignment: .firstTextBaseline) {
                Text("dept. \(PassCopy.quiet(noun.department))").font(Look.bold(13, .footnote)).foregroundStyle(Look.ink)
                Spacer()
                Text(isToday ? "good until midnight in el segundo" : "el segundo · public domain").font(Look.medium(12, .caption)).foregroundStyle(Look.pencil)
            }.padding(.top, 10)
        }
        .padding(28).frame(width: 400, height: 500).background(Look.paper)
        .environment(\.dynamicTypeSize, .large).environment(\.colorScheme, .light)
    }
}
