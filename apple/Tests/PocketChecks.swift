import Foundation

enum PocketChecks {
    // Trimmed from the two channels and the paper, December 29.
    static let film = #"""
    {"v":125,"T":360,"chapters":[
      {"at":0,"name":"the street with five doors","line":"一更到天亮. one robot, one lantern, five doors."},
      {"at":252,"name":"the track"},{"at":264,"name":"cancel or allow"},
      {"at":276,"name":"university of el segundo"},{"at":300,"name":"sixty-three coins, one office"},
      {"at":348,"name":"the small print"}],"at":273.40899991989136,
      "now":{"at":264,"name":"cancel or allow","line":"everything we’ve made. office noun first."},
      "next":{"at":276,"name":"university of el segundo"},"nextIn":2.5910000801086426,
      "title":"the street with five doors, and everything we've made","lang":"en","guide":[
      {"at":"2026-12-29T18:18:00.000Z","local":"10:18 am","title":"the street with five doors, and everything we've made"},
      {"at":"2026-12-29T18:24:00.000Z","local":"10:24 am","title":"everything we've made, live"}]}
    """#
    static let room = #"""
    {"part":7,"of":9,"now":{"slug":"the-patience-of-an-astronaut","name":"The Patience of An Astronaut","by":"Turon","line":"he's brought her a flower. it was a long way.","know":"a present from turon."},"next":{"name":"Me-owtside of work: Kaki Jalan"}}
    """#
    static let paper = #"""
    {"items":[
    {"id":"https://officenoun.xyz/wire/#2026-12-28-five-doors","url":"https://officenoun.xyz/wire/#2026-12-28-five-doors","external_url":"https://officenoun.xyz/live/floor/","title":"One lantern. Five doors. Who’s behind the next one?","content_text":"One lantern. Five doors. Who’s behind the next one?\n\nTwo six-minute films alternate on Office Noun TV. Prices can lag.\n\nWe made OFFICENOUN, hold some and receive creator fees. You can lose everything you put in.","image":"https://officenoun.xyz/live/clips/five-doors.jpg","date_published":"2026-12-28T12:12:16-08:00","attachments":[{"url":"https://officenoun.xyz/live/clips/five-doors.mp4","mime_type":"video/mp4"}]},
    {"id":"track","title":"there's a horse track now, and it doesn't close.","content_text":"there's a horse track now, and it doesn't close.\n\nthere's a race every five minutes. everybody sees the same one, and nobody knows who's got it until the bell.\n\nit's got a stable, for afterwards. when there's a race on, eight of the stalls are empty.","url":"https://officenoun.xyz/wire/#2026-12-24-the-track","external_url":"https://officenoun.xyz/track/","date_published":"2026-12-24T12:12:16-08:00","attachments":[{"url":"https://officenoun.xyz/live/clips/the-track.mp4","mime_type":"video/mp4"}]},
    {"id":"money","title":"it rang.","content_text":"it rang.\n\nour coin spent $99 of its own money on an ad, and in the next hour people traded 3.4 times as much of it as the hour before. the price went down 8%.\n\nwe don't know what to tell you.\n\nwe made the coin and we hold it. it promises nothing."},
    {"id":"links","title":"we've opened a window.","content_text":"we've opened a window.\n\nnothing much happens. then eight cows go by.","url":"https://officenoun.xyz/%62uy","image":"https://officenoun.xyz.evil.example/a","external_url":"http://pointcast.xyz/","attachments":[{"url":"https://elsegundo.xyz/fees"},{"url":"https://example.com"},{"url":"https://pointcast.xyz/film","mime_type":"token"}]},
    {"id":"a","title":"holding","content_text":"nice"},
    {"id":"b","title":"quiet","content_text":"buying\n\nearnings\n\nlosing money"},
    {"id":"c","title":"quiet","content_text":"hello\r\n \r\n\r\n\r\nthere","url":"https://elsegundo.xyz/","external_url":"https://user@officenoun.xyz/"},
    {"id":"d","title":"quiet","content_text":"hello\r\n \r\nbuy now\r\n\r\nthere"}
    ]}
    """#

    static func run(_ library: StationLibrary) async throws {
        let start = ISO8601DateFormatter().date(from: "2026-12-29T18:18:00Z")!
        let office = try Bulletin.parseOffice(Data(film.utf8), read: start.addingTimeInterval(273.409))
        try check(office.guide.first?.at == start && office.guide.count == 2, "the guide uses instants")
        let tick = office.moment(at: start.addingTimeInterval(263.75))
        try check(tick?.now.name == "the track" && tick?.nextIn == 0.25 && tick?.next?.name == "cancel or allow", "the last quarter second")
        try check(office.moment(at: start.addingTimeInterval(264))?.now.name == "cancel or allow", "chapter boundary")
        try check(office.moment(at: start.addingTimeInterval(300))?.now.name == "on office tv", "a quiet listing")
        try check(office.moment(at: start.addingTimeInterval(360)) == nil, "another film")
        let loop = try Bulletin.parseOffice(Data(#"{"T":10,"chapters":[{"at":0,"name":"a"},{},{"at":8,"name":"b"}]}"#.utf8), read: start)
        try check(loop.moment(at: start.addingTimeInterval(19))?.next?.name == "a", "round again")
        let wire = try Wire.parse(Data(paper.utf8), read: start)
        // Half of what somebody said isn't what they said.
        try check(wire.items.map(\.title) == ["there’s a horse track now, and it doesn’t close.", "we’ve opened a window.", "quiet"], "a story with money in it's left out, all of it")
        let one = wire.items[0], two = wire.items[1], three = wire.items[2]
        try check(one.text.contains("eight of the stalls") && one.published != nil && one.attachments.first?.mimeType == "video/mp4", "every paragraph, and the film")
        try check(two.url == nil && two.image == nil && two.externalURL == nil && two.attachments.count == 1 &&
                  two.attachments.first?.mimeType == nil && three.url != nil && three.externalURL == nil && three.text == "hello\n\nthere", "links and line breaks")
        // Folded on the desk there's the headline and as much as the first full stop, and "no. 264" hasn't got one in it.
        func opening(_ text: String) -> String? { Wire.Item(id: "", title: "quiet", text: text, url: nil, externalURL: nil, image: nil, published: nil, attachments: []).opening }
        try check(one.opening == "there’s a race every five minutes." && two.opening == "nothing much happens." && three.opening == "hello", "the first line of a story, and not the headline again")
        try check(opening("quiet\n\nno. 264’s out. it’s free.") == "no. 264’s out." && opening("quiet\n\n“is it?” yes.") == "“is it?”" && opening("quiet") == nil && opening("") == nil, "where a first line ends")
        let output = String(describing: wire.items).lowercased()
        for word in ["token", "coin", "price", "fees", "hold", "buy", "earn", "losing", "lose", "money", "$"] {
            let pattern = word == "$" ? #"\$"# : #"\b"# + word + #"\w*\b"#
            try check(output.range(of: pattern, options: .regularExpression) == nil && !Wire.suitable(word.uppercased()), "nothing about \(word)")
        }
        // The one night there was money in and nobody said so.
        try check(!Wire.suitable("the reviews are in for the holiday special.") && Wire.suitable("we asked a specialist, on a holiday."), "nothing about the special")
        try reminders(library.roster)
        try await network(start)
        print("Pocket • both channels, the paper, a race and a week of reminders")
    }

    private static func reminders(_ roster: Roster) throws {
        for (date, hour, expected) in [("2027-03-13T08:00:00Z", 2, 3), ("2027-11-06T07:00:00Z", 1, 1)] {
            let now = ISO8601DateFormatter().date(from: date)!
            let plan = Rota.plan(at: now, roster: roster, guide: [], morningHour: hour)
            let hours = plan.map { OfficeCalendar.calendar.component(.hour, from: $0.fire) }
            try check(hours == [hour, expected, hour, hour, hour, hour, hour] && Set(plan.map(\.id)).count == 7, "one morning across the change")
        }
        let now = Track.start(2893)
        let guide = (0...80).map { Bulletin.Entry(at: now.addingTimeInterval(Double($0 * 60)), title: "an owl") }
        let plan = Rota.plan(at: now, roster: roster, guide: guide + guide, programmes: Set(guide.map(\.id)), guestRace: true)
        try check(plan.count == 60 && plan.first?.id == "guest.2893" && plan.first?.fire == now.addingTimeInterval(55), "the next guest race")
        try check(Set(plan.map(\.id)).count == 60 && plan.map(\.fire) == plan.map(\.fire).sorted() && plan.allSatisfy { $0.fire > now }, "ordered, unique, future")
        try check(Rota.plan(at: now, roster: roster, guide: guide).isEmpty, "nothing switched on")
    }

    private static func network(_ start: Date) async throws {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: folder) }
        func session(_ type: URLProtocol.Type) -> URLSession {
            let setup = URLSessionConfiguration.ephemeral
            setup.protocolClasses = [type]
            return URLSession(configuration: setup)
        }
        let online = session(PocketNetwork.self), offline = session(NoSignal.self)
        let bulletin = await BulletinStore(folder: folder, session: online).refresh(at: start)
        let paper = try await WireStore(folder: folder, session: online).refresh(at: start)
        try check(bulletin.walls?.now?.by == "Turon" && bulletin.office != nil, "both channels")
        let one = await BulletinStore(folder: nil, session: online).refresh(at: start, channels: [.walls])
        try check(one.walls == bulletin.walls && one.office == nil, "a copy with only the one channel")
        let saved = await BulletinStore(folder: folder, session: offline).refresh()
        let kept = try await WireStore(folder: folder, session: offline).refresh()
        try check(saved == bulletin && kept == paper, "both stores open offline")
        let oversized = WireStore(folder: nil, session: session(TooMuch.self))
        try check((try? await oversized.refresh()) == nil, "a paper too big")
        let first = Track.start(1), finish = first.addingTimeInterval(205)
        let store = TrackStore(session: online)
        let early = await store.race(at: first)
        try check(early.runs == [6, 5, 10, 8, 0, 1, 11, 4] && Track.round(1) == 35115450, "the first field and round")
        try check(!early.moment(at: finish).known && early.moment(at: finish).result == nil, "no number yet")
        let race = await store.race(at: finish)
        try check(race.moment(at: finish).result == [8, 5, 10, 4, 0, 6, 11, 1], "right round from the third door")
        let quiet = await TrackStore(session: offline).race(at: finish)
        try check(quiet.moment(at: finish).scene == "nobody" && quiet.moment(at: finish).result == nil, "no made-up finish")
    }
}

private class PocketNetwork: URLProtocol, @unchecked Sendable {
    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func stopLoading() {}
    override func startLoading() {
        let url = request.url!
        let body: String
        switch url.path {
        case "/live/now": body = PocketChecks.film
        case "/now": body = PocketChecks.room
        case "/wire/feed.json": body = PocketChecks.paper
        default:
            let round = url.host == "api.drand.sh" ? 1 : 35115450
            let hex = String(repeating: url.host == "api2.drand.sh" ? "A" : "0", count: 64)
            body = #"{"round":\#(round),"randomness":"\#(hex)"}"#
        }
        send(body)
    }
    func send(_ body: String, size: Int? = nil) {
        let headers = ["Content-Length": String(size ?? body.utf8.count)]
        client?.urlProtocol(self, didReceive: HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil, headerFields: headers)!, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: Data(body.utf8))
        client?.urlProtocolDidFinishLoading(self)
    }
}
private final class NoSignal: PocketNetwork, @unchecked Sendable {
    override func startLoading() { client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet)) }
}
private final class TooMuch: PocketNetwork, @unchecked Sendable {
    override func startLoading() { send(PocketChecks.paper, size: 2_000_001) }
}
