import Foundation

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
}

struct Noun: Equatable, Sendable {
    let day: Int
    let traits: String
    let department: String
    let pixels: [UInt8]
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

    private static let departments = [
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

    func noun(on day: Int) -> Noun {
        let day = max(1, day)
        let index = (day - 1) % heads.count
        let department = Self.departments[index]
        if day <= canon.count {
            return Noun(day: day, traits: canon[index].label, department: department,
                        pixels: Array(canon[index].pixels))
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
        let traits = [head, frames, accessory].map {
            $0.label.prefix(1).uppercased() + $0.label.dropFirst() + "."
        }.joined(separator: " ")
        return Noun(day: day, traits: traits, department: department, pixels: pixels)
    }
}

struct Lesson: Decodable, Identifiable, Sendable {
    let slug, card, title, when, short, challenge: String
    var id: String { slug }

    enum CodingKeys: String, CodingKey {
        case slug, card, title, when, short
        case challenge = "try"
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
struct LessonClock: Equatable {
    enum Phase { case picture, story, challenge }
    let index: Int
    let phase: Phase
    let remaining: Int

    init(date: Date, count: Int) {
        let length = max(1, count) * 32
        let second = (Int(floor(date.timeIntervalSince1970)) % length + length) % length
        index = second / 32
        let offset = second % 32
        phase = offset < 9 ? .picture : (offset < 23 ? .story : .challenge)
        remaining = 32 - offset
    }
}

struct SavedDays: Equatable {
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
}
