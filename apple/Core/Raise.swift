import Foundation

/// Notices when the phone's been put to a forehead: upright, the tall way, and still for a second.
/// People hold it up to read it as well, so it has to have been swung there from somewhere.
struct Raise: Sendable {
    private(set) var smooth: SIMD3<Double>?
    private var last: TimeInterval?, began: TimeInterval?
    /// When it last looked as if it was on its way somewhere.
    private(set) var swung: TimeInterval?
    /// How it's been held up to now.
    private var usual: SIMD3<Double>?
    private var calm = Stillness(5.5), wide = Stillness(9)
    /// Somebody's ready, but they've got it the wide way.
    private(set) var sideways = false
    /// Still more or less where it was put.
    var up: Bool {
        guard let smooth else { return false }
        let lean = Lean(smooth)
        return abs(lean.tip) < 45 && abs(lean.roll) < 60
    }

    mutating func feel(_ down: SIMD3<Double>, at time: TimeInterval) -> Bool {
        let step = min(0.1, max(0, time - (last ?? time))), before = smooth ?? down, usual = usual ?? down
        let smooth = before + (down - before) * (1 - exp(-step / 0.1)), lean = Lean(smooth)
        (last, self.smooth, began) = (time, smooth, began ?? time)
        self.usual = usual + (smooth - usual) * (1 - exp(-step / 4))
        if Stillness.angle(down, usual) > 22 { swung = time }
        let still = calm.feel(smooth, at: time), flat = wide.feel(smooth, at: time)
        guard time - began! > 1, let swung, time - swung < 6 else { sideways = false; return false }
        sideways = lean.sideways && flat > 1.2
        return lean.upright && still >= 1
    }
}
