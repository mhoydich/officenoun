import Foundation

/// One picture on the office walls, who made it, and what the owl says about it.
struct Picture: Codable, Equatable, Identifiable, Sendable {
    /// The wall behind a picture is painted to go with it, the same way it is on television.
    enum Kind: String, Codable, CaseIterable, Sendable {
        case frog, cat, skeleton, dozen, animal, place, thing, present

        /// The same eight colours as the film.
        var wall: UInt32 {
            switch self {
            case .frog: 0x264e40
            case .cat: 0x42305c
            case .skeleton: 0x682c48
            case .dozen: 0x784424
            case .animal: 0x1c4e5c
            case .place: 0x223458
            case .thing: 0x4a3a30
            case .present: 0x7e3030
            }
        }
    }

    let id: String
    let name: String
    let by: String
    let kind: Kind
    let gift: Bool
    let line: String?
    let know: String?
    let words: String?
    let year: Int?
    let site: URL?
    let page: URL?
    /// Our own copies. The small one is always there; the large one is a bigger still, or a short film if the picture moves.
    let small: URL
    let large: URL?
    let width: Int
    let height: Int
    /// The old ones that came with the app know a few more things. When it was made, where the real one lives, and what's in it, for anybody who can't see it.
    var when: String?
    var home: String?
    var alt: String?
    /// And each has a wall painted just for it.
    var paint: UInt32?

    var wall: UInt32 { paint ?? kind.wall }
    /// "Johannes Vermeer, about 1663"
    var made: String { [by, when ?? ""].filter { !$0.isEmpty }.joined(separator: ", ") }
    var moves: Bool { large?.pathExtension.lowercased() == "mp4" }
    /// One of them has so many things falling past that a quarter of it goes light and dark together more than three times a second. That isn't safe for everybody, so it keeps still.
    /// `Tools/Flashes.swift` is how we know, and it's what to run when something new that moves goes up.
    var flashes: Bool { large.map { Self.restless.contains($0.deletingPathExtension().lastPathComponent) } ?? false }
    /// By the film and not by its number on the wall, because the film's what was measured. This is skeleton 10, by John Karel, with the footballs coming down.
    static let restless: Set<String> = ["hzvd9cjc-1014073669330649"]
    var shape: Double { Double(width) / Double(height) }
}

/// The owl's round. Rooms of sixteen pictures, twenty-two seconds each, by the clock, the same for everybody.
struct Round: Codable, Equatable, Sendable {
    static let opening: TimeInterval = 1_797_940_800 // December 22, 2026, 4 am in El Segundo
    static let room: TimeInterval = 360
    static let hello: TimeInterval = 8
    static let each: TimeInterval = 22
    static let perRoom = 16
    /// A room is its door and then its pictures.
    static let stops = perRoom + 1
    /// The television picture needs a minute in hand to play without stopping, so the whole app runs a minute behind the clock.
    static let delay: TimeInterval = 60

    /// From this trip on there are this many rooms, and `shift` lines them up with the clock.
    struct Stretch: Codable, Equatable, Sendable {
        let trip: Int
        let shift: Int
        let rooms: Int
    }
    let stretches: [Stretch]

    /// A stop along the wall: a door, or one of the sixteen pictures behind it. It only ever counts up, so walking on is always plus one.
    struct Moment: Equatable, Sendable {
        let stop: Int
        /// Seconds since he set off for this one.
        let elapsed: TimeInterval
        var step: Step { Round.isDoor(stop) ? .door : (Step.times.last { $0.0 <= elapsed }?.1 ?? .walking) }
        /// How long until something changes in the room.
        var untilNext: TimeInterval { (Round.isDoor(stop) ? Round.hello : Step.times.first { $0.0 > elapsed }?.0 ?? Round.each) - elapsed }
    }

    enum Step: Int, Comparable, Sendable {
        case door, walking, dark, lamp, label, line, know, packing, leaving
        static func < (a: Step, b: Step) -> Bool { a.rawValue < b.rawValue }

