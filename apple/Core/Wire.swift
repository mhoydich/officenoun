import Foundation

/// The office paper. Only the words and addresses fit to put on screen leave the reader.
/// A story with money anywhere in it isn't one for this paper. Take the money out and what's left says something nobody meant.
struct Wire: Equatable, Sendable {
    struct Attachment: Equatable, Sendable {
        let url: URL
        let mimeType: String?
    }
    struct Item: Identifiable, Equatable, Sendable {
        let id, title, text: String
        let url, externalURL, image: URL?
        let published: Date?
        let attachments: [Attachment]

        /// What it says under its headline. The headline's often the first thing it says as well.
        var rest: String { text.components(separatedBy: "\n\n").filter { $0 != title }.joined(separator: "\n\n") }
        /// As far as the first full stop, for the bit you can see when it's folded.
        var opening: String? {
            let first = rest.components(separatedBy: "\n\n").first ?? ""
            let end = first.range(of: #"[.?!]+["’”)]*(?=\s+\D|\s*$)"#, options: .regularExpression)?.upperBound ?? first.endIndex
            return first.isEmpty ? nil : String(first[..<end])
        }
    }
    let items: [Item]
    let read: Date

    private struct Feed: Decodable {
        struct File: Decodable { let url, mime_type: String? }
        struct Story: Decodable {
            let id, url, external_url, title, content_text, image, date_published: String?
            let attachments: [File]?
        }
        let items: [Story]
    }

