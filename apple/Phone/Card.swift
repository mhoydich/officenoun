import SwiftUI

/// The label on the wall, now you're near enough to read all of it.
/// Nothing on it is ever shortened. When it's longer than the space under the picture, the rest waits below the edge until you pull it up.
struct Card: View {
    let picture: Picture
    let note: String?
    let hung: Hung
    /// How far it's been pulled up, from 0 to 1.
    let lift: Double
    @Binding var whole: CGFloat
    let onLift: () -> Void
    let onBack: () -> Void
    @State private var page: CGFloat = 0
    @State private var foot: CGFloat = 0
    @State private var line: CGFloat = 0
    @ScaledMetric(relativeTo: .title2) private var heading: CGFloat = 1
    @ScaledMetric(relativeTo: .body) private var type: CGFloat = 1

    /// Where it hangs, and how much of it there's room to see.
    struct Hung: Equatable {
        /// Under the picture, as low as it goes, and as high as it comes.
        let top: CGFloat, floor: CGFloat, roof: CGFloat
        /// A card that's only just too long hangs a bit higher. There are 16 points between it and the frame.
        static let give: CGFloat = 12
        func isLong(_ whole: CGFloat) -> Bool { whole > floor - top + Self.give }
        /// Longer than the phone. This one you have to read a bit at a time.
        func isEndless(_ whole: CGFloat) -> Bool { whole > floor - roof + 1 }
        func travel(_ whole: CGFloat) -> CGFloat { isLong(whole) ? top - max(roof, floor - whole) : 0 }
        func y(_ whole: CGFloat, _ lift: Double) -> CGFloat { top - (isLong(whole) ? travel(whole) * lift : max(0, whole - (floor - top))) }
        func height(_ whole: CGFloat, _ lift: Double) -> CGFloat { max(0, min(whole, floor - y(whole, lift))) }
    }

    private static let head: CGFloat = 13, gap: CGFloat = 11, hem: CGFloat = 5
    private static let bold = UIFont(name: "Jost-Bold", size: 100) ?? .boldSystemFont(ofSize: 100)
    private static let medium = UIFont(name: "Jost-Medium", size: 100) ?? .systemFont(ofSize: 100)

    /// A word that's too long for the card gets broken in two, and nobody's name deserves that. So the lettering comes down until the longest one fits.
    /// A line may end after a hyphen, so that's two words.
    private func fit(_ size: CGFloat, _ grown: CGFloat, _ words: String, _ font: UIFont) -> CGFloat {
        let widest = words.replacingOccurrences(of: "-", with: "- ").split(separator: " ").map { NSString(string: String($0)).size(withAttributes: [.font: font]).width }.max() ?? 0
        let wide = widest / 100 * size * grown
        return line > 0 && wide > line ? size * line / wide * 0.98 : size
    }

    var body: some View {
        let long = hung.isLong(whole), endless = hung.isEndless(whole)
        let room = max(0, hung.height(whole, lift) - Self.head - Self.gap - foot - Self.hem)
        VStack(alignment: .leading, spacing: Self.gap) {
            Group {
                if endless { ScrollView { writing }.scrollDisabled(lift < 1).scrollIndicators(lift < 1 ? .hidden : .automatic) } else { writing }
            }
            .frame(height: min(page, room), alignment: .top)
            .clipped()
            .mask { VStack(spacing: 0) { Rectangle(); LinearGradient(colors: [.black, .black.opacity(long ? endless ? 0 : lift : 1)], startPoint: .top, endPoint: .bottom).frame(height: 24) } }
            feet.onGeometryChange(for: CGFloat.self) { $0.size.height } action: { foot = $0 }
        }
        .padding(.horizontal, 18)
        .padding(.top, Self.head)
        .padding(.bottom, Self.hem)
        .background { Rectangle().fill(Look.paper).shadow(color: .black.opacity(0.45), radius: 10, x: 1, y: 6) }
        .overlay(alignment: .top) { if long { handle } }
        .contentShape(Rectangle())
        .onTapGesture { if long { onLift() } } // it's not the wall
        .onChange(of: page + foot, initial: true) { if page > 0, foot > 0 { whole = Self.head + page + Self.gap + foot + Self.hem } }
    }

