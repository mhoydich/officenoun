import SwiftUI

/// What's on the posters after hours. They all go on by themselves in the dark, whether or not anybody's looking.

/// Two rings and a lamp, at it without anybody holding them.
struct Rally: View {
    let still: Bool

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 30, paused: still)) { time in
            Canvas { canvas, size in Self.paint(&canvas, size, still ? 0.42 : time.date.timeIntervalSinceReferenceDate) }
        }
        .background(Color(rgb: 0x030409))
    }

    private static let shot = 0.94, ring = 25.0, puck = 9.0, wall = 15.0
    /// Where it's hit, near end and far end by turns, as parts of the poster. The third one goes off the wall.
    private static let hits: [(x: Double, y: Double)] = [(0.34, 0.34), (0.74, 0.5), (0.4, 0.52), (0.68, 0.36), (0.31, 0.46), (0.75, 0.32)]
    private static let warm = Color(rgb: 0xffe9bd), blue = Color(rgb: 0x4d9dff), amber = Color(rgb: 0xffae52)

    static func paint(_ canvas: inout GraphicsContext, _ size: CGSize, _ time: Double) {
        let count = hits.count, turns = time / shot, now = Int(turns.rounded(.down)), part = turns - Double(now)
        func hit(_ i: Int) -> CGPoint { let h = hits[((i % count) + count) % count]; return CGPoint(x: h.x * size.width, y: h.y * size.height) }
        func far(_ i: Int) -> Bool { !i.isMultiple(of: 2) }

        // The lamp. It leaves in a hurry and gets there a bit later than it wanted.
        let a = hit(now), b = hit(now + 1), along = 1 - pow(1 - part, 1.4), banked = ((now % count) + count) % count == 2
        var lamp = CGPoint(x: a.x + (b.x - a.x) * along, y: a.y + (b.y - a.y) * along)
        if banked {
            let edge = wall + puck, up = a.y - edge, down = b.y - edge, turn = up / (up + down)
            lamp.y = along < turn ? a.y - up * along / turn : edge + down * (along - turn) / (1 - turn)
        }

        // Everything else is only there because the lamp's near it.
        func lit(_ near: Double, _ reach: Double, _ low: Double) -> GraphicsContext.Shading {
            .radialGradient(Gradient(colors: [warm.opacity(near), warm.opacity(low + (near - low) * 0.3), warm.opacity(low)]), center: lamp, startRadius: 0, endRadius: reach)
        }
        canvas.fill(Path(CGRect(origin: .zero, size: size)), with: .radialGradient(Gradient(colors: [Color(rgb: 0x2b3a5c).opacity(0.75), .clear]), center: lamp, startRadius: 0, endRadius: 150))
        var dots = Path()
        for x in stride(from: 9.0, to: size.width - wall, by: 15) { for y in stride(from: wall + 13, to: size.height, by: 15) { dots.addEllipse(in: CGRect(x: x, y: y, width: 1.4, height: 1.4)) } }
        canvas.fill(dots, with: lit(0.7, 130, 0.05))
        var lines = Path()
        lines.move(to: CGPoint(x: 0, y: wall))
        lines.addArc(tangent1End: CGPoint(x: size.width - wall, y: wall), tangent2End: CGPoint(x: size.width - wall, y: size.height), radius: 34)
        lines.addLine(to: CGPoint(x: size.width - wall, y: size.height))
        lines.move(to: CGPoint(x: size.width * 0.54, y: wall))
        lines.addLine(to: CGPoint(x: size.width * 0.54, y: size.height))
        canvas.stroke(lines, with: lit(1, 170, 0.2), lineWidth: 1.5)

        // Each ring's on its way from the last one it hit to the next one it'll have to.
        for other in [false, true] {
            let last = far(now) == other ? now : now - 1, from = hit(last), to = hit(last + 2), way = (turns - Double(last)) / 2
            let ease = way * way * (3 - 2 * way), side = other ? 1.0 : -1.0, back = side * (ring + puck + 18 * sin(.pi * way))
            let middle = CGPoint(x: min(size.width - wall - ring - 3, from.x + (to.x - from.x) * ease + back), y: from.y + (to.y - from.y) * ease), tint = other ? amber : blue, flare = exp(-way * 2 * shot / 0.16)
            let round = CGRect(x: middle.x - ring, y: middle.y - ring, width: ring * 2, height: ring * 2)
            canvas.fill(Path(ellipseIn: round.insetBy(dx: -34, dy: -34)), with: .radialGradient(Gradient(colors: [tint.opacity(0.26 + 0.4 * flare), .clear]), center: middle, startRadius: ring * 0.6, endRadius: ring + 34))
            canvas.fill(Path(ellipseIn: round), with: .color(Color(rgb: 0x030409).opacity(0.62)))
            canvas.fill(Path(ellipseIn: round), with: .color(tint.opacity(0.13)))
            canvas.stroke(Path(ellipseIn: round), with: .color(tint), lineWidth: 2.4 + 1.4 * flare)
            // It rings.
            let wide = ring + 150 * way
            if way < 0.5 { canvas.stroke(Path(ellipseIn: CGRect(x: from.x - wide, y: from.y - wide, width: wide * 2, height: wide * 2)), with: .color(tint.opacity(0.3 * (1 - way * 2))), lineWidth: 5) }
        }
        canvas.fill(Path(ellipseIn: CGRect(x: lamp.x - 46, y: lamp.y - 46, width: 92, height: 92)), with: .radialGradient(Gradient(colors: [warm.opacity(0.75), warm.opacity(0.16), .clear]), center: lamp, startRadius: puck * 0.7, endRadius: 46))
        canvas.fill(Path(ellipseIn: CGRect(x: lamp.x - puck, y: lamp.y - puck, width: puck * 2, height: puck * 2)), with: .radialGradient(Gradient(colors: [.white, warm]), center: lamp, startRadius: 0, endRadius: puck))
    }
}

