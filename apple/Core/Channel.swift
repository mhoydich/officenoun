import Foundation

enum Channel: String, CaseIterable, Identifiable, Codable, Sendable {
    case office, walls
    var id: String { rawValue }
    var number: String { self == .office ? "01" : "02" }
    var name: String { self == .office ? "The Office" : "The Walls" }
    var shortName: String { self == .office ? "Office" : "Walls" }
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
    var other: Channel { self == .office ? .walls : .office }
    static let schedule = URL(string: "https://officenoun.pages.dev/guide.xml")!

    func shareSummary(current: Programme?) -> String {
        if let current {
            return "Watching \(name) · \(current.title) — \(webpage.absoluteString)"
        }
        return "Watching \(name) on Office Noun — \(webpage.absoluteString)"
    }
}

enum GuideSection: String, CaseIterable, Identifiable, Sendable {
    case onNow = "On now"
    case comingUp = "Coming up"
    case laterToday = "Later today"
    case tomorrow = "Tomorrow"
    var id: Self { self }
}

struct GuideGroup: Identifiable, Equatable, Sendable {
    let section: GuideSection
    let shows: [Programme]
    var id: GuideSection { section }
}

struct ArtistCount: Identifiable, Equatable, Sendable {
    let name: String
    let count: Int
    var id: String { name }
}

struct Programme: Identifiable, Codable, Equatable, Sendable {
    let channel: Channel
    let start: Date
    let end: Date
    let title: String
    let information: String

    var id: String { channel.rawValue + "-" + String(Int(start.timeIntervalSince1970)) }
    var durationSeconds: TimeInterval { max(0, end.timeIntervalSince(start)) }
    var durationMinutes: Int { max(1, Int((durationSeconds / 60).rounded())) }
    var durationLabel: String {
        let mins = durationMinutes
        if mins >= 60 {
            let hours = mins / 60
            let rest = mins % 60
            return rest == 0 ? "\(hours)h" : "\(hours)h \(rest)m"
        }
        return "\(mins) min"
    }

    var summaryText: String {
        guard !information.isEmpty else { return "" }
        return information.components(separatedBy: "In this part: ").last?.trimmingCharacters(in: .whitespacesAndNewlines) ?? information
    }

    var featuredArtists: [String] {
        guard channel == .walls,
              let range = information.range(of: "In this part: ") else { return [] }
        let raw = information[range.upperBound...]
            .trimmingCharacters(in: CharacterSet.whitespacesAndNewlines.union(CharacterSet(charactersIn: ".")))
        guard !raw.isEmpty else { return [] }
        var seen = Set<String>()
        return raw.split(separator: ",")
            .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
            .filter { !$0.isEmpty && seen.insert($0.lowercased()).inserted }
    }

