import SwiftUI

/// Everybody in line, one in front of you at a time, up against the museum's wall with a lamp over them.
struct Parade: View, Animatable {
    /// Between two whole numbers, one of them's leaving and one's walking in.
    var turn: Double
    /// How many steps they've taken towards you. Four and they're here.
    var steps: Double
    let desk: Reception
    let spot: Spot
    let still: Bool

    nonisolated var animatableData: AnimatablePair<Double, Double> {
        get { AnimatablePair(turn, steps) }
        set { (turn, steps) = (newValue.first, newValue.second) }
    }

    /// Far off, then nearer with every step.
    private var near: Double { still ? 1 : 0.4 + 0.15 * steps }
    private var walking: Bool { !still && (desk.walking || abs(steps - steps.rounded()) > 0.03) }

    var body: some View {
        let first = max(0, Int(turn.rounded(.down))), last = Int(turn.rounded(.up)), part = turn - Double(first)
        let places = (first...last).compactMap { place in who(place).map { (place: place, who: $0) } }
        let a = places.first?.who.wall ?? Look.wall(.thing), b = places.last?.who.wall ?? a, wall = a + (b - a) * part
        ZStack(alignment: .topLeading) {
            Backdrop(wall: wall, spot: spot, lit: desk.lit, warmth: desk.warmth, still: still)
            Burning(desk: desk, spot: spot, warmth: desk.warmth, still: still)
            // Until the lamp's on there's nothing in here but a pair of glasses.
            Color(rgb: 0x030409).opacity(desk.lit ? 0 : 0.95).animation(still ? .easeOut(duration: 0.3) : .lamp(desk.lit), value: desk.lit).across(spot)
            if let front = part < 0.5 ? places.first : places.last {
                // The light gets narrower as the lamp burns down.
                TimelineView(.animation(minimumInterval: 0.25, paused: desk.phase != .playing)) { _ in Air(scene: scene(front.who, x: slide(front.place)), breeze: desk.breeze) }
                    .frame(height: spot.size.height).across(spot)
            }
            ForEach(places, id: \.place) { place, who in
                let frame = spot.frame(who), there = desk.phase == .playing
                ZStack {
                    // Whoever has to guess might still be looking, so until it's started this is all there is.
                    person(who.secret, frame.width, lit: true).opacity(there ? 0 : 1)
                    person(who.poses, frame.width, lit: desk.lit).opacity(there ? 1 : 0).animation(there ? nil : .easeOut(duration: 0.2), value: there)
                }
                .colorMultiply(desk.light)
                .animation(.easeInOut(duration: 0.8), value: desk.warmth)
                .scaleEffect(near, anchor: UnitPoint(x: 0.5, y: 13.5 / 32))
                .offset(x: frame.minX + slide(place), y: frame.minY)
                .opacity(still ? 1 - abs(Double(place) - turn) : 1)
            }
        }
        .laid(spot)
        .clipped()
        .offset(x: spot.glass.minX)
        .accessibilityHidden(true)
    }

    private func person(_ poses: Cast.Poses, _ side: CGFloat, lit: Bool) -> some View {
        Figure(poses: poses, side: side, walking: walking, lit: lit, asleep: true, still: still, hops: false)
    }

    private func who(_ place: Int) -> Newcomer? { desk.line.indices.contains(place) ? desk.newcomer(desk.line[place]) : nil }
    private func slide(_ place: Int) -> CGFloat { still ? 0 : (Double(place) - turn) * spot.glass.width }

    private func scene(_ who: Newcomer, x: CGFloat) -> AirScene {
        // The light goes right across the glass, so it's counted from there.
        let frame = spot.frame(who).offsetBy(dx: -spot.glass.minX, dy: 0), square = frame.width / 32
        // Light goes round them once they can be seen. Before that there's nobody there.
        let there = desk.phase == .playing, solid = there ? who.solid : CGRect(x: 16, y: 13, width: 1, height: 1)
        let box = solid.applying(CGAffineTransform(scaleX: square, y: square)).offsetBy(dx: frame.minX + x, dy: frame.minY)
        let lamp = AirScene.Hung(place: 0, box: there ? box.insetBy(dx: 14, dy: 14) : box, bulb: CGPoint(x: spot.lamp.x - spot.glass.minX, y: spot.lamp.y + 8),
                                 half: max(8, spot.tube / 2 * desk.left), lit: desk.lit, wall: who.wall, still: there ? who.glow : nil)
        return AirScene(size: spot.glass.size, floor: spot.floor + 9, you: 0, hung: [lamp])
    }
}

