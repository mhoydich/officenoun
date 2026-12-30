import SwiftUI
import UIKit

/// The paper edition's inks, as numbers, for colouring in squares with.
enum Ink {
    static let navy: UInt32 = 0x13204d, night: UInt32 = 0x0b1330, gold: UInt32 = 0xffb81f, red: UInt32 = 0xc92c12, mint: UInt32 = 0x79d3bd, rose: UInt32 = 0xff9fb0
    static let cream: UInt32 = 0xffeecb, bright: UInt32 = 0xfbf8f0, sky: UInt32 = 0xc3ccef
    /// The brown of the desk, the edge of it that catches the light, and the side that doesn't.
    static let wood: UInt32 = 0xa3522f, edge: UInt32 = 0xb5663f, shade: UInt32 = 0x7e3e29
    static let steel: UInt32 = 0x8b90a0
}

/// The paper edition's own papers, and what's printed on each of them.
enum Stock {
    case navy, red, yellow, mint, pink, cream, white

    static func of(_ page: Int) -> Stock {
        [.navy, .cream, .mint, .white, .yellow, .white, .navy, .cream, .pink, .white, .red, .cream, .white, .yellow, .cream, .navy][min(16, max(1, page)) - 1]
    }
    var paper: Color {
        switch self {
        case .navy: Self.blue
        case .red: Color(rgb: Ink.red)
        case .yellow: Self.gold
        case .mint: Color(rgb: Ink.mint)
        case .pink: Self.rose
        case .cream: Color(rgb: Ink.cream)
        case .white: Self.bright
        }
    }
    var ink: Color { dark ? Self.bright : Self.blue }
    var dark: Bool { self == .navy || self == .red }
    static let blue = Color(rgb: Ink.navy), gold = Color(rgb: Ink.gold), rose = Color(rgb: Ink.rose), sky = Color(rgb: Ink.sky), bright = Color(rgb: Ink.bright)
}

/// One page, as big as it's given. It doesn't know it's on paper. It's drawn once for real, and again as a picture of itself whenever it's turned.
struct Leaf: View {
    let number: Int
    let issue: Issue
    /// Nothing you can touch is any nearer the sides than this. That's where people take hold of the paper.
    static let margin: CGFloat = 24
    /// How much air there is under the big line, and between one thing and the next.
    static let gap: CGFloat = 14
    /// Paper's this narrow or narrower on a phone that's been told to show everything bigger.
    nonisolated static let narrow: CGFloat = 340

    var body: some View {
        let stock = Stock.of(number)
        GeometryReader { room in
            printed
                .frame(width: room.size.width, height: room.size.height, alignment: .topLeading)
                .environment(\.leaf, room.size)
                // Any bigger on paper that narrow and the long words come in two.
                .dynamicTypeSize(...(room.size.width < Self.narrow ? .accessibility3 : .accessibility5))
        }
        .background(stock.paper)
        .foregroundStyle(stock.ink)
        .environment(\.stock, stock)
        .environment(\.colorScheme, stock.dark ? .dark : .light)
        .clipped()
    }

    @ViewBuilder private var printed: some View {
        switch number {
        case 1: LeafCover(issue: issue)
        case 2: LeafInside(issue: issue)
        case 3: LeafLook(issue: issue)
        case 4: LeafHang(issue: issue)
        case 5: LeafNeverMind(issue: issue)
        case 6: LeafFortnight(issue: issue)
        case 7: LeafTuesday(issue: issue)
        case 8: LeafRules(issue: issue)
        case 9: LeafSquad(issue: issue)
        case 10: LeafOnePage(issue: issue)
        case 11: LeafWayOut(issue: issue)
        case 12: LeafDoors(issue: issue)
        case 13: LeafBlank(issue: issue)
        case 14: LeafLong(issue: issue)
        case 15: LeafCredits(issue: issue)
        default: LeafBack(issue: issue)
        }
    }
}

/// How a story's page goes: its name and the number along the top, one big line, and then whatever the page is for.
/// It's as tall as the page. If there's more of it than that, it scrolls inside its own edges.
struct Printed<Rest: View>: View {
    let number: Int
    let big: String
    var size: CGFloat = 46
    @ViewBuilder let rest: Rest
    @Environment(\.leaf) private var leaf
    @Environment(\.scrolls) private var scrolls
    @Environment(\.onTop) private var onTop
    @Environment(\.stock) private var stock
    /// With the biggest letters the words can stop just where the paper does, and it looks as if that's all there is.
    @State private var more = false