    func contains(_ instant: Date) -> Bool { start <= instant && instant < end }
    func progress(at instant: Date) -> Double {
        guard end > start else { return 0 }
        return min(1, max(0, instant.timeIntervalSince(start) / end.timeIntervalSince(start)))
    }
    func remainingMinutes(at instant: Date) -> Int {
        guard contains(instant) else { return 0 }
        return max(1, Int(ceil(end.timeIntervalSince(instant) / 60)))
    }
    func remainingLabel(at instant: Date) -> String {
        let mins = remainingMinutes(at: instant)
        if mins >= 60 {
            let hours = mins / 60
            let rest = mins % 60
            return rest == 0 ? "\(hours)h left" : "\(hours)h \(rest)m left"
        }
        return "\(mins)m left"
    }
    func startsInLabel(at instant: Date) -> String? {
        let delta = start.timeIntervalSince(instant)
        guard delta > 0 else { return nil }
        let mins = max(1, Int(ceil(delta / 60)))
        if mins < 60 { return "in \(mins)m" }
        let hours = mins / 60
        let rest = mins % 60
        return rest == 0 ? "in \(hours)h" : "in \(hours)h \(rest)m"
    }
    func matches(_ search: String) -> Bool {
        let term = search.trimmingCharacters(in: .whitespacesAndNewlines)
        return term.isEmpty || title.localizedStandardContains(term) || information.localizedStandardContains(term)
    }
    func section(at now: Date, calendar: Calendar = .current) -> GuideSection {
        if contains(now) { return .onNow }
        if !calendar.isDate(start, inSameDayAs: now) && start > now { return .tomorrow }
        if start.timeIntervalSince(now) <= 2 * 3600 { return .comingUp }
        return .laterToday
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
    var totalShowCount: Int {
        channels.values.reduce(0) { $0 + $1.shows.count }
    }
    var latestUpdate: Date? {
        channels.values.map(\.updated).max()
    }

    func artists(on channel: Channel, at now: Date, limit: Int = 18) -> [ArtistCount] {
        guard channel == .walls, let schedule = channels[channel] else { return [] }
        var counts: [String: (label: String, count: Int)] = [:]
        for show in schedule.shows where show.end > now {
            for artist in show.featuredArtists {
                let key = artist.lowercased()
                if let existing = counts[key] {
                    counts[key] = (existing.label, existing.count + 1)
                } else {
                    counts[key] = (artist, 1)
                }
            }
        }
        return counts.values
            .sorted {
                if $0.count != $1.count { return $0.count > $1.count }
                return $0.label.localizedCaseInsensitiveCompare($1.label) == .orderedAscending
            }
            .prefix(limit)
            .map { ArtistCount(name: $0.label, count: $0.count) }
    }

    func grouped(
        _ channel: Channel,
        at now: Date,
        search: String = "",
        artist: String? = nil,
        onNowOnly: Bool = false,
        reminderIDs: Set<Programme.ID>? = nil,
        calendar: Calendar = .current
    ) -> [GuideGroup] {
        guard let schedule = channels[channel] else { return [] }
        let selectedArtist = artist?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        let filtered = schedule.shows.filter { show in
            guard show.end > now else { return false }
            if onNowOnly && !show.contains(now) { return false }
            if let reminderIDs, !reminderIDs.contains(show.id) { return false }
            if !selectedArtist.isEmpty && !show.featuredArtists.contains(where: { $0.caseInsensitiveCompare(selectedArtist) == .orderedSame }) {
                return false
            }
            return show.matches(search)
        }
        var buckets: [GuideSection: [Programme]] = [:]
        for show in filtered {
            buckets[show.section(at: now, calendar: calendar), default: []].append(show)
        }
        return GuideSection.allCases.compactMap { section in
            guard let shows = buckets[section], !shows.isEmpty else { return nil }
            return GuideGroup(section: section, shows: shows)
        }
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

#if OFFICE_COIN || !os(iOS) // Where a link goes on the television, and into a game on it from a phone. The museum reads its own in `Front`.
enum Route: Equatable {
    case watch(Channel), day(Int), lesson(Int), guide(Channel), saved, settings, play(ArcadeGameID?), join(code: String, pin: String)

    init?(url: URL, today: Int, lessons: [Lesson]) {
        guard let parts = URLComponents(url: url, resolvingAgainstBaseURL: false),
              parts.scheme?.lowercased() == "officenoun", parts.user == nil, parts.password == nil,
              parts.port == nil, parts.query == nil, parts.fragment == nil else { return nil }
        if parts.host == "saved" && (parts.path.isEmpty || parts.path == "/") {
            self = .saved
            return
        }
        if parts.host == "settings" && (parts.path.isEmpty || parts.path == "/") {
            self = .settings
            return
        }
        if parts.host == "play" && (parts.path.isEmpty || parts.path == "/") {
            self = .play(nil)
            return
        }
        if parts.host == "join" {
            let segments = parts.path.split(separator: "/", omittingEmptySubsequences: false)
            guard segments.count == 3, segments[0].isEmpty else { return nil }
            let code = String(segments[1]).uppercased()
            let pin = String(segments[2])
            let validCode = code.count == 4 && code.unicodeScalars.allSatisfy { CharacterSet.alphanumerics.contains($0) && $0.isASCII }
            let validPin = pin.count == 6 && pin.unicodeScalars.allSatisfy { CharacterSet.decimalDigits.contains($0) && $0.isASCII }
            guard validCode && validPin else { return nil }
            self = .join(code: code, pin: pin)
            return
        }
        guard parts.path.hasPrefix("/"), !parts.path.dropFirst().contains("/") else { return nil }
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
        case "play":
            guard let game = ArcadeGameID(rawValue: value) else { return nil }
            self = .play(game)
        default:
            return nil
        }
    }
}
#endif
