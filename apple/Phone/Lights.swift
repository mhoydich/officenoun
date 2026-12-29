import UIKit

/// The screen stays on while somebody's holding it to their head, and as bright as it goes, because it's being read from across a room.
@MainActor
final class Lights {
    private var before: CGFloat?
    private var screen: UIScreen? { UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first?.screen }

    func keep(on: Bool, awake: Bool) {
        // Somebody else looks after this the rest of the time, so it's asked for again whenever it's been changed.
        if UIApplication.shared.isIdleTimerDisabled != (on || awake) { UIApplication.shared.isIdleTimerDisabled = on || awake }
        if on, before == nil {
            before = screen?.brightness
            shine(1)
        } else if !on { dim() }
    }

    func back() {
        UIApplication.shared.isIdleTimerDisabled = false
        dim()
    }

    /// Back to however they had it.
    private func dim() {
        guard let before else { return }
        self.before = nil
        shine(before)
    }

    private func shine(_ much: CGFloat) {
        #if !targetEnvironment(macCatalyst)
        screen?.brightness = much
        #endif
    }
}
