import Foundation

enum SkyMood: String, Equatable, Sendable {
    case dawn, day, golden, night

    static func current(pacificHour hour: Int) -> SkyMood {
        switch hour {
        case 5...7: .dawn
        case 8...15: .day
        case 16...19: .golden
        default: .night
        }
    }

    var label: String {
        switch self {
        case .dawn: "Morning"
        case .day: "Daytime"
        case .golden: "Golden hour"
        case .night: "Night shift"
        }
    }

    var symbol: String {
        switch self {
        case .dawn: "sunrise.fill"
        case .day: "sun.max.fill"
        case .golden: "sunset.fill"
        case .night: "moon.stars.fill"
        }
    }
}

enum OfficeCalendar {
    static let pacific = TimeZone(identifier: "America/Los_Angeles")!
    static let calendar: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = pacific
        return calendar
    }()
    static let opening = calendar.date(from: DateComponents(year: 2026, month: 8, day: 24))!

    static func day(at instant: Date) -> Int {
        let distance = calendar.dateComponents([.day], from: opening, to: calendar.startOfDay(for: instant))
        return max(1, (distance.day ?? 0) + 1)
    }

    static func date(for day: Int) -> Date {
        calendar.date(byAdding: .day, value: max(1, day) - 1, to: opening) ?? opening
    }

    static func caption(for day: Int) -> String {
        var style = Date.FormatStyle.dateTime.month(.wide).day().year()
        style.timeZone = pacific
        return date(for: day).formatted(style)
    }

    static func pacificHour(at instant: Date) -> Int {
        calendar.component(.hour, from: instant)
    }

    static func pacificTimeLabel(at instant: Date) -> String {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = pacific
        formatter.dateFormat = "h:mm a zzz"
        return formatter.string(from: instant)
    }

    static func pacificRangeLabel(start: Date, end: Date) -> String {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = pacific
        formatter.dateFormat = "h:mm a"
        let zone = DateFormatter()
        zone.locale = Locale(identifier: "en_US_POSIX")
        zone.timeZone = pacific
        zone.dateFormat = "zzz"
        return "\(formatter.string(from: start)) – \(formatter.string(from: end)) \(zone.string(from: start))"
    }

    static func viewerIsPacific(timeZone: TimeZone = .current, at instant: Date = Date()) -> Bool {
        timeZone.secondsFromGMT(for: instant) == pacific.secondsFromGMT(for: instant)
    }

    static func nextMidnight(after instant: Date) -> Date {
        let nextDay = day(at: instant) + 1
        return date(for: nextDay)
    }

    static func countdownToNextDay(at instant: Date) -> String {
        let remaining = max(0, Int(ceil(nextMidnight(after: instant).timeIntervalSince(instant) / 60)))
        let hours = remaining / 60
        let mins = remaining % 60
        if hours == 0 { return "\(max(1, mins))m" }
        if mins == 0 { return "\(hours)h" }
        return "\(hours)h \(mins)m"
    }
}

struct TraitPart: Identifiable, Equatable, Sendable {
    let category: String
    let value: String
    var id: String { category + ":" + value }
}

struct Noun: Equatable, Sendable {
    let day: Int
    let traits: String
    let department: String
    let pixels: [UInt8]
    let headLabel: String
    let glassesLabel: String?
    let accessoryLabel: String?

    init(
        day: Int,
        traits: String,
        department: String,
        pixels: [UInt8],
        headLabel: String = "",
        glassesLabel: String? = nil,
        accessoryLabel: String? = nil
    ) {
        self.day = day
        self.traits = traits
        self.department = department
        self.pixels = pixels
        self.headLabel = headLabel
        self.glassesLabel = glassesLabel
        self.accessoryLabel = accessoryLabel
    }

    var isOriginal: Bool { day <= 10 }

    var traitParts: [TraitPart] {
        var parts = [TraitPart(category: "Department", value: department)]
        if !headLabel.isEmpty {
            parts.append(TraitPart(category: "Head", value: headLabel))
        }
        if let glassesLabel, !glassesLabel.isEmpty {
            parts.append(TraitPart(category: "Glasses", value: glassesLabel))
        }
        if let accessoryLabel, !accessoryLabel.isEmpty {
            parts.append(TraitPart(category: "Accessory", value: accessoryLabel))
        }
        return parts
    }

