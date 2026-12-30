import Foundation
#if os(tvOS)
import UIKit
#endif

/// Keeps the picture on while people are playing.
/// A television goes to its screensaver when nobody's touched the remote for a while, and here everybody's touching a phone.
@MainActor final class Awake {
    private let hold: (Bool) -> Void
    private let long: Duration
    private var last = ContinuousClock.now
    private var watch: Task<Void, Never>?

    /// Ten minutes is long enough to fetch the pizza, and not so long that it's still on in the morning.
    init(for long: Duration = .seconds(600), hold: @escaping (Bool) -> Void = Awake.system()) {
        (self.long, self.hold) = (long, hold)
    }

    /// Somebody's done something.
    func stay() {
        last = .now
        guard watch == nil else { return }
        hold(true)
        watch = Task { [weak self] in
            while let left = self?.left, left > .zero {
                do { try await Task.sleep(for: left) } catch { return }
            }
            self?.rest()
        }
    }

    /// They've all gone home, or they've gone quiet.
    func rest() {
        guard let watch else { return }
        watch.cancel()
        self.watch = nil
        hold(false)
    }

    private var left: Duration { last + long - .now }

    private static func system() -> (Bool) -> Void {
        #if STATION_RENDER
        return { _ in }
        #elseif os(tvOS)
        return { UIApplication.shared.isIdleTimerDisabled = $0 }
        #else
        // A Mac that's only trying it out can go to sleep when it likes.
        guard ProcessInfo.processInfo.environment["OFFICE_OFFLINE_TEST"] != "1" else { return { _ in } }
        var going: (any NSObjectProtocol)?
        return { on in
            if let going { ProcessInfo.processInfo.endActivity(going) }
            going = on ? ProcessInfo.processInfo.beginActivity(options: [.userInitiated, .idleDisplaySleepDisabled], reason: "People are playing on their phones") : nil
        }
        #endif
    }
}