        /// When each one starts, counted from when he sets off for the picture. These are the film's own timings.
        static let times: [(TimeInterval, Step)] = [
            (0, .walking), (1.2, .dark), (1.5, .lamp), (1.9, .label), (2.95, .line), (11.2, .know), (20.95, .packing), (21.35, .leaving)
        ]
        var lamp: Bool { self >= .lamp && self < .leaving }
        var label: Bool { self >= .label && self < .packing }
    }

    static func moment(at instant: Date) -> Moment {
        let seconds = instant.timeIntervalSince1970 - opening
        let trip = Int((seconds / room).rounded(.down)), into = seconds - Double(trip) * room
        guard into >= hello else { return Moment(stop: trip * stops, elapsed: into) }
        let place = min(perRoom - 1, Int(((into - hello) / each).rounded(.down)))
        return Moment(stop: trip * stops + 1 + place, elapsed: into - hello - Double(place) * each)
    }

    static func start(of stop: Int) -> Date {
        let (trip, place) = split(stop)
        return Date(timeIntervalSince1970: opening + Double(trip) * room + (place < 0 ? 0 : hello + Double(place) * each))
    }

    static func isDoor(_ stop: Int) -> Bool { split(stop).place < 0 }

    /// Which time round this is, and which picture in the room. A door is minus one.
    static func split(_ stop: Int) -> (trip: Int, place: Int) {
        let trip = Int((Double(stop) / Double(stops)).rounded(.down))
        return (trip, stop - trip * stops - 1)
    }

    func room(trip: Int) -> Int {
        guard let now = stretches.last(where: { $0.trip <= trip }) ?? stretches.first else { return 0 }
        return Self.wrap(trip - now.shift, now.rooms)
    }

    func rooms(trip: Int) -> Int {
        (stretches.last { $0.trip <= trip } ?? stretches.first)?.rooms ?? 1
    }

    static func wrap(_ value: Int, _ count: Int) -> Int {
        ((value % count) + count) % count
    }
}

/// Everything on the walls, room by room.
struct Gallery: Codable, Equatable, Sendable {
    let rooms: [[Picture]]
    let round: Round
    let read: Date
    /// What the rooms are called and what he says at each door, if somebody's named them.
    var titles: [Title]?
    struct Title: Codable, Equatable, Sendable { let name, door: String }

    var count: Int { rooms.reduce(0) { $0 + $1.count } }

    func picture(at stop: Int) -> Picture? {
        let (trip, place) = Round.split(stop)
        let room = round.room(trip: trip)
        guard rooms.indices.contains(room), rooms[room].indices.contains(place) else { return nil }
        return rooms[room][place]
    }

    /// Which of its kind a picture is, counted all the way along the walls. There can be more than one tune for a kind, and this is how they take turns.
    /// It's the same for everybody, and every time he's been right round it moves on by one.
    func turn(at stop: Int) -> Int {
        guard let kind = picture(at: stop)?.kind else { return 0 }
        let (trip, place) = Round.split(stop), room = round.room(trip: trip), laps = (trip - room) / max(1, round.rooms(trip: trip))
        return rooms.prefix(room).joined().filter { $0.kind == kind }.count + rooms[room].prefix(place).filter { $0.kind == kind }.count + laps
    }

    /// The rooms you can walk to from here. A new one is on the list for a day before the owl first goes in.
    func open(from stop: Int) -> ArraySlice<[Picture]> { rooms.prefix(round.rooms(trip: Round.split(stop).trip)) }

    /// Which room a place is in, counted the way a person would.
    func room(at stop: Int) -> (number: Int, of: Int) {
        let trip = Round.split(stop).trip
        return (round.room(trip: trip) + 1, round.rooms(trip: trip))
    }

