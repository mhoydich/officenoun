import SwiftUI

/// The cover: five stories, and the owl, who's got to it first.
struct LeafCover: View {
    let issue: Issue
    @Environment(\.leaf) private var leaf
    @Environment(\.onTop) private var onTop
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        Group {
            if type.isAccessibilitySize {
                ScrollView { printed }.scrollBounceBehavior(.basedOnSize)
            } else {
                printed.frame(height: leaf.height)
            }
        }
        // Come back to him later and it's forgotten.
        .task(id: onTop) {
            let was = issue.reader
            guard onTop, was.asked > 0 else { return }
            try? await Task.sleep(for: .seconds(0.7))
            if !Task.isCancelled, issue.reader == was { issue.reader.forgive() }
        }
    }

    private var printed: some View {
        VStack(alignment: .leading, spacing: 0) {
            let huge = type.isAccessibilitySize
            (huge ? AnyLayout(VStackLayout(alignment: .leading, spacing: 0)) : AnyLayout(HStackLayout(spacing: 12))) {
                Text("office noun quarterly")
                if !huge { Spacer(minLength: 0) }
                Text("issue 01 · winter 2027")
            }
            .small().lineLimit(1).minimumScaleFactor(0.6).padding(.top, 14)
            // Three lines on nearly any phone, and everybody else moves up for them. A short one's better off with two, right the way across.
            let three = leaf.height > leaf.width * 1.8 && !huge
            Title(lines: three ? 3 : 2, wide: leaf.width - Leaf.margin * 2, whole: huge).padding(.top, 14).layoutPriority(1)
            Text("five short guides to work and money.").told().padding(.top, 8)
            Six(issue: issue, wide: leaf.width - Leaf.margin * 2, squares: three ? 33 : 30).padding(.top, 18).padding(.bottom, 16)
        }
        .padding(.horizontal, Leaf.margin)
    }
}

/// As big as there's room for, which is most of the cover, with a sticker on it. Somebody stuck that on after it was printed, and not very straight.
private struct Title: View {
    let lines: Int
    let wide: CGFloat
    /// Nothing else on the page needs the room.
    let whole: Bool
    /// How wide the widest of them is, and how far it is from one to the next, for every point of lettering. There's no tail on any of these letters to get in the way.
    private var across: CGFloat { lines == 3 ? 2.52 : 4.54 }
    private let down: CGFloat = 0.84

    var body: some View {
        let tall = wide / across * down * CGFloat(lines)
        GeometryReader { room in
            let size = min(room.size.width / across, room.size.height / (down * CGFloat(lines))), words = lines == 3 ? ["the", "2027", "desk."] : ["the 2027", "desk."]
            // In the gap that's left beside the shortest of them.
            let gap = CGPoint(x: (room.size.width + size * (lines == 3 ? 1.62 : 2.6)) / 2, y: size * (lines == 3 ? 0.44 : 1.36))
            VStack(alignment: .leading, spacing: 0) {
                ForEach(words, id: \.self) { Text($0).font(.custom("Jost-Bold", fixedSize: size)).fixedSize().frame(height: size * down) }
            }
            .foregroundStyle(Stock.rose)
            .overlay(alignment: .topLeading) { sticker(lines == 3 ? size : size * 1.35).rotationEffect(.degrees(-7)).position(gap) }
        }
        .frame(minHeight: whole ? tall : 0, maxHeight: tall)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("the 2027 desk. $0.00, take one.")
        .accessibilityAddTraits(.isHeader)
    }

    private func sticker(_ size: CGFloat) -> some View {
        VStack(spacing: -size * 0.04) {
            Text("$0.00").font(.custom("Jost-Bold", fixedSize: size * 0.28))
            Text("take one").font(.custom("Jost-Bold", fixedSize: size * 0.155))
        }
        .fixedSize()
        .foregroundStyle(Stock.blue)
        .padding(.horizontal, size * 0.13).padding(.vertical, size * 0.06)
        .background(Stock.gold)
    }
}

/// Two rows of three. Five of them are stories, and the sixth would like some quiet.
private struct Six: View {
    let issue: Issue
    let wide: CGFloat
    /// How many it is across a frame.
    let squares: CGFloat
    @Environment(\.displayScale) private var dots
    @Environment(\.dynamicTypeSize) private var type
    @ScaledMetric(relativeTo: .body) private var grown: CGFloat = 1
    private let gap: CGFloat = 11
    private static let stories: [(name: String, paper: Stock)] = [("get in", .mint), ("pathways", .yellow), ("9 to 5", .cream), ("squads", .pink), ("exits", .red)]

