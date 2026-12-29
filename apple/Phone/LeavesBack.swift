import SwiftUI

// The pages at the back with nothing on them to play with, apart from a few buttons.
// A space written \u{a0} is one that won't let go of the next word, so nobody's left on a line by himself.

/// 10. What the thirteenth's got on his clipboard.
struct LeafOnePage: View {
    let issue: Issue

    var body: some View {
        Printed(number: 10, big: "agree on one page.") {
            Snug { much in
                VStack(alignment: .leading, spacing: 0) {
                    Clipboard(much: much)
                    Text("answer the last one first, before anybody puts money\u{a0}in.").story(much).padding(.top, 14)
                    ShareLink(item: issue.squad.page(on: .now)) { Text("take a copy").whole() }.buttonStyle(Block()).padding(.top, 14).padding(.bottom, Leaf.margin)
                }
            }
        }
    }
}

private struct Clipboard: View {
    let much: CGFloat
    private static let asks = ["what are we making?", "who’s in?", "when do we meet?", "how does somebody leave?"]
    @Environment(\.leaf) private var leaf
    @Environment(\.displayScale) private var dots

    var body: some View {
        // It's built of squares like everything else, only you're a lot nearer to it.
        let square = (min(40, (leaf.width - Leaf.margin * 2) / 36) * dots).rounded(.down) / dots
        // Each of them on a line of its own, and all of them the same size.
        Snug(way: .horizontal) { less in
            VStack(alignment: .leading, spacing: 0) {
                ForEach(Self.asks, id: \.self) { ask in
                    Text(ask).story(much * less).foregroundStyle(ask == Self.asks.last ? Stock.red.paper : Stock.blue)
                    Spacer(minLength: 6)
                    Stock.blue.opacity(0.22).frame(height: 2).padding(.bottom, ask == Self.asks.last ? 0 : 8)
                }
            }
        }
        .padding(EdgeInsets(top: square * 1.5, leading: square * 1.5, bottom: square * 2, trailing: square * 1.5))
        .frame(maxWidth: .infinity)
        .background(Stock.cream.paper)
        .padding(EdgeInsets(top: square * 3, leading: square * 2, bottom: square * 2, trailing: square * 2))
        .background(Color(rgb: Ink.wood))
        .overlay(alignment: .top) { clip(square) }
        // The clip sticks up over the top of it.
        .padding(.top, square * 2 + 16)
    }

    @ViewBuilder private func clip(_ square: CGFloat) -> some View {
        let paper = { var paper = SquaredPaper(14, 5); paper.letters(["....ssssss....", "....ss..ss....", ".ssssssssssss.", "ssssssssssssss", "dddddddddddddd"], 0, 0, ["s": Ink.steel, "d": 0x6d7284]); return paper }()
        if let image = paper.image { Image(decorative: image, scale: 1).resizable().interpolation(.none).frame(width: 14 * square, height: 5 * square).offset(y: -2 * square) }
    }
}

/// 11. He's got as far as opening it.
struct LeafWayOut: View {
    let issue: Issue

    var body: some View {
        Printed(number: 11, big: "where’s the door?") {
            Snug { much in
                VStack(alignment: .leading, spacing: 0) {
                    Text("you open a $100 pack of cards. by lunch you’ve changed your mind. how much of it walks back out with\u{a0}you?").story(much).padding(.top, 16)
                    Text("depends on the door.").story(much).padding(.top, 14)
                    GeometryReader { room in
                        // There are six rows of nothing over his head, and they can go behind the words.
                        Somebody(poses: Props.opened(issue), side: min(room.size.width - 8, room.size.height * 32 / 26))
                            .frame(width: room.size.width, height: room.size.height, alignment: .bottom)
                    }
                    .frame(minHeight: 170, idealHeight: 170).padding(.top, 18).padding(.horizontal, -Leaf.margin)
                }
            }
        }
    }
}

/// 14. Everything there is to read after this, in a pile.
struct LeafLong: View {
    let issue: Issue

    var body: some View {
        Printed(number: 14, big: "this is the short one.") {
            Snug { much in
                VStack(alignment: .leading, spacing: 0) {
                    Text("the long ones are on the web, for grown\u{2011}ups. they cover money, crypto and odds, and they say what\u{a0}we\u{a0}own.").story(much).padding(.top, 14)
                    Pile(issue: issue, much: much)
                }
            }
        }
    }
}

/// 15.
struct LeafCredits: View {
    let issue: Issue

