import SwiftUI
import UIKit

/// Hears every finger that lands anywhere on the glass, and never takes one.
/// A SwiftUI gesture round the whole house kept the touch from anything in it that wasn't SwiftUI, so nobody could ever get the owl.
struct Footfall: UIViewRepresentable {
    let heard: () -> Void
    func makeUIView(context: Context) -> Floor { Floor() }
    func updateUIView(_ floor: Floor, context: Context) { floor.ear.heard = heard }

    final class Floor: UIView {
        let ear = Ear()

        init() {
            super.init(frame: .zero)
            isUserInteractionEnabled = false
        }
        @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }

        override func didMoveToWindow() {
            super.didMoveToWindow()
            ear.view?.removeGestureRecognizer(ear)
            window?.addGestureRecognizer(ear)
        }
    }

    final class Ear: UIGestureRecognizer {
        var heard: () -> Void = {}

        init() {
            super.init(target: nil, action: nil)
            (cancelsTouchesInView, delaysTouchesBegan, delaysTouchesEnded) = (false, false, false)
        }

        override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
            heard()
            state = .failed
        }
        override func canPrevent(_ other: UIGestureRecognizer) -> Bool { false }
        override func canBePrevented(by other: UIGestureRecognizer) -> Bool { false }
    }
}
