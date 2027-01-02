import Foundation

/// The gallery's rules, with made-up pictures and a made-up network.
enum GalleryChecks {
    static func run() async throws {
        try clock()
        try hanging()
        try manners()
        try await keeping()
        print("Gallery • the owl's clock, rooms, names, links and pictures kept on the phone")
    }

    // MARK: Two rooms of sixteen

    private static func json(_ value: Any) -> Data { try! JSONSerialization.data(withJSONObject: value) }

    private static func pieces(_ rooms: Int = 2, change: (inout [String: Any], Int) -> Void = { _, _ in }) -> [[String: Any]] {
        (0..<rooms * 16).map { i in
            var piece: [String: Any] = ["slug": "piece-\(i)", "c": "KT1", "t": "\(i)", "name": "Picture \(i)", "by": "Artist \(i % 5)", "kind": i % 2 == 0 ? "cat" : "frog",
                                        "how": i == 3 ? "gift" : "bought", "line": "it's number \(i).", "know": "they made it.", "site": "https://example.com/\(i)",
                                        "page": "https://officenoun.xyz/piece/piece-\(i)/", "link": "https://market.example/\(i)", "part": i / 16 + 1]
            change(&piece, i)
            return piece
        }
    }
    private static func sizes(_ count: Int = 32) -> [[String: Any]] {
        (0..<count).map { ["c": "KT1", "t": "\($0)", "pic": "kt1-\($0).webp", "w": 400, "h": $0 == 2 ? 200 : 400] }
    }
    private static var notes: [[String: Any]] {
        [["c": "KT1", "t": "0", "src": "big/kt1-0.mp4", "year": 2022, "words": "3 2 1 GO !"],
         ["c": "KT1", "t": "1", "src": "big/kt1-1.webp", "year": 2021, "words": "grateful to everyone collecting my art"],
         ["name": "a set with no number"]]
    }
    private static func guide(_ entries: [(Int, Int, Int)]) -> [String: Any] {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return ["guide": entries.map { trip, part, of in
            ["at": formatter.string(from: Date(timeIntervalSince1970: Round.opening + Double(trip) * 360)), "part": part, "of": of] as [String: Any]
        }]
    }
    private static func hang(_ pieces: [[String: Any]] = pieces(), sizes: [[String: Any]] = sizes(), guide: [String: Any] = guide([(100, 1, 2), (101, 2, 2), (102, 1, 2)]), notes: Data? = json(["pieces": notes])) throws -> Gallery {
        try GalleryReader.hang(show: json(["pieces": pieces]), guide: json(guide), sizes: json(["pieces": sizes]), notes: notes, read: Date(timeIntervalSince1970: 0))
    }

    // MARK: Checks