    func matches(query: String) -> Bool {
        let term = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !term.isEmpty else { return true }
        if let number = Int(term.replacingOccurrences(of: "#", with: "")) {
            return day == number
        }
        return department.localizedStandardContains(term)
            || traits.localizedStandardContains(term)
            || ("day \(day)").localizedStandardContains(term)
            || (isOriginal && "original canon".localizedStandardContains(term))
    }
}

struct Roster: Decodable, Sendable {
    struct Layer: Decodable, Sendable {
        let label: String
        let pixels: Data
    }
    let palette: [UInt32]
    let canon, bodies, accessories, heads, glasses: [Layer]

    // Same pool order and 32-bit wrapping arithmetic as public/office-noun.js.
    private struct Picker {
        var state: UInt32
        mutating func pick(_ layers: [Layer]) -> Layer {
            state &+= 0x6d2b79f5
            var value = state
            value = (value ^ (value >> 15)) &* (value | 1)
            value ^= value &+ ((value ^ (value >> 7)) &* (value | 61))
            value ^= value >> 14
            return layers[Int((UInt64(value) * UInt64(layers.count)) >> 32)]
        }
    }

    static let departments = [
        "Scheduling", "Accounts", "Binding", "Morale", "Reception",
        "Mailroom", "IT", "Break room", "Drafting", "Systems"
    ]

    func validate() throws {
        guard canon.count == Self.departments.count, heads.count == canon.count,
              !bodies.isEmpty, !accessories.isEmpty, !glasses.isEmpty, (1...256).contains(palette.count)
        else { throw StationError.badCollection }
        for layer in canon + bodies + accessories + heads + glasses {
            guard layer.pixels.count == 1024, Int(layer.pixels.max() ?? 0) < palette.count else {
                throw StationError.badCollection
            }
        }
    }

    private static func sentence(_ raw: String) -> String {
        guard let first = raw.first else { return "" }
        return String(first).uppercased() + raw.dropFirst()
    }

    func noun(on day: Int) -> Noun {
        let day = max(1, day)
        let index = (day - 1) % heads.count
        let department = Self.departments[index]
        if day <= canon.count {
            let line = canon[index].label
            let sentences = line.split(separator: ".").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
            return Noun(
                day: day,
                traits: line,
                department: department,
                pixels: Array(canon[index].pixels),
                headLabel: sentences.first ?? Self.sentence(heads[index].label),
                glassesLabel: nil,
                accessoryLabel: sentences.count > 1 ? sentences[1] : nil
            )
        }
        var picker = Picker(state: UInt32(truncatingIfNeeded: day) &* 2_654_435_761)
        let body = picker.pick(bodies)
        let accessory = picker.pick(accessories)
        let head = heads[index]
        let frames = picker.pick(glasses)
        var pixels = Array(body.pixels)
        for layer in [accessory, head, frames] {
            for (position, color) in layer.pixels.enumerated() where color != 0 {
                pixels[position] = color
            }
        }
        let traits = [head, frames, accessory].map { Self.sentence($0.label) + "." }.joined(separator: " ")
        return Noun(
            day: day,
            traits: traits,
            department: department,
            pixels: pixels,
            headLabel: Self.sentence(head.label),
            glassesLabel: Self.sentence(frames.label),
            accessoryLabel: Self.sentence(accessory.label)
        )
    }

    /// Only the glasses, for when the lights are out. The first ten were drawn in one piece.
    func glasses(on day: Int) -> [UInt8]? {
        guard day > canon.count else { return nil }
        var picker = Picker(state: UInt32(truncatingIfNeeded: day) &* 2_654_435_761)
        _ = picker.pick(bodies)
        _ = picker.pick(accessories)
        return Array(picker.pick(glasses).pixels)
    }

    func filteredDays(
        through today: Int,
        department: String? = nil,
        query: String = "",
        savedOnly: Bool = false,
        originalsOnly: Bool = false,
        saved: SavedDays
    ) -> [Int] {
        let source = savedOnly ? saved.days : Array((1...max(1, today)).reversed())
        return source.filter { day in
            if originalsOnly && day > canon.count { return false }
            let item = noun(on: day)
            if let department, !department.isEmpty, item.department != department { return false }
            return item.matches(query: query)
        }
    }
}