    var body: some View {
        Printed(number: 15, big: "nobody paid to be in here.") {
            Snug { much in
                VStack(alignment: .leading, spacing: 0) {
                    Text("nothing in it is advice, not even the rules. the words and the Nouns are free to copy, so copy\u{a0}away.").story(much).padding(.top, 14)
                    Text("six AIs gave us notes: Claude Fable 5.2, Claude Opus 5.6, Claude Sonnet 5.6, Gemini Helium, Gemini Neon and Grok 4.7. december 2026.").small(much).padding(.top, 14)
                    Text("for squads we read Sam Hart, Toby Shorin, Laura Lotti, Jacob Horne, John Palmer and John Gruber. none of them wrote or endorsed any\u{a0}of\u{a0}this.").small(much).padding(.top, 8)
                    Taped().frame(minHeight: 110, idealHeight: 110).padding(.top, 14)
                    Text("signed, the night guard.").story(much).padding(.top, 8).padding(.bottom, Leaf.margin - 6)
                }
            }
        }
    }
}

/// One feather, stuck to the page.
private struct Taped: View {
    @Environment(\.displayScale) private var dots

    var body: some View {
        GeometryReader { room in
            let wide = 24, high = Props.feather.count
            let square = max(1, (min(10, room.size.height / CGFloat(high), room.size.width / CGFloat(wide)) * dots).rounded(.down)) / dots
            if let image = drawn(wide, high).image {
                Image(decorative: image, scale: 1).resizable().interpolation(.none).frame(width: CGFloat(wide) * square, height: CGFloat(high) * square)
                    .frame(width: room.size.width, height: room.size.height, alignment: .trailing)
            }
        }
        .accessibilityHidden(true)
    }

    /// The tape's the paper's sky blue, and you can see through it.
    private func drawn(_ wide: Int, _ high: Int) -> SquaredPaper {
        var paper = SquaredPaper(wide, high)
        paper.fill(0, 17, 17, 4, 0xd4d5e5)
        var feather = SquaredPaper(wide, high)
        feather.letters(Props.feather, 3, 0, Props.barn)
        feather.tint(0, 17, 17, 4, Ink.sky, 176)
        paper.lay(feather)
        return paper
    }
}

/// 16. The back cover. It's the last you'll see of him.
struct LeafBack: View {
    let issue: Issue
    @Environment(\.leaf) private var leaf
    @Environment(\.dynamicTypeSize) private var type
    private static let page = URL(string: "https://officenoun.xyz/magazine/")!

    var body: some View {
        if type.isAccessibilitySize {
            ScrollView { all(1).frame(minHeight: leaf.height) }.scrollBounceBehavior(.basedOnSize)
        } else {
            Snug { all($0) }.frame(height: leaf.height)
        }
    }

    private func all(_ much: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Desk(issue: issue).frame(minHeight: 180, idealHeight: 180)
            VStack(alignment: .leading, spacing: 0) {
                Big(words: "another day at the office.", size: 46 * much).foregroundStyle(Stock.gold)
                Text("the owl’s read it twice.").story(much).padding(.top, 8)
                ShareLink(item: Self.page, message: Text("the owl’s read it twice.")) { Text("send it to somebody").whole() }.buttonStyle(Block()).padding(.top, 14)
                Button { issue.putBack = true } label: { Text("put it back").whole() }.buttonStyle(Block()).padding(.top, 8)
            }
            .padding(.horizontal, Leaf.margin).padding(.top, 24).padding(.bottom, Leaf.margin)
        }
        .frame(width: leaf.width, alignment: .leading)
    }
}

/// The office's own Noun at its desk, and the owl on his way past.
private struct Desk: View {
    let issue: Issue
    @Environment(\.displayScale) private var dots

    var body: some View {
        GeometryReader { room in
            let square = max(1, (min(9, room.size.width / 52, room.size.height / 38) * dots).rounded(.down)) / dots
            let wide = Int((room.size.width / square).rounded(.up)), side = square * 32 + 0.01, floor = room.size.height - square
            // They keep together, in the middle.
            let left = max(0, Int(((room.size.width / square - 52) / 2).rounded(.down)))
            ZStack(alignment: .topLeading) {
                // He's sat a bit lower than the top of it, so there's no daylight under him when he hops.
                Somebody(poses: Props.office(issue), side: side).offset(x: CGFloat(left + 1) * square, y: floor - 40 * square)
                if let image = furniture(wide, left + 34).image {
                    Image(decorative: image, scale: 1).resizable().interpolation(.none).frame(width: CGFloat(wide) * square, height: 11 * square).offset(y: floor - 10 * square).allowsHitTesting(false)
                }
                Somebody(poses: Props.reader(issue), side: side).offset(x: CGFloat(left + 22) * square, y: floor - 32 * square)
            }
            .frame(width: room.size.width, height: room.size.height, alignment: .topLeading)
        }
        .accessibilityHidden(true)
    }

    /// It's too long to get all of it on the page.
    private func furniture(_ wide: Int, _ end: Int) -> SquaredPaper {
        var paper = SquaredPaper(wide, 11)
        paper.fill(0, 0, end, 2, Ink.edge)
        paper.fill(0, 2, end, 2, Ink.shade)
        paper.fill(end - 6, 4, 3, 6, Ink.shade)
        paper.fill(0, 10, wide, 1, Ink.wood)
        return paper
    }
}
