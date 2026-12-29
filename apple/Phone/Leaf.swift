import SwiftUI
import UIKit

/// The paper edition's own papers, and what's printed on each of them.
enum Stock {
    case navy, red, yellow, mint, pink, cream, white

    static func of(_ page: Int) -> Stock {
        [.navy, .cream, .mint, .white, .yellow, .white, .navy, .cream, .pink, .white, .red, .cream, .white, .yellow, .cream, .navy][min(16, max(1, page)) - 1]
    }
    var paper: Color {
        switch self {
        case .navy: Self.blue
        case .red: Color(rgb: 0xc92c12)
        case .yellow: Self.gold
        case .mint: Color(rgb: 0x79d3bd)
        case .pink: Self.rose
        case .cream: Color(rgb: 0xffeecb)
        case .white: Self.bright
        }
    }
    var ink: Color { dark ? Self.bright : Self.blue }
    var dark: Bool { self == .navy || self == .red }
    static let blue = Color(rgb: 0x13204d), gold = Color(rgb: 0xffb81f), rose = Color(rgb: 0xff9fb0), sky = Color(rgb: 0xc3ccef), bright = Color(rgb: 0xfbf8f0)
}

/// One page, as big as it's given. It doesn't know it's on paper. It's drawn once for real, and again as a picture of itself whenever it's turned.
struct Leaf: View {
    let number: Int
    let issue: Issue
    /// Nothing you can touch is any nearer the sides than this. That's where people take hold of the paper.
    static let margin: CGFloat = 24

    var body: some View {
        let stock = Stock.of(number)
        GeometryReader { room in
            printed
                .frame(width: room.size.width, height: room.size.height, alignment: .topLeading)
                .environment(\.leaf, room.size)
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
/// It's as tall as the page. With the biggest lettering it's taller, and then it scrolls inside its own edges.
struct Printed<Rest: View>: View {
    let number: Int
    let big: String
    var size: CGFloat = 46
    @ViewBuilder let rest: Rest
    @Environment(\.leaf) private var leaf
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        if type.isAccessibilitySize {
            ScrollView { page.frame(minHeight: leaf.height, alignment: .topLeading) }.scrollBounceBehavior(.basedOnSize)
        } else {
            page.frame(height: leaf.height, alignment: .topLeading)
        }
    }

    private var page: some View {
        VStack(alignment: .leading, spacing: 0) {
            Running(number: number).padding(.top, 14)
            Big(words: big, size: size).padding(.top, 22)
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
            Text(Self.story(number) ?? "").padding(14).contentShape(Rectangle()).onTapGesture(perform: cover).padding(-14)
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
    @ScaledMetric(relativeTo: .largeTitle) private var type: CGFloat = 1

    var body: some View {
        let set = Self.set(words, size * type, in: leaf.width - Leaf.margin * 2)
        VStack(alignment: .leading, spacing: 0) {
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
    /// What a page has to say for itself, under the big line.
    func story() -> some View { font(Look.medium(20, .body)).fixedSize(horizontal: false, vertical: true) }
    /// The small print.
    func small() -> some View { font(Look.bold(13, .caption)).tracking(0.3).fixedSize(horizontal: false, vertical: true) }
}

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
            .contentShape(Rectangle())
            .onTapGesture { hops += 1 }
            .accessibilityHidden(true)
    }
}

extension EnvironmentValues {
    /// What this page is printed on.
    var stock: Stock { get { self[Stock.self] } set { self[Stock.self] = newValue } }
    /// How big the page is.
    var leaf: CGSize { get { self[Leaf.self] } set { self[Leaf.self] = newValue } }
    /// Whether it's the page you're looking at. It isn't for a picture of one, or for the one underneath, and those keep still and keep quiet.
    var onTop: Bool { get { self[Issue.self] } set { self[Issue.self] = newValue } }
    /// Back to the front.
    var cover: () -> Void { get { self[Cover.self] } set { self[Cover.self] = newValue } }
}
private struct Cover: EnvironmentKey { nonisolated(unsafe) static let defaultValue: () -> Void = {} }
extension Stock: EnvironmentKey { static let defaultValue = Stock.cream }
extension Leaf: EnvironmentKey { nonisolated static let defaultValue = CGSize(width: 382, height: 740) }
extension Issue: EnvironmentKey { nonisolated static let defaultValue = false }
