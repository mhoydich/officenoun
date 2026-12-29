import SwiftUI

/// Two frames, for two people. The second one doesn't know what the first one said.
struct LeafHang: View {
    let issue: Issue
    /// Which pair's in the frames, and how far they've ducked down in them, in squares.
    @State private var pair: Int?
    @State private var sunk = 0
    /// Whether it was a finger on this very page that put the first plate on. It isn't there for anybody else, and it isn't there when you come back.
    @State private var mine = false
    @State private var hammered: [Choosing.Person: Date] = [:]
    @AccessibilityFocusState private var listening: Bool
    @Environment(\.onTop) private var onTop
    @Environment(\.leaf) private var leaf
    @Environment(\.displayScale) private var dots
    @Environment(\.dynamicTypeSize) private var type
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        Printed(number: 4, big: "which would you hang?") {
            Line(says: issue.choosing.says, all: ["good eye. hand it over, and don’t say which.", "the same one. you could share a wall."])
                .accessibilityHidden(true)
                // This is the one that gets heard. If the line had it, there'd be a hole in a picture of the page.
                .overlay { Color.clear.accessibilityElement().accessibilityLabel(issue.choosing.says).accessibilityFocused($listening) }
                .padding(.top, 12)
            wall.frame(height: type.isAccessibilitySize ? leaf.width * 1.3 : nil).padding(.top, 16).padding(.bottom, 22)
        }
        .onChange(of: issue.choosing.step) { step(issue.choosing.step) }
        .onChange(of: onTop) { if !onTop { forget() } }
        .onDisappear { forget() }
        // The phone takes a picture of its own when you go off and do something else, and anybody can look at those.
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.willResignActiveNotification)) { _ in forget() }
        .task(id: onTop ? issue.choosing.step : nil) {
            guard onTop, let wait = issue.choosing.lasts else { return }
            try? await Task.sleep(for: .seconds(wait))
            if !Task.isCancelled { issue.choosing.next() }
        }
        .task(id: issue.choosing.pair) { await change() }
    }

    /// One's as high and as far left as it'll go, and the other's as low and as far right, the way people hang things.
    private var wall: some View {
        GeometryReader { room in
            let gap: CGFloat = 16, wide = CGFloat(Hung.wide), high = CGFloat(Hung.high)
            let beside = min((room.size.width - gap) / wide / 2, room.size.height / high), above = min(room.size.width / wide, (room.size.height - gap) / high / 2)
            let square = (max(1, max(beside, above)) * dots).rounded(.down) / dots
            let hung = issue.choosing.hung(of: issue.everybody.count), old = pairShown
            ZStack(alignment: .topLeading) {
                Color.clear
                ForEach(Choosing.Side.allCases, id: \.self) { side in
                    let one = side == .left ? old.left : old.right, name = issue.everybody[side == .left ? hung.left : hung.right]
                    Hung(who: one.who, ink: one.ink, square: square, sunk: sunk, plates: Choosing.Person.allCases.filter { issue.choosing.shows($0, on: side, looking: onTop && mine) }, hammered: still ? [:] : hammered)
                        .contentShape(Rectangle())
                        .onTapGesture { touch(side) }
                        .accessibilityElement(children: .ignore)
                        .accessibilityLabel("the " + name)
                        .accessibilityValue(told(side))
                        .accessibilityAddTraits(.isButton)
                        .accessibilityAction { touch(side) }
                        .offset(x: side == .left ? 0 : room.size.width - wide * square, y: side == .left ? 0 : room.size.height - high * square)
                }
            }
        }
    }

    private var pairShown: (left: Portrait, right: Portrait) {
        var it = issue.choosing
        // They're still on their way down, and the new ones aren't up yet.
        if let pair { it = it.before(pair) }
        let hung = it.hung(of: issue.everybody.count), left = issue.portrait(issue.everybody[hung.left], besides: nil)
        return (left, issue.portrait(issue.everybody[hung.right], besides: left.ink))
    }

    /// Whose plates are on it, once it's all right to say.
    private func told(_ side: Choosing.Side) -> String {
        guard issue.choosing.step == .both else { return "" }
        let on = Choosing.Person.allCases.filter { issue.choosing.shows($0, on: side, looking: false) }
        return on.count == 2 ? "both plates" : on.first.map { $0 == .first ? "the first plate" : "the second plate" } ?? "no plate"
    }

    private func touch(_ side: Choosing.Side) {
        if issue.choosing.step == .first { mine = true }
        if issue.choosing.step == .both { pair = issue.choosing.pair }
        issue.choosing.touch(side)
    }

    private func step(_ step: Choosing.Step) {
        guard onTop else { return }
        switch step {
        case .plate, .reply, .both:
            hammered[step == .reply ? .second : .first] = .now
            // Both sides sound the same, on purpose.
            issue.band.play("plate", 0.42)
            issue.band.play("plate", 0.5, bend: 1.05, after: Hung.second)
            issue.touch.feel(Touch.plate)
            if step == .both { listening = true }
        case .handover:
            mine = false
            // Whoever's listening gets moved off the one they picked, or it'd be the first thing the next person hears.
            listening = true
        case .first: break
        }
    }

    /// Turned over, or put down. If the first plate was still on, it isn't now.
    private func forget() {
        mine = false
        if issue.choosing.step == .plate { issue.choosing.next() }
    }

    /// They get their heads down, and two other people stand up.
    private func change() async {
        guard pair != nil, onTop, !still else { return pair = nil }
        for down in stride(from: 0, through: Hung.inside, by: 3) { sunk = down; try? await Task.sleep(for: .milliseconds(16)) }
        pair = nil
        try? await Task.sleep(for: .milliseconds(90))
        for down in stride(from: Hung.inside, through: 0, by: -2) { sunk = down; try? await Task.sleep(for: .milliseconds(16)) }
        sunk = 0
    }
}