    /// The closest stop to `here` where a picture hangs, whichever way round is shorter.
    func nearest(room: Int, place: Int, to here: Int) -> Int {
        let trip = Round.split(here).trip
        let count = round.rooms(trip: trip)
        let ahead = Round.wrap(room - round.room(trip: trip), count)
        return [trip + ahead, trip + ahead - count].map { $0 * Round.stops + 1 + place }.min { abs($0 - here) < abs($1 - here) } ?? here
    }

    /// Every file these pictures need. Anything else we've kept can go, because an artist may have asked for it back.
    var files: Set<String> {
        Set(rooms.joined().flatMap { [$0.small, $0.large].compactMap { $0.map(Self.keep) } })
    }

    /// The name a picture is kept under. The small and the large one are often called the same thing.
    static func keep(_ url: URL) -> String {
        url.deletingLastPathComponent().lastPathComponent + "-" + url.lastPathComponent
    }
}

/// Reads the four lists the office publishes and hangs one gallery from them.
enum GalleryReader {
    static let show = URL(string: "https://walls-tv.officenoun.pages.dev/pieces.json")!
    static let guide = URL(string: "https://walls-tv.officenoun.pages.dev/guide.json")!
    static let sizes = URL(string: "https://officenoun.xyz/wall/pieces.json")!
    static let notes = URL(string: "https://officenoun.xyz/live/walls/art.json")!
    static let art = URL(string: "https://officenoun.xyz/wall/art/")!
    static let big = URL(string: "https://officenoun.xyz/live/walls/")!
    /// The office paper. With nothing else to ask for, it's how we find out what time it is.
    static let clock = URL(string: "https://officenoun.xyz/wire/feed.json")!
    static let limit = 2_000_000

    private struct Show: Decodable {
        struct Item: Decodable {
            let slug, c, t, name, by: String
            let kind, how, line, know, site, page: String?
            let part: Int?
        }
        let pieces: [Item]
    }
    private struct Guide: Decodable {
        struct Entry: Decodable {
            let at: String
            let part, of: Int
        }
        let guide: [Entry]
    }
    private struct Sizes: Decodable {
        struct Item: Decodable {
            let c, t, pic: String
            let w, h: Int
        }
        let pieces: [Item]
    }
    private struct Notes: Decodable {
        struct Item: Decodable {
            let c, t, src, words: String?
            let year: Int?
        }
        let pieces: [Item]
    }

    static func hang(show: Data, guide: Data, sizes: Data, notes: Data?, read: Date) throws -> Gallery {
        let decoder = JSONDecoder()
        let items = try decoder.decode(Show.self, from: show).pieces
        let sized = Dictionary(try decoder.decode(Sizes.self, from: sizes).pieces.map { ($0.c + "/" + $0.t, $0) }, uniquingKeysWith: { a, _ in a })
        // The notes are extra. Without them there's a smaller picture and fewer words, and the walls still open.
        let noted = Dictionary((notes.flatMap { try? decoder.decode(Notes.self, from: $0) }?.pieces ?? []).compactMap { note in
            note.c.flatMap { c in note.t.map { (c + "/" + $0, note) } }
        }, uniquingKeysWith: { a, _ in a })

        let round = try round(from: decoder.decode(Guide.self, from: guide).guide)
        var rooms: [[Picture]] = []
        for number in 1...(round.stretches.map(\.rooms).max() ?? 1) {
            let room = items.filter { $0.part == number }.compactMap { picture($0, sized[$0.c + "/" + $0.t], noted[$0.c + "/" + $0.t]) }
            // Everything after a missing picture would hang under the wrong name. Better to keep the last good list.
            guard room.count == Round.perRoom else { throw StationError.badCollection }
            rooms.append(room)
        }
        guard Set(rooms.joined().map(\.id)).count == rooms.count * Round.perRoom else { throw StationError.badCollection }
        return Gallery(rooms: rooms, round: round, read: read)
    }

    // MARK: The rooms that came with the app

