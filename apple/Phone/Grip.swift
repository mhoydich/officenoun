import UIKit

/// Whose finger it is. At the edges it's always the paper's. In the middle it waits to see: sideways turns the page, and anything else belongs to whatever's printed there.
final class Grip: UIGestureRecognizer {
    /// Whoever's holding the magazine.
    @MainActor protocol Hands: AnyObject {
        /// Whether the paper has every touch that starts here, straight away.
        func mine(_ spot: CGPoint) -> Bool
        /// Whether something on the page is already being dragged, or could still turn out to be.
        func busy(_ spot: CGPoint) -> Bool
        /// Whether the page goes up and down.
        func scrolls(_ spot: CGPoint) -> Bool
        func touch(_ spot: CGPoint)
        func hold(from: CGPoint, to: CGPoint)
        func pull(to spot: CGPoint)
        func letGo(_ spot: CGPoint, speed: CGVector, moved: Bool)
    }
    weak var hands: Hands?
    private var finger: UITouch?
    /// Whether the paper's got it, and whether it's gone anywhere since.
    private var ours = false, holding = false
    private var from = CGPoint.zero, tall = false, asked = false
    private var trail: [(at: CGPoint, when: TimeInterval)] = []
    /// How far a finger goes before it means something.
    private static let slop: CGFloat = 12, still: CGFloat = 6

    init(hands: Hands) {
        self.hands = hands
        super.init(target: nil, action: nil)
        delaysTouchesEnded = false
    }

    override func reset() {
        super.reset()
        (finger, ours, holding) = (nil, false, false)
    }

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent) {
        // The phone always says when a finger's gone. If it ever forgot to, the paper would wait for that one for good.
        if let finger, event.allTouches?.contains(finger) != true { return giveUp() }
        // One that's gone somewhere has got the paper, and nobody else has.
        guard let touch = touches.first, let hands, finger == nil || !holding else { return touches.forEach { ignore($0, for: event) } }
        for other in touches where other !== touch { ignore(other, for: event) }
        let spot = touch.location(in: view), mine = hands.mine(spot)
        // One that hasn't is a thumb, holding the magazine. The new one's the one that means something.
        if let finger {
            if ours { hands.letGo(from, speed: .zero, moved: true) }
            ignore(finger, for: event)
        }
        (finger, ours, holding, from) = (touch, mine, false, spot)
        (tall, asked, trail) = (!mine && hands.scrolls(spot), false, [(spot, touch.timestamp)])
        hands.touch(spot)
        if mine { hands.hold(from: spot, to: spot) }
    }

    override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent) {
        guard let finger, touches.contains(finger), let hands else { return }
        let spot = finger.location(in: view)
        for one in event.coalescedTouches(for: finger) ?? [finger] { trail.append((one.location(in: view), one.timestamp)) }
        trail.removeAll { finger.timestamp - $0.when > 0.09 }
        if ours {
            if !holding, hypot(spot.x - from.x, spot.y - from.y) > Self.still { holding = true }
            // Until then it might be a thumb, and what the other hand's doing is none of its business.
            if holding { state = state == .possible ? .began : .changed }
            hands.pull(to: spot)
        } else if let sideways = decide(spot) {
            guard sideways else { state = .failed; return }
            // Whatever's printed there gets one more moment to say it's theirs.
            guard asked else { asked = true; return }
            guard !hands.busy(from) else { state = .failed; return }
            (ours, holding) = (true, true)
            state = .began
            letTheOthersGo()
            hands.hold(from: from, to: spot)
        }
    }

    /// Yes, no, or can't tell yet.
    private func decide(_ spot: CGPoint) -> Bool? {
        let x = abs(spot.x - from.x), y = abs(spot.y - from.y)
        if tall { return max(x, y) < Self.slop ? nil : x > y }
        return x >= Self.slop && x > y * 0.7 ? true : nil
    }

    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent) {
        guard let finger, touches.contains(finger), let hands else { return }
        let spot = finger.location(in: view)
        trail.append((spot, finger.timestamp))
        if !ours {
            // So quick there was only a start and an end.
            guard decide(spot) == true, !hands.busy(from) else { state = .failed; return }
            holding = true
            letTheOthersGo()
            hands.hold(from: from, to: spot)
        }
        state = .ended
        hands.letGo(spot, speed: speed(at: finger.timestamp), moved: holding)
    }

    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent) {
        if let finger, touches.contains(finger) { giveUp() }
    }

    /// Nobody meant to let go, so it only falls.
    private func giveUp() {
        let had = ours, spot = finger?.location(in: view) ?? from
        state = state == .possible ? .failed : .cancelled
        if had { hands?.letGo(spot, speed: .zero, moved: true) }
    }

    /// Over the last bit, because it's how it was going when it left that counts. If it had stopped, it had stopped.
    private func speed(at now: TimeInterval) -> CGVector {
        let last = trail.filter { now - $0.when < 0.09 }
        guard let one = last.first, let two = last.last, two.when - one.when > 0.004 else {
            guard let one = trail.first, let two = trail.last, two.when > one.when else { return .zero }
            return CGVector(dx: (two.at.x - one.at.x) / (two.when - one.when), dy: (two.at.y - one.at.y) / (two.when - one.when))
        }
        return CGVector(dx: (two.at.x - one.at.x) / (two.when - one.when), dy: (two.at.y - one.at.y) / (two.when - one.when))
    }

    /// A button that was under the finger when the page started to move hasn't been pressed.
    private func letTheOthersGo() {
        guard let view else { return }
        for other in finger?.gestureRecognizers ?? [] where other !== self && other.isEnabled && other.view?.isDescendant(of: view) == true {
            other.isEnabled = false
            other.isEnabled = true
        }
    }

    // Nothing on the page can stop it, and a page that goes up and down waits to hear.
    override func canBePrevented(by other: UIGestureRecognizer) -> Bool { false }
    override func shouldBeRequiredToFail(by other: UIGestureRecognizer) -> Bool { other.view is UIScrollView && other is UIPanGestureRecognizer }
}