/// Somebody's glasses in the dark. Then the lamp comes on, and it's a watermelon.
struct Arrival: View {
    let still: Bool
    private let people: [Newcomer]
    @State private var turn = 0
    @State private var lit = true

    init(folder: URL, roster: Roster, still: Bool) {
        self.still = still
        let intake = try? Intake(reading: folder.appendingPathComponent("Heads.json"))
        people = ["watermelon", "trash can", "piano", "cactus", "robot"].compactMap { name in intake.flatMap { all in all.heads.first { $0.name == name }.map { Newcomer($0, all, roster) } } }
    }

    var body: some View {
        GeometryReader { space in
            let square = (space.size.height / 28).rounded(), middle = CGPoint(x: (space.size.width * 0.7).rounded(), y: 12)
            ZStack(alignment: .topLeading) {
                Color(rgb: 0x05060c)
                if people.indices.contains(turn) {
                    let who = people[turn], columns = Double(who.columns.lowerBound + who.columns.upperBound + 1) / 2
                    let place = CGPoint(x: middle.x - columns * square, y: middle.y + 22 - Double(who.top) * square)
                    RadialGradient(colors: [Look.color(who.wall * 1.9 + 0.05), Look.color(who.wall * 0.7), .clear], center: UnitPoint(x: middle.x / space.size.width, y: 0.3), startRadius: 0, endRadius: space.size.width * 0.52).opacity(lit ? 1 : 0)
                    drawn(who.poses.standing, square).offset(x: place.x, y: place.y).opacity(lit ? 1 : 0)
                    // It's all there is of anybody until the lamp's on.
                    drawn(who.secret.standing, square).offset(x: place.x, y: place.y).opacity(lit ? 0 : 0.8)
                }
                Lamp(width: 120, lit: lit).position(x: middle.x, y: middle.y - 1)
            }
            .frame(width: space.size.width, height: space.size.height, alignment: .topLeading)
            .animation(still ? nil : .lamp(lit), value: lit)
        }
        .task {
            guard !still, !people.isEmpty else { return }
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(3.4))
                lit = false
                try? await Task.sleep(for: .seconds(0.5))
                turn = (turn + 1) % people.count
                try? await Task.sleep(for: .seconds(1.1))
                lit = true
            }
        }
    }

    @ViewBuilder private func drawn(_ image: CGImage?, _ square: CGFloat) -> some View {
        if let image { Image(decorative: image, scale: 1).resizable().interpolation(.none).frame(width: square * 32, height: square * 32) }
    }
}