    private struct Crate: Decodable {
        struct Room: Decodable {
            let name, door: String
            let pictures: [Item]
        }
        struct Item: Decodable {
            let id, name, by, when, wall, line, know, alt, home: String
            let kind: Picture.Kind
            let record: URL
            let width, height: Int
        }
        let rooms: [Room]
    }

    /// Old pictures that belong to everybody. They go round and round from the first night on, so whoever's got them is in front of the same one.
    static func unpack(_ folder: URL, read: Date) throws -> Gallery {
        let crate = try JSONDecoder().decode(Crate.self, from: Data(contentsOf: folder.appendingPathComponent("walls.json")))
        let rooms = crate.rooms.map { room in
            room.pictures.map { item in
                Picture(id: item.id, name: item.name, by: item.by, kind: item.kind, gift: false, line: item.line, know: item.know, words: nil, year: nil, site: item.record, page: item.record,
                        small: folder.appendingPathComponent(item.id + "-small.heic"), large: folder.appendingPathComponent(item.id + ".heic"), width: item.width, height: item.height,
                        when: item.when, home: item.home, alt: item.alt, paint: UInt32(item.wall, radix: 16))
            }
        }
        guard !rooms.isEmpty, rooms.allSatisfy({ $0.count == Round.perRoom }) else { throw StationError.badCollection }
        return Gallery(rooms: rooms, round: Round(stretches: [.init(trip: 0, shift: 0, rooms: rooms.count)]), read: read, titles: crate.rooms.map { .init(name: $0.name, door: $0.door) })
    }

    private static func round(from entries: [Guide.Entry]) throws -> Round {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        var stretches: [Round.Stretch] = []
        for entry in entries {
            guard let start = formatter.date(from: entry.at), (1...200).contains(entry.of), (1...entry.of).contains(entry.part) else {
                throw StationError.badCollection
            }
            let trip = Int(((start.timeIntervalSince1970 - Round.opening) / Round.room).rounded())
            let shift = Round.wrap(trip - (entry.part - 1), entry.of)
            if stretches.last?.shift != shift || stretches.last?.rooms != entry.of {
                stretches.append(.init(trip: trip, shift: shift, rooms: entry.of))
            }
        }
        guard !stretches.isEmpty else { throw StationError.badCollection }
        return Round(stretches: stretches)
    }

    private static func picture(_ item: Show.Item, _ size: Sizes.Item?, _ note: Notes.Item?) -> Picture? {
        guard let size, size.w > 0, size.h > 0, let small = file(size.pic, in: art, types: ["webp", "png", "jpg"]) else { return nil }
        let name = plain(item.name, most: 120)
        guard !name.isEmpty, !item.slug.isEmpty else { return nil }
        return Picture(
            id: item.slug, name: name, by: credited(item.by), kind: item.kind.flatMap(Picture.Kind.init) ?? .thing,
            gift: item.how == "gift", line: said(item.line), know: known(item.know), words: words(note?.words),
            year: note?.year.flatMap { (1900...2100).contains($0) ? $0 : nil },
            site: web(item.site).flatMap { shut($0) ? nil : $0 }, page: web(item.page), small: small,
            large: note?.src.flatMap { file($0, in: big, types: ["webp", "png", "jpg", "mp4"]) }, width: size.w, height: size.h)
    }

