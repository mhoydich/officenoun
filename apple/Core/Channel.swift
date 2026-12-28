import Foundation

enum Channel: String, CaseIterable, Identifiable, Codable, Sendable {
    case office, walls
    var id: String { rawValue }
    var number: String { self == .office ? "01" : "02" }
    var name: String { self == .office ? "The Office" : "The Walls" }
    var stationID: String { rawValue + ".officenoun" }
    var description: String {
        self == .office ? "Short films from the office in El Segundo." : "Art from the collection, one piece at a time."
    }
    var stream: URL {
        switch self {
        case .office: URL(string: "https://live.officenoun.pages.dev/live/office.m3u8")!
        case .walls: URL(string: "https://walls-tv.officenoun.pages.dev/walls.m3u8")!
        }
    }
    var webpage: URL {
        URL(string: "https://officenoun.xyz/live/" + (self == .walls ? "#walls" : ""))!
    }
    static let schedule = URL(string: "https://officenoun.pages.dev/guide.xml")!
}

struct Programme: Identifiable, Codable, Equatable, Sendable {
    let channel: Channel
    let start: Date
    let end: Date
    let title: String
    let information: String

    var id: String { channel.rawValue + "-" + String(Int(start.timeIntervalSince1970)) }
    func contains(_ instant: Date) -> Bool { start <= instant && instant < end }
    func progress(at instant: Date) -> Double {
        guard end > start else { return 0 }
        return min(1, max(0, instant.timeIntervalSince(start) / end.timeIntervalSince(start)))
    }
    func matches(_ search: String) -> Bool {
        let term = search.trimmingCharacters(in: .whitespacesAndNewlines)
        return term.isEmpty || title.localizedStandardContains(term) || information.localizedStandardContains(term)
    }
}

struct ChannelSchedule: Codable, Equatable, Sendable {
    let updated: Date
    let shows: [Programme]

    func current(at date: Date) -> Programme? { shows.first { $0.contains(date) } }
    func next(at date: Date) -> Programme? { shows.first { $0.start > date } }
    func available(at date: Date) -> Bool {
        updated <= date.addingTimeInterval(300)
            && date.timeIntervalSince(updated) < 86400
            && shows.contains { $0.end > date }
    }
}

struct Guide: Codable, Equatable, Sendable {
    var channels: [Channel: ChannelSchedule] = [:]

    func current(_ channel: Channel, at date: Date) -> Programme? {
        channels[channel]?.current(at: date)
    }
    func next(_ channel: Channel, at date: Date) -> Programme? {
        channels[channel]?.next(at: date)
    }

    mutating func discardExpired(at now: Date) {
        channels = channels.filter { $0.value.available(at: now) }
    }

    // A partial guide is valid. Retain the other station's unexpired listing on a failed refresh.
    mutating func merge(_ fresh: Guide, at now: Date) {
        discardExpired(at: now)
        for (channel, schedule) in fresh.channels where schedule.available(at: now) {
            channels[channel] = schedule
        }
    }
}

enum Route: Equatable {
    case watch(Channel), day(Int), lesson(Int), guide(Channel)

    init?(url: URL, today: Int, lessons: [Lesson]) {
        guard let parts = URLComponents(url: url, resolvingAgainstBaseURL: false),
              parts.scheme?.lowercased() == "officenoun", parts.user == nil, parts.password == nil,
              parts.port == nil, parts.query == nil, parts.fragment == nil,
              parts.path.hasPrefix("/"), !parts.path.dropFirst().contains("/") else { return nil }
        let value = String(parts.path.dropFirst())
        switch parts.host {
        case "watch", "guide":
            guard let station = Channel(rawValue: value) else { return nil }
            self = parts.host == "watch" ? .watch(station) : .guide(station)
        case "day":
            guard let day = Int(value), day >= 1, day <= today else { return nil }
            self = .day(day)
        case "school":
            guard let index = lessons.firstIndex(where: { $0.slug == value }) else { return nil }
            self = .lesson(index)
        default:
            return nil
        }
    }
}
