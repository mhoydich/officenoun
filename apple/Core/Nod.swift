import Foundation

/// Notices a tip, once. It's easy to please and hard to fool: shaking, laughing and walking about aren't answers,
/// nodding yes, yes, yes is one yes, and putting the phone down is only putting the phone down.
struct Nod: Sendable {
    enum Sign: Equatable, Sendable {
        /// Tipped to the floor, tipped to the ceiling, and upright again.
        case floor, ceiling, back
        /// It isn't on a forehead any more, and hasn't been since then. It may have looked like an answer on the way down.
        case gone(since: TimeInterval, mistaken: Bool)
    }
    private enum State { case loose, up, tipped(Sign), returning, gone }

    /// This far is an answer straight away. This far is an answer if you mean it. And after this long they've wandered off.
    private static let far = 40.0, enough = 33.0, meant = 0.22, long = 5.0

    private var state = State.loose
    private var smooth: SIMD3<Double>?
    private var last: TimeInterval?
    /// What upright is for this forehead. It's usually one angle, and it follows them if they slouch.
    /// If they come back to a different one, it's everything in between for a while.
    private var rest = 0.0...0.0
    private var held = Spell(), near = Spell()
    private var furthest = 0.0, turned = false
    /// When it was last upright, which is when a nod started.
    private(set) var upright = 0.0
    private var calm = Stillness(4), table = Stillness(0.2, settles: false)
    /// How far it's tipped from upright just now. The floor is up, the way it is on the phone.
    private(set) var tipped = 0.0

    /// It hasn't moved much since they opened it, so they're probably still reading it.
    private let reading: Bool

    /// Starts from the way it's being held. If nobody's holding it up, it waits until somebody is.
    init(_ down: SIMD3<Double>? = nil, reading: Bool = false) {
        self.reading = reading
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
            // Somebody's getting it up there. It's there when it stops, or when it's been about right for a second.
            // If they're lying back it takes longer, because that's how you'd hold it to read.
            let there = near.feel(lean.upright, step) > 1, lounging = held.feel(lean.back, step) > (reading ? 5 : 2)
            guard lean.upright && (there || calm > 0.35) || lean.back && lounging else { return nil }
            (state, rest, held) = (.up, lean.tip...lean.tip, Spell())
        case .up:
            if turned { return away > 1.5 ? leave(mistaken: false) : nil }
            tipped = off
            // If you're lying back, the ceiling's nearer.
            let enough = off > 0 ? Self.enough : min(Self.enough, (90 + rest.lowerBound) * 0.6)
            if held.feel(abs(off) > enough, step) > Self.meant || abs(off) > Self.far {
                let sign = off > 0 ? Sign.floor : .ceiling
                (state, furthest, held, near) = (.tipped(sign), abs(off), Spell(), Spell())
                return sign
            }
            // Quick to follow a little slouch, slow to believe a big one.
            let part = 1 - exp(-step / (abs(off) < 14 ? 2.5 : 8))
            func follow(_ edge: Double) -> Double { min(35, max(-55, edge + (lean.tip - edge) * part)) }
            rest = follow(rest.lowerBound)...follow(rest.upperBound)
        case .tipped(let sign):
            furthest = max(furthest, abs(off))
            if home(for: 0.08, lean, off, calm, step) {
                state = .returning
                return .back
            }
            // Nobody's as still as a table. And nobody looks at the ceiling this long unless they've stopped playing.
            if lying > (abs(lean.tip) > 75 ? 0.8 : 1.2) { return leave(mistaken: true) }
            if away > Self.long { return leave(mistaken: sign == .ceiling) }
        case .returning:
            // Yes, yes, yes. Or it swung back too far. Nothing's an answer until it's been up for a second.
            if home(for: 1, lean, off, calm, step) { (state, upright) = (.up, time) } else if away > Self.long || lying > 1.2 { return leave(mistaken: false) }
        case .gone: break
        }
        return nil
    }

    private mutating func leave(mistaken: Bool) -> Sign {
        state = .gone
        return .gone(since: upright, mistaken: mistaken)
    }

    /// Back where it was for this long, or settled somewhere close enough, in which case that's upright as well.
    private mutating func home(for long: TimeInterval, _ lean: Lean, _ off: Double, _ calm: TimeInterval, _ step: Double) -> Bool {
        if near.feel(abs(off) < 20 && !lean.sideways, step) > long { return true }
        // If it was lying back and now it's staying up straight, they were only reading it before.
        let lifted = rest.upperBound < -35 && calm > 1
        guard lean.upright, calm > max(0.35, long), abs(off) < furthest - 18 || lifted else { return false }
        rest = min(rest.lowerBound, lean.tip)...max(rest.upperBound, lean.tip)
        return true
    }
}
