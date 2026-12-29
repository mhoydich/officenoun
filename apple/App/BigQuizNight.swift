import SwiftUI

/// Who's where, and who's gone past whom. The engine only knows the points, and nobody's ever shown those.
struct BigQuizNight: Equatable {
    /// From whoever's next to him, along.
    private(set) var order: [UUID] = []
    /// What they'd each got when they were last put in order.
    private(set) var points: [UUID: Int] = [:]
    /// Whoever went past somebody the last time.
    private(set) var climbing: Set<UUID> = []
    /// Whoever's going home. They're on the wall until they've walked off it.
    private(set) var leaving: [UUID] = []
    var hops: [UUID: Int] = [:]

    init() {}
    /// Halfway through, when they're already standing where they'd got to.
    init(_ people: [UUID], _ scores: [UUID: Int]) {
        order = people
        settle(scores)
        climbing = []
    }

    /// Anybody new goes on the end, and there isn't a gap where somebody was.
    mutating func come(_ people: [UUID]) {
        let stays = order.filter { people.contains($0) }
        leaving = (leaving + order).filter { !people.contains($0) }
        order = stays + people.filter { !stays.contains($0) }
        for id in points.keys where !people.contains(id) { points[id] = nil }
    }

    mutating func left(_ who: [UUID]) { leaving.removeAll { who.contains($0) } }

    /// Whoever's got the most is next to him. If two of them are level they stay the way they were.
    mutating func settle(_ scores: [UUID: Int]) {
        let before = order
        order = before.enumerated().sorted { a, b in
            let (x, y) = (scores[a.element] ?? 0, scores[b.element] ?? 0)
            return x == y ? a.offset < b.offset : x > y
        }.map(\.element)
        climbing = Set(order.enumerated().filter { i, id in (before.firstIndex(of: id) ?? i) > i }.map(\.element))
        points = scores
    }

    /// Nobody's got anything yet, so everybody's level.
    mutating func begin() { (points, climbing) = ([:], []) }

    mutating func hop(_ who: [UUID]) { for id in who { hops[id, default: 0] += 1 } }

    /// Everybody who's in front, if anybody is.
    var best: [UUID] {
        let most = order.map { points[$0] ?? 0 }.max() ?? 0
        return most > 0 ? order.filter { points[$0] == most } : []
    }
}

/// Where everything is on the wall. If there's a picture to look at then it's on the left, and the rest makes room for it.
struct BigQuizBoard: Equatable {
    let beside: Bool

    var lamp: (x: CGFloat, wide: CGFloat) { beside ? (question.midX - 960, 440) : (0, 760) }
    static let square: CGFloat = 13, small: CGFloat = 7
    /// The middle of it, frame and all.
    private static func hung(_ square: CGFloat, _ top: CGFloat) -> CGRect {
        let size = BigQuizPicture.size(square), rim = BigQuizHung.rim(square)
        return CGRect(x: Big.side, y: top, width: size.width + rim * 2, height: size.height + rim * 2)
    }
    var picture: CGRect { Self.hung(Self.square, 146) }
    /// One that only goes up with the answer.
    var late: CGRect { Self.hung(Self.small, 118) }

    private var left: CGFloat { beside ? picture.maxX + 44 : Big.side }
    private var wide: CGFloat { Big.size.width - Big.side - left }
    var question: CGRect { CGRect(x: left, y: 112, width: wide, height: beside ? 242 : 268) }
    /// What there is to know goes where the question was, but it leaves the corner for the number.
    func why(_ hung: Bool) -> CGRect {
        let from = hung ? late.maxX + 48 : left
        return CGRect(x: from, y: 192, width: Big.size.width - Big.side - from, height: beside ? 174 : 204)
    }
    func plate(_ i: Int) -> CGRect {
        let gap: CGFloat = 18, w = (wide - gap) / 2, h: CGFloat = beside ? 126 : 114, top: CGFloat = beside ? 386 : 414
        return CGRect(x: left + CGFloat(i % 2) * (w + gap), y: top + CGFloat(i / 2) * (h + gap + 2), width: w, height: h)
    }
}

/// What it says in each of those places, as big as there's room for.
@MainActor
extension BigQuizBoard {
    func asked(_ question: QuizQuestion) -> BigQuizWords {
        BigQuizWords.set(BigQuizWords.quiet(question.prompt), self.question.width, self.question.height, most: beside ? 104 : 150)
    }

    /// They're all the same size, so none of them looks more likely.
    func answers(_ question: QuizQuestion) -> [BigQuizWords] {
        let room = BigQuizPlate.room(plate(0).size, narrow: beside), most = question.options.map { BigQuizWords.set($0, room.width, room.height, most: 76).size }.min() ?? 44
        return question.options.map { BigQuizWords.set($0, room.width, room.height, most: most) }
    }

    /// And why it was that one. On its own it's in the middle, so it doesn't go as far across. Either way it keeps out from under the number.
    func why(_ question: QuizQuestion) -> BigQuizWords {
        let hung = !beside && BigQuizPicture(question, answered: true) != nil, room = why(hung)
        return BigQuizWords.set(BigQuizWords.quiet(question.explanation), beside || hung ? room.width : 1500, room.height, most: 72, bold: false, corner: beside || hung ? 190 : 150)
    }
}

extension View {
    /// Puts it where that is on the sheet.
    func placed(_ rect: CGRect, _ alignment: Alignment = .center) -> some View { frame(width: rect.width, height: rect.height, alignment: alignment).offset(x: rect.midX - Big.size.width / 2, y: rect.midY - Big.size.height / 2) }
}
