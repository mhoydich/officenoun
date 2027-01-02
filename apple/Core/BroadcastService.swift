import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

struct Piece: Decodable, Equatable, Sendable {
    let slug, name, by: String
    let line: String?

    var page: URL? {
        guard !slug.isEmpty, slug.utf8.count <= 200, slug.utf8.allSatisfy({
            (97...122).contains($0) || (48...57).contains($0) || $0 == 45
        }) else { return nil }
        return URL(string: "https://officenoun.xyz/piece/" + slug + "/")
    }

    var creditText: String { "\(name) by \(by)" }

    static func creditURL(at playbackDate: Date) -> URL {
        let seconds = Int(floor(playbackDate.timeIntervalSince1970))
        return URL(string: "https://walls-tv.officenoun.pages.dev/now?at=\(seconds)")!
    }
}

/// The channel inserts title cards between works. "next" never describes the selected frame.
struct WallMoment: Decodable, Equatable, Sendable {
    let now: Piece?
    let next: Piece?

    private enum CodingKeys: CodingKey { case now, next }

    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        guard values.contains(.now) else { throw StationError.badResponse }
        now = try values.decodeIfPresent(Piece.self, forKey: .now)
        next = try? values.decode(Piece.self, forKey: .next)
    }
}

struct GuideCacheStats: Equatable, Sendable {
    let byteCount: Int
    let updated: Date?
    let officeCount: Int
    let wallsCount: Int

    var totalCount: Int { officeCount + wallsCount }
}

private final class StationSession: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest,
                    completionHandler: @escaping @Sendable (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

actor BroadcastService {
    private let session: URLSession
    private let cacheURL: URL?

    init(cacheURL: URL? = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)
        .first?.appendingPathComponent("xyz.officenoun.tv").appendingPathComponent("guide-v1.json")) {
        self.cacheURL = cacheURL
        let configuration = URLSessionConfiguration.ephemeral
        configuration.timeoutIntervalForRequest = 12
        configuration.timeoutIntervalForResource = 18
        configuration.httpShouldSetCookies = false
        configuration.urlCache = nil
        session = URLSession(configuration: configuration, delegate: StationSession(), delegateQueue: nil)
    }

    func cached(at date: Date) -> Guide {
        guard let url = cacheURL, let data = try? Data(contentsOf: url),
              var guide = try? JSONDecoder().decode(Guide.self, from: data) else { return Guide() }
        guide.discardExpired(at: date)
        return guide
    }

    func cacheStats(at date: Date) -> GuideCacheStats {
        guard let url = cacheURL, let data = try? Data(contentsOf: url),
              var guide = try? JSONDecoder().decode(Guide.self, from: data) else {
            return GuideCacheStats(byteCount: 0, updated: nil, officeCount: 0, wallsCount: 0)
        }
        guide.discardExpired(at: date)
        return GuideCacheStats(
            byteCount: data.count,
            updated: guide.latestUpdate,
            officeCount: guide.channels[.office]?.shows.count ?? 0,
            wallsCount: guide.channels[.walls]?.shows.count ?? 0
        )
    }

    func clearCache() {
        guard let url = cacheURL else { return }
        try? FileManager.default.removeItem(at: url)
    }

    func store(_ guide: Guide) {
        guard let url = cacheURL, let bytes = try? JSONEncoder().encode(guide) else { return }
        try? FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        try? bytes.write(to: url, options: [.atomic])
    }

    private func get(_ url: URL, limit: Int) async throws -> Data {
        let (data, response) = try await session.data(from: url)
        try Task.checkCancellation()
        guard let http = response as? HTTPURLResponse, http.statusCode == 200,
              http.url == url, !data.isEmpty, data.count <= limit else { throw StationError.badResponse }
        return data
    }

    func guide(at now: Date = Date()) async throws -> Guide {
        let data = try await get(Channel.schedule, limit: GuideReader.maxBytes)
        return try GuideReader.parse(data, at: now)
    }

    func moment(at playbackDate: Date) async throws -> WallMoment {
        let data = try await get(Piece.creditURL(at: playbackDate), limit: 64_000)
        return try JSONDecoder().decode(WallMoment.self, from: data)
    }
}