#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
/// Five of them on a sofa in the dark, all looking at their phones. Then something happens on the television.
struct Lookers: View {
    let still: Bool
    @State private var up = false
    /// Who's in tonight, and the colour the television gave them.
    private static let people: [(day: Int, color: UInt32)] = [(38, 0xb8b8ef), (54, 0x81ddc7), (67, 0xffc446), (71, 0xff704e), (30, 0x9de07c)]

    var body: some View {
        GeometryReader { space in
            let square = (space.size.width / 104 * 2).rounded() / 2, apart = space.size.width / 5.4
            ZStack(alignment: .topLeading) {
                Color(rgb: 0x05060c)
                // Whatever that was, it lit up the whole room.
                EllipticalGradient(colors: [Color(rgb: 0x9cc4ff).opacity(0.62), Color(rgb: 0x4c6cc0).opacity(0.24), .clear], center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5)
                    .frame(width: space.size.width * 1.5, height: space.size.height * 1.5).position(x: space.size.width / 2, y: 0).opacity(up ? 1 : 0.16)
                ForEach(Array(Self.people.enumerated()), id: \.offset) { i, who in
                    Looker(day: who.day, color: who.color, up: up, square: square).offset(x: space.size.width / 2 + (Double(i) - 2) * apart - square * 14.5, y: i.isMultiple(of: 2) ? 8 : 15)
                }
            }
            .frame(width: space.size.width, height: space.size.height, alignment: .topLeading)
        }
        .task {
            guard !still else { return up = true }
            while !Task.isCancelled {
                try? await Task.sleep(for: .seconds(3.6))
                withAnimation(.easeOut(duration: 0.08)) { up = true }
                try? await Task.sleep(for: .seconds(1.7))
                withAnimation(.easeInOut(duration: 0.9)) { up = false }
            }
        }
    }

    /// One of them, lit by whatever they're looking at.
    private struct Looker: View {
        let day: Int, color: UInt32
        let up: Bool
        let square: CGFloat

        var body: some View {
            ZStack {
                Circle().fill(RadialGradient(colors: [Color(rgb: color).opacity(0.7), Color(rgb: color).opacity(0.2), .clear], center: .center, startRadius: 0, endRadius: square * 17)).frame(width: square * 34, height: square * 34).offset(y: square * 9)
                face(up ? .up : .down).overlay {
                    ZStack {
                        LinearGradient(stops: [.init(color: Color(rgb: Horse.mix(color, 0x05060c, 0.86)), location: 0.1), .init(color: Color(rgb: color), location: 0.66)], startPoint: .top, endPoint: .bottom).opacity(up ? 0 : 1)
                        LinearGradient(stops: [.init(color: Color(rgb: 0xdcebff), location: 0.2), .init(color: Color(rgb: Horse.mix(color, 0x203060, 0.4)), location: 0.75)], startPoint: .top, endPoint: .bottom).opacity(up ? 1 : 0)
                    }
                    .mask { face(.ahead) }
                    .blendMode(.multiply)
                }
                .compositingGroup()
            }
            .frame(width: square * 32, height: square * 32)
        }

        @ViewBuilder private func face(_ eyes: Horse.Eyes) -> some View {
            if let drawn = Horse.noun(day, eyes: eyes) { Image(decorative: drawn, scale: 1).resizable().interpolation(.none) }
        }
    }
}
#endif
