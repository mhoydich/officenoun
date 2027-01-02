import Foundation

/// Which way the phone's leaning, from which way is down. For the phone, x is to its right, y is to its top and z is out of the glass.
struct Lean: Sendable {
    /// In degrees. 0 is upright, 90 is looking at the floor and -90 is looking at the ceiling. Your head can be on one side, it doesn't matter.
    let tip: Double
    /// 0 is the tall way up.
    let roll: Double

    init(_ down: SIMD3<Double>) {
        let size = max(0.001, (down * down).sum().squareRoot())
        tip = asin(max(-1, min(1, down.z / size))) * 180 / .pi
        roll = atan2(down.x, -down.y) * 180 / .pi
    }

    /// Near enough to be on somebody's forehead, the tall way or the wide way. Any flatter and there's no telling which:
    /// nobody nods dead straight, and a nod that goes off at an angle ends up looking like a phone on its side.
    var upright: Bool { abs(tip) <= 35 && abs(roll) <= 50 }
    var sideways: Bool { abs(tip) <= 35 && abs(roll) > 50 }
    /// Lying back in a chair, or down on the floor looking up at everybody. Or reading it, which is the same from in here.
    var back: Bool { tip < -35 && tip > -55 && abs(roll) <= 50 }
}

/// How long it's been since the phone moved by more than this many degrees.
struct Stillness: Sendable {
    private let limit: Double
    /// Hands settle, so where it was slides along to where it is. Otherwise, if it stopped near the edge, the next little sway would be a move.
    /// Tables don't settle.
    private let settles: Bool
    private var from: SIMD3<Double>?
    private var since = 0.0, last = 0.0
    init(_ limit: Double, settles: Bool = true) { (self.limit, self.settles) = (limit, settles) }

    mutating func feel(_ down: SIMD3<Double>, at time: TimeInterval) -> TimeInterval {
        defer { last = time }
        guard let place = from, Self.angle(place, down) <= limit else {
            (from, since) = (down, time)
            return 0
        }
        if settles { from = place + (down - place) * (1 - exp((last - time) / 0.5)) }
        return time - since
    }

    static func angle(_ a: SIMD3<Double>, _ b: SIMD3<Double>) -> Double {
        let gap = a / max(0.001, (a * a).sum().squareRoot()) - b / max(0.001, (b * b).sum().squareRoot())
        return asin(min(1, (gap * gap).sum().squareRoot() / 2)) * 360 / .pi
    }
}

/// How long something's been so, more or less. When it isn't, it's forgotten twice as quickly.
struct Spell: Sendable {
    private var time = 0.0
    mutating func feel(_ so: Bool, _ step: TimeInterval) -> TimeInterval {
        time = so ? time + step : max(0, time - step * 2)
        return time
    }
}
