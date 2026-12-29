import Foundation

/// What you've asked the front desk to ring you about. It's nothing until you ask, and it never leaves the phone.
struct Calls: Codable, Equatable, Sendable {
    /// Something on television that you'd rather not miss.
    struct Show: Codable, Hashable, Sendable {
        let channel: Channel
        let at: Date
        let title: String
    }
    /// What the phone says about being rung.
    enum Answer: Sendable { case notAsked, yes, no }

    /// Whoever's just clocked in, every morning you keep coming by.
    var mornings = false
    private(set) var shows: [Show] = []

    var isEmpty: Bool { !mornings && shows.isEmpty }
    func wants(_ show: Show) -> Bool { shows.contains(show) }
    mutating func flip(_ show: Show) { if let i = shows.firstIndex(of: show) { shows.remove(at: i) } else { shows.append(show) } }
    /// Whatever's been on already isn't worth remembering.
    mutating func tidy(at now: Date) { shows.removeAll { $0.at <= now } }

    /// One ring, and where you'll be when you pick up.
    struct Call: Equatable, Sendable {
        let reminder: Rota.Reminder
        let link: URL
        var isMorning: Bool { reminder.id.hasPrefix("noun.") }
    }

    /// The week's calls, and there aren't any unless you've asked for them and the phone's said yes.
    /// It's a week at a time and it's booked when you come in, so if you stop coming by, it stops ringing.
    func plan(at now: Date, roster: Roster, answer: Answer, zone: TimeZone = .current) -> [Call] {
        guard answer == .yes, !isEmpty else { return [] }
        let entries = shows.map { Bulletin.Entry(at: $0.at, title: $0.title) }
        let where_ = Dictionary(zip(entries.map(\.id), shows.map(\.channel)), uniquingKeysWith: { a, _ in a })
        return Rota.plan(at: now, roster: roster, guide: entries, morningHour: mornings ? Self.morning(in: zone, at: now) : nil, programmes: Set(entries.map(\.id)))
            .map { Call(reminder: $0, link: where_[$0.id].map { Errand.watch($0).link } ?? URL(string: "officenoun://you")!) }
    }

    /// Nine in the morning where you are, on the clock at the office. Half an hour out in one or two places, and never in the middle of the night.
    static func morning(in zone: TimeZone, at now: Date) -> Int {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = zone
        return OfficeCalendar.pacificHour(at: calendar.nextDate(after: now, matching: DateComponents(hour: 9, minute: 0), matchingPolicy: .nextTime) ?? now)
    }
}