    /// Our own files only, and only by a plain name.
    private static func file(_ path: String, in folder: URL, types: Set<String>) -> URL? {
        guard path.range(of: #"^(big/)?[a-z0-9][a-z0-9.-]{0,80}$"#, options: .regularExpression) != nil, !path.contains(".."),
              let url = URL(string: path, relativeTo: folder)?.absoluteURL, types.contains(url.pathExtension.lowercased()) else { return nil }
        return url
    }

    /// A few came to us with a shortened wallet address where the name should be, and nobody's called that.
    static func credited(_ name: String) -> String {
        let name = plain(name, most: 80)
        return name.range(of: #"^(tz[1-4]|KT1|0x[0-9a-fA-F]{3})\S{3,}$"#, options: .regularExpression) == nil ? name : "somebody we haven’t met"
    }

    /// An artist's own site, yes. A shop's listing for the picture, no, and not a site that's closed down either.
    static func shut(_ url: URL) -> Bool {
        let host = url.host()?.lowercased() ?? ""
        return ["opensea.io", "objkt.com", "foundation.app", "superrare.com", "rarible.com", "manifold.xyz", "zora.co", "exchange.art", "teia.art", "fxhash.xyz", "versum.xyz", "akaswap.com", "mefr.io"]
            .contains { host == $0 || host.hasSuffix("." + $0) }
    }

    static func web(_ value: String?) -> URL? {
        guard let value, let url = URL(string: value), url.scheme?.lowercased() == "https", url.host()?.contains(".") == true, url.user() == nil else { return nil }
        return url
    }

    /// Names come from all over. Keep every letter and emoji, and drop what can't be seen or would turn the line around.
    static func plain(_ text: String, most: Int) -> String {
        let kept = String(String.UnicodeScalarView(text.unicodeScalars.filter { scalar in
            switch scalar.properties.generalCategory {
            case .control, .surrogate, .privateUse, .unassigned: scalar == "\n" || scalar == "\t"
            case .format: scalar == "\u{200d}" // joins one emoji to another
            default: true
            }
        }))
        let line = kept.split(whereSeparator: \.isWhitespace).joined(separator: " ")
        return line.count <= most ? line : line.prefix(most - 1).trimmingCharacters(in: .whitespaces) + "…"
    }

    private static func said(_ text: String?) -> String? {
        let text = plain(text ?? "", most: 160).replacingOccurrences(of: "'", with: "’")
        return text.isEmpty ? nil : text
    }

    /// Something there is to know about it. Where the money goes when one's sold is for the shop it's sold in, and this isn't that.
    private static func known(_ text: String?) -> String? {
        said(text).flatMap { $0.range(of: #"\b(artist’s cut|royalt(y|ies)|proceeds|resales?|sold for)\b"#, options: [.regularExpression, .caseInsensitive]) == nil ? $0 : nil }
    }

    /// The artist's own words, or none at all. We leave out the ones that are about selling, and never change the rest.
    private static func words(_ text: String?) -> String? {
        let text = plain(text ?? "", most: 400)
        guard !text.isEmpty, text.range(of: #"\b(nfts?|objkt|crypto|mint(ed|ing)?|collect(ors?|ing)?|editions?|for sale)\b|https?:"#, options: [.regularExpression, .caseInsensitive]) == nil else { return nil }
        return text
    }
}

/// Keeps the list and the pictures on the phone, so the walls open right away and still open with no signal.
actor GalleryStore {
    enum Trouble: Error { case refused(Int), tooBig }

    private let folder: URL?
    /// Where the rooms that came with the app are, if those are the ones that are up.
    private let crate: URL?
    private let session: URLSession
    private var loading: [String: Task<URL, Error>] = [:]
    /// How far this phone's clock is ahead of the office's, going by the last answer we had.
    private(set) var ahead: TimeInterval?

    init(folder: URL?, crate: URL? = nil, session: URLSession? = nil) {
        (self.folder, self.crate) = (folder, crate)
        if let session { self.session = session } else {
            let setup = URLSessionConfiguration.default
            setup.urlCache = nil // these are kept by name instead
            setup.timeoutIntervalForRequest = 20
            setup.httpMaximumConnectionsPerHost = 4
            self.session = URLSession(configuration: setup)
        }
        guard let folder else { return }
        // An earlier copy of the app may have left some artists' pictures here, and this one hasn't asked them.
        if crate != nil { try? FileManager.default.removeItem(at: folder) } else { try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true) }
    }

    /// `ours` is the office's own collection, off our website. Otherwise it's the rooms that came with the app.
    static func standard(ours: Bool) -> GalleryStore {
        GalleryStore(folder: FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first?.appendingPathComponent("Walls", isDirectory: true),
                     crate: ours ? nil : (Bundle.main.resourceURL ?? Bundle.main.bundleURL).appendingPathComponent("Walls", isDirectory: true))
    }

    private var list: URL? { folder?.appendingPathComponent("gallery.json") }

    func kept() -> Gallery? {
        if let crate { return try? GalleryReader.unpack(crate, read: .distantPast) }
        guard let list, let data = try? Data(contentsOf: list) else { return nil }
        return try? JSONDecoder().decode(Gallery.self, from: data)
    }

    func refresh(at now: Date = Date()) async throws -> Gallery {
        if let crate {
            _ = try? await data(GalleryReader.clock, only: "HEAD") // and if nobody answers, the phone's probably right
            return try GalleryReader.unpack(crate, read: now)
        }
        async let show = data(GalleryReader.show)
        async let guide = data(GalleryReader.guide)
        async let sizes = data(GalleryReader.sizes)
        async let notes = try? data(GalleryReader.notes)
        let gallery = try await GalleryReader.hang(show: show, guide: guide, sizes: sizes, notes: notes, read: now)
        if let list { try? JSONEncoder().encode(gallery).write(to: list, options: .atomic) }
        takeDown(keeping: gallery)
        return gallery
    }

    private func data(_ url: URL, only method: String = "GET") async throws -> Data {
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData)
        request.httpMethod = method
        let (data, answer) = try await session.data(for: request)
        let status = (answer as? HTTPURLResponse)?.statusCode ?? 0
        guard status == 200 else { throw Trouble.refused(status) }
        guard data.count <= GalleryReader.limit else { throw Trouble.tooBig }
        if let told = (answer as? HTTPURLResponse)?.value(forHTTPHeaderField: "Date").flatMap(Self.time) { ahead = Date().timeIntervalSince(told) }
        return data
    }

    /// "Tue, 29 Dec 2026 09:33:55 GMT", the way every web server writes it.
    static func time(_ text: String) -> Date? {
        let clock = DateFormatter()
        clock.locale = Locale(identifier: "en_US_POSIX")
        clock.timeZone = TimeZone(identifier: "GMT")
        clock.dateFormat = "EEE, dd MMM yyyy HH:mm:ss 'GMT'"
        return clock.date(from: text)
    }

    private func takeDown(keeping gallery: Gallery) {
        guard let folder, let names = try? FileManager.default.contentsOfDirectory(atPath: folder.path) else { return }
        let wanted = gallery.files.union(["gallery.json"])
        for name in names where !wanted.contains(name) && loading[name] == nil {
            try? FileManager.default.removeItem(at: folder.appendingPathComponent(name))
        }
    }

    /// Where a picture is on this phone, fetching it once if it isn't here yet. Large ones wait when Low Data Mode is on.
    func file(for url: URL, large: Bool) async throws -> URL {
        if url.isFileURL { return url }
        let name = Gallery.keep(url)
        let place = (folder ?? FileManager.default.temporaryDirectory).appendingPathComponent(name)
        if FileManager.default.fileExists(atPath: place.path) { return place }
        if let already = loading[name] { return try await already.value }
        let session = session
        let task = Task<URL, Error> {
            var request = URLRequest(url: url)
            request.allowsConstrainedNetworkAccess = !large
            let (temporary, answer) = try await session.download(for: request)
            defer { try? FileManager.default.removeItem(at: temporary) }
            let status = (answer as? HTTPURLResponse)?.statusCode ?? 0
            guard status == 200 else { throw Trouble.refused(status) }
            _ = try? FileManager.default.removeItem(at: place)
            try FileManager.default.moveItem(at: temporary, to: place)
            return place
        }
        loading[name] = task
        defer { loading[name] = nil }
        return try await task.value
    }
}
