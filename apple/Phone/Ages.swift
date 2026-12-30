import DeclaredAgeRange
import Observation
import UIKit

/// In some places there's a law that an app from a store has to ask your phone roughly how old you are. California's got one, and Texas.
/// So the phone's asked whether you're in one of them. Nearly everywhere it says no, and that's the end of it.
/// If it says yes, Apple's own question goes up, once. Whatever comes of it is thrown away, because it's the same museum for everybody. All that's kept is that you've been asked.
/// The museum's open already and nothing waits for any of this. Now and then a phone never answers.
@MainActor @Observable
final class Ages {
    /// Apple's page is up, so you're not looking at the room.
    private(set) var up = false
    @ObservationIgnored private let clerk: (any Clerk)?
    @ObservationIgnored private let memory: UserDefaults
    @ObservationIgnored private let today: () -> Int
    /// Somebody's gone to find out. If they never come back, nobody's sent after them.
    @ObservationIgnored private var out = false

    init(clerk: (any Clerk)?, memory: UserDefaults, today: @escaping () -> Int) {
        (self.clerk, self.memory, self.today) = (clerk, memory, today)
    }

    /// You've come in. It's looked into every time until you've been asked, because the phone can say no today and yes when it's been brought up to date.
    func look() {
        guard let clerk, !out, !memory.bool(forKey: "asked"), memory.integer(forKey: "asking") != today() else { return }
        out = true
        Task {
            defer { out = false }
            guard await clerk.needed() else { return }
            // If you've got the map out it can wait until you've put it away, or until next time.
            for _ in 0..<60 where !clerk.clear { try? await Task.sleep(for: .seconds(0.5)) }
            guard clerk.clear else { return }
            // Written down first. If nothing comes of it, that's enough for one day.
            memory.set(today(), forKey: "asking")
            let watch = Task { await mind(clerk) }
            let answered = (try? await clerk.ask()) != nil
            watch.cancel()
            up = false
            guard answered else { return }
            memory.removeObject(forKey: "asking")
            memory.set(true, forKey: "asked")
        }
    }

    /// Mostly the phone answers by itself and there's no page. If there hasn't been one for twenty seconds, there isn't going to be.
    private func mind(_ clerk: any Clerk) async {
        var quiet = 0
        while quiet < 100, !Task.isCancelled {
            if up == clerk.clear { up.toggle() }
            quiet = up ? 0 : quiet + 1
            try? await Task.sleep(for: .milliseconds(200))
        }
    }
}

/// Whoever knows the rules where you are.
@MainActor
protocol Clerk: AnyObject {
    /// Whether there's a law like that where you are. Not being able to say is a no, for now.
    func needed() async -> Bool
    /// Apple's own question. It comes back when there's been an answer, and doesn't say what it was.
    func ask() async throws
    /// The museum's on the glass and there's nothing over it.
    var clear: Bool { get }
}

/// The phone itself.
@MainActor
final class TownClerk: Clerk {
    private var scene: UIWindowScene? { UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first }
    private var glass: UIViewController? { scene?.keyWindow?.rootViewController }
    var clear: Bool { scene?.activationState == .foregroundActive && glass.map { $0.presentedViewController == nil } ?? false }

    func needed() async -> Bool {
        #if targetEnvironment(simulator)
        return false // it hasn't got an age to give, and some of them say yes all the same
        #else
        guard #available(iOS 26.2, *) else { return false }
        return await Self.required()
        #endif
    }

    func ask() async throws {
        guard #available(iOS 26.2, *), let glass else { throw CancellationError() }
        try await Self.ask(over: glass)
    }

    /// From iOS 26.4 it says which rules there are, so that settles it. Before that it only knows whether there are any.
    @available(iOS 26.2, *)
    private nonisolated static func required() async -> Bool {
        #if compiler(>=6.3) // Xcode 26.3 hasn't heard of this one
        if #available(iOS 26.4, *), let rules = try? await AgeRangeService.shared.requiredRegulatoryFeatures { return rules.contains(.declaredAgeRangeRequired) }
        #endif
        return (try? await AgeRangeService.shared.isEligibleForAgeFeatures) ?? false
    }

    /// The ages are California's own. What it says is dropped here, and never gets as far as the museum.
    @available(iOS 26.2, *)
    private nonisolated static func ask(over glass: UIViewController) async throws {
        _ = try await AgeRangeService.shared.requestAgeRange(ageGates: 13, 16, 18, in: glass)
    }
}
