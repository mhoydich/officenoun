import Foundation

/// One short film from the office in El Segundo.
struct Film: Codable, Equatable, Identifiable, Sendable {
    struct Chapter: Codable, Equatable, Identifiable, Sendable {
        let t: Int
        let label: String
        var id: Int { t }
    }

    let id: String
    let program: String
    let programLabel: String
    let title: String
    let subtitle: String
    let duration: String
    let seconds: Int
    let width: Int
    let height: Int
    let video: URL
    let poster: URL
    let alt: String
    let chapters: [Chapter]

    var aspect: Double { height > 0 ? Double(width) / Double(height) : 16.0 / 9.0 }
    var isVertical: Bool { height > width }
}

/// One shelf of films on the bill.
struct FilmProgram: Codable, Equatable, Identifiable, Sendable {
    let id: String
    let label: String
}

/// The screening room's bill: what's playing, grouped by programme, and when we last fetched it.
struct FilmBill: Codable, Equatable, Sendable {
    let programs: [FilmProgram]
    let films: [Film]
    let read: Date

    func films(in programID: String?) -> [Film] {
        guard let programID, !programID.isEmpty, programID != "all" else { return films }
        return films.filter { $0.program == programID }
    }

    /// Every poster file on this bill. Anything else we've kept can be cleared out.
    var posterFiles: Set<String> {
        Set(films.map { Self.keep($0.poster) })
    }

    /// The filename a poster is kept under on disk.
    static func keep(_ url: URL) -> String {
        url.deletingLastPathComponent().lastPathComponent + "-" + url.lastPathComponent
    }
}

/// Reads the office's film bill and leaves out anything that doesn't belong in the store.
enum FilmReader {
    static let base = URL(string: "https://officenoun.xyz/films/")!
    static let feed = URL(string: "https://officenoun.xyz/films/films.json")!
    static let limit = 1_000_000
    static let posterLimit = 4_000_000

    private struct RawBill: Decodable {
        struct RawProgram: Decodable {
            let id: String
            let label: String
        }
        struct RawChapter: Decodable {
            let t: Int
            let label: String
        }
        struct RawFilm: Decodable {
            let id: String
            let program: String?
            let programLabel: String?
            let title: String
            let subtitle: String?
            let description: String?
            let duration: String?
            let seconds: Int?
            let width: Int?
            let height: Int?
            let src: String
            let poster: String
            let alt: String?
            let chapters: [RawChapter]?
        }
        let programs: [RawProgram]?
        let films: [RawFilm]
    }

    static func read(_ data: Data, at now: Date = Date()) throws -> FilmBill {
        guard data.count <= limit else { throw FilmStore.Trouble.tooBig }
        let raw = try JSONDecoder().decode(RawBill.self, from: data)
        var seen = Set<String>()
        var films: [Film] = []
        for item in raw.films {
            guard let film = makeFilm(item), seen.insert(film.id).inserted else { continue }
            films.append(film)
        }
        let activePrograms = Set(films.map(\.program))
        let programs: [FilmProgram] = (raw.programs ?? []).compactMap { entry in
            let id = GalleryReader.plain(entry.id, most: 40)
            let label = GalleryReader.plain(entry.label, most: 60)
            guard !id.isEmpty, !label.isEmpty, storeSafe(label) else { return nil }
            if id != "all" && !activePrograms.contains(id) { return nil }
            return FilmProgram(id: id, label: label)
        }
        return FilmBill(programs: programs, films: films, read: now)
    }

    private static func makeFilm(_ item: RawBill.RawFilm) -> Film? {
        let id = GalleryReader.plain(item.id, most: 80)
        guard !id.isEmpty, id.range(of: #"^[a-z0-9][a-z0-9-]{0,79}$"#, options: .regularExpression) != nil else {
            return nil
        }
        let title = GalleryReader.plain(item.title, most: 120)
        let rawSubtitle = item.subtitle ?? item.description ?? ""
        let subtitle = GalleryReader.plain(rawSubtitle, most: 280)
        let program = GalleryReader.plain(item.program ?? "all", most: 40)
        let programLabel = GalleryReader.plain(item.programLabel ?? "", most: 80)
        let alt = GalleryReader.plain(item.alt ?? "", most: 320)
        guard !title.isEmpty else { return nil }

        // Store rule: never show wording about tokens, coins, prices, fees, holding, buying or earning money.
        guard storeSafe(title), storeSafe(subtitle), storeSafe(programLabel), storeSafe(alt) else {
            return nil
        }
        if let extra = item.description, !storeSafe(extra) { return nil }

        guard let video = asset(item.src, types: ["mp4"]),
              let poster = asset(item.poster, types: ["jpg", "jpeg", "png", "webp"]) else {
            return nil
        }
        let seconds = max(0, item.seconds ?? 0)
        let duration = GalleryReader.plain(item.duration ?? formatDuration(seconds), most: 16)
        let width = (item.width ?? 0) > 0 ? item.width! : 1280
        let height = (item.height ?? 0) > 0 ? item.height! : 720
        let chapters: [Film.Chapter] = (item.chapters ?? []).compactMap { chapter in
            let label = GalleryReader.plain(chapter.label, most: 80)
            guard chapter.t >= 0, !label.isEmpty, storeSafe(label) else { return nil }
            return Film.Chapter(t: chapter.t, label: label)
        }
        return Film(
            id: id,
            program: program.isEmpty ? "all" : program,
            programLabel: programLabel,
            title: title,
            subtitle: subtitle,
            duration: duration,
            seconds: seconds,
            width: width,
            height: height,
            video: video,
            poster: poster,
            alt: alt,
            chapters: chapters
        )
    }