    /// Err on the quiet side, even when somebody's just holding a door.
    static func suitable(_ text: String) -> Bool {
        let folded = text.replacingOccurrences(of: "_", with: "-")
            .folding(options: [.diacriticInsensitive, .widthInsensitive, .caseInsensitive], locale: Locale(identifier: "en_US_POSIX"))
            .replacingOccurrences(of: #"\p{Cf}"#, with: "", options: .regularExpression)
        let terms = #"[\p{Sc}%]|\b(?:\w*token\w*|\w*coins?\w*|pric\w*|fees?|hodl\w*|hold\w*|held|buy\w*|bought|earn\w*|los[est]\w*|losing|money|cash|cents?|dollars?|usd\w*|sol(?:ana)?|tezos|tez|eth(?:ereum)?|btc|xtz|wallet\w*|nfts?|crypto\w*|mint\w*|blockchain\w*|trade\w*|trading|sales?|sell\w*|sold|purchas\w*|invest\w*|profit\w*|paid|pay\w*|costs?|spent|spend\w*|worth|market\w*|chart\w*|guaranteed to go up|holiday special)\b"#
        return folded.range(of: terms, options: .regularExpression) == nil
    }

    static func clean(_ raw: String?, most: Int = 160) -> String? {
        guard let raw else { return nil }
        let full = GalleryReader.plain(raw, most: Int.max)
        guard !full.isEmpty, suitable(full) else { return nil }
        return GalleryReader.plain(full, most: most)
    }

    /// They type it on a keyboard over there, and everything in here's been set.
    private static func typeset(_ text: String) -> String {
        text.replacingOccurrences(of: #"(?<=[\p{L}\p{N}])'"#, with: "’", options: .regularExpression)
    }

    private static func link(_ raw: String?) -> URL? {
        guard let raw, let url = GalleryReader.web(raw), url.password() == nil,
              let host = url.host()?.lowercased(), ["officenoun.xyz", "elsegundo.xyz", "pointcast.xyz"].contains(host),
              url.port == nil || url.port == 443, let decoded = raw.removingPercentEncoding,
              !decoded.contains("%"), suitable(decoded) else { return nil }
        return url
    }

    static func parse(_ data: Data, read: Date) throws -> Wire {
        let feed = try JSONDecoder().decode(Feed.self, from: data)
        var seen = Set<String>()
        let items = feed.items.compactMap { story -> Item? in
            guard let key = story.id, !key.isEmpty, let title = clean(story.title),
                  let content = story.content_text else { return nil }
            let paragraphs = content.replacingOccurrences(of: "\r\n", with: "\n")
                .replacingOccurrences(of: #"\R[ \t]*\R+"#, with: "\n\n", options: .regularExpression)
                .components(separatedBy: "\n\n").filter { !GalleryReader.plain($0, most: 1).isEmpty }
            let words = paragraphs.compactMap { clean($0, most: 2000) }
            guard !words.isEmpty, words.count == paragraphs.count, seen.insert(key).inserted else { return nil }
            let files = (story.attachments ?? []).compactMap { file -> Attachment? in
                guard let url = link(file.url) else { return nil }
                return Attachment(url: url, mimeType: clean(file.mime_type))
            }
            // Feed IDs can themselves be links to places we don't open.
            let id = key.utf8.map { String(format: "%02x", $0) }.joined()
            return Item(id: id, title: typeset(title), text: typeset(words.joined(separator: "\n\n")),
                        url: link(story.url), externalURL: link(story.external_url), image: link(story.image),
                        published: story.date_published.flatMap(OfficeFeed<Wire>.date), attachments: files)
        }
        return Wire(items: items, read: read)
    }
}

/// Each list keeps its own last good answer. Read it through today's rules even when offline.
struct OfficeFeed<Value: Sendable>: Sendable {
    let url: URL
    let file: URL?
    let session: URLSession
    let parse: @Sendable (Data, Date) throws -> Value
    private var limit: Int { 2_000_000 }

    init(_ address: String, name: String, folder: URL?, session: URLSession?, parse: @escaping @Sendable (Data, Date) throws -> Value) {
        url = URL(string: address)!
        if let folder { try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true) }
        file = folder?.appendingPathComponent(name)
        self.session = session ?? URLSession(configuration: .ephemeral)
        self.parse = parse
    }

    static func date(_ text: String) -> Date? {
        (try? Date(text, strategy: .iso8601)) ?? (try? Date(text, strategy: .iso8601.time(includingFractionalSeconds: true)))
    }

    private struct Copy: Codable {
        let data: Data
        let read: Date
    }

    func kept() -> Value? {
        guard let file, let handle = try? FileHandle(forReadingFrom: file) else { return nil }
        defer { try? handle.close() }
        guard let bytes = try? handle.read(upToCount: limit * 2),
              let copy = try? JSONDecoder().decode(Copy.self, from: bytes), copy.data.count <= limit else { return nil }
        return try? parse(copy.data, copy.read)
    }

    func refresh(at now: Date) async throws -> Value {
        do {
            let request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
            let (bytes, response) = try await session.bytes(for: request)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            guard status == 200 else { throw GalleryStore.Trouble.refused(status) }
            guard response.expectedContentLength <= limit else { throw GalleryStore.Trouble.tooBig }
            var data = Data()
            for try await byte in bytes {
                guard data.count < limit else { throw GalleryStore.Trouble.tooBig }
                data.append(byte)
            }
            let value = try parse(data, now)
            if let file { try? JSONEncoder().encode(Copy(data: data, read: now)).write(to: file, options: .atomic) }
            return value
        } catch {
            try Task.checkCancellation()
            if let saved = kept() { return saved }
            throw error
        }
    }
}

/// Open yesterday's paper immediately, then ask for today's.
actor WireStore {
    private let feed: OfficeFeed<Wire>

    init(folder: URL?, session: URLSession? = nil) {
        feed = OfficeFeed("https://officenoun.xyz/wire/feed.json", name: "wire.json", folder: folder, session: session, parse: Wire.parse)
    }

    static func standard() -> WireStore {
        WireStore(folder: FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first?.appendingPathComponent("Wire"))
    }

    func kept() -> Wire? { feed.kept() }
    func refresh(at now: Date = Date()) async throws -> Wire { try await feed.refresh(at: now) }
}
