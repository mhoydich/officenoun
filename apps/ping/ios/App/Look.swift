import SwiftUI

/// The inks. Cream paper, black type, and pink, teal and cyan for the printing. The same values as the web page.
enum Ink {
    static let paper = Color(red: 0xf1 / 255.0, green: 0xe9 / 255.0, blue: 0xd8 / 255.0)
    static let card = Color(red: 0xfb / 255.0, green: 0xf6 / 255.0, blue: 0xea / 255.0)
    static let black = Color(red: 0x25 / 255.0, green: 0x24 / 255.0, blue: 0x2a / 255.0)
    static let pink = Color(red: 0xe8 / 255.0, green: 0x24 / 255.0, blue: 0x6f / 255.0)
    static let teal = Color(red: 0x1f / 255.0, green: 0x7a / 255.0, blue: 0x78 / 255.0)
    static let cyan = Color(red: 0x15 / 255.0, green: 0x96 / 255.0, blue: 0xd6 / 255.0)
    static let soft = Color(red: 0x5b / 255.0, green: 0x55 / 255.0, blue: 0x48 / 255.0)
    static let rule = Color(red: 0xcf / 255.0, green: 0xc5 / 255.0, blue: 0xae / 255.0)
}

/// The lettering is the system's own, wide for labels and plain for reading, so it grows with the size people have chosen.
enum Face {
    static let plate = Font.system(.caption, weight: .bold).width(.expanded)
    static let title = Font.system(.title, weight: .bold)
    static let body = Font.system(.body, weight: .medium)
    static let strong = Font.system(.body, weight: .bold)
    static let small = Font.system(.subheadline, weight: .medium)
    static let field = Font.system(.title3, weight: .bold)
    static let code = Font.system(.title3, design: .monospaced, weight: .bold)
}

/// A button with a black rule round it and square corners, like a box on a form.
struct BoxButton: ButtonStyle {
    var filled = false

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Face.strong)
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity, minHeight: filled ? 58 : 52)
            .padding(.horizontal, 12)
            .padding(.vertical, 6)
            .foregroundStyle(filled ? Ink.paper : Ink.black)
            .background(filled ? Ink.black : (configuration.isPressed ? Ink.rule : Color.clear))
            .overlay(Rectangle().strokeBorder(Ink.black, lineWidth: 2))
            .opacity(configuration.isPressed && filled ? 0.8 : 1)
            .contentShape(Rectangle())
    }
}

/// A plain underlined button for small things, like taking a ping off the list.
struct PlainButton: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Face.small)
            .underline()
            .foregroundStyle(configuration.isPressed ? Ink.teal : Ink.black)
            .frame(minHeight: 44)
            .contentShape(Rectangle())
    }
}

/// A label over a box to type in. It stops at `limit` characters, counted the way the rules count them.
struct Field: View {
    let label: String
    @Binding var text: String
    let limit: Int
    var prompt = ""
    var capitals = false

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            // The words over the box are for the eye. The box carries the same words for VoiceOver, so they're read once.
            Text(label).font(Face.strong).accessibilityHidden(true)
            TextField(label, text: $text, prompt: Text(prompt).foregroundColor(Ink.soft.opacity(0.6)))
                .labelsHidden()
                .accessibilityLabel(label)
                .font(Face.field)
                .textInputAutocapitalization(capitals ? .characters : .never)
                .autocorrectionDisabled(capitals)
                .submitLabel(.done)
                .padding(.horizontal, 14)
                .frame(minHeight: 52)
                .background(Ink.card)
                .overlay(Rectangle().strokeBorder(Ink.black, lineWidth: 2))
                .onChange(of: text) { _, typed in
                    let scalars = typed.unicodeScalars
                    guard scalars.count > limit else { return }
                    var kept = String.UnicodeScalarView()
                    kept.append(contentsOf: scalars.prefix(limit))
                    text = String(kept)
                }
        }
    }
}

/// One plate of the app: a black rule, a short cyan bar, a heading, and what's under it.
struct Plate<Content: View>: View {
    let title: String
    @ViewBuilder var content: Content

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                VStack(alignment: .leading, spacing: 0) {
                    Rectangle().fill(Ink.black).frame(height: 2)
                    Rectangle().fill(Ink.cyan).frame(width: 64, height: 8)
                }
                Text(title).font(Face.title).accessibilityAddTraits(.isHeader)
                content
            }
            .font(Face.body)
            .padding(.horizontal, 16)
            .padding(.top, 8)
            .padding(.bottom, 28)
            .frame(maxWidth: 560, alignment: .leading)
            .frame(maxWidth: .infinity)
        }
        .scrollDismissesKeyboard(.interactively)
    }
}

