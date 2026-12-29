import Foundation

/// Which way the phone's leaning, from which way is down. For the phone, x is to its right, y is to its top and z is out of the glass.
struct Lean: Sendable {
    /// In degrees. 0 is upright, 90 is looking at the floor and -90 is looking at the ceiling. Your head can be on one side, it doesn't matter.
    let tip: Double
    /// 0 is the tall way up. Close to flat there isn't a way up, and then this is nothing.
    let roll: Double?

    init(_ down: SIMD3<Double>) {
        let size = max(0.001, (down * down).sum().squareRoot())
        tip = asin(max(-1, min(1, down.z / size))) * 180 / .pi
        roll = hypot(down.x, down.y) > size * 0.42 ? atan2(down.x, -down.y) * 180 / .pi : nil
    }

    /// Near enough to be on somebody's forehead.
    var upright: Bool { abs(tip) <= 35 && abs(roll ?? 180) <= 35 }
    var sideways: Bool { abs(roll ?? 0) > 50 }
}

/// How long it's been since the phone moved by more than this many degrees.
struct Stillness: Sendable {
    private let limit: Double
    private var from: SIMD3<Double>?
    private var since = 0.0
    init(_ limit: Double) { self.limit = limit }

    mutating func feel(_ down: SIMD3<Double>, at time: TimeInterval) -> TimeInterval {
        if let from, Self.angle(from, down) <= limit { return time - since }
        from = down
        since = time
        return 0
    }

    static func angle(_ a: SIMD3<Double>, _ b: SIMD3<Double>) -> Double {
        let gap = a / max(0.001, (a * a).sum().squareRoot()) - b / max(0.001, (b * b).sum().squareRoot())
        return asin(min(1, (gap * gap).sum().squareRoot() / 2)) * 360 / .pi
    }
}

/// Notices when the phone's been put to a forehead: upright, the tall way, and still for a second.
/// People hold it up to read it as well, so it has to have been swung there from somewhere.
struct Raise: Sendable {
    private(set) var smooth: SIMD3<Double>?
    private var last: TimeInterval?, began: TimeInterval?, swung: TimeInterval?
    /// How it's been held up to now.
    private var usual: SIMD3<Double>?
    private var calm = Stillness(7), wide = Stillness(12)
    /// Somebody's ready, but they've got it the wide way.
    private(set) var sideways = false
    /// Still more or less where it was put.
    var up: Bool { smooth.map { Lean($0) }.map { abs($0.tip) < 45 && abs($0.roll ?? 180) < 45 } ?? false }

    mutating func feel(_ down: SIMD3<Double>, at time: TimeInterval) -> Bool {
        let step = min(0.1, max(0, time - (last ?? time))), before = smooth ?? down, usual = usual ?? down
        let smooth = before + (down - before) * (1 - exp(-step / 0.1)), lean = Lean(smooth)
        (last, self.smooth, began) = (time, smooth, began ?? time)
        self.usual = usual + (smooth - usual) * (1 - exp(-step / 4))
        if Stillness.angle(smooth, usual) > 25 { swung = time }
        let still = calm.feel(smooth, at: time), flat = wide.feel(smooth, at: time)
        guard time - began! > 1, let swung, time - swung < 6 else { sideways = false; return false }
        sideways = lean.sideways && abs(lean.tip) < 35 && flat > 1.2
        return lean.upright && still >= 1
    }
}

/// Notices a tip, once. It's easy to please and hard to fool: shaking, laughing and walking about aren't answers,
/// a nod that swings back too far is still one nod, and putting the phone down is only putting the phone down.
struct Nod: Sendable {
    enum Sign: Equatable, Sendable {
        /// Tipped to the floor, tipped to the ceiling, and upright again.
        case floor, ceiling, back
        /// It isn't on a forehead any more, and hasn't been since then. It may have looked like an answer on the way down.
        case gone(since: TimeInterval, mistaken: Bool)
    }
    private enum State { case loose, up, tipped(Sign), returning(until: TimeInterval), gone }