/// The museum's paint from close up, and what one lamp does to it.
struct Backdrop: View {
    let wall: SIMD3<Double>
    let spot: Spot
    let lit: Bool
    let warmth: Double
    let still: Bool

    private static func fall(_ color: SIMD3<Double>, _ strength: Double) -> Gradient {
        Gradient(stops: (0...12).map { i in
            let d = Double(i) / 12 * 1.9
            return .init(color: Look.color(color).opacity(strength * exp(-1.25 * d * d) * (i == 12 ? 0 : 1)), location: Double(i) / 12)
        })
    }
    private func light(_ color: SIMD3<Double>, _ strength: Double, tall: Double, at y: CGFloat) -> some View {
        EllipticalGradient(gradient: Self.fall(color, strength), center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5)
            .frame(width: spot.size.width * 2.2, height: spot.floor * tall)
            .position(x: spot.lamp.x - spot.glass.minX, y: y)
    }

    var body: some View {
        ZStack(alignment: .topLeading) {
            Look.color(wall * 0.34 + SIMD3(0, 0.008, 0.03))
            LinearGradient(colors: [.black.opacity(0.3), .clear, .black.opacity(0.18)], startPoint: .top, endPoint: .bottom)
            ZStack(alignment: .topLeading) {
                light(wall * 1.8 + 0.035, 0.98, tall: 2, at: spot.floor * 0.5)
                light(SIMD3(1, 0.66, 0.26), 0.3, tall: 0.95, at: spot.lamp.y + 10).blendMode(.plusLighter)
                light(SIMD3(0.86, 0.13, 0.04), 0.8, tall: 2.1, at: spot.lamp.y + 40).opacity(warmth).animation(.easeInOut(duration: 0.8), value: warmth)
            }
            .opacity(lit ? 1 : 0)
            .animation(still ? .easeOut(duration: 0.3) : .lamp(lit), value: lit)
            if let plaster = Look.plaster {
                Image(decorative: plaster, scale: 3).resizable(resizingMode: .tile).blendMode(.overlay).opacity(0.1)
            }
        }
        .frame(width: spot.glass.width, height: spot.floor, alignment: .topLeading)
        .clipped()
        .offset(x: spot.glass.minX)
    }
}

/// The lamp's the clock. There's a bit less of it every second.
struct Burning: View {
    let desk: Reception
    let spot: Spot
    let warmth: Double
    let still: Bool

    var body: some View {
        let hot = Look.color(SIMD3(1, 0.925, 0.706) * (1 - warmth) + SIMD3(1, 0.36, 0.2) * warmth)
        VStack(spacing: 0) {
            Rectangle().fill(Look.brass.opacity(0.75)).frame(width: 4, height: 14)
            RoundedRectangle(cornerRadius: 2).fill(LinearGradient(colors: [Look.gilt, Look.brass, Color(rgb: 0x8a6a34)], startPoint: .top, endPoint: .bottom)).frame(width: spot.tube + 18, height: 10)
            ZStack {
                Capsule().fill(.black.opacity(0.4)).frame(width: spot.tube)
                TimelineView(.animation(minimumInterval: 1 / 30, paused: desk.phase != .playing)) { _ in
                    Capsule().fill(hot).frame(width: max(5, spot.tube * desk.left)).shadow(color: hot.opacity(0.95), radius: 9, y: 4)
                }
                .opacity(desk.lit ? 1 : 0)
            }
            .frame(height: 5)
        }
        .brightness(desk.lit ? 0 : -0.3)
        .animation(still ? .easeOut(duration: 0.3) : .lamp(desk.lit), value: desk.lit)
        .animation(.easeInOut(duration: 0.8), value: warmth)
        .frame(width: spot.size.width)
        .offset(y: spot.lamp.y - 19)
    }
}
