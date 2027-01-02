import SwiftUI

/// Fourteen boxes and a pencil. One cross a day, by the phone's own calendar.
struct LeafFortnight: View {
    let issue: Issue
    @State private var doing = Pencil.Doing.hanging
    /// What it said before the cross that's being drawn. It doesn't count until it's there.
    @State private var before: String?
    @Environment(\.onTop) private var onTop
    @Environment(\.scrolls) private var scrolls
    @Environment(\.dynamicTypeSize) private var type
    @Environment(\.displayScale) private var dots
    @Environment(\.accessibilityReduceMotion) private var still
    private static let rows: [(days: ClosedRange<Int>, says: String, paper: Stock)] = [
        (1...4, "pick something you’d do for nothing.", .mint), (5...9, "build it. an AI can help, but you check the facts.", .yellow), (10...14, "fix something small for a stranger.", .pink)
    ]

    var body: some View {
        Printed(number: 6, big: "make one thing in fourteen days.", size: 40) {
            Patter(says: before ?? issue.fortnight.says, all: ["one. the pencil works. come back tomorrow."])
            // On a little phone with big lettering there wouldn't be any boxes left. If they won't go at all the page scrolls, and then it's the first.
            ViewThatFits(in: .vertical) {
                ForEach([20, 17, 15], id: \.self) { rows(words: $0) }
                if scrolls { rows(words: 20) }
            }
            .padding(.bottom, 24)
        }
        .onAppear { issue.fortnight.wake() }
        .onChange(of: onTop) { if !onTop { (doing, before) = (.hanging, nil) } }
        .task(id: doing) {
            guard before != nil else { return }
            try? await Task.sleep(for: .seconds(Pencil.strokes[1] + Pencil.stroke))
            before = nil
            if !Task.isCancelled { AccessibilityNotification.Announcement(issue.fortnight.says).post() }
        }
        .onReceive(NotificationCenter.default.publisher(for: .NSCalendarDayChanged).receive(on: RunLoop.main)) { _ in issue.fortnight.wake() }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.significantTimeChangeNotification)) { _ in issue.fortnight.wake() }
    }

    private func rows(words size: CGFloat) -> some View {
        Rows(scrolls: type.isAccessibilitySize, least: size > 15 ? 42 : 34) {
            ForEach(Self.rows.indices, id: \.self) { i in
                let (days, says, paper) = Self.rows[i]
                Even { Text("\(days.lowerBound) to \(days.upperBound)").font(Look.bold(size, .body)) + Text("  " + says).font(Look.medium(size, .body)) }
                    // The pencil hangs down past the end of the first one, or if there's no room for that, under it.
                    .padding(.trailing, i == 0 && !type.isAccessibilitySize ? 74 : 0)
                HStack(spacing: Rows.gap) { ForEach(days, id: \.self) { box($0, paper.paper) } }
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel("boxes \(days.lowerBound) to \(days.upperBound)")
                    .accessibilityValue(crossed(days))
                    .accessibilityAddTraits(.isButton)
                    .accessibilityAction { mark() }
            }
        }
        .overlayPreferenceValue(Boxes.self) { spots in GeometryReader { room in hung(spots.mapValues { room[$0] }, room.size.width) } }
    }

    private func crossed(_ days: ClosedRange<Int>) -> String {
        let count = min(days.count, max(0, issue.fortnight.days.count - days.lowerBound + 1))
        return count == 0 ? "empty" : count == 1 ? "one cross" : "\(count) crosses"
    }

    private func box(_ day: Int, _ ink: Color) -> some View {
        ink.overlay {
            GeometryReader { room in
                if day <= issue.fortnight.days.count {
                    let cross = issue.fortnight.cross(in: day - 1), number = issue.fortnight.days[day - 1] * 31 + day
                    if case .crossing(_, box: day - 1, let since) = doing, !still, onTop {
                        After(since, Pencil.strokes[1] + Pencil.stroke) { Crossed(cross: cross, number: number, side: room.size.width, drawn: Pencil.drawn($0.timeIntervalSince(since))) }
                    } else {
                        Crossed(cross: cross, number: number, side: room.size.width)
                    }
                }
            }
        }
        .overlay(alignment: .topLeading) { Text("\(day)").small().lineLimit(1).minimumScaleFactor(0.4).padding(5) }
        .touched(mark)
        .anchorPreference(key: Boxes.self, value: .bounds) { [day: $0] }
    }

    private func hung(_ spots: [Int: CGRect], _ wide: CGFloat) -> some View {
        // He's at the end of the first row, as big as he can be without getting in the way.
        let boxes = (1...14).map { spots[$0] ?? .zero }, foot = boxes[0].maxY, home = Rows.side(wide), top = type.isAccessibilitySize ? boxes[0].minY - Rows.hook : 4
        // Every square of him is a whole number of dots, or he's a dot different when the picture of the page takes over.
        let square = (max(1, min((foot - top - 20) / CGFloat(Pencil.high), home * 1.24 / 16)) * dots).rounded(.down) / dots, high = CGFloat(Pencil.high) * square
        return ZStack {
            Pencil(issue: issue, doing: doing, pin: CGPoint(x: wide - home / 2, y: top), string: foot - top - high - 5, square: square, boxes: boxes)
            Color.clear.frame(width: home, height: high).touched(mark).position(x: wide - home / 2, y: foot - high / 2).accessibilityHidden(true)
        }
    }

    private func mark() {
        issue.fortnight.wake()
        let said = issue.fortnight.says, full = issue.fortnight.full, went = issue.fortnight.mark()
        before = went && !still ? said : nil
        issue.memory.set(issue.fortnight.saved, forKey: "fortnight")
        let box = issue.fortnight.days.count - 1
        doing = went ? .crossing(issue.fortnight.cross(in: box), box: box, since: .now) : .refusing(box: min(13, box + 1), since: .now)
        if went {
            if full { issue.band.play(.leaf, 0.5) } // it's a clean sheet
            for (i, at) in Pencil.strokes.enumerated() { issue.band.play(.cross, 0.42, bend: i == 0 ? 0.94 : 1.06, after: still ? Double(i) * 0.2 : at) }
            issue.touch.feel(Touch.scratch)
        }
        if before == nil { AccessibilityNotification.Announcement(issue.fortnight.says).post() }
    }

    /// Where every box is.
    private struct Boxes: PreferenceKey {
        static let defaultValue: [Int: Anchor<CGRect>] = [:]
        static func reduce(value: inout [Int: Anchor<CGRect>], nextValue: () -> [Int: Anchor<CGRect>]) { value.merge(nextValue()) { $1 } }
    }
}

