import Foundation

/// Either channel can answer on its own. Each says when we last heard from it.
struct Bulletin: Equatable, Sendable {
    struct Entry: Identifiable, Equatable, Sendable {
        let at: Date
        let title: String
        var id: String { "office.\(Int(at.timeIntervalSince1970))" }
    }
    struct Chapter: Equatable, Sendable {
        let at: TimeInterval
        let name: String
        let line: String?
    }
    struct Moment: Equatable, Sendable {
        let now: Chapter
        let next: Chapter?
        let nextIn: TimeInterval
    }
    struct Office: Equatable, Sendable {
        let title: String?
        let guide: [Entry]
        let chapters: [Chapter]
        let duration: TimeInterval?
        let read: Date
        fileprivate let start: Date
        fileprivate let snapshot: Moment?

        /// The guide alternates films. When we only know the other film's title, leave its chapters blank.
        func moment(at date: Date) -> Moment? {
            guard let duration, duration > 0, !chapters.isEmpty else {
                guard let snapshot, date >= read, date.timeIntervalSince(read) < snapshot.nextIn else { return nil }
                return Moment(now: snapshot.now, next: snapshot.next, nextIn: snapshot.nextIn - date.timeIntervalSince(read))
            }
            let entry = guide.last { $0.at <= date }
            if let entry, let title, title != entry.title { return nil }
            let elapsed = date.timeIntervalSince(entry?.at ?? start)
            let offset = elapsed - floor(elapsed / duration) * duration
            guard let index = chapters.lastIndex(where: { $0.at <= offset }) else { return nil }
            let more = index + 1 < chapters.count
            let boundary = date.addingTimeInterval(duration - offset)
            let following = guide.first { $0.at >= boundary }
            let next = more ? chapters[index + 1] : (following?.at == boundary && following?.title != title ? nil : chapters.first)
            return Moment(now: chapters[index], next: next, nextIn: (more ? chapters[index + 1].at : duration) - offset)
        }
    }
    struct Work: Equatable, Sendable {
        let slug, name, by, line, know: String?
    }
    struct Walls: Equatable, Sendable {
        let part, of: Int?
        let now, next: Work?
        let read: Date
    }
    let office: Office?
    let walls: Walls?

    private struct Film: Decodable {
        struct Listing: Decodable { let at, title: String? }
        struct Scene: Decodable {
            let at: Double?
            let name, line: String?
            var chapter: Chapter? {
                guard let at, at >= 0 else { return nil }
                return Chapter(at: at, name: Wire.clean(name) ?? "on office tv", line: Wire.clean(line))
            }
        }
        let title: String?
        let at, T, nextIn: Double?
        let chapters: [Scene]?
        let now, next: Scene?
        let guide: [Listing]?
    }

    static func parseOffice(_ data: Data, read: Date) throws -> Office {
        let film = try JSONDecoder().decode(Film.self, from: data)
        let guide = (film.guide ?? []).compactMap { row -> Entry? in
            guard let at = row.at.flatMap(OfficeFeed<Office>.date) else { return nil }
            return Entry(at: at, title: Wire.clean(row.title) ?? "on office tv")
        }.sorted { $0.at < $1.at }
        let chapters = (film.chapters ?? []).compactMap(\.chapter).filter { $0.at < (film.T ?? 0) }.sorted { $0.at < $1.at }
        let title = Wire.clean(film.title)
        guard title != nil || !guide.isEmpty || !chapters.isEmpty || film.now != nil else { throw StationError.badCollection }
        let start = film.at.map { read.addingTimeInterval(-$0) } ?? Date(timeIntervalSince1970: 0)
        let snapshot = film.now?.chapter.flatMap { now in
            film.nextIn.map { Moment(now: now, next: film.next?.chapter, nextIn: $0) }
        }
        return Office(title: title, guide: guide, chapters: chapters, duration: film.T, read: read, start: start, snapshot: snapshot)
    }

    private struct Room: Decodable {
        struct Art: Decodable {
            let slug, name, by, line, know: String?
            var work: Work? {
                guard name != nil || slug != nil else { return nil }
                return Work(slug: Wire.clean(slug), name: Wire.clean(name), by: Wire.clean(by).map(GalleryReader.credited),
                            line: Wire.clean(line), know: Wire.clean(know))
            }
        }
        let part, of: Int?
        let now, next: Art?
    }

    static func parseWalls(_ data: Data, read: Date) throws -> Walls {
        let room = try JSONDecoder().decode(Room.self, from: data)
        guard room.now?.work != nil || room.next?.work != nil else { throw StationError.badCollection }
        return Walls(part: room.part, of: room.of, now: room.now?.work, next: room.next?.work, read: read)
    }
}

/// A quiet channel never stops the other one coming in.
actor BulletinStore {
    private let office: OfficeFeed<Bulletin.Office>
    private let walls: OfficeFeed<Bulletin.Walls>

    init(folder: URL?, session: URLSession? = nil) {
        office = OfficeFeed("https://live.officenoun.pages.dev/live/now", name: "office.json", folder: folder, session: session, parse: Bulletin.parseOffice)
        walls = OfficeFeed("https://walls-tv.officenoun.pages.dev/now", name: "walls.json", folder: folder, session: session, parse: Bulletin.parseWalls)
    }

    static func standard() -> BulletinStore {
        BulletinStore(folder: FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first?.appendingPathComponent("Bulletin"))
    }

    func kept() -> Bulletin { Bulletin(office: office.kept(), walls: walls.kept()) }

    /// Nobody's rung about a channel you haven't got.
    func refresh(at now: Date = Date(), channels: [Channel] = Channel.allCases) async -> Bulletin {
        async let one = channels.contains(.office) ? try? office.refresh(at: now) : nil
        async let two = channels.contains(.walls) ? try? walls.refresh(at: now) : nil
        return await Bulletin(office: one, walls: two)
    }
}