struct Lesson: Decodable, Identifiable, Equatable, Sendable {
    let slug, card, title, when, short, challenge: String
    var id: String { slug }

    enum CodingKeys: String, CodingKey {
        case slug, card, title, when, short
        case challenge = "try"
    }

    func kicker(index: Int, count: Int) -> String {
        let trimmed = when.trimmingCharacters(in: .whitespacesAndNewlines)
        if trimmed.isEmpty {
            return "Lesson \(index + 1) of \(count)"
        }
        return "Lesson \(index + 1) of \(count)  ·  \(trimmed)"
    }

    func matches(_ query: String) -> Bool {
        let term = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !term.isEmpty else { return true }
        return title.localizedStandardContains(term)
            || when.localizedStandardContains(term)
            || short.localizedStandardContains(term)
            || challenge.localizedStandardContains(term)
            || slug.localizedStandardContains(term)
    }
}

enum StationError: Error {
    case badCollection, badGuide, badResponse
}

struct StationLibrary: Sendable {
    let directory: URL
    let roster: Roster
    let lessons: [Lesson]

    init(directory: URL) throws {
        struct Book: Decodable { let lessons: [Lesson] }
        self.directory = directory
        let decoder = JSONDecoder()
        roster = try decoder.decode(Roster.self, from: Data(contentsOf: directory.appendingPathComponent("Roster.json")))
        try roster.validate()
        let book = try decoder.decode(Book.self, from: Data(contentsOf: directory.appendingPathComponent("Lessons.json")))
        lessons = book.lessons
        guard !lessons.isEmpty, Set(lessons.map(\.slug)).count == lessons.count,
              lessons.allSatisfy({ lesson in
                  !lesson.slug.isEmpty && lesson.slug.allSatisfy { $0.isLetter || $0.isNumber || $0 == "-" }
                  && lesson.card == lesson.slug + ".webp"
              })
        else { throw StationError.badCollection }
    }
}

// The university's projector turns over every 32 seconds. Picking a card pauses the clock.
struct LessonClock: Equatable, Sendable {
    enum Phase: String, CaseIterable, Sendable {
        case picture = "Look"
        case story = "Story"
        case challenge = "Try it"
    }
    let index: Int
    let phase: Phase
    let remaining: Int
    let elapsedInLesson: Int

    init(date: Date, count: Int) {
        let length = max(1, count) * 32
        let second = (Int(floor(date.timeIntervalSince1970)) % length + length) % length
        index = second / 32
        let offset = second % 32
        elapsedInLesson = offset
        phase = offset < 9 ? .picture : (offset < 23 ? .story : .challenge)
        remaining = 32 - offset
    }

    var lessonProgress: Double { Double(elapsedInLesson) / 32.0 }

    func phaseProgress(_ target: Phase) -> Double {
        switch target {
        case .picture:
            if elapsedInLesson >= 9 { return 1 }
            return Double(elapsedInLesson) / 9.0
        case .story:
            if elapsedInLesson < 9 { return 0 }
            if elapsedInLesson >= 23 { return 1 }
            return Double(elapsedInLesson - 9) / 14.0
        case .challenge:
            if elapsedInLesson < 23 { return 0 }
            return Double(elapsedInLesson - 23) / 9.0
        }
    }
}

struct SavedDays: Equatable, Sendable {
    private(set) var days: [Int]
    var encoded: String { days.map(String.init).joined(separator: ",") }

    init(_ raw: String, through today: Int) {
        var seen = Set<Int>()
        days = raw.split(separator: ",").compactMap { Int($0) }
            .filter { $0 > 0 && $0 <= today && seen.insert($0).inserted }
    }

    mutating func toggle(_ day: Int) {
        if let index = days.firstIndex(of: day) {
            days.remove(at: index)
        } else {
            days.insert(day, at: 0)
        }
    }

    func departmentsCollected(using roster: Roster) -> Int {
        Set(days.map { roster.noun(on: $0).department }).count
    }
}

struct CompletedLessons: Equatable, Sendable {
    private(set) var slugs: [String]
    var encoded: String { slugs.joined(separator: ",") }
    var count: Int { slugs.count }