/// Words, boxes, words, boxes, words, boxes. The words take what they need, the boxes are as big as they can be after that and all the same, and whatever's left goes on the string.
private struct Rows: Layout {
    /// There's no end to the page, so nothing has to give.
    let scrolls: Bool
    /// The smallest a box can be.
    let least: CGFloat
    static let gap: CGFloat = 6
    /// How far up the string's pinned, when it's between the words and the boxes.
    static let hook: CGFloat = 104
    private static let under: CGFloat = 7

    /// Five across.
    static func side(_ wide: CGFloat) -> CGFloat { (wide - 4 * gap) / 5 }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let wide = proposal.replacingUnspecifiedDimensions(by: CGSize(width: 334, height: 0)).width, words = high(subviews, wide)
        let need = words + 3 * Self.under + (scrolls ? 3 * Self.side(wide) + 60 + Self.hook + 24 : 3 * least + 20 + 8)
        return CGSize(width: wide, height: scrolls ? need : max(need, proposal.height ?? 0))
    }

    func placeSubviews(in room: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let left = room.height - high(subviews, room.width) - 3 * Self.under
        let side = max(least, min(Self.side(room.width), (left - 28) / 3)), between = max(10, min(30, (left - 3 * side - 8) / 2))
        var y = room.maxY
        for i in stride(from: subviews.count - 2, through: 0, by: -2) {
            let words = subviews[i].sizeThatFits(ProposedViewSize(width: room.width, height: nil)), boxes = i == 0 ? 4 : 5
            y -= side
            subviews[i + 1].place(at: CGPoint(x: room.minX, y: y), proposal: ProposedViewSize(width: CGFloat(boxes) * (side + Self.gap) - Self.gap, height: side))
            y -= Self.under + words.height + (scrolls && i == 0 ? Self.hook : 0)
            subviews[i].place(at: CGPoint(x: room.minX, y: y), proposal: ProposedViewSize(words))
            y -= between
        }
    }

    private func high(_ subviews: Subviews, _ wide: CGFloat) -> CGFloat {
        stride(from: 0, to: subviews.count, by: 2).reduce(0) { $0 + subviews[$1].sizeThatFits(ProposedViewSize(width: wide, height: nil)).height }
    }
}

extension Touch {
    /// Two strokes of a pencil, through the paper.
    static let scratch = Pencil.strokes.map { Bump(at: $0, strength: 0.3, sharpness: 0.75, lasts: Pencil.stroke) }
}