    var body: some View {
        if scrolls {
            let tall = leaf.height, hint = more && onTop
            ScrollView {
                AtMost(height: tall) { page }.frame(minHeight: tall, alignment: .topLeading)
                    .onGeometryChange(for: Bool.self) { $0.size.height > tall + 40 && $0.frame(in: .scrollView(axis: .vertical)).minY > -24 } action: { more = $0 }
            }
            .scrollBounceBehavior(.basedOnSize)
            .overlay(alignment: .bottomTrailing) {
                Image(systemName: "arrow.down").font(.system(size: 17, weight: .bold)).foregroundStyle(stock.paper)
                    .frame(width: 36, height: 36).background(stock.ink, in: Circle()).padding(.trailing, Leaf.margin).padding(.bottom, 14)
                    .opacity(hint ? 1 : 0).animation(.easeOut(duration: 0.3).delay(hint ? 0.5 : 0), value: hint)
                    .allowsHitTesting(false).accessibilityHidden(true)
            }
        } else {
            page.frame(height: leaf.height, alignment: .topLeading)
        }
    }

    private var page: some View {
        VStack(alignment: .leading, spacing: 0) {
            Running(number: number).padding(.top, 14)
            Big(words: big, size: size).padding(.top, 22).padding(.bottom, Leaf.gap)
            rest
        }
        .padding(.horizontal, Leaf.margin)
        .frame(width: leaf.width, alignment: .leading)
    }
}

/// The little line along the top of a page. Touch the name and you're back at the cover.
struct Running: View {
    let number: Int
    @Environment(\.cover) private var cover
    private static let stories = ["get in", "pathways", "9 to 5", "squads", "exits"]
    static func story(_ page: Int) -> String? { (3...12).contains(page) ? stories[(page - 3) / 2] : nil }

    var body: some View {
        HStack {
            if let story = Self.story(number) { Text(story).padding(14).touched(cover).padding(-14) }
            Spacer()
            Text("\(number)").monospacedDigit()
        }
        .font(Look.bold(13, .caption)).tracking(0.3).opacity(0.8)
        .accessibilityHidden(true)
    }
}

/// Big words, set the way a magazine sets them: lines about as long as each other, and nearly touching.
/// Left to itself the phone puts half a line between them and leaves the last word on its own, and it won't be told.
struct Big: View {
    let words: String
    /// As big as this, or as big as fits.
    var size: CGFloat = 46
    @Environment(\.leaf) private var leaf
    @Environment(\.dynamicTypeSize) private var asked
    @ScaledMetric(relativeTo: .largeTitle) private var type: CGFloat = 1

    var body: some View {
        let set = Self.set(words, size * type, in: leaf.width - Leaf.margin * 2)
        // With the biggest lettering there's a word to a line, and a tail comes down right on the head of whatever's under it.
        VStack(alignment: .leading, spacing: asked.isAccessibilitySize ? set.size * 0.08 : 0) {
            ForEach(set.lines, id: \.self) { Text($0).font(.custom("Jost-Bold", fixedSize: set.size)).fixedSize().frame(height: set.size) }
        }
        // Jost keeps some room over its head for hats. This is the top of the letters.
        .padding(.top, -set.size * 0.12)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(words)
        .accessibilityAddTraits(.isHeader)
    }

    private static let font = UIFont(name: "Jost-Bold", size: 100) ?? .boldSystemFont(ofSize: 100)
    /// How long a line is, for every point of lettering.
    private static func long(_ line: String) -> CGFloat { NSString(string: line).size(withAttributes: [.font: font]).width / 100 }

    private static func set(_ words: String, _ size: CGFloat, in width: CGFloat) -> (lines: [String], size: CGFloat) {
        let words = words.split(separator: " ").map(String.init)
        func broken(at most: CGFloat) -> [String] {
            words.reduce(into: []) { lines, word in
                if let last = lines.last, long(last + " " + word) <= most { lines[lines.count - 1] = last + " " + word } else { lines.append(word) }
            }
        }
        // The shortest lines that still only make this many of them.
        func even(_ count: Int, from most: CGFloat) -> [String] {
            var lines = broken(at: most)
            for tighter in stride(from: most, to: 0, by: -0.1) {
                let next = broken(at: tighter)
                guard next.count <= count else { break }
                lines = next
            }
            return lines
        }
        func fits(_ lines: [String]) -> CGFloat { min(size, width / (lines.map(long).max() ?? 1)) }
        let count = broken(at: width / size).count, lines = even(count, from: width / size)
        // Two lines, a bit smaller, beat three.
        if count > 2 { let two = even(2, from: 100); if fits(two) > size * 0.8 { return (two, fits(two)) } }
        return (lines, fits(lines))
    }
}