    init(_ raw: String, validLessons: [Lesson]) {
        let allowed = Set(validLessons.map(\.slug))
        var seen = Set<String>()
        slugs = raw.split(separator: ",").map(String.init)
            .filter { allowed.contains($0) && seen.insert($0).inserted }
    }

    func contains(_ slug: String) -> Bool { slugs.contains(slug) }

    mutating func toggle(_ slug: String) {
        if let index = slugs.firstIndex(of: slug) {
            slugs.remove(at: index)
        } else {
            slugs.append(slug)
        }
    }

    func firstUnreadIndex(in lessons: [Lesson]) -> Int? {
        lessons.firstIndex { !contains($0.slug) }
    }
}

struct ReminderEntry: Codable, Equatable, Identifiable, Sendable {
    let id: String
    let channel: Channel
    let title: String
    let start: Date
    let end: Date

    var notifyDate: Date {
        let lead = start.addingTimeInterval(-60)
        return lead
    }

    static func notificationIdentifier(for programmeID: String) -> String {
        "officenoun.reminder." + programmeID
    }
}

struct SavedReminders: Equatable, Sendable {
    private(set) var entries: [ReminderEntry]

    init(encoded: String, now: Date) {
        guard !encoded.isEmpty,
              let data = encoded.data(using: .utf8),
              let decoded = try? JSONDecoder().decode([ReminderEntry].self, from: data) else {
            entries = []
            return
        }
        var seen = Set<String>()
        entries = decoded
            .filter { $0.start > now && seen.insert($0.id).inserted }
            .sorted { $0.start < $1.start }
    }

    var encoded: String {
        guard let data = try? JSONEncoder().encode(entries),
              let string = String(data: data, encoding: .utf8) else { return "" }
        return string
    }

    var ids: Set<String> { Set(entries.map(\.id)) }
    var count: Int { entries.count }

    func contains(_ id: String) -> Bool { entries.contains { $0.id == id } }

    mutating func add(_ programme: Programme) {
        guard !contains(programme.id) else { return }
        entries.append(ReminderEntry(
            id: programme.id,
            channel: programme.channel,
            title: programme.title,
            start: programme.start,
            end: programme.end
        ))
        entries.sort { $0.start < $1.start }
    }

    mutating func remove(_ id: String) {
        entries.removeAll { $0.id == id }
    }

    /// Reminders whose programme isn't at its old time any more, each with where it went, if that is within two hours.
    func moved(in guide: Guide, at now: Date) -> [(old: ReminderEntry, new: Programme?)] {
        entries.compactMap { entry in
            guard entry.notifyDate > now, let shows = guide.channels[entry.channel]?.shows,
                  let last = shows.last, entry.start < last.end,
                  !shows.contains(where: { $0.id == entry.id && $0.title == entry.title }) else { return nil }
            func distance(_ show: Programme) -> TimeInterval { abs(show.start.timeIntervalSince(entry.start)) }
            let near = shows.filter { $0.title == entry.title && $0.start > now && distance($0) <= 7200 }
            return (entry, near.min { distance($0) < distance($1) })
        }
    }

    mutating func pruneExpired(at now: Date) {
        entries.removeAll { $0.start <= now }
    }
}

enum SleepOption: Equatable, Identifiable, Sendable {
    case off
    case minutes(Int)
    case endOfProgramme(Date)

    var id: String {
        switch self {
        case .off: "off"
        case .minutes(let m): "min-\(m)"
        case .endOfProgramme(let d): "end-\(Int(d.timeIntervalSince1970))"
        }
    }

    var label: String {
        switch self {
        case .off: "Off"
        case .minutes(let m): "\(m) min"
        case .endOfProgramme: "End of programme"
        }
    }
}

enum StationPreferenceKey {
    static let savedNouns = "office.savedNouns"
    static let completedLessons = "office.completedLessons"
    static let savedReminders = "office.savedReminders"
    static let autoIdentifyWalls = "office.autoIdentifyWalls"
    static let autoReconnect = "office.autoReconnect"
    static let showPacificTime = "office.showPacificTime"
    static let dynamicSky = "office.dynamicSky"
    static let rememberLastChannel = "office.rememberLastChannel"
    static let lastChannel = "office.lastChannel"
    static let floatOnTop = "office.floatOnTop"
}
