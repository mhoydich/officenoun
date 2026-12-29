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

    static let step = [Bump(strength: 0.36, sharpness: 0.12)]
    static let lamp = [Bump(strength: 0.42, sharpness: 0.9), Bump(at: 0.03, strength: 0.72, sharpness: 0.62), Bump(at: 0.05, strength: 0.2, sharpness: 0.05, lasts: 0.3)]
    static let off = [Bump(strength: 0.4, sharpness: 0.7)]
    static let door = [Bump(strength: 0.6, sharpness: 0.08), Bump(at: 0.1, strength: 0.38, sharpness: 0.08)]
    static let closer = [Bump(strength: 0.3, sharpness: 0.1), Bump(at: 0.19, strength: 0.48, sharpness: 0.2)]
    static let glass = [Bump(strength: 0.3, sharpness: 1)]
    static let paper = [Bump(strength: 0.24, sharpness: 0.6), Bump(at: 0.05, strength: 0.17, sharpness: 0.7), Bump(at: 0.11, strength: 0.12, sharpness: 0.7)]
    static let hoot = [Bump(at: 0.02, strength: 0.3, sharpness: 0.05, lasts: 0.14), Bump(at: 0.34, strength: 0.24, sharpness: 0.05, lasts: 0.1), Bump(at: 0.5, strength: 0.36, sharpness: 0.05, lasts: 0.28)]

    /// The magazine: a page landing, one of a lot of them going past, and all of it being put down on the table.
    static let page = [Bump(strength: 0.34, sharpness: 0.35)]
    static let leaf = [Bump(strength: 0.16, sharpness: 0.6)]
    static let pat = [Bump(strength: 0.5, sharpness: 0.15), Bump(at: 0.035, strength: 0.2, sharpness: 0.4)]

    private var engine: CHHapticEngine?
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
            guard let g = motion?.gravity else { return }
            let held = SIMD2(atan2(g.x, (g.y * g.y + g.z * g.z).squareRoot()), atan2(-g.z, -g.y))
            MainActor.assumeIsolated { self?.held(at: held) }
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
