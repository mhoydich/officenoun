import CoreMotion
import QuartzCore

/// Which way is down. The phone knows without having to ask anybody.
@MainActor
final class Plumb {
    /// For tests and films. Set this and it's asked instead, with the moment in question.
    static var byHand: ((TimeInterval) -> SIMD3<Double>?)?
    private let manager = CMMotionManager()

    func start() {
        guard Self.byHand == nil, manager.isDeviceMotionAvailable, !manager.isDeviceMotionActive else { return }
        manager.deviceMotionUpdateInterval = 1 / 60
        manager.startDeviceMotionUpdates()
    }
    func stop() { manager.stopDeviceMotionUpdates() }

    func down(at time: TimeInterval) -> SIMD3<Double>? {
        if let byHand = Self.byHand { return byHand(time) }
        return manager.deviceMotion.map { SIMD3($0.gravity.x, $0.gravity.y, $0.gravity.z) }
    }
}
