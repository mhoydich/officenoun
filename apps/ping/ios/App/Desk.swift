import SwiftUI
import UserNotifications
import PingCore

/// A ping that's been asked for and hasn't rung yet.
struct Later: Identifiable, Equatable {
    let id: String
    let at: Date
    let say: String

    var title: String { say.isEmpty ? "Ping" : "Ping: \(say)" }
}

/// Everything the app knows. Today's count and the name you last used are kept on the phone and go nowhere.
/// Pings asked for later are the phone's own notifications, so there's no list of ours to go stale.
@MainActor
final class Desk: ObservableObject {
    static let shared = Desk()

    struct Pulse: Equatable {
        let start: Date
        let times: Int
    }

    @Published var plate = 0
    @Published var tally: Ping.Tally?
    @Published var said = ""
    @Published var pulse: Pulse?
    @Published var lit = false
    @Published var pending: [Later] = []
    @Published var laterSaid = ""
    @Published var lampRunning = false
    @Published var lampCode = ""
    @Published var wholeScreen = false
    @Published var from = ""
    @Published var arrived: Ping.Arrived?

    private let tones = Tones()
    private var lamp: Task<Void, Never>?

    private init() {
        let memory = UserDefaults.standard
        let n = memory.integer(forKey: "ping.tally.n")
        if n > 0 { tally = Ping.Tally(day: memory.integer(forKey: "ping.tally.day"), n: n) }
        from = Ping.clean(memory.string(forKey: "ping.from") ?? "", Ping.maxFrom)
    }

    /// How many today. Yesterday's count doesn't carry over.
    var today: Int {
        guard let tally, tally.day == Ping.dayOf(Date()) else { return 0 }
        return tally.n
    }

    // MARK: Pressing it

    func ping(long: Bool) {
        let next = Ping.bump(tally, now: Date())
        tally = next
        UserDefaults.standard.set(next.day, forKey: "ping.tally.day")
        UserDefaults.standard.set(next.n, forKey: "ping.tally.n")
        said = long ? "a long one. \(Ping.line(next.n))" : Ping.line(next.n)
        ring(times: long ? 2 : 1)
        if long {
            tones.long()
            Touch.long()
        } else {
            tones.ping()
            Touch.tap()
        }
    }

    /// Sends rings out from the middle, `times` of them.
    func ring(times: Int) {
        let now = Pulse(start: Date(), times: times)
        pulse = now
        Task { [weak self] in
            try? await Task.sleep(for: .seconds(0.72 * Double(times) + 0.05))
            if self?.pulse == now { self?.pulse = nil }
        }
    }

    // MARK: Later

    static func when(_ date: Date) -> String {
        let time = date.formatted(date: .omitted, time: .shortened)
        return Calendar.current.isDateInToday(date) ? time : "tomorrow, \(time)"
    }

