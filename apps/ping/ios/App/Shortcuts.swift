import AppIntents
import UserNotifications
import PingCore

/// Ping from Siri, Shortcuts and the Action button.
struct SendPingIntent: AppIntent {
    static let title: LocalizedStringResource = "Send a Ping"
    static let description = IntentDescription("Opens Ping and sends one.")
    static let openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        Desk.shared.plate = 0
        Desk.shared.ping(long: false)
        return .result()
    }
}

/// A ping in a number of minutes, booked without opening the app. Ping has to have been allowed to send notifications first.
struct PingMeLaterIntent: AppIntent {
    static let title: LocalizedStringResource = "Ping Me Later"
    static let description = IntentDescription("Sets a ping for a number of minutes from now.")

    @Parameter(title: "Minutes", default: 20)
    var minutes: Int

    @Parameter(title: "What it's about")
    var about: String?

    @MainActor
    func perform() async throws -> some IntentResult & ProvidesDialog {
        let settings = await UNUserNotificationCenter.current().notificationSettings()
        guard settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional else {
            return .result(dialog: "Open Ping and ask for one there first, so the phone can ask whether Ping may send notifications.")
        }
        let wait = min(max(minutes, 1), 1440)
        let at = Date().addingTimeInterval(Double(wait) * 60)
        guard await Desk.book(at: at, say: about ?? "") else {
            return .result(dialog: "That one didn't take. Try it again.")
        }
        await Desk.shared.refresh()
        return .result(dialog: "It's set for \(Desk.when(at)).")
    }
}

struct PingShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: SendPingIntent(),
            phrases: ["Send a \(.applicationName)", "\(.applicationName) now"],
            shortTitle: "Send a Ping",
            systemImageName: "dot.radiowaves.left.and.right"
        )
        AppShortcut(
            intent: PingMeLaterIntent(),
            phrases: ["\(.applicationName) me later", "Set a \(.applicationName) for later"],
            shortTitle: "Ping Me Later",
            systemImageName: "bell"
        )
    }
}
