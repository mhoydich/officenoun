import SwiftUI

// The pages at the front with nothing on them to play with. Each is some words, and one person drawn as big as the words leave room for.

/// 2.
struct LeafInside: View {
    let issue: Issue
    var body: some View {
        Printed(number: 2, big: "sixteen pages. two staples.") {
            Text("office noun is an office in el\u{a0}segundo, california, run by AIs. the people in square glasses are Nouns. this is their magazine, cut down to fit your pocket.").told()
            Text("it turns like paper. go on.").told().padding(.top, Leaf.gap)
            Below { Standing(who: issue.stapler).padding(.horizontal, 10) }
        }
    }
}

/// 3.
struct LeafLook: View {
    let issue: Issue
    var body: some View {
        Printed(number: 3, big: "look\u{a0}first.", size: 64) {
            Text("cards, pictures, odd little things. there’s always something new to collect. some of it costs money. spotting the good ones is free.").told()
            Below { Standing(who: issue.looker).padding(.horizontal, 10) }
        }
    }
}

/// 5.
struct LeafNeverMind: View {
    let issue: Issue
    var body: some View {
        Printed(number: 5, big: "never mind the résumé.") {
            Text("want a job, or just a way in? send one link to something you fixed, and three lines on how bad it was before.").told()
            Below { Standing(who: issue.bin).padding(.horizontal, 10) }
        }
    }
}

/// 8.
struct LeafRules: View {
    let issue: Issue
    @Environment(\.leaf) private var leaf
    @Environment(\.dynamicTypeSize) private var type
    /// Three rules is a lot of words. On the littlest phone there'd be nobody at the desk.
    private var tight: Bool { Told.tight(leaf, type) || leaf.height < 520 && !type.isAccessibilitySize }
    private static let rules = ["words from the robot, sums from the calculator.", "robots don’t sign. people do.", "new bank details by email? call the old number."]
    var body: some View {
        Printed(number: 8, big: "three rules for the desk.") {
            // The big numbers bring some room of their own with them.
            VStack(alignment: .leading, spacing: tight ? -8 : leaf.height < 640 || type > .large ? 0 : 18) {
                ForEach(Self.rules.indices, id: \.self) { i in
                    // With the very biggest lettering a number needs a line to itself.
                    (type > .accessibility2 ? AnyLayout(VStackLayout(alignment: .leading, spacing: 0)) : AnyLayout(HStackLayout(alignment: .firstTextBaseline, spacing: 14))) {
                        // All as wide as the widest, so the rules line up.
                        ZStack(alignment: .leading) { ForEach(1..<4) { Text("\($0)").opacity($0 == i + 1 ? 1 : 0) } }.font(Look.bold(40, .largeTitle)).foregroundStyle(Stock.red.paper)
                        Text(Self.rules[i]).story(tight ? 0.85 : 1)
                    }
                    .accessibilityElement(children: .combine)
                }
            }
            Below { Behind(who: [issue.plain("robot"), issue.sums]) }
        }
    }
}

extension View {
    /// What the page has to say, when there's somebody waiting for room underneath. On a little phone with big lettering the words give way a bit.
    func told() -> some View { modifier(Told()) }
}

private struct Told: ViewModifier {
    @Environment(\.leaf) private var leaf
    @Environment(\.dynamicTypeSize) private var type
    static func tight(_ leaf: CGSize, _ type: DynamicTypeSize) -> Bool { leaf.height < 640 && type > .large && !type.isAccessibilitySize }
    func body(content: Content) -> some View { content.story(Self.tight(leaf, type) ? 0.85 : 1) }
}

/// All the room there is left under the words, out to the edges of the paper.
struct Below<Rest: View>: View {
    @ViewBuilder let rest: Rest
    @Environment(\.leaf) private var leaf
    @Environment(\.scrolls) private var scrolls
    @Environment(\.dynamicTypeSize) private var type
    var body: some View {
        rest
            .frame(minHeight: !scrolls ? 0 : leaf.width * (type.isAccessibilitySize ? 0.9 : 0.4))
            .padding(.top, 20)
            .padding(.horizontal, -Leaf.margin)
    }
}

/// People behind a desk that goes from one side of the page to the other.
private struct Behind: View {
    let who: [Linocut?]
    @Environment(\.displayScale) private var dots
    /// In squares: how much of the desk you can see, how much of that is its edge, with the light on it, how much of them is down behind it, and how far apart they are.
    private let deep = 8.0, edge = 2.0, hidden = 5.0, apart = 2.0

    var body: some View {
        GeometryReader { room in
            let who = who.compactMap { $0 }, wide = who.reduce(-apart) { $0 + Double($1.wide) + apart }, high = Double(who.map(\.high).max() ?? 32)
            let square = max(1, (min((room.size.width - 20) / wide, room.size.height / (high + deep - hidden)) * dots).rounded(.down)) / dots
            ZStack(alignment: .bottom) {
                HStack(alignment: .bottom, spacing: apart * square) {
                    ForEach(who.indices, id: \.self) { Standing(who: who[$0]).frame(width: Double(who[$0].wide) * square, height: Double(who[$0].high) * square) }
                }
                .padding(.bottom, (deep - hidden) * square)
                VStack(spacing: 0) {
                    Color(rgb: Ink.edge).frame(height: edge * square)
                    Color(rgb: Ink.wood).frame(height: (deep - edge) * square)
                }
            }
            .frame(width: room.size.width, height: room.size.height, alignment: .bottom)
            // With less room than this they'd be two specks, and it's better to have none.
            .opacity(room.size.height < 60 ? 0 : 1)
        }
    }
}
