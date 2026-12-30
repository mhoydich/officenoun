import SwiftUI
import UIKit

/// A screen with hands round it. A quick touch is a touch. A thumb hanging on at the edge isn't, and doesn't stop anybody else's.
/// Drumming on it is one touch, however long it goes on.
struct Palms: UIViewRepresentable {
    /// Somewhere that belongs to a button.
    let spare: CGRect
    let touched: (CGPoint) -> Void
    func makeUIView(context: Context) -> Glass { Glass() }
    func updateUIView(_ glass: Glass, context: Context) { (glass.spare, glass.touched) = (spare, touched) }

    final class Glass: UIView {
        var spare = CGRect.null
        var touched: (CGPoint) -> Void = { _ in }
        private var fingers: [ObjectIdentifier: (at: CGPoint, since: TimeInterval)] = [:]
        private var last = -TimeInterval.infinity
        private static let edge: CGFloat = 18

        init() {
            super.init(frame: .zero)
            isMultipleTouchEnabled = true
        }
        @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }

        /// Whatever this is hung inside doesn't get to join in.
        override func gestureRecognizerShouldBegin(_ gesture: UIGestureRecognizer) -> Bool { false }
        override func point(inside point: CGPoint, with event: UIEvent?) -> Bool { super.point(inside: point, with: event) && !spare.contains(point) }
        override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
            for touch in touches where bounds.insetBy(dx: Self.edge, dy: 0).contains(touch.location(in: self)) { fingers[ObjectIdentifier(touch)] = (touch.location(in: self), touch.timestamp) }
        }
        override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) {
            for touch in touches {
                guard let finger = fingers.removeValue(forKey: ObjectIdentifier(touch)) else { continue }
                let now = touch.location(in: self), drumming = finger.since - last < 0.5
                last = touch.timestamp
                if !drumming, touch.timestamp - finger.since < 0.5, hypot(now.x - finger.at.x, now.y - finger.at.y) < 26 { touched(now) }
            }
        }
        override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) {
            for touch in touches { fingers[ObjectIdentifier(touch)] = nil }
        }
    }
}
