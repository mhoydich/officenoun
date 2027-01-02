import Foundation
#if canImport(FoundationXML)
import FoundationXML
#endif

/// Reads only the small XMLTV dialect emitted by functions/guide.xml.js.
/// URLs and icons in the document never become playback sources.
final class GuideReader: NSObject, XMLParserDelegate {
    private struct Entry {
        let channel: Channel
        let start: Date
        let end: Date
        var title = ""
        var information = ""
    }

    static let maxBytes = 2_000_000
    private var entry: Entry?
    private var field: String?
    private var rows: [Channel: [Programme]] = [:]
    private var depth = 0
    private var validRoot = false
    private let stamp: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.calendar = Calendar(identifier: .gregorian)
        f.timeZone = TimeZone(secondsFromGMT: 0)
        f.dateFormat = "yyyyMMddHHmmss Z"
        f.isLenient = false
        return f
    }()

    static func parse(_ data: Data, at now: Date) throws -> Guide {
        guard data.count <= maxBytes, let text = String(data: data, encoding: .utf8),
              !text.contains("<!DOCTYPE"), !text.contains("<!ENTITY"), !text.contains("\0")
        else { throw StationError.badGuide }
        let reader = GuideReader()
        let parser = XMLParser(data: data)
        parser.delegate = reader
        parser.shouldResolveExternalEntities = false
        parser.externalEntityResolvingPolicy = .never
        guard parser.parse(), reader.validRoot, reader.depth == 0, parser.parserError == nil
        else { throw StationError.badGuide }
        var result = Guide()
        for channel in Channel.allCases {
            let sorted = (reader.rows[channel] ?? []).sorted { $0.start < $1.start }
            var shows = [Programme]()
            for show in sorted {
                guard show.end > now, show.start < now.addingTimeInterval(24 * 3600),
                      show.start >= (shows.last?.end ?? .distantPast) else { continue }
                shows.append(show)
            }
            if !shows.isEmpty { result.channels[channel] = ChannelSchedule(updated: now, shows: shows) }
        }
        guard !result.channels.isEmpty else { throw StationError.badGuide }
        return result
    }

    func parser(_ parser: XMLParser, didStartElement name: String, namespaceURI: String?,
                qualifiedName: String?, attributes: [String: String]) {
        depth += 1
        if depth == 1 { validRoot = name == "tv" }
        if depth == 3, name == "title" || name == "desc" { field = name }
        guard depth == 2, name == "programme",
              let channel = Channel.allCases.first(where: { $0.stationID == attributes["channel"] }),
              let from = attributes["start"], let to = attributes["stop"],
              from.utf8.count == 20, to.utf8.count == 20,
              let start = stamp.date(from: from), let end = stamp.date(from: to),
              end > start else { return }
        entry = Entry(channel: channel, start: start, end: end)
    }

    func parser(_ parser: XMLParser, foundCharacters text: String) {
        guard depth == 3, entry != nil else { return }
        if field == "title" { entry?.title.append(text) }
        if field == "desc" { entry?.information.append(text) }
    }

    func parser(_ parser: XMLParser, foundCDATA CDATABlock: Data) {
        self.parser(parser, foundCharacters: String(decoding: CDATABlock, as: UTF8.self))
    }

    func parser(_ parser: XMLParser, didEndElement name: String, namespaceURI: String?,
                qualifiedName: String?) {
        defer { depth -= 1 }
        if depth == 3 { field = nil }
        guard depth == 2, name == "programme", let row = entry else { return }
        entry = nil
        let title = row.title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !title.isEmpty, title.count <= 512, row.information.count <= 8192 else { return }
        rows[row.channel, default: []].append(Programme(
            channel: row.channel, start: row.start, end: row.end, title: title,
            information: row.information.trimmingCharacters(in: .whitespacesAndNewlines)
        ))
    }
}