    var body: some View {
        // With the biggest lettering they go in twos, so there's room for their names.
        let columns = type.isAccessibilitySize ? 2 : 3, rows = 6 / columns
        let across = (wide - gap * CGFloat(columns - 1)) / CGFloat(columns), name = 24 * grown
        // Everybody's squares are the same size, or somebody would look like he was standing further off. The bin's the tallest.
        let square = (across / squares * dots).rounded(.down) / dots, least = square * 41
        GeometryReader { room in
            let tall = max(least, (room.size.height - gap * CGFloat(rows - 1)) / CGFloat(rows) - name)
            VStack(spacing: gap) {
                ForEach(0..<rows, id: \.self) { row in
                    HStack(spacing: gap) { ForEach(0..<columns, id: \.self) { one(row * columns + $0, square, tall, name).frame(width: across) } }
                }
            }
        }
        .frame(minHeight: (least + name) * CGFloat(rows) + gap * CGFloat(rows - 1))
    }

    private func who(_ story: Int) -> Linocut? {
        switch story {
        case 0: issue.looker
        case 1: issue.bin
        case 2: issue.plain("robot")
        case 3: issue.plain("basketball")
        default: issue.plain("ghost")
        }
    }

    @ViewBuilder private func one(_ i: Int, _ square: CGFloat, _ tall: CGFloat, _ name: CGFloat) -> some View {
        if i < 5 {
            let story = Self.stories[i], page = 3 + i * 2
            Button { issue.wanted = page } label: { Named(name: story.name, line: name) }
                .buttonStyle(CoverFrame(ink: story.paper.paper, who: who(i), square: square, tall: tall, hushed: issue.reader.hushing))
                .accessibilityLabel("\(story.name), page \(page)")
        } else {
            VStack(alignment: .leading, spacing: 0) {
                CoverOwl(reader: issue.reader, square: square).frame(height: tall).background(Stock.sky).clipped()
                Named(name: issue.reader.says, line: name)
            }
            .contentShape(Rectangle())
            .onTapGesture { issue.reader.touch() }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(issue.reader.pose == .back ? "the owl, with his back to you" : "the owl, reading his own copy")
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { issue.reader.touch() }
            .modifier(Hushing(issue: issue))
        }
    }
}

private struct Named: View {
    let name: String
    let line: CGFloat
    var body: some View { Text(name).font(Look.bold(16, .body)).lineLimit(1).minimumScaleFactor(0.7).frame(height: line) }
}

/// A frame with a story in it. Whoever's standing there jumps when you touch it, and when the owl says shh they all get their heads down.
private struct CoverFrame: ButtonStyle {
    let ink: Color, who: Linocut?, square: CGFloat, tall: CGFloat, hushed: Bool
    @Environment(\.accessibilityReduceMotion) private var still

    func makeBody(configuration: Configuration) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Standing(who: who, square: square, up: still ? 0 : configuration.isPressed ? 2 : hushed ? -3 : 0, hops: false)
                .frame(height: tall).background(ink).clipped()
            configuration.label
        }
        .contentShape(Rectangle())
    }
}

/// What he does about it, and when. Only while somebody's looking at him.
private struct Hushing: ViewModifier {
    let issue: Issue
    @Environment(\.onTop) private var onTop

    func body(content: Content) -> some View {
        content
            .task(id: onTop ? issue.reader : nil) {
                guard onTop, let wait = issue.reader.lasts else { return }
                try? await Task.sleep(for: .seconds(wait))
                if !Task.isCancelled { issue.reader.next() }
            }
            .onChange(of: issue.reader.pose) { if onTop { heard(issue.reader.pose) } }
    }

    private func heard(_ pose: Reader.Pose) {
        if issue.reader.hushing {
            issue.band.play("shh", 0.3, bend: pose == .round ? 0.93 : 1)
            issue.touch.feel(Touch.shush)
            AccessibilityNotification.Announcement("shh.").post()
        } else if pose == .back, issue.reader.asked == 3 {
            issue.band.play("step-1", 0.3)
            issue.band.play("step-2", 0.25, after: 0.13)
            AccessibilityNotification.Announcement("he’s turned his back on you.").post()
        }
    }
}

extension Touch {
    /// Somebody else's breath.
    static let shush = [Bump(strength: 0.22, sharpness: 0.9, lasts: 0.42)]
}
