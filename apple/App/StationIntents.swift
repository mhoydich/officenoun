import Foundation
#if canImport(AppIntents) && !STATION_RENDER
import AppIntents

@MainActor
final class StationIntentBridge {
    static let shared = StationIntentBridge()
    static let openNotification = Notification.Name("xyz.officenoun.tv.openURL")
    private(set) var pendingURL: URL?

    func enqueue(_ url: URL) {
        pendingURL = url
        NotificationCenter.default.post(name: Self.openNotification, object: url)
    }

    func consumePending() -> URL? {
        defer { pendingURL = nil }
        return pendingURL
    }
}

@available(iOS 17.0, tvOS 17.0, macOS 14.0, *)
enum StationChannelOption: String, AppEnum {
    case office
    case walls

    static let typeDisplayRepresentation = TypeDisplayRepresentation(name: "Channel")
    static let caseDisplayRepresentations: [Self: DisplayRepresentation] = [
        .office: DisplayRepresentation(title: "The Office", subtitle: "Channel 01 · Short films"),
        .walls: DisplayRepresentation(title: "The Walls", subtitle: "Channel 02 · Collection gallery"),
    ]
}

@available(iOS 17.0, tvOS 17.0, macOS 14.0, *)
struct WatchChannelIntent: AppIntent {
    static let title: LocalizedStringResource = "Watch Live Channel"
    static let description = IntentDescription("Open Office Noun and tune directly into The Office or The Walls.")
    static let openAppWhenRun = true

    @Parameter(title: "Channel")
    var channel: StationChannelOption

    func perform() async throws -> some IntentResult {
        let url = URL(string: "officenoun://watch/\(channel.rawValue)")!
        await MainActor.run { StationIntentBridge.shared.enqueue(url) }
        return .result()
    }
}

@available(iOS 17.0, tvOS 17.0, macOS 14.0, *)
struct OpenTodaysNounIntent: AppIntent {
    static let title: LocalizedStringResource = "Show Today's Noun"
    static let description = IntentDescription("Open today's daily Noun in Office Noun.")
    static let openAppWhenRun = true

    func perform() async throws -> some IntentResult {
        let day = OfficeCalendar.day(at: Date())
        let url = URL(string: "officenoun://day/\(day)")!
        await MainActor.run { StationIntentBridge.shared.enqueue(url) }
        return .result()
    }
}

@available(iOS 17.0, tvOS 17.0, macOS 14.0, *)
struct OpenGuideIntent: AppIntent {
    static let title: LocalizedStringResource = "Open Programme Guide"
    static let description = IntentDescription("Check what's on The Office and The Walls in local time.")
    static let openAppWhenRun = true

    @Parameter(title: "Channel", default: .office)
    var channel: StationChannelOption

    func perform() async throws -> some IntentResult {
        let url = URL(string: "officenoun://guide/\(channel.rawValue)")!
        await MainActor.run { StationIntentBridge.shared.enqueue(url) }
        return .result()
    }
}

@available(iOS 17.0, tvOS 17.0, macOS 14.0, *)
struct StationShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: WatchChannelIntent(),
            phrases: [
                "Watch \(\.$channel) on \(.applicationName)",
                "Tune to \(\.$channel) in \(.applicationName)",
            ],
            shortTitle: "Watch Live TV",
            systemImageName: "tv"
        )
        AppShortcut(
            intent: OpenTodaysNounIntent(),
            phrases: [
                "Show today's Noun in \(.applicationName)",
                "Who joined \(.applicationName) today",
            ],
            shortTitle: "Today's Noun",
            systemImageName: "person.2"
        )
        AppShortcut(
            intent: OpenGuideIntent(),
            phrases: [
                "Open guide in \(.applicationName)",
                "What's on \(.applicationName)",
            ],
            shortTitle: "Programme Guide",
            systemImageName: "list.bullet.rectangle"
        )
    }
}
#endif
