import Foundation

/// Where a sheet of paper bends when somebody pulls on it. Three things decide it: where they took hold, where that bit of the paper is now, and how big the sheet is.
/// It's stapled down its left side and it won't stretch. It lies flat as far as a line, goes round a bend, and runs straight from there.
struct Fold: Equatable, Sendable {
    typealias Spot = SIMD2<Double>
    /// Which way it's coming up. The bend runs across this.
    private(set) var way = Spot(1, 0)
    /// How far along that the paper leaves the page under it.
    private(set) var line = Double.greatestFiniteMagnitude
    /// How round the bend is, and how much of a turn it makes. Half a turn and the rest of the sheet is on its back.
    private(set) var radius = 0.0, turn = 0.0
    /// Paper that's up is nearer your eye, so it looks a bit bigger. Your eye is right over your finger, and this is one over how far off.
    private(set) var eye = Spot(0, 0), near = 0.0

    /// Lying where it always lies.
    static let flat = Fold()
    var isFlat: Bool { turn < 0.0001 }
    private init() {}

    /// `hand` can be anywhere at all. If the paper can't reach that far it goes as near as it can.
    init(grab: Spot, hand: Spot, size: Spot) {
        guard grab.x > 0.01 else { return }
        eye = Self.within(hand, of: grab, tall: size.y)
        let pull = grab - eye, far = Self.long(pull)
        guard far > 0.001 else { return }
        way = pull / far
        near = min(1, far / 30) / (size.x * 4)
        // From the finger back to the nearest staple, and from the finger on to the furthest corner.
        let along = Self.dot(grab, way), staples = max(0, size.y * way.y)
        let room = max(along - staples, far / 2), rest = max(0, size.x * way.x + staples - along)
        // It hinges a bit behind the finger. The more paper there is in front, the further back.
        let soft = size.x * 0.115, hinge = min(room / 2, soft * 1.6 + rest * 0.35)
        radius = min(soft, hinge * 2 / .pi)
        if far < hinge * 2 {
            turn = acos(1 - far / hinge)
            line = along - hinge - radius * (turn < 0.01 ? turn * 2 / 3 : (sin(turn) - turn * cos(turn)) / (1 - cos(turn)))
        } else {
            // On its back. The bend's as round as it can be with what's left before the staples, and when there's nothing left it's all the way over.
            turn = .pi
            radius = max(0, min(radius, (2 * room - far) / .pi))
            line = along - (far + .pi * radius) / 2
        }
    }

    /// Where a bit of the paper has got to, and how high up it is.
    func place(_ spot: Spot) -> SIMD3<Double> {
        let past = Self.dot(spot, way) - line
        guard past > 0, !isFlat else { return SIMD3(spot.x, spot.y, 0) }
        let round = min(past, radius * turn), angle = radius > 0 ? round / radius : turn, rest = past - round
        let over = radius * sin(angle) + rest * cos(turn), high = radius * (1 - cos(angle)) + rest * sin(turn)
        let there = (spot + way * (over - past) - eye * (high * near)) / (1 - high * near)
        return SIMD3(there.x, there.y, high)
    }

    /// How far either side of the line there's anything but flat paper, or a shadow of it.
    func reach(_ size: Spot) -> ClosedRange<Double> {
        let corners = [Spot(size.x, 0), Spot(size.x, size.y)].map { place($0) }
        let ends = corners.map { Self.dot(Spot($0.x, $0.y), way) - line }, high = max(radius * 2, corners[0].z, corners[1].z)
        return min(0, ends[0], ends[1]) - 12 - high * 1.3 ... max(radius, ends[0], ends[1]) + 12 + high * 1.3
    }

    /// The nearest it can get to where it's being pulled. It always goes as far across as the finger does.
    /// Up or down it only goes as far as the staples let it, less at first, and it gives way a bit at a time. There's always some left over, so it bends and never creases.
    static func within(_ hand: Spot, of grab: Spot, tall: Double) -> Spot {
        let wide = grab.x, across = min(2 * wide, max(0, wide - hand.x)), up = grab.y - hand.y, spare = 0.2
        guard across > 0 else { return grab }
        // How far it is to the staples at the end it's being pulled away from.
        let deep = up > 0 ? tall - grab.y : grab.y
        var most = (-deep + (deep * deep + 2 * (1 - spare) * (1 - spare) * across * (wide - across / 2)).squareRoot()) / (1 - spare)
        for _ in 0..<6 where most > 0 {
            let far = (across * across + most * most).squareRoot()
            let left = wide * across - deep * most - spare * wide * far - (1 - spare) * far * far / 2
            most += left / (deep + spare * wide * most / far + (1 - spare) * most)
        }
        most = max(0, most) * across / (across + 40)
        let easy = most * 0.85, over = abs(up) - easy
        let gone = over <= 0 ? abs(up) : easy + (most - easy) * tanh(over / max(most - easy, 1e-9))
        return Spot(wide - across, grab.y - (up < 0 ? -gone : gone))
    }

    static func dot(_ a: Spot, _ b: Spot) -> Double { (a * b).sum() }
    static func long(_ a: Spot) -> Double { (a * a).sum().squareRoot() }
}
