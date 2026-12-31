import CoreMotion
import QuartzCore
import UIKit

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
        return manager.deviceMotion.map { Self.seen(SIMD3($0.gravity.x, $0.gravity.y, $0.gravity.z), from: Doorman.facing) }
    }

    /// The sensors go by the edges of the glass, and on an iPad the picture goes round. So this is which way is down for whoever's looking at the picture.
    nonisolated static func seen(_ down: SIMD3<Double>, from way: UIInterfaceOrientation) -> SIMD3<Double> {
        switch way {
        case .landscapeRight: SIMD3(-down.y, down.x, down.z)
        case .landscapeLeft: SIMD3(down.y, -down.x, down.z)
        case .portraitUpsideDown: SIMD3(-down.x, -down.y, down.z)
        default: down
        }
    }
}