/// Something the page says that changes as you go. It takes up as much room as the longest thing it could say, so nothing under it moves.
struct Line: View {
    let says: String
    let all: [String]
    var body: some View {
        ZStack(alignment: .topLeading) {
            ForEach(all, id: \.self) { Text($0).told().hidden() }
            Text(says).told()
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(says)
    }
}

/// Somebody's portrait, and the ink that shows them off.
struct Portrait { let who: Linocut?, ink: UInt32 }

extension Issue {
    /// Whichever ink's furthest from the colours round the edge of them, but not the one next door's got. Never the yellow, or you'd lose the plates.
    func portrait(_ name: String, besides other: UInt32?) -> Portrait {
        Portrait(who: plain(name), ink: Self.inks(for: name) { Lino(who(name)?.poses.standing) }.first { $0 != other } ?? 0xc3ccef)
    }

    private static var picked: [String: [UInt32]] = [:]
    private static func inks(for name: String, _ drawing: () -> Lino?) -> [UInt32] {
        if let known = picked[name] { return known }
        guard let edge = drawing()?.edge else { return [] }
        func far(_ ink: UInt32) -> Double {
            let all = edge.map { other in
                let red = Double((ink >> 16) & 255) - Double((other >> 16) & 255), green = Double((ink >> 8) & 255) - Double((other >> 8) & 255), blue = Double(ink & 255) - Double(other & 255)
                return (red * red * 2 + green * green * 4 + blue * blue * 2).squareRoot()
            }.sorted()
            return all.prefix(max(1, all.count / 3)).reduce(0, +)
        }
        let made = [UInt32](arrayLiteral: 0x79d3bd, 0xc92c12, 0xff9fb0, 0xc3ccef, 0x13204d).map { ($0, far($0)) }.sorted { $0.1 > $1.1 }.map(\.0)
        picked[name] = made
        return made
    }
}

extension Touch {
    /// A small hammer, twice.
    static let plate = [Bump(strength: 0.46, sharpness: 0.85), Bump(at: 0.17, strength: 0.6, sharpness: 0.8)]
}