extension View {
    /// What a page has to say for itself, under the big line. `much` is how much of its proper size there's room for.
    func story(_ much: CGFloat = 1) -> some View { font(Look.medium(20 * much, .body)).modifier(Balanced()) }
    /// The small print.
    func small(_ much: CGFloat = 1) -> some View { font(Look.bold(13 * much, .caption)).tracking(0.3).fixedSize(horizontal: false, vertical: true) }
}

/// Not with the very biggest lettering. There are only two or three words to a line, and they're better off filling it.
private struct Balanced: ViewModifier {
    @Environment(\.dynamicTypeSize) private var type
    func body(content: Content) -> some View {
        if type.isAccessibilitySize { content.fixedSize(horizontal: false, vertical: true) } else { Even { content } }
    }
}

/// Words set by somebody who minds: as narrow as they'll go without needing another line, so there's never one left on its own at the end.
struct Even: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        subviews.first.map { size($0, narrowest($0, proposal.width)) } ?? .zero
    }

    func placeSubviews(in room: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: room.origin, proposal: ProposedViewSize(width: narrowest(subviews[0], proposal.width), height: nil))
    }

    func explicitAlignment(of guide: VerticalAlignment, in room: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGFloat? {
        subviews.first.map { $0.dimensions(in: ProposedViewSize(width: narrowest($0, proposal.width), height: nil))[guide] }
    }

    private func size(_ words: LayoutSubview, _ wide: CGFloat?) -> CGSize { words.sizeThatFits(ProposedViewSize(width: wide, height: nil)) }

    private func narrowest(_ words: LayoutSubview, _ wide: CGFloat?) -> CGFloat? {
        guard let wide, wide.isFinite, wide > 0 else { return wide }
        let high = size(words, wide).height
        var least = wide * 0.7, most = wide
        for _ in 0..<6 {
            let half = (least + most) / 2
            if size(words, half).height > high { least = half } else { most = half }
        }
        return most
    }
}

extension View {
    /// Does this when it's touched, however long that takes. A tap's only a tap if it's quick, and some people press things slowly.
    func touched(_ does: @escaping () -> Void) -> some View { Button(action: does) { contentShape(Rectangle()) }.buttonStyle(Bare()) }
}
private struct Bare: ButtonStyle { func makeBody(configuration: Configuration) -> some View { configuration.label } }

/// The one kind of button there is in it: a block of ink.
struct Block: ButtonStyle {
    @Environment(\.stock) private var stock
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(Look.bold(17, .body)).foregroundStyle(stock.paper)
            // All of what it says, however little room there is.
            .padding(.horizontal, 20).frame(minHeight: 50).fixedSize(horizontal: false, vertical: true)
            .background(stock.ink.opacity(configuration.isPressed ? 0.75 : 1))
    }
}

/// A whole Noun, with his feet on the bottom of his box. Touch him and he hops.
struct Somebody: View {
    let poses: Cast.Poses?
    let side: CGFloat
    @State private var hops = 0
    @Environment(\.onTop) private var onTop
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.displayScale) private var dots

    var body: some View {
        // Every square is a whole number of dots, or some of them come out fatter than others.
        let side = (side * dots / 32).rounded(.down) * 32 / dots
        Figure(poses: poses, side: side, walking: false, lit: true, asleep: false, still: still, hops: true, tries: hops, blinks: onTop)
            .touched { hops += 1 }
            .accessibilityHidden(true)
    }
}

extension EnvironmentValues {
    /// What this page is printed on.
    var stock: Stock { get { self[Stock.self] } set { self[Stock.self] = newValue } }
    /// How big the page is.
    var leaf: CGSize { get { self[Leaf.self] } set { self[Leaf.self] = newValue } }
    /// Whether there might be more on a page than there's room for: with the biggest lettering, and on narrow paper with any that's bigger than usual.
    var scrolls: Bool { dynamicTypeSize.isAccessibilitySize || leaf.width < Leaf.narrow && dynamicTypeSize > .large }
    /// Whether it's the page you're looking at. It isn't for a picture of one, or for the one underneath, and those keep still and keep quiet.
    var onTop: Bool { get { self[Issue.self] } set { self[Issue.self] = newValue } }
    /// Back to the front.
    var cover: () -> Void { get { self[Cover.self] } set { self[Cover.self] = newValue } }
}
private struct Cover: EnvironmentKey { nonisolated(unsafe) static let defaultValue: () -> Void = {} }
extension Stock: EnvironmentKey { static let defaultValue = Stock.cream }
extension Leaf: EnvironmentKey { nonisolated static let defaultValue = CGSize(width: 382, height: 740) }
extension Issue: EnvironmentKey { nonisolated static let defaultValue = false }
