import SwiftUI
import UIKit

extension AirField {
    /// Where the hands go.
    struct Fingers: UIViewRepresentable {
        let umpire: Umpire
        func makeUIView(context: Context) -> Pad { Pad(umpire: umpire) }
        func updateUIView(_ pad: Pad, context: Context) {}
    }

    final class Pad: UIView {
        private let umpire: Umpire
        private var fingers = Rink.Hold<UITouch>()

        init(umpire: Umpire) {
            self.umpire = umpire
            super.init(frame: .zero)
            isMultipleTouchEnabled = true
            backgroundColor = .clear
        }
        @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }

        private func spot(_ touch: UITouch) -> Rink.Spot { Ground(size: bounds.size).spot(touch.location(in: self)) }

        /// Whatever the game's hung inside doesn't get to join in. If it did, the second person's finger would never get here.
        override func gestureRecognizerShouldBegin(_ gesture: UIGestureRecognizer) -> Bool { false }
        /// Three fingers is two people playing. It isn't somebody who wants to undo something.
        override var editingInteractionConfiguration: UIEditingInteractionConfiguration { .none }

        /// There's a hole in it where the way out is, when there is one.
        override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
            let out = Ground(size: bounds.size).out
            return bounds.contains(point) && !(umpire.alone && abs(point.x - out.x) < 22 && abs(point.y - out.y) < 22)
        }

        override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
            for touch in touches {
                let spot = spot(touch), side = spot.y < 0 ? Rink.Side.far : .near
                if fingers.land(touch, on: side, at: spot, end: umpire.rink.end) { umpire.land(side, at: spot) }
            }
        }

        override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) {
            for side in Rink.Side.allCases { if let touch = fingers.holding(side), touches.contains(touch) { umpire.move(side, to: spot(touch)) } }
        }

        override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) { lift(touches) }
        override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) { lift(touches) }

        private func lift(_ touches: Set<UITouch>) {
            // If there's another finger still there, the ring goes back to that one.
            for (side, now) in fingers.lift(touches) { if let now { umpire.land(side, at: spot(now)) } else { umpire.lift(side) } }
        }
    }
}
