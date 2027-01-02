import Foundation
import UserNotifications

/// Whoever puts the calls through. It's all done on the phone: nothing's sent anywhere, and nobody else knows what you've asked for.
@MainActor
protocol Exchange: AnyObject {
    /// What the phone says about ringing you. This doesn't ask.
    func answer() async -> Calls.Answer
    /// This does, and a phone only ever asks once.
    func ask() async -> Bool
    /// What's down to be rung about already.
    func booked() async -> Set<String>
    /// These, and none of what was there before. A picture goes with some of them.
    func book(_ calls: [Calls.Call], pictures: [String: URL]) async
    /// Somebody's picked up, and this is where they'd like to be.
    var picked: ((URL) -> Void)? { get set }
}

extension Calls.Call {
    /// The same call has the same slip. Change a word of it and it's another.
    var slip: String { [reminder.id, String(Int(reminder.fire.timeIntervalSince1970)), reminder.title, reminder.body, link.absoluteString].joined(separator: "|") }
}

/// The phone's own bell.
@MainActor
final class Switchboard: NSObject, Exchange, UNUserNotificationCenterDelegate {
    static let shared = Switchboard()
    /// If you were rung before anybody was at the desk, the first one there finds out.
    var picked: ((URL) -> Void)? {
        didSet {
            guard let picked, let waiting else { return }
            self.waiting = nil
            picked(waiting)
        }
    }
    private var waiting: URL?

    /// The phone wants to know who to tell before the front door's even open.
    func listen() { UNUserNotificationCenter.current().delegate = self }

    func answer() async -> Calls.Answer {
        switch await Self.status() {
        case .notDetermined: .notAsked
        case .authorized, .provisional, .ephemeral: .yes
        default: .no
        }
    }
    private nonisolated static func status() async -> UNAuthorizationStatus { await UNUserNotificationCenter.current().notificationSettings().authorizationStatus }

    func ask() async -> Bool { (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) ?? false }

    func booked() async -> Set<String> { await Self.slips() }
    private nonisolated static func slips() async -> Set<String> {
        Set(await UNUserNotificationCenter.current().pendingNotificationRequests().compactMap { $0.content.userInfo["slip"] as? String })
    }

    func book(_ calls: [Calls.Call], pictures: [String: URL]) async {
        let center = UNUserNotificationCenter.current()
        center.removeAllPendingNotificationRequests()
        for call in calls {
            let content = UNMutableNotificationContent()
            content.title = call.reminder.title
            content.body = call.reminder.body
            // A morning's no reason to make a noise. Something that's on in a minute is, and you asked.
            content.sound = call.isMorning ? nil : .default
            content.threadIdentifier = call.isMorning ? "mornings" : "shows"
            content.userInfo = ["link": call.link.absoluteString, "slip": call.slip]
            if let picture = pictures[call.reminder.id], let face = try? UNNotificationAttachment(identifier: call.reminder.id, url: picture) { content.attachments = [face] }
            // The moment itself, wherever the phone's been taken since.
            var moment = Calendar(identifier: .gregorian)
            moment.timeZone = .gmt
            var when = moment.dateComponents([.year, .month, .day, .hour, .minute, .second], from: call.reminder.fire)
            (when.calendar, when.timeZone) = (moment, .gmt)
            try? await center.add(UNNotificationRequest(identifier: call.reminder.id, content: content, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: false)))
        }
    }

    private func pickedUp(_ link: URL) { if let picked { picked(link) } else { waiting = link } }

    // Answered on the main thread, the way iOS likes it.
    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler done: @escaping @Sendable (UNNotificationPresentationOptions) -> Void) {
        let quiet = notification.request.content.sound == nil
        DispatchQueue.main.async { done(quiet ? [.banner, .list] : [.banner, .list, .sound]) }
    }
    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler done: @escaping @Sendable () -> Void) {
        let link = (response.notification.request.content.userInfo["link"] as? String).flatMap(URL.init(string:))
        DispatchQueue.main.async {
            MainActor.assumeIsolated {
                if let link { self.pickedUp(link) }
                done()
            }
        }
    }
}