    private static func clock() throws {
        func at(_ seconds: Double) -> Round.Moment { Round.moment(at: Date(timeIntervalSince1970: Round.opening + seconds)) }
        // A door is eight seconds, and then sixteen pictures are twenty-two each.
        for (seconds, stop, elapsed) in [(0.0, 0, 0.0), (7.5, 0, 7.5), (8, 1, 0), (29.5, 1, 21.5), (30, 2, 0), (338, 16, 0), (359.5, 16, 21.5), (360, 17, 0), (368, 18, 0), (-0.5, -1, 21.5), (-360, -17, 0)] {
            let moment = at(seconds)
            try check(moment.stop == stop && abs(moment.elapsed - elapsed) < 0.001, "the owl at \(seconds) seconds")
        }
        try check([-17, 0, 17, 34].allSatisfy(Round.isDoor) && ![-16, -1, 1, 16, 18].contains(where: Round.isDoor), "doors")
        for stop in -40...40 {
            let start = Round.start(of: stop)
            let moment = Round.moment(at: start.addingTimeInterval(0.01))
            try check(moment.stop == stop && abs(moment.elapsed - 0.01) < 0.001, "there and back at \(stop)")
        }
        // Walk through a whole room one change at a time. Nothing repeats, nothing is skipped, and it takes six minutes.
        var now = Round.opening + 720, seen: [Int: [Round.Step]] = [:]
        while now < Round.opening + 1080 - 0.001 {
            let moment = Round.moment(at: Date(timeIntervalSince1970: now + 0.0005))
            seen[moment.stop, default: []].append(moment.step)
            try check(moment.untilNext > 0, "time moves on")
            now += moment.untilNext + 0.0005
        }
        let steps: [Round.Step] = [.walking, .dark, .lamp, .label, .line, .know, .packing, .leaving]
        try check(seen.keys.sorted() == Array(34..<51), "a door and sixteen pictures")
        try check(seen[34] == [.door] && (35..<51).allSatisfy { seen[$0] == steps }, "every step, in order")
        func step(_ elapsed: Double) -> Round.Step { Round.Moment(stop: 1, elapsed: elapsed).step }
        // Names, and the links we'd rather not open.
        try check(GalleryReader.credited("tz1abc…9xyz") == "somebody we haven’t met" && GalleryReader.credited("KT1") == "KT1" && GalleryReader.credited("tzunami studio") == "tzunami studio", "a wallet isn't a name")
        try check(["https://objkt.com/tokens/1", "https://www.opensea.io/a", "https://mefr.io/"].allSatisfy { GalleryReader.shut(URL(string: $0)!) } && !GalleryReader.shut(URL(string: "https://notobjkt.com/")!), "shops and closed sites")
        try check(!step(1.4).lamp && step(1.5).lamp && step(21.3).lamp && !step(21.4).lamp && !Round.Step.door.lamp, "the lamp")
        try check(!step(1.8).label && step(2).label && !step(21).label, "the label")
    }

    private static func hanging() throws {
        let gallery = try hang()
        try check(gallery.count == 32 && gallery.rooms.count == 2, "two rooms")
        // Trip 100 is room one, so an even trip is always room one, before the list starts and after it ends.
        for (stop, id) in [(1700, nil), (1701, "piece-0"), (1716, "piece-15"), (1717, nil), (1718, "piece-16"), (1733, "piece-31"), (1735, "piece-0"), (1, "piece-0"), (-1, "piece-31"), (0, nil), (17_018, "piece-16")] {
            try check(gallery.picture(at: stop)?.id == id, "what hangs at \(stop)")
        }
        try check(gallery.room(at: 1717) == (2, 2) && gallery.room(at: 1716) == (1, 2), "room number, on both sides of a door")
        try check(gallery.nearest(room: 0, place: 4, to: 1701) == 1705, "same room")
        try check(gallery.nearest(room: 1, place: 0, to: 1702) == 1718, "the next room is closer going on")
        try check(gallery.nearest(room: 1, place: 15, to: 1702) == 1699, "the last room is closer going back")

        let first = gallery.rooms[0][0], second = gallery.rooms[0][1]
        try check(first.moves && first.large?.absoluteString == "https://officenoun.xyz/live/walls/big/kt1-0.mp4", "a film")
        try check(first.small.absoluteString == "https://officenoun.xyz/wall/art/kt1-0.webp" && first.year == 2022, "a picture's files")
        try check(first.words == "3 2 1 GO !" && second.words == nil, "the artist's words, but not the ones about selling")
        try check(!second.moves && gallery.rooms[0][2].large == nil && gallery.rooms[0][2].shape == 2, "stills and shapes")
        try check(gallery.rooms[0][3].gift && !first.gift && first.line == "it’s number 0.", "presents, and proper apostrophes")
        try check(gallery.files.count == 34, "every file, once")
        try check(try JSONDecoder().decode(Gallery.self, from: JSONEncoder().encode(gallery)) == gallery, "put away and taken out again")

        // Two of a kind are one tune apart, through the door and all, and the next time he's round it's a different one.
        let cats = (1700..<1734).filter { gallery.picture(at: $0)?.kind == .cat }.map(gallery.turn)
        try check(cats.count == 16 && zip(cats, cats.dropFirst()).allSatisfy { $1 == $0 + 1 }, "one after another")
        try check((1701...1716).allSatisfy { gallery.turn(at: $0 + 34) == gallery.turn(at: $0) + 1 } && gallery.turn(at: 1700) == 0, "and round again")

        // The film gets longer now and then. The new round starts on its own six minutes.
        let longer = try hang(pieces(3), sizes: sizes(48), guide: guide([(100, 1, 2), (101, 2, 2), (102, 1, 3), (103, 2, 3), (104, 3, 3), (105, 1, 3)]))
        try check(longer.round.stretches.count == 2, "two stretches")
        try check((98...107).map { longer.round.room(trip: $0) } == [0, 1, 0, 1, 0, 1, 2, 0, 1, 2], "rooms before and after it grew")

        // Without the notes there are still walls.
        for missing in [nil, Data("<html>".utf8), json(["pieces": []])] {
            let plain = try hang(notes: missing)
            try check(plain.count == 32 && plain.rooms[0][0].large == nil && plain.rooms[0][0].words == nil, "no notes")
        }
        // A wrong name under somebody's picture is the one thing that must never happen, so a list with a hole in it isn't used at all.
        for bad in [{ try hang(sizes: sizes(31)) }, { try hang(Array(pieces().dropFirst())) }, { try hang(pieces { p, i in if i == 9 { p["slug"] = "piece-8" } }) },
                    { try hang(guide: ["guide": []]) }, { try hang(guide: guide([(100, 3, 2)])) }, { try hang(pieces(1)) }, { try hang(pieces { p, i in if i == 4 { p["name"] = " \u{200b} " } }) }] {
            try check((try? bad()) == nil, "a list with a hole in it")
        }
    }

