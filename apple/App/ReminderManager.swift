import Foundation
extension ReminderPermission {
    var label: String {
        switch self {
        case .notDetermined: "Not asked yet"
        case .authorized: "On"
        case .denied: "Off"
        case .unavailable: "Unavailable"
        }
    }
}

#if canImport(UserNotifications) && !os(tvOS) && !STATION_RENDER
import UserNotifications

enum ReminderPermission: String, Equatable, Sendable {
    case notDetermined, authorized, denied, unavailable
}

/// Local-only show reminders scheduled 60 seconds before airtime. Zero push servers.
@MainActor
final class ReminderManager: NSObject, UNUserNotificationCenterDelegate {
    static let shared = ReminderManager()
    private var openRouteHandler: ((URL) -> Void)?

    private var canUseCenter: Bool {
        Bundle.main.bundleIdentifier != nil
    }

    func attach(onOpenURL: @escaping @MainActor (URL) -> Void) {
        openRouteHandler = onOpenURL
        guard canUseCenter else { return }
        UNUserNotificationCenter.current().delegate = self
    }

    func permissionStatus() async -> ReminderPermission {
        guard canUseCenter else { return .unavailable }
        let settings = await UNUserNotificationCenter.current().notificationSettings()
        switch settings.authorizationStatus {
        case .authorized, .provisional, .ephemeral: return .authorized
        case .denied: return .denied
        case .notDetermined: return .notDetermined
        @unknown default: return .unavailable
        }
    }

    func requestPermissionIfNeeded() async -> ReminderPermission {
        guard canUseCenter else { return .unavailable }
        let status = await permissionStatus()
        if status == .notDetermined {
            let granted = (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) ?? false
            return granted ? .authorized : .denied
        }
        return status
    }

    /// It throws if it was allowed to and still couldn't.
    func schedule(for programme: Programme) async throws -> ReminderPermission {
        let status = await requestPermissionIfNeeded()
        guard status == .authorized else { return status }
        let content = UNMutableNotificationContent()
        content.title = "\(programme.channel.name) starts in 1 minute"
        content.body = programme.title
        content.sound = .default
        content.userInfo = ["url": "officenoun://watch/\(programme.channel.rawValue)"]

        let lead = max(5, programme.start.addingTimeInterval(-60).timeIntervalSinceNow)
        guard programme.start > Date() else { return status }
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: lead, repeats: false)
        let id = ReminderEntry.notificationIdentifier(for: programme.id)
        let request = UNNotificationRequest(identifier: id, content: content, trigger: trigger)
        try await UNUserNotificationCenter.current().add(request)
        return .authorized
    }

    func remove(programmeID: String) {
        guard canUseCenter else { return }
        UNUserNotificationCenter.current().removePendingNotificationRequests(
            withIdentifiers: [ReminderEntry.notificationIdentifier(for: programmeID)]
        )
    }

    func removeAll() {
        guard canUseCenter else { return }
        UNUserNotificationCenter.current().removeAllPendingNotificationRequests()
    }

    // The async versions of these two methods answer iOS on a background thread. Developers report iOS closing the app for it.
    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping @Sendable (UNNotificationPresentationOptions) -> Void
    ) {
        DispatchQueue.main.async { completionHandler([.banner, .sound]) }
    }

    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse,
        withCompletionHandler completionHandler: @escaping @Sendable () -> Void
    ) {
        let raw = response.notification.request.content.userInfo["url"] as? String
        DispatchQueue.main.async {
            MainActor.assumeIsolated {
                if let url = raw.flatMap(URL.init(string:)) { self.openRouteHandler?(url) }
                completionHandler()
            }
        }
    }
}
#else
enum ReminderPermission: String, Equatable, Sendable {
    case notDetermined, authorized, denied, unavailable
}

@MainActor
final class ReminderManager {
    static let shared = ReminderManager()
    func attach(onOpenURL: @escaping @MainActor (URL) -> Void) {}
    func permissionStatus() async -> ReminderPermission { .unavailable }
    func requestPermissionIfNeeded() async -> ReminderPermission { .unavailable }
    func schedule(for programme: Programme) async throws -> ReminderPermission { .unavailable }
    func remove(programmeID: String) {}
    func removeAll() {}
}
#endif