    private var handle: some View {
        Button(action: onLift) {
            Capsule().fill(Look.ink.opacity(0.2)).frame(width: 34, height: 4).frame(maxWidth: .infinity, minHeight: 26, alignment: .top).padding(.top, 5).contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
        .accessibilityLabel(lift > 0.5 ? "Put the card down" : "Read all of the card")
    }

    private var writing: some View {
        VStack(alignment: .leading, spacing: Self.gap) {
            VStack(alignment: .leading, spacing: 0) {
                Text(picture.name).font(Look.bold(fit(picture.name.count > 30 ? 22 : picture.name.count > 18 ? 24 : 28, heading, picture.name, Self.bold))).foregroundStyle(Look.ink)
                let by = [picture.made.isEmpty ? nil : picture.made, picture.year.map(String.init)].compactMap(\.self).joined(separator: ", ")
                if !by.isEmpty { Text(by).font(Look.medium(fit(19, type, by, Self.medium))).foregroundStyle(Look.pencil) }
                if let home = picture.home { Text("the real one’s at \(home).").font(Look.medium(14, .footnote)).foregroundStyle(Look.pencil).padding(.top, 3) }
            }
            .accessibilityElement(children: .combine)
            .accessibilityValue(picture.alt ?? "")
            .accessibilityAddTraits(.isHeader)
            if let words = picture.words { Text("“\(words)”").font(Look.medium(18)).foregroundStyle(Look.ink) }
            if let note {
                HStack(alignment: .top, spacing: 9) {
                    if let owl = Cast.owl?.standing { Image(decorative: owl, scale: 1).resizable().interpolation(.none).frame(width: 32, height: 32) }
                    Text(note).font(Look.medium(17)).foregroundStyle(Look.pencil).padding(.top, 5).accessibilityLabel("The owl says: \(note)")
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .fixedSize(horizontal: false, vertical: true)
        .onGeometryChange(for: CGSize.self) { $0.size } action: { (page, line) = ($0.height, $0.width) }
    }

    private var feet: some View {
        VStack(alignment: .leading, spacing: Self.gap) {
            Rectangle().fill(Look.ink.opacity(0.18)).frame(height: 1)
            // Every row of these is a line less to read, and the first thing to go is who made it.
            ViewThatFits(in: .horizontal) {
                row(22)
                row(15)
                row(13).font(Look.bold(15, .subheadline))
                VStack(alignment: .leading, spacing: 4) { HStack(spacing: 22) { links }; back }
                VStack(alignment: .leading, spacing: 4) { links; back }
            }
            .font(Look.bold(17, .body))
            .buttonStyle(Pressed())
            .tint(Look.rust)
            .foregroundStyle(Look.rust)
            .dynamicTypeSize(...DynamicTypeSize.accessibility1) // leave some of the card for reading
        }
    }

    private func row(_ gap: CGFloat) -> some View {
        HStack(spacing: 0) { HStack(spacing: gap) { links }; Spacer(minLength: gap); back }
    }

    @ViewBuilder private var links: some View {
        let old = picture.home != nil
        if let site = picture.site { Link(destination: site) { Text(old ? "the real one" : "more of theirs").frame(minHeight: 44).contentShape(Rectangle()) }.accessibilityHint(old ? "Opens the museum’s page about it" : "Opens their own site") }
        // Our own page about it, or the museum's. The picture stays theirs.
        if let page = picture.page { ShareLink(item: page) { Text("send it").frame(minHeight: 44).contentShape(Rectangle()) }.accessibilityLabel("Send it to somebody") }
    }
    private var back: some View {
        Button(action: onBack) { Text("step back").foregroundStyle(Look.pencil).frame(minHeight: 44).contentShape(Rectangle()) }
    }
}