    private static func manners() throws {
        for (raw, clean) in [("  a\tb\n c ", "a b c"), ("💥WALLS🧱", "💥WALLS🧱"), ("👩‍🎨 NARI (나리)", "👩‍🎨 NARI (나리)"), ("Côte d’Ivoire", "Côte d’Ivoire"), ("safe\u{202e}txt.exe", "safetxt.exe"), ("a\u{200b}b\u{feff}", "ab"), ("", "")] {
            try check(GalleryReader.plain(raw, most: 40) == clean, "a name: \(raw)")
        }
        try check(GalleryReader.plain(String(repeating: "x", count: 50), most: 40).count == 40, "a very long name")
        for bad in ["http://example.com", "javascript:alert(1)", "https://user@example.com", "https://localhost", "tel:1", "", "//example.com"] {
            try check(GalleryReader.web(bad) == nil, "a link we don't open: \(bad)")
        }
        try check(GalleryReader.web("https://example.com/a?b=c") != nil, "a link we do open")
        // Where the money goes when one's sold isn't something to be told in front of it.
        let sold = try hang(pieces { p, i in if i == 0 { p["know"] = "half of the artist's cut from this one goes to help." } else if i == 1 { p["know"] = "he cut it out with scissors." } }).rooms[0]
        try check(sold[0].know == nil && sold[0].line != nil && sold[1].know == "he cut it out with scissors.", "nothing about a sale")
        for path in ["../secret.webp", "big/../x.webp", "https://elsewhere.example/x.webp", "x.html", "a b.webp", "big/", "/etc/x.webp"] {
            var list = sizes(); list[5]["pic"] = path
            try check((try? hang(sizes: list)) == nil, "a picture from somewhere else: \(path)")
            let note: [[String: Any]] = [["c": "KT1", "t": "0", "src": path]]
            try check(try hang(notes: json(["pieces": note])).rooms[0][0].large == nil, "a large one from somewhere else: \(path)")
        }
    }

