import Foundation

extension Rota {
    /// One tap on the shoulder. Keep the same identifier when replacing tomorrow's plan.
    struct Reminder: Identifiable, Equatable, Sendable {
        let fire: Date
        let id, title, body: String
    }

    /// Seven days in El Segundo. A missing hour moves to the next one and a repeated hour rings just once.
    /// Pick individual showings by Entry.id. Guest races and programmes get a minute's notice.
    static func plan(at now: Date, roster: Roster, guide: [Bulletin.Entry], morningHour: Int? = nil,
                     programmes: Set<String> = [], guestRace: Bool = false) -> [Reminder] {
        let calendar = OfficeCalendar.calendar
        guard let end = calendar.date(byAdding: .day, value: 7, to: now) else { return [] }
        var list = [Reminder]()
        func add(_ date: Date, _ id: String, _ title: String, _ body: String) {
            guard date > now, date <= end else { return }
            list.append(Reminder(fire: date, id: id, title: title, body: body))
        }
        if let hour = morningHour, (0...23).contains(hour) {
            for offset in 0...7 {
                guard let day = calendar.date(byAdding: .day, value: offset, to: calendar.startOfDay(for: now)),
                      let fire = calendar.date(bySettingHour: hour, minute: 0, second: 0, of: day,
                                               matchingPolicy: .nextTime, repeatedTimePolicy: .first) else { continue }
                let noun = roster.noun(on: OfficeCalendar.day(at: fire))
                let head = Wire.clean(noun.headLabel)?.lowercased() ?? "somebody new"
                add(fire, "noun.\(noun.day)", "day \(noun.day). clocked in.", "\(head) is in \(noun.department.lowercased()) today.")
            }
        }
        for entry in guide where programmes.contains(entry.id) {
            guard let title = Wire.clean(entry.title) else { continue }
            add(entry.at.addingTimeInterval(-60), entry.id, "on in a minute", title)
        }
        if guestRace, let n = Track.guests.keys.sorted().first(where: { Track.start($0).addingTimeInterval(Track.off) > now }) {
            add(Track.start(n).addingTimeInterval(Track.off - 60), "guest.\(n)", "company at sunset downs", "the guests are off in a minute.")
        }
        var seen = Set<String>()
        return Array(list.sorted { ($0.fire, $0.id, $0.body) < ($1.fire, $1.id, $1.body) }
            .filter { seen.insert($0.id).inserted }.prefix(60))
    }
}
