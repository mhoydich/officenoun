import DeclaredAgeRange
import Observation
import UIKit

/// In some places there's a law that an app from a store has to ask your phone roughly how old you are. California's got one, and Texas.
/// So the phone's asked whether you're in one of them. Nearly everywhere it says no, and that's the end of it.
/// If it says yes, Apple's own question goes up, once. Whatever comes of it is thrown away, because it's the same museum for everybody. All that's kept is that you've been asked.
/// The museum's open already and nothing waits for any of this. Now and then a phone never answers.
/// It only comes up while you're standing in the room, so never over a game, the card you had stamped, or whatever a bell brought you to.
@MainActor @Observable
final class Ages {
    /// Apple's page is up, so you're not looking at the room.
    private(set) var up = false
    @ObservationIgnored private let clerk: (any Clerk)?
    @ObservationIgnored private let memory: UserDefaults
    @ObservationIgnored private let today: () -> Int
    /// You're in the room, looking at it.
    @ObservationIgnored private let here: () -> Bool
    /// Where it says you've been asked. The law's about each phone, so it isn't copied to your next one.
    @ObservationIgnored private let note: URL
    /// Which phone and which app this is. A newer one of either might manage what the last couldn't.
    @ObservationIgnored private let edition: String
    /// Somebody's gone to find out. If they never come back, nobody's sent after them.
    @ObservationIgnored private var out = false

    init(clerk: (any Clerk)?, memory: UserDefaults, notes: URL, edition: String = Ages.edition, here: @escaping () -> Bool, today: @escaping () -> Int) {
        (self.clerk, self.memory, self.edition, self.here, self.today) = (clerk, memory, edition, here, today)
        note = notes.appendingPathComponent("asked")
    }

    static var edition: String { "\(UIDevice.current.systemVersion) \(Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? "")" }

    private var asked: Bool { FileManager.default.fileExists(atPath: note.path) }

    private func writeItDown() {
        try? FileManager.default.createDirectory(at: note.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? Data().write(to: note)
        var note = note, stays = URLResourceValues()
        stays.isExcludedFromBackup = true
        try? note.setResourceValues(stays)
    }

    /// It's been tried today, or it's been tried on three days and nothing's any newer.
    private var enough: Bool {
        guard let tried = memory.dictionary(forKey: "asking") else { return false }
        return tried["day"] as? Int == today() || (tried["on"] as? String == edition && (tried["days"] as? Int ?? 0) >= 3)
    }

    /// You've come in. It's looked into every time until you've been asked, because the phone can say no today and yes when it's been brought up to date.
    func look() {
        guard let clerk, !out, !asked, !enough else { return }
        out = true
        Task {
            defer { out = false }
            guard await clerk.needed() else { return }
            // If you've got the map out, or you're in a game, it can wait until you're back in the room, or until next time. One thing often comes straight after another, so you have to have been back for a moment.
            var still = 0
            for _ in 0..<1200 where still < 2 {
                still = clerk.clear && here() ? still + 1 : 0
                if still < 2 { try? await Task.sleep(for: .seconds(0.5)) }
            }
            guard still == 2 else { return }
            // Written down first. If nothing comes of it, that's enough for one day.
            let last = memory.dictionary(forKey: "asking"), days = last?["on"] as? String == edition ? last?["days"] as? Int ?? 0 : 0
            memory.set(["day": today(), "days": days + 1, "on": edition] as [String: Any], forKey: "asking")
            let watch = Task { await mind(clerk) }
            let answered = (try? await clerk.ask()) != nil
            watch.cancel()
            up = false
            guard answered else { return }
            memory.removeObject(forKey: "asking")
            writeItDown()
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

    /// There are two ways of asking whether there's a law, and either one saying yes will do. The list can be missing a new law that the plain question knows about.
    static func wanted(listed: Bool?, plainly: Bool?) -> Bool { listed == true || plainly == true }

    /// From iOS 26.4 it can say which rules there are. Before that it only knows whether there are any.
    @available(iOS 26.2, *)
    private nonisolated static func required() async -> Bool {
        var listed: Bool?
        #if compiler(>=6.3) // Xcode 26.3 hasn't heard of this one
        if #available(iOS 26.4, *) { listed = try? await AgeRangeService.shared.requiredRegulatoryFeatures.contains(.declaredAgeRangeRequired) }
        #endif
        if listed == true { return true }
        let plainly = try? await AgeRangeService.shared.isEligibleForAgeFeatures
        return await wanted(listed: listed, plainly: plainly)
    }

    /// The ages are California's own. What it says is dropped here, and never gets as far as the museum.
    @available(iOS 26.2, *)
    private nonisolated static func ask(over glass: UIViewController) async throws {
        _ = try await AgeRangeService.shared.requestAgeRange(ageGates: 13, 16, 18, in: glass)
    }
}