    /// Asks the phone to ring at the time on the button. The first time, the phone asks whether Ping may.
    func askLater(_ key: String, say: String) async {
        guard pending.count < 12 else {
            laterSaid = "That's twelve. Take one off first."
            return
        }
        let center = UNUserNotificationCenter.current()
        let allowed = (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false
        guard allowed else {
            laterSaid = "Ping isn't allowed to send notifications on this phone. You can change that in Settings."
            return
        }
        guard let at = Ping.due(key, now: Date()) else { return }
        if await Desk.book(at: at, say: say) {
            laterSaid = "It's set for \(Desk.when(at)). It rings with Ping shut."
        } else {
            laterSaid = "That one didn't take. Try it again."
        }
        await refresh()
    }

    /// Books one notification. Shortcuts and Siri come through here as well.
    static func book(at: Date, say: String) async -> Bool {
        let words = Ping.clean(say, Ping.maxSay)
        let content = UNMutableNotificationContent()
        content.title = "Ping"
        content.body = words.isEmpty ? "The one you asked for." : words
        content.sound = .default
        content.userInfo = ["at": at.timeIntervalSince1970, "say": words]
        let parts = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute, .second], from: at)
        let trigger = UNCalendarNotificationTrigger(dateMatching: parts, repeats: false)
        let request = UNNotificationRequest(identifier: "ping-\(Int64(at.timeIntervalSince1970 * 1000))", content: content, trigger: trigger)
        do {
            try await UNUserNotificationCenter.current().add(request)
            return true
        } catch {
            return false
        }
    }

    func refresh() async {
        let requests = await UNUserNotificationCenter.current().pendingNotificationRequests()
        var found: [Later] = []
        for request in requests where request.identifier.hasPrefix("ping-") {
            guard let at = request.content.userInfo["at"] as? Double else { continue }
            found.append(Later(id: request.identifier, at: Date(timeIntervalSince1970: at), say: request.content.userInfo["say"] as? String ?? ""))
        }
        pending = found.sorted { $0.at < $1.at }
    }

    func takeOff(_ later: Later) {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [later.id])
        pending.removeAll { $0.id == later.id }
        laterSaid = "Taken off."
    }

    /// One that was asked for has arrived, with the app open or by a tap on the notification.
    func rang(say: String) {
        said = say.isEmpty ? "ping. the one you asked for." : "ping: \(say)"
        plate = 0
        ring(times: 3)
        tones.ping(at: 0)
        tones.ping(at: 0.5)
        tones.ping(at: 1)
        Touch.long()
        Task { await refresh() }
    }

    // MARK: The lamp

    func flash(_ word: String) {
        let text = Ping.lampText(word)
        guard !text.isEmpty else {
            lampCode = "Letters and numbers only. Try SOS."
            return
        }
        dark()
        let run = Ping.morse(text)
        lampCode = "\(text)   \(Ping.dots(text))"
        lampRunning = true
        lamp = Task { [weak self] in
            for mark in run {
                guard let self, !Task.isCancelled else { return }
                let seconds = Double(mark.units * Ping.unitMs) / 1000
                self.lit = mark.on
                if mark.on {
                    self.tones.beep(seconds)
                    Touch.mark(long: mark.units > 1)
                }
                try? await Task.sleep(for: .seconds(seconds))
            }
            if !Task.isCancelled { self?.dark() }
        }
    }

    func dark() {
        lamp?.cancel()
        lamp = nil
        lit = false
        lampRunning = false
    }

    // MARK: Somebody else

    func rememberName() {
        UserDefaults.standard.set(Ping.clean(from, Ping.maxFrom), forKey: "ping.from")
    }

    func link(say: String) -> URL? {
        URL(string: Ping.link(from: from, say: say))
    }

    /// A link somebody sent. Anything that isn't a ping is left alone.
    func open(_ url: URL) {
        guard let fragment = url.fragment, let got = Ping.unpack("#" + fragment) else { return }
        arrived = got
        plate = 0
    }

    /// The same, from whatever was on the clipboard: the link is found in the middle of other words.
    @discardableResult
    func paste(_ text: String) -> Bool {
        for piece in text.split(whereSeparator: { $0 == " " || $0 == "\n" || $0 == "\t" }) {
            guard let mark = piece.range(of: "#p=") else { continue }
            if let got = Ping.unpack(String(piece[mark.lowerBound...])) {
                arrived = got
                plate = 0
                return true
            }
        }
        return false
    }

    func hear() {
        said = "it's for you."
        ring(times: 2)
        tones.ping(at: 0)
        tones.ping(at: 0.45)
        Touch.long()
    }
}

/// Hears from the phone when a ping that was asked for arrives, and tells the desk.
/// It answers on the main thread, which is where the phone expects to be answered.
@MainActor
final class Ringer: NSObject, UNUserNotificationCenterDelegate {
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        let say = notification.request.content.userInfo["say"] as? String ?? ""
        Desk.shared.rang(say: say)
        return [.banner, .list]
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        let say = response.notification.request.content.userInfo["say"] as? String ?? ""
        Desk.shared.rang(say: say)
    }
}
