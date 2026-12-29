import SwiftUI
import UIKit

/// Where a finger's a pencil. It takes hold of the finger the moment it lands, so nothing underneath thinks somebody's turning the page.
struct PencilPad: UIViewRepresentable {
    /// `soon` is where the phone thinks it'll be next.
    enum Move { case down, along, soon, up }
    /// Everywhere it's been since last time, and when. The phone looks more often than it draws.
    let onMove: (Move, [(at: CGPoint, time: Double)]) -> Void

    func makeUIView(context: Context) -> Pad { Pad() }
    func updateUIView(_ pad: Pad, context: Context) { pad.grip.onMove = onMove }

    final class Pad: UIView {
        let grip = Grip()
        init() {
            super.init(frame: .zero)
            backgroundColor = .clear
            addGestureRecognizer(grip)
        }
        @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }
        /// Three fingers is somebody leaning on it, and not somebody who wants to undo something.
        override var editingInteractionConfiguration: UIEditingInteractionConfiguration { .none }
    }

    /// The first finger down has the pencil until it lets go, whatever the others do.
    final class Grip: UIGestureRecognizer {
        var onMove: ((Move, [(at: CGPoint, time: Double)]) -> Void)?
        private var finger: UITouch?

        override func canPrevent(_ other: UIGestureRecognizer) -> Bool { true }
        override func canBePrevented(by other: UIGestureRecognizer) -> Bool { false }

        override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
            guard finger == nil, let first = touches.first else { return touches.forEach { ignore($0, for: event) } }
            finger = first
            state = .began
            tell(.down, [first])
        }
        override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
            guard let finger, touches.contains(finger) else { return }
            state = .changed
            tell(.along, event.coalescedTouches(for: finger) ?? [finger])
            tell(.soon, event.predictedTouches(for: finger) ?? [])
        }
        override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) { lift(touches, .ended) }
        override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) { lift(touches, .cancelled) }

        private func lift(_ touches: Set<UITouch>, _ how: UIGestureRecognizer.State) {
            guard let finger, touches.contains(finger) else { return }
            tell(.up, [finger])
            self.finger = nil
            state = how
        }
        override func reset() { finger = nil }
        private func tell(_ move: Move, _ touches: [UITouch]) { onMove?(move, touches.map { ($0.preciseLocation(in: view), $0.timestamp) }) }
    }
}
