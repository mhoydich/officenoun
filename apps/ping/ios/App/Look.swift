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
