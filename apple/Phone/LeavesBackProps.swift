import SwiftUI

/// What people at the back of the magazine have got in their hands, and one feather. A letter's an ink and a dot's a square left alone.
@MainActor
enum Props {
    private static var made: [String: Cast.Poses] = [:]
    private static func keep(_ name: String, _ make: () -> Cast.Poses?) -> Cast.Poses? {
        if let known = made[name] { return known }
        made[name] = make()
        return made[name]
    }

    /// The cow, before lunch. He's the one who goes round the doors on the next page.
    static func opened(_ issue: Issue) -> Cast.Poses? {
        keep("cow") { Cutouts.of("cow", issue)?.holding(pack, 17, 9, ["w": Ink.bright, "m": Ink.mint, "r": Ink.rose, "n": Ink.navy, "y": Ink.gold, "s": 0xd99210], moved: -6) }
    }

    /// The owl with his copy. He's facing whoever he's talking to.
    static func reader(_ issue: Issue) -> Cast.Poses? {
        keep("owl") { Cutouts.of("owl", issue)?.holding(copy, 2, 17, ["w": Ink.bright, "r": Ink.rose, "n": Ink.navy, "c": Ink.cream, "y": Ink.gold], back: true) }
    }

    /// The office's own Noun. It's in with the television's drawings, and nobody's drawn its eyelids, so they're the colour of its frames.
    static func office(_ issue: Issue) -> Cast.Poses? {
        keep("office") {
            let file = issue.folder.deletingLastPathComponent().appendingPathComponent("Station/Office.png")
            guard let squares = Look.sprite(file).flatMap(Squares.init) else { return nil }
            let rim = squares[11, 12] ?? 0x9cb4b8
            return Cast.poses(squares, glasses: squares, lid: rim, line: Squares.darker(rim))
        }
    }

    /// Torn open, with three of them out of it.
    private static let pack = [
        ".....wwww.....",
        ".....wmmw.....",
        ".....wmmw.....",
        "wwww.wmmw.wwww",
        "wnnw.wmmw.wrrw",
        "wnnw.wwww.wrrw",
        "wnnw.wwww.wrrw",
        "yy.yyy.yyy.yyy",
        "yyyyyyyyyyyyyy",
        "yssssssssssssy",
        "ynnnnnnnnnnnny",
        "ynnnnyyynnnnny",
        "ynnnnnnnyynnny",
        "ynnnnnyyynnnny",
        "ynnnnnyynnnnny",
        "ynnnnnnnnnnnny",
        "ynnnnnyynnnnny",
        "ynnnnnnnnnnnny",
        "yssssssssssssy",
        "yyyyyyyyyyyyyy"
    ]

    /// The cover of this, from across the room.
    private static let copy = [
        "wwwwwwwww",
        "wnnnnnnnw",
        "wnrrrnnnw",
        "wnrrrrrnw",
        "wnnnnnnnw",
        "wncncncnw",
        "wncncncnw",
        "wnnnnnnnw",
        "wncncncnw",
        "wncncnynw",
        "wnnnnnnnw",
        "wwwwwwwww"
    ]

    /// One of his.
    static let feather = [
        ".................ooo",
        "..............dddoo.",
        ".............dddddo.",
        "...........oo.oodcw.",
        ".........dddooocdd..",
        "........dddddoccdw..",
        ".......oodddccooo...",
        "......ooooodcoow....",
        ".....dddooocdddw....",
        "....dddddoccddo.....",
        "...oodddocdoooow....",
        "..ooooodccooodd.....",
        ".dddooocddooddw.....",
        "ddddd.ccdddooo......",
        "dddddocooddoow......",
        "oooodccoooddd.......",
        "ooooocdooooddw......",
        "ooooccdddooo........",
        "dddocoodddow........",
        "dddccooodd..........",
        ".oocdoo.............",
        "..ocbo..............",
        "...b................",
        "..bb................",
        "..b.................",
        "..b................."
    ]
    static let barn: [Character: UInt32] = ["o": 0xf39d44, "d": 0xdb8323, "c": 0xf9f5e9, "w": 0xf9f5e9, "b": 0x5d3500]
}

extension Issue {
    /// Opens a page's sounds one at a time, so nobody notices and the first of them isn't late.
    func warm(_ names: [String]) async {
        for name in names where !Task.isCancelled {
            band.warm([name])
            try? await Task.sleep(for: .milliseconds(30))
        }
    }
}

extension Cutout {
    /// Him with something in his hands, so it goes up and down with him. He can stand to one side to make room for it.
    func holding(_ rows: [String], _ x: Int, _ y: Int, _ inks: [Character: UInt32], moved: Int = 0, back: Bool = false) -> Cast.Poses {
        func drawn(_ who: [UInt32]) -> CGImage? {
            var paper = SquaredPaper(32, 32)
            paper.stick(who, moved, 0, back: back)
            paper.letters(rows, x, y, inks)
            return paper.image
        }
        return Cast.Poses(standing: drawn(standing), left: drawn(left), right: drawn(right), glasses: nil, lids: drawn(shut))
    }
}

/// A page's words as big as they're meant to be, or as big as they'll go. With the very biggest lettering the page scrolls, so then it's always the first.
struct Snug<Words: View>: View {
    var way = Axis.Set.vertical
    @ViewBuilder let words: (_ much: CGFloat) -> Words
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        if type.isAccessibilitySize { words(1) } else {
            ViewThatFits(in: way) {
                ForEach([1, 0.94, 0.88, 0.82, 0.76, 0.7, 0.64, 0.58], id: \.self) { words($0) }
            }
        }
    }
}

/// Whatever's in it can be this tall and no taller. If it doesn't need it all, somebody else can have it.
struct AtMost: Layout {
    let height: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        subviews.first?.sizeThatFits(ProposedViewSize(width: proposal.width, height: height)) ?? .zero
    }
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(width: bounds.width, height: height))
    }
}

extension View {
    /// The two sizes of lettering under the big line, with a bit taken off if there isn't room.
    func story(_ much: CGFloat) -> some View { font(Look.medium(20 * much, .body)).fixedSize(horizontal: false, vertical: true) }
    func small(_ much: CGFloat) -> some View { font(Look.bold(13 * much, .caption)).tracking(0.3).fixedSize(horizontal: false, vertical: true) }
    /// What it says on a button, all of it, on two lines if it has to be.
    func whole() -> some View { multilineTextAlignment(.leading).fixedSize(horizontal: false, vertical: true).padding(.vertical, 8) }
}