    /// This far is an answer straight away. This far is an answer if you mean it. And after this long they've wandered off.
    private static let far = 45.0, enough = 33.0, meant = 0.22, long = 5.0

    private var state = State.loose
    private var smooth: SIMD3<Double>?
    private var last: TimeInterval?
    /// What upright is for this forehead. It's usually one angle, and it follows them if they slouch.
    /// If they come back to a different one, it's everything in between for a while.
    private var rest = 0.0...0.0
    private var held = 0.0, near = 0.0, furthest = 0.0
    private var upright = 0.0, turned = false
    private var calm = Stillness(5), table = Stillness(0.2)
    /// How far it's tipped from upright just now. The floor is up, the way it is on the phone.
    private(set) var tipped = 0.0

    /// Starts from the way it's being held. If nobody's holding it up, it waits until somebody is.
    init(_ down: SIMD3<Double>? = nil) {
        guard let down, Lean(down).upright else { return }
        smooth = down
        rest = Lean(down).tip...Lean(down).tip
        state = .up
    }

    mutating func feel(_ down: SIMD3<Double>, at time: TimeInterval) -> Sign? {
        let step = min(0.1, max(0, time - (last ?? time))), before = smooth ?? down
        if last == nil { upright = time }
        let now = before + (down - before) * (1 - exp(-step / 0.035)), lean = Lean(now), off = lean.tip - min(rest.upperBound, max(rest.lowerBound, lean.tip))
        (last, smooth) = (time, now)
        let calm = calm.feel(now, at: time), lying = table.feel(down, at: time)
        if lean.sideways { turned = true } else if abs(off) < 15 { (turned, upright) = (false, time) }
        let away = time - upright
        tipped = 0

        switch state {
        case .loose:
            guard lean.upright, calm > 0.35 else { return nil }
            rest = lean.tip...lean.tip
            state = .up
        case .up:
            if turned { return away > 1.5 ? leave(mistaken: false) : nil }
            tipped = off
            held = abs(off) > Self.enough ? held + step : max(0, held - step * 2)
            if abs(off) > Self.far || held > Self.meant {
                let sign = off > 0 ? Sign.floor : .ceiling
                (state, furthest, near) = (.tipped(sign), abs(off), 0)
                return sign
            }
            // Quick to follow a little slouch, slow to believe a big one.
            let part = 1 - exp(-step / (abs(off) < 14 ? 2.5 : 8))
            func follow(_ edge: Double) -> Double { min(35, max(-35, edge + (lean.tip - edge) * part)) }
            rest = follow(rest.lowerBound)...follow(rest.upperBound)
        case .tipped(let sign):
            furthest = max(furthest, abs(off))
            if home(lean, off, calm, step) {
                state = .returning(until: time + 0.4)
                return .back
            }
            // Nobody's as still as a table. And nobody looks at the ceiling this long unless they've stopped playing.
            if lying > (abs(lean.tip) > 75 ? 0.8 : 1.2) { return leave(mistaken: true) }
            if away > Self.long { return leave(mistaken: sign == .ceiling) }
        case .returning(let until):
            // Swinging back too far isn't an answer. It has to be upright again before anything is.
            guard time >= until else { return nil }
            if home(lean, off, calm, step) { (state, held) = (.up, 0) } else if away > Self.long { return leave(mistaken: false) }
        case .gone: break
        }
        return nil
    }

    private mutating func leave(mistaken: Bool) -> Sign {
        state = .gone
        return .gone(since: upright, mistaken: mistaken)
    }

    /// Back where it was, or settled somewhere close enough, in which case that's upright as well.
    private mutating func home(_ lean: Lean, _ off: Double, _ calm: TimeInterval, _ step: Double) -> Bool {
        near = abs(off) < 20 && !lean.sideways ? near + step : 0
        if near > 0.08 { return true }
        guard lean.upright, calm > 0.35, abs(off) < furthest - 18 else { return false }
        rest = min(rest.lowerBound, lean.tip)...max(rest.upperBound, lean.tip)
        return true
    }
}