/// Lays things out left to right and starts a new line when the row is full, the way words do.
struct Flow: Layout {
    var gap: CGFloat = 8
    var line: CGFloat = 8

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        arrange(subviews, across: proposal.width ?? .infinity).size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let spots = arrange(subviews, across: bounds.width).spots
        for (view, spot) in zip(subviews, spots) {
            view.place(at: CGPoint(x: bounds.minX + spot.x, y: bounds.minY + spot.y), proposal: .unspecified)
        }
    }

    private func arrange(_ subviews: Subviews, across width: CGFloat) -> (size: CGSize, spots: [CGPoint]) {
        var spots: [CGPoint] = []
        var x: CGFloat = 0, y: CGFloat = 0, tall: CGFloat = 0, wide: CGFloat = 0
        for view in subviews {
            let size = view.sizeThatFits(.unspecified)
            if x > 0, x + size.width > width {
                x = 0
                y += tall + line
                tall = 0
            }
            spots.append(CGPoint(x: x, y: y))
            x += size.width + gap
            tall = max(tall, size.height)
            wide = max(wide, x - gap)
        }
        return (CGSize(width: wide, height: y + tall), spots)
    }
}

/// The lamp's tape: every mark it is sending. What's gone is black, the one sounding is pink, and the rest wait.
/// It's for the eye. The same word is under it as text, for VoiceOver.
struct Tape: View {
    let letters: [TapeLetter]
    let at: Int
    let running: Bool

    var body: some View {
        Flow(gap: 12, line: 12) {
            ForEach(letters) { letter in
                HStack(spacing: 6) {
                    ForEach(letter.marks) { mark in
                        Group {
                            if mark.long {
                                Rectangle().frame(width: 30, height: 10)
                            } else {
                                Circle().frame(width: 10, height: 10)
                            }
                        }
                        .foregroundStyle(running && mark.id == at ? Ink.pink : (mark.id <= at ? Ink.black : Ink.rule))
                    }
                }
                .padding(.leading, letter.newWord ? 14 : 0)
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Ink.card)
        .overlay(Rectangle().strokeBorder(Ink.black, lineWidth: 2))
        .accessibilityHidden(true)
    }
}

/// The tear line down a ticket.
struct Tear: Shape {
    func path(in rect: CGRect) -> Path {
        var path = Path()
        path.move(to: CGPoint(x: rect.midX, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.midX, y: rect.maxY))
        return path
    }
}

/// A ping asked for later, as a ticket: the time, large, a tear line, then the words and what can be done with it.
struct Ticket: View {
    let item: Later
    let calendar: () -> Void
    let off: () -> Void
    @ScaledMetric(relativeTo: .largeTitle) private var tall: CGFloat = 44

    /// "3:50" and "PM", or "15:50" and nothing, whichever way round the phone writes the time.
    private var time: (big: String, small: String) {
        let pieces = item.at.formatted(date: .omitted, time: .shortened).split(whereSeparator: { $0.isWhitespace }).map { String($0) }
        let big = pieces.first(where: { piece in piece.contains(where: { $0.isNumber }) }) ?? pieces.joined(separator: " ")
        return (big, pieces.filter { $0 != big }.joined(separator: " "))
    }

    private var spoken: String {
        item.say.isEmpty ? Desk.when(item.at) : "\(Desk.when(item.at)) · \(item.say)"
    }

    var body: some View {
        HStack(spacing: 0) {
            VStack(spacing: 2) {
                Text(time.big)
                    .font(.system(size: tall, weight: .bold).width(.compressed))
                    .monospacedDigit()
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                if !time.small.isEmpty {
                    Text(time.small.uppercased()).font(Face.plate).tracking(1.5)
                }
            }
            .frame(minWidth: 84)
            .padding(.horizontal, 12)
            .padding(.vertical, 10)
            .frame(maxHeight: .infinity)
            .overlay(alignment: .trailing) {
                Tear().stroke(Ink.black, style: StrokeStyle(lineWidth: 2, dash: [5, 4])).frame(width: 2)
            }
            .accessibilityHidden(true)

            VStack(alignment: .leading, spacing: 0) {
                if !Calendar.current.isDateInToday(item.at) {
                    Text("TOMORROW").font(Face.plate).tracking(1.5).foregroundStyle(Ink.soft).accessibilityHidden(true)
                }
                Text(item.say.isEmpty ? "a ping" : item.say)
                    .font(Face.strong)
                    .accessibilityLabel(spoken)
                ViewThatFits(in: .horizontal) {
                    HStack(spacing: 18) { buttons }
                    VStack(alignment: .leading, spacing: 0) { buttons }
                }
                .buttonStyle(PlainButton())
            }
            .padding(.horizontal, 12)
            .padding(.top, 8)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        // The ticket is as tall as its taller side, so the tear line runs the whole way down.
        .fixedSize(horizontal: false, vertical: true)
        .background(Ink.card)
        .overlay(Rectangle().strokeBorder(Ink.black, lineWidth: 2))
    }

    @ViewBuilder private var buttons: some View {
        Button("Put it in my calendar", action: calendar)
        Button("Take it off", action: off)
    }
}

