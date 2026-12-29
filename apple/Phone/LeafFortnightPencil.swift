import SwiftUI

/// The pencil's on a string, and he's one of us, so he does it with his head.
struct Pencil: View {
    /// What he's doing, and when he started.
    enum Doing: Equatable { case hanging, crossing(Fortnight.Cross, box: Int, since: Date), refusing(box: Int, since: Date) }

    let issue: Issue
    let doing: Doing
    /// Where the string's pinned, how long it is, and where the boxes are.
    let pin: CGPoint, string: CGFloat, square: CGFloat
    let boxes: [CGRect]
    @State private var shut = false
    @State private var arrived = Date.distantPast
    @Environment(\.onTop) private var onTop
    @Environment(\.accessibilityReduceMotion) private var still

    static let high = 29
    /// When each stroke starts, and how long it takes.
    static let strokes = [0.24, 0.5], stroke = 0.17
    /// How much of each of them there is, this long after he started.
    static func drawn(_ age: Double) -> [Double] { strokes.map { min(1, max(0, (age - $0) / stroke)) } }
    /// It takes about this long to stop swinging.
    private static let sways = 3.4

    var body: some View {
        After(still || !onTop ? nil : max(since, arrived), Self.sways) { time in
            let now = place(at: time)
            if let who = issue.pencil {
                let feet = CGPoint(x: now.tip.x + sin(now.lean) * CGFloat(Self.high) * square, y: now.tip.y - cos(now.lean) * CGFloat(Self.high) * square)
                Path { path in
                    path.move(to: pin)
                    path.addLine(to: feet)
                }
                .stroke(Stock.blue, lineWidth: max(1.5, square * 0.5))
                Color(rgb: Ink.red).frame(width: square * 3, height: square * 3).position(pin)
                Printing(image: shut ? who.shut : who.open)
                    .frame(width: CGFloat(who.wide) * square, height: CGFloat(who.high) * square)
                    .rotationEffect(.radians(now.lean), anchor: UnitPoint(x: Issue.point, y: 1))
                    .position(x: now.tip.x + (0.5 - Issue.point) * CGFloat(who.wide) * square, y: now.tip.y - CGFloat(who.high) * square / 2)
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
        .task(id: onTop) {
            guard onTop else { return }
            if !still { arrived = .now }
            await Figure.blink { shut = $0 }
        }
    }

    private var since: Date { if case .crossing(_, _, let since) = doing { since } else if case .refusing(_, let since) = doing { since } else { .distantPast } }

    /// Where his point is, and how far over he's leaning, in radians.
    private func place(at time: Date) -> (tip: CGPoint, lean: CGFloat) {
        let age = time.timeIntervalSince(since), long = string + CGFloat(Self.high) * square
        // Turned to, he's still swinging. Let go of, he swings again.
        func hanging(_ age: Double, _ much: Double) -> (tip: CGPoint, lean: CGFloat) {
            let swing = still || !onTop || age > Self.sways ? 0 : much * sin(age * 2 * .pi / 1.15) * exp(-age / 0.9) * min(1, (Self.sways - age) / 0.5)
            return (CGPoint(x: pin.x - sin(swing) * long, y: pin.y + cos(swing) * long), swing)
        }
        guard !still, onTop, age < Self.sways else { return hanging(time.timeIntervalSince(arrived), 0.1) }
        let home = hanging(0, 0).tip
        func ease(_ t: Double) -> Double { let t = min(1, max(0, t)); return t * t * (3 - 2 * t) }
        func between(_ a: CGPoint, _ b: CGPoint, _ t: Double) -> CGPoint { CGPoint(x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t) }
        /// He hangs off the string, so his feet are always more or less towards the pin.
        func leaning(_ tip: CGPoint) -> CGFloat { atan2(pin.x - tip.x, tip.y - pin.y) * 0.7 }
        switch doing {
        case .hanging: return hanging(time.timeIntervalSince(arrived), 0.1)
        case .crossing(let cross, let box, _):
            guard boxes.indices.contains(box) else { return (home, 0) }
            func on(_ stroke: Int, _ much: Double) -> CGPoint {
                let all = cross.strokes[stroke], dot = all[min(all.count - 1, max(0, Int(much * Double(all.count - 1))))]
                return CGPoint(x: boxes[box].minX + dot.x * boxes[box].width, y: boxes[box].minY + dot.y * boxes[box].height)
            }
            let tip: CGPoint
            if age < Self.strokes[0] { tip = between(home, on(0, 0), ease(age / Self.strokes[0])) }
            else if age < Self.strokes[0] + Self.stroke { tip = on(0, (age - Self.strokes[0]) / Self.stroke) }
            else if age < Self.strokes[1] { tip = between(on(0, 1), on(1, 0), ease((age - Self.strokes[0] - Self.stroke) / (Self.strokes[1] - Self.strokes[0] - Self.stroke))) }
            else if age < Self.strokes[1] + Self.stroke { tip = on(1, (age - Self.strokes[1]) / Self.stroke) }
            else {
                let left = age - Self.strokes[1] - Self.stroke, back = ease(left / 0.42), swung = hanging(max(0, left - 0.3), boxes[box].midX < pin.x ? -0.16 : 0.16)
                return (between(on(1, 1), swung.tip, back), leaning(on(1, 1)) * (1 - back) + swung.lean * back)
            }
            return (tip, leaning(tip))
        case .refusing(let box, _):
            guard boxes.indices.contains(box) else { return (home, 0) }
            // He gets as far as looking at it, and shakes his head.
            let to = between(home, CGPoint(x: boxes[box].midX, y: boxes[box].midY), 0.16), out = ease(age / 0.16) * (1 - ease((age - 0.75) / 0.4))
            let shake = age > 0.14 && age < 0.82 ? 0.17 * sin((age - 0.14) * 2 * .pi / 0.17) * min(1, (0.82 - age) / 0.2) : 0
            let tip = between(home, to, out)
            return (CGPoint(x: tip.x - shake * long * 0.12, y: tip.y), leaning(tip) * out + shake)
        }
    }
}

extension Issue {
    /// 6. The museum's ninth visitor, the other way up.
    var pencil: Linocut? {
        Linocut.once("pencil") {
            guard let him = Lino(Squares(roster.noun(on: 9).pixels.map { $0 == 0 ? nil : roster.palette[Int($0)] }).image()) else { return nil }
            return Linocut(him.turned, shut: him.shut().turned)
        }
    }
    /// How far across the drawing of him the point is.
    static let point = 0.4375
}
