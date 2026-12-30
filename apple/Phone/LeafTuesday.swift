import SwiftUI

/// The office clock. Push the big hand round and the day goes by. Push it back and the day undoes itself.
struct LeafTuesday: View {
    let issue: Issue
    @Environment(\.leaf) private var leaf
    @Environment(\.onTop) private var onTop
    @Environment(\.scrolls) private var scrolls
    @Environment(\.dynamicTypeSize) private var type
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.accessibilityVoiceOverEnabled) private var spoken

    /// Nothing gets on with it by itself for anybody who'd rather it didn't, or who can't see it going.
    private var calm: Bool { still || spoken }
    /// It winds itself up to the start of the day when you get here. For them, it's already wound.
    private var day: Tuesday { calm && !issue.tuesday.opened ? .ready : issue.tuesday }

    var body: some View {
        Printed(number: 7, big: "a tuesday in 2027.") {
            Now(day: day)
            Office(issue: issue, day: day, calm: calm)
                .frame(minHeight: !scrolls ? 0 : leaf.width * (type.isAccessibilitySize ? 1.25 : 0.6))
                .padding(.top, Leaf.gap).padding(.horizontal, -Leaf.margin)
        }
        // With the biggest lettering the page goes up and down, but not while somebody's got hold of the clock.
        .scrollDisabled(issue.tuesday.held)
        .task(id: onTop) {
            guard onTop else { return }
            issue.band.warm([.tick, .tock, .on, .off, .step])
            if calm, !issue.tuesday.opened { issue.tuesday = .ready }
        }
    }
}

/// What time it is, and what that means. It's always as tall as the longest of them, so the window under it stays put.
private struct Now: View {
    let day: Tuesday
    var body: some View {
        ZStack(alignment: .topLeading) {
            ForEach(Tuesday.moments, id: \.at) { said($0.clock, $0.says).hidden() }
            if let moment = day.moment { said(moment.clock, moment.says) } else { Text(day.says).told() }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel((day.moment.map { $0.clock + ". " } ?? "") + day.says)
    }

    private func said(_ clock: String, _ says: String) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(clock).font(Look.bold(20, .body)).foregroundStyle(Stock.gold)
            Text(says).told()
        }
    }
}

/// The window, the clock hanging in front of it, and your finger on the hand.
private struct Office: View {
    let issue: Issue
    let day: Tuesday
    let calm: Bool
    /// Where the finger last was, round from the top, in turns.
    @State private var finger: Double?
    @State private var pushing = false
    /// It's nothing again however the finger goes, even if the phone rings.
    @GestureState private var touching = false
    @State private var rang = 0.0
    @State private var said: String?
    @Environment(\.onTop) private var onTop

    var body: some View {
        GeometryReader { room in
            let plan = Pane(size: room.size)
            ZStack(alignment: .topLeading) {
                // The morning comes up over the lot of them.
                if !day.lit { NightShift(issue: issue, day: day, calm: calm, plan: plan) }
                Sky(minutes: day.minutes, dark: !day.lit && day.minutes < Tuesday.dawn, plan: plan)
                WallClock(lit: day.lit, big: day.big, small: day.small, radius: plan.radius)
                    .contentShape(Circle().inset(by: -14))
                    .gesture(push(plan.radius))
                    .position(plan.middle)
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel("the office clock")
                    .accessibilityValue(said ?? day.clock)
                    .accessibilityAdjustableAction { way in say(issue.tuesday.nudge(way == .increment ? 1 : -1)) }
                    .accessibilityAction(named: "on to the next line") { skip(1) }
                    .accessibilityAction(named: "back to the last one") { skip(-1) }
            }
        }
        .background {
            TimelineView(.animation(paused: !onTop || !day.moves(calm: calm))) { time in
                Color.clear.onChange(of: time.date) { old, new in if onTop { ring(issue.tuesday.pass(new.timeIntervalSince(old), calm: calm)) } }
            }
        }
        .onChange(of: onTop) { if !onTop { stop() } }
        .onChange(of: touching) { if !touching { stop() } }
    }

    private func push(_ radius: CGFloat) -> some Gesture {
        DragGesture(minimumDistance: 0)
            .updating($touching) { _, touching, _ in touching = true }
            .onChanged { drag in
                (issue.held, said) = (true, nil)
                let x = drag.location.x - radius, y = drag.location.y - radius
                // Right by the pin, a hair's movement would be half an hour.
                guard hypot(x, y) > radius * 0.14 else { return finger = nil }
                let at = atan2(x, -y) / (2 * .pi)
                guard let last = finger else { return finger = at }
                if !pushing, hypot(drag.translation.width, drag.translation.height) < 3 { return }
                if !pushing { pushing = true; issue.tuesday.take() }
                finger = at
                let turn = at - last - (at - last).rounded()
                if abs(turn) < 0.4 { issue.tuesday.push(turn) }
            }
            .onEnded { _ in
                if !pushing { issue.tuesday.tap() }
                stop()
            }
    }

    private func stop() {
        if pushing { issue.tuesday.letGo() }
        (pushing, finger, issue.held) = (false, nil, false)
    }

    private func ring(_ rings: [Tuesday.Ring]) {
        for ring in rings {
            switch ring {
            case .tick:
                // Fast enough and they'd run together, so there's a limit.
                let now = CACurrentMediaTime()
                guard now - rang > 0.03 else { break }
                rang = now
                issue.band.play(.tick, 0.32)
                issue.touch.feel(Touch.minute)
            case .tock:
                issue.band.play(.tock, 0.28)
                issue.touch.feel(Touch.hour)
            case .on:
                issue.band.play(.on, 0.42)
                issue.touch.feel(Touch.lamp)
            case .off:
                issue.band.play(.off, 0.25)
                issue.touch.feel(Touch.off)
            }
        }
    }

    /// Five minutes at a time, by voice. The line only gets read when it's a new one.
    private func say(_ rings: [Tuesday.Ring]) {
        ring(rings)
        let day = issue.tuesday
        said = day.clock + (rings.contains(.tock) || rings.contains(.off) || day.owl != nil ? ". " + day.says : "")
        if let owl = day.owl { said? += owl.way == 0.5 ? " the owl’s holding up his lamp, and both robots are in party hats." : " the owl’s about, with his lamp." }
    }

    private func skip(_ way: Int) {
        say(issue.tuesday.skip(way))
        AccessibilityNotification.Announcement(said ?? "").post()
    }
}

/// Where things are, behind the glass and in front of it.
struct Pane: Equatable {
    let size: CGSize
    /// The clock, and how far it is from the middle of it to the edge.
    var radius: CGFloat { min(size.width * 0.33, size.height * 0.258) }
    var middle: CGPoint { CGPoint(x: size.width / 2, y: size.height * 0.146 + radius) }
    var sea: CGFloat { (size.height * 0.105).rounded() }
}

extension Touch {
    /// One tooth of the wheel, and then the catch dropping in at one of the five.
    static let minute = [Bump(strength: 0.34, sharpness: 0.85)]
    static let hour = [Bump(strength: 0.85, sharpness: 0.45), Bump(at: 0.008, strength: 0.3, sharpness: 0.3, lasts: 0.06)]
}
