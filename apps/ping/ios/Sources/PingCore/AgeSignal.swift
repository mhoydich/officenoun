import Foundation

/// Decides when to ask the phone for an age range: once per install, and only where Apple says a law calls for it.
/// Ping is the same at every age, so the answer is dropped. It isn't kept, logged or sent.
/// Nothing in the app waits for this. The phone may be slow, or never answer.
///
/// It knows nothing about Apple's framework, so a stand-in can test it. AgeQuestion.swift in the app is the phone's
/// side of it. The same check is in Pray and in the Office Noun app, and their notes have the law (California AB 1043).
@MainActor
public final class AgeSignal {
    public struct Phone {
        let lawApplies: @MainActor () async -> Bool
        let ask: @MainActor () async throws -> Void

        /// `lawApplies`: whether a law applies where this person is. Not being able to say counts as no, for now.
        /// `ask`: Apple's own question. It returns once there's an answer and doesn't say what it was.
        public init(lawApplies: @escaping @MainActor () async -> Bool, ask: @escaping @MainActor () async throws -> Void) {
            self.lawApplies = lawApplies
            self.ask = ask
        }
    }

    private let phone: Phone
    private let memory: UserDefaults
    private let folder: URL
    private let edition: String
    private let pace: Duration
    private let today: () -> Int
    private var working = false

    /// `edition` is the iOS version and the app's build. A newer one of either earns a fresh start.
    public init(phone: Phone, memory: UserDefaults, folder: URL, edition: String, pace: Duration = .seconds(0.5),
                today: @escaping () -> Int = { Int(Date().timeIntervalSinceReferenceDate / 86_400) }) {
        self.phone = phone
        self.memory = memory
        self.folder = folder
        self.edition = edition
        self.pace = pace
        self.today = today
    }

    /// Call it whenever the app comes to the front. `calm` says whether somebody could be asked right now.
    ///
    /// The work isn't tied to a view: Apple's page can make the app inactive, and a request that was
    /// cancelled for that would be made again the moment the person came back.
    @discardableResult
    public func look(calm: @escaping @MainActor () -> Bool) -> Task<Void, Never>? {
        guard !working, !asked, !triedEnough else { return nil }
        working = true
        return Task {
            defer { working = false }
            guard await phone.lawApplies(), await settles(calm) else { return }
            noteTry()   // before asking, in case the app is closed while Apple's page is up
            guard (try? await phone.ask()) != nil else { return }
            remember()  // shared or declined, both are an answer
        }
    }

    /// Calm at two looks in a row, half a second apart. Gives up after ten minutes, until the next time.
    private func settles(_ calm: @MainActor () -> Bool) async -> Bool {
        var looks = 0
        for _ in 0..<1200 {
            looks = calm() ? looks + 1 : 0
            if looks == 2 { return true }
            try? await Task.sleep(for: pace)
        }
        return false
    }

    // MARK: What's kept: that we asked, never what came back

    private static let key = "ping.age.tries"
    private var note: URL { folder.appendingPathComponent("age-asked") }
    private var asked: Bool { FileManager.default.fileExists(atPath: note.path) }

    /// Once a day at most. After three days without an answer, not again until iOS or the app is newer.
    private var triedEnough: Bool {
        guard let last = memory.dictionary(forKey: Self.key) else { return false }
        if last["day"] as? Int == today() { return true }
        return last["edition"] as? String == edition && (last["days"] as? Int ?? 0) >= 3
    }

    private func noteTry() {
        let last = memory.dictionary(forKey: Self.key)
        let days = last?["edition"] as? String == edition ? last?["days"] as? Int ?? 0 : 0
        memory.set(["day": today(), "days": days + 1, "edition": edition] as [String: Any], forKey: Self.key)
    }

    /// California's duty is per device, so this file stays out of backups and a new phone asks for itself.
    private func remember() {
        var url = note
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        try? Data().write(to: url)
        try? url.setResourceValues(values)
        memory.removeObject(forKey: Self.key)
    }
}