    private static func keeping() async throws {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        defer { try? FileManager.default.removeItem(at: folder) }
        let setup = URLSessionConfiguration.ephemeral
        setup.protocolClasses = [MadeUpNetwork.self]
        let store = GalleryStore(folder: folder, session: URLSession(configuration: setup))
        let empty = await store.kept()
        try check(empty == nil, "nothing kept yet")

        MadeUpNetwork.answers.withLock { $0 = [
            GalleryReader.show: json(["pieces": pieces()]), GalleryReader.guide: json(guide([(100, 1, 2)])),
            GalleryReader.sizes: json(["pieces": sizes()]), GalleryReader.notes: json(["pieces": notes])
        ] }
        let old = folder.appendingPathComponent("taken-back.webp")
        try Data("x".utf8).write(to: old)
        let gallery = try await store.refresh(at: Date(timeIntervalSince1970: 0))
        let kept = await store.kept()
        try check(kept == gallery && gallery.count == 32, "kept for next time")
        try check(!FileManager.default.fileExists(atPath: old.path), "a picture an artist took back is gone from the phone too")

        let small = gallery.rooms[0][0].small, large = gallery.rooms[0][0].large!
        MadeUpNetwork.answers.withLock { $0[small] = Data("small".utf8); $0[large] = Data("large".utf8) }
        async let a = store.file(for: small, large: false)
        async let b = store.file(for: small, large: false)
        let (one, two) = try await (a, b)
        try check(one == two && (try Data(contentsOf: one)) == Data("small".utf8), "the same picture asked for twice")
        _ = try await store.file(for: small, large: false)
        try check(MadeUpNetwork.asked.withLock { $0[small] } == 1, "fetched once")
        _ = try await store.file(for: large, large: true)
        try check(MadeUpNetwork.careful.withLock { $0 } == [large], "large ones wait in Low Data Mode")
        let twin = gallery.rooms[0][1]
        try check(twin.small.lastPathComponent == twin.large?.lastPathComponent && Gallery.keep(twin.small) != Gallery.keep(twin.large!), "two sizes with one name don't mix")

        let missing = gallery.rooms[0][1].small
        try check((try? await store.file(for: missing, large: false)) == nil, "one we don't have")
        try check(!FileManager.default.fileExists(atPath: folder.appendingPathComponent(Gallery.keep(missing)).path), "and nothing left behind")
        MadeUpNetwork.answers.withLock { $0[missing] = Data("now".utf8) }
        try check((try? await store.file(for: missing, large: false)) != nil, "asked for again later")

        MadeUpNetwork.answers.withLock { $0[GalleryReader.show] = nil }
        try check((try? await store.refresh()) == nil, "no list today")
        let still = await store.kept()
        try check(still == gallery && FileManager.default.fileExists(atPath: one.path), "yesterday's walls stay up")
    }
}

/// Answers with what it was told, and remembers what it was asked.
private final class MadeUpNetwork: URLProtocol, @unchecked Sendable {
    static let answers = Locked<[URL: Data]>([:])
    static let asked = Locked<[URL: Int]>([:])
    static let careful = Locked<Set<URL>>([])

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func stopLoading() {}
    override func startLoading() {
        let url = request.url!
        Self.asked.withLock { $0[url, default: 0] += 1 }
        if !request.allowsConstrainedNetworkAccess { Self.careful.withLock { _ = $0.insert(url) } }
        let data = Self.answers.withLock { $0[url] }
        client?.urlProtocol(self, didReceive: HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: nil, headerFields: nil)!, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: data ?? Data("not found".utf8))
        client?.urlProtocolDidFinishLoading(self)
    }
}

private final class Locked<Value>: @unchecked Sendable {
    private let lock = NSLock()
    private var value: Value
    init(_ value: Value) { self.value = value }
    func withLock<Result>(_ body: (inout Value) -> Result) -> Result {
        lock.lock()
        defer { lock.unlock() }
        return body(&value)
    }
}
