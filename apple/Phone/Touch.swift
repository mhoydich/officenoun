import CoreHaptics
import CoreMotion
import Foundation
import Observation

/// What the floor, the switch and the paper feel like. Only ever for something you did yourself.
@MainActor
final class Touch {
    struct Bump {
        var at = 0.0
        let strength: Float
        let sharpness: Float
        var lasts = 0.0
    }

    // Every bump that goes with a sound is where that sound's knock is. If the sound changes, look at the file and move it.
    static let step = [Bump(at: 0.015, strength: 0.36, sharpness: 0.12)]
    /// The spring gives, and it goes over.
    static let lamp = [Bump(strength: 0.42, sharpness: 0.9), Bump(at: 0.011, strength: 0.72, sharpness: 0.62)]
    static let off = [Bump(strength: 0.32, sharpness: 0.75), Bump(at: 0.013, strength: 0.4, sharpness: 0.6)]
    /// The latch, your foot over the sill, and it shuts behind you.
    static let door = [Bump(at: 0.125, strength: 0.5, sharpness: 0.5), Bump(at: 1.03, strength: 0.22, sharpness: 0.12), Bump(at: 1.865, strength: 0.6, sharpness: 0.08)]
    /// The same door on your way back out. You're through it sooner.
    static let behind = [Bump(at: 0.125, strength: 0.25, sharpness: 0.5), Bump(at: 0.57, strength: 0.45, sharpness: 0.08)]
    static let closer = [Bump(at: 0.015, strength: 0.3, sharpness: 0.1), Bump(at: 0.215, strength: 0.48, sharpness: 0.2)]
    static let glass = [Bump(strength: 0.3, sharpness: 1)]
    /// You take hold of it, and then it comes up off the table.
    static let paper = [Bump(strength: 0.17, sharpness: 0.7), Bump(at: 0.24, strength: 0.24, sharpness: 0.5), Bump(at: 0.31, strength: 0.14, sharpness: 0.6)]
    /// Three folds, each a bit more than the last, and a thumb down the crease.
    static let fold = [Bump(at: 0.07, strength: 0.13, sharpness: 0.45), Bump(at: 0.18, strength: 0.18, sharpness: 0.4), Bump(at: 0.31, strength: 0.26, sharpness: 0.35), Bump(at: 0.58, strength: 0.1, sharpness: 0.7)]
    /// The time clock on your card, down and up again.
    static let stamp = [Bump(strength: 0.6, sharpness: 0.25), Bump(at: 0.12, strength: 0.14, sharpness: 0.5)]
    static let hoot = [Bump(at: 0.015, strength: 0.26, sharpness: 0.05, lasts: 0.07), Bump(at: 0.51, strength: 0.36, sharpness: 0.05, lasts: 0.4)]

    /// The magazine: a page landing, one of a lot of them going past, and all of it being put down on the table.
    static let page = [Bump(at: 0.03, strength: 0.28, sharpness: 0.2)]
    static let leaf = [Bump(strength: 0.16, sharpness: 0.6)]
    static let pat = [Bump(strength: 0.5, sharpness: 0.15), Bump(at: 0.008, strength: 0.2, sharpness: 0.1, lasts: 0.05)]

    private var engine: CHHapticEngine?
    /// A door, or anything else that takes its time.
    private var slow: (any CHHapticPatternPlayer)?
    private let can = CHHapticEngine.capabilitiesForHardware().supportsHaptics

    func feel(_ bumps: [Bump]) {
        guard can, let engine = running() else { return }
        let events = bumps.map { bump in
            CHHapticEvent(eventType: bump.lasts > 0 ? .hapticContinuous : .hapticTransient, parameters: [
                CHHapticEventParameter(parameterID: .hapticIntensity, value: bump.strength),
                CHHapticEventParameter(parameterID: .hapticSharpness, value: bump.sharpness)
            ], relativeTime: bump.at, duration: bump.lasts)
        }
        guard let pattern = try? CHHapticPattern(events: events, parameters: []), let player = try? engine.makePlayer(with: pattern) else { return }
        // Turn round in a doorway and it's only the one you're going through now that you feel.
        if (bumps.last?.at ?? 0) > 0.5 {
            try? slow?.stop(atTime: CHHapticTimeImmediate)
            slow = player
        }
        try? player.start(atTime: CHHapticTimeImmediate)
    }

    private func running() -> CHHapticEngine? {
        if engine == nil {
            engine = try? CHHapticEngine()
            engine?.playsHapticsOnly = true
            engine?.isAutoShutdownEnabled = true
            // The phone takes it away now and then. The next bump makes another.
            engine?.resetHandler = { [weak self] in Task { @MainActor in self?.engine = nil } }
        }
        do { try engine?.start() } catch { engine = nil }
        return engine
    }
}

extension [Touch.Bump] {
    /// The same, but not until then.
    func after(_ wait: Double) -> Self { map { .init(at: $0.at + wait, strength: $0.strength, sharpness: $0.sharpness, lasts: $0.lasts) } }
}

/// Which way the phone is leaning, from however you usually hold it. It's what makes the room a room and not a picture of one.
@MainActor @Observable
final class Tilt {
    private(set) var lean = SIMD2<Double>.zero
    /// The dust hears about it directly, so it doesn't take a redraw of the room.
    @ObservationIgnored weak var breeze: Breeze?
    @ObservationIgnored private let manager = CMMotionManager()
    @ObservationIgnored private var rest: SIMD2<Double>?
    @ObservationIgnored private var smooth = SIMD2<Double>.zero

    func start() {
        guard manager.isDeviceMotionAvailable, !manager.isDeviceMotionActive else { return }
        manager.deviceMotionUpdateInterval = 1 / 60
        manager.startDeviceMotionUpdates(to: .main) { [weak self] motion, _ in
            guard let gravity = motion?.gravity else { return }
            let down = SIMD3(gravity.x, gravity.y, gravity.z)
            MainActor.assumeIsolated {
                let g = Plumb.seen(down, from: Doorman.facing)
                self?.held(at: SIMD2(atan2(g.x, (g.y * g.y + g.z * g.z).squareRoot()), atan2(-g.z, -g.y)))
            }
        }
    }

    func stop() {
        manager.stopDeviceMotionUpdates()
        rest = nil
        lean = .zero
        smooth = .zero
        breeze?.tilt = .zero
    }

    private func held(at angle: SIMD2<Double>) {
        let before = rest ?? angle
        // Lie down with it, and in a couple of seconds that's the new straight ahead.
        let now = before + (angle - before) * 0.007
        rest = abs(angle.y - before.y) > 2 ? angle : now
        let want = ((angle - now) / 0.34).clamped(lowerBound: SIMD2(repeating: -1), upperBound: SIMD2(repeating: 1))
        smooth += (want - smooth) * 0.16
        breeze?.tilt = smooth
        let moved = smooth - lean
        if abs(moved.x) > 0.004 || abs(moved.y) > 0.004 { lean = smooth }
    }

    /// For pictures of the app.
    func pose(_ lean: SIMD2<Double>) {
        self.lean = lean
        breeze?.tilt = lean
    }
}