    /// Relative files under officenoun.xyz/films/ only, by plain name.
    static func asset(_ path: String, types: Set<String>) -> URL? {
        let trimmed = path.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, !trimmed.contains(".."),
              trimmed.range(of: #"^(clips/|posters/)?[a-z0-9][a-z0-9._-]{0,80}$"#, options: .regularExpression) != nil,
              let url = URL(string: trimmed, relativeTo: base)?.absoluteURL,
              url.host()?.lowercased() == "officenoun.xyz",
              types.contains(url.pathExtension.lowercased()) else {
            return nil
        }
        return url
    }

    /// True when the wording belongs in the museum and not on a market shelf.
    static func storeSafe(_ text: String) -> Bool {
        let pattern = #"\b(tokens?|coins?|memecoins?|crypto|nfts?|solana|wallets?|prices?|pricing|fees?|royalt(y|ies)|hold(s|ing|er|ers)?|hodl|buy(s|ing)?|bought|sell(s|ing)?|sold|for\s+sale|purchas(e|es|ing)|trad(e|es|ing)|earn(s|ing|ings)?|profit(s|ing)?|money|payouts?|yield|staking|invest(ing|ment)?|market\s*cap)\b"#
        return text.range(of: pattern, options: [.regularExpression, .caseInsensitive]) == nil
    }

    private static func formatDuration(_ seconds: Int) -> String {
        guard seconds > 0 else { return "" }
        return "\(seconds / 60):\(String(format: "%02d", seconds % 60))"
    }
}

/// Keeps the film bill and posters on the phone, so the screening room opens right away and still opens offline.
actor FilmStore {
    enum Trouble: Error, Equatable { case refused(Int), tooBig }

    private let folder: URL?
    private let session: URLSession
    private var loading: [String: Task<URL, Error>] = [:]

    init(folder: URL?, session: URLSession? = nil) {
        self.folder = folder
        if let session {
            self.session = session
        } else {
            let setup = URLSessionConfiguration.default
            setup.urlCache = nil
            setup.timeoutIntervalForRequest = 20
            setup.httpMaximumConnectionsPerHost = 4
            self.session = URLSession(configuration: setup)
        }
        if let folder {
            try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        }
    }

    static func standard() -> FilmStore {
        FilmStore(folder: FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first?
            .appendingPathComponent("Films", isDirectory: true))
    }

    private var listFile: URL? { folder?.appendingPathComponent("films.json") }

    func kept() -> FilmBill? {
        guard let listFile, let data = try? Data(contentsOf: listFile) else { return nil }
        return try? JSONDecoder().decode(FilmBill.self, from: data)
    }

    func refresh(at now: Date = Date()) async throws -> FilmBill {
        let (data, answer) = try await session.data(for: URLRequest(url: FilmReader.feed, cachePolicy: .reloadIgnoringLocalCacheData))
        let status = (answer as? HTTPURLResponse)?.statusCode ?? 0
        guard status == 200 else { throw Trouble.refused(status) }
        guard data.count <= FilmReader.limit else { throw Trouble.tooBig }
        let bill = try FilmReader.read(data, at: now)
        if let listFile {
            try? JSONEncoder().encode(bill).write(to: listFile, options: .atomic)
        }
        tidy(keeping: bill)
        return bill
    }

    /// Where a film's poster is on this phone, fetching it once if it isn't cached yet.
    func poster(for film: Film) async throws -> URL {
        let url = film.poster
        let name = FilmBill.keep(url)
        let place = (folder ?? FileManager.default.temporaryDirectory).appendingPathComponent(name)
        if FileManager.default.fileExists(atPath: place.path) { return place }
        if let already = loading[name] { return try await already.value }
        let session = session
        let task = Task<URL, Error> {
            let (data, answer) = try await session.data(for: URLRequest(url: url))
            let status = (answer as? HTTPURLResponse)?.statusCode ?? 0
            guard status == 200 else { throw Trouble.refused(status) }
            guard data.count <= FilmReader.posterLimit else { throw Trouble.tooBig }
            try data.write(to: place, options: .atomic)
            return place
        }
        loading[name] = task
        defer { loading[name] = nil }
        return try await task.value
    }

    private func tidy(keeping bill: FilmBill) {
        guard let folder, let names = try? FileManager.default.contentsOfDirectory(atPath: folder.path) else { return }
        let wanted = bill.posterFiles.union(["films.json"])
        for name in names where !wanted.contains(name) && loading[name] == nil {
            try? FileManager.default.removeItem(at: folder.appendingPathComponent(name))
        }
    }
}
