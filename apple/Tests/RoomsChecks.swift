import Foundation

/// Pure checks for the three new phone rooms: Colleagues (1,024-day roll & dates), Lecture (shared clock), and Screening (films store & store rule).
enum RoomsChecks {
    static func run(_ library: StationLibrary) async throws {
        try colleagues(library.roster)
        try lecture(library.lessons)
        try filmsRealList()
        try filmsStoreRuleAndSafety()
        try await filmsStoreOffline()
        print("Rooms • 1,024 colleagues & dates, 32s lecture clock, film list, store rule and offline cache")
    }

    // MARK: Colleagues (date -> Noun & 1,024-day roll)

    private static func colleagues(_ roster: Roster) throws {
        func utc(_ iso: String) -> Date { ISO8601DateFormatter().date(from: iso)! }

        // Opening day and Pacific midnight transitions across PDT and PST.
        try check(OfficeCalendar.day(at: utc("2026-08-24T07:00:00Z")) == 1, "opening day Pacific midnight")
        try check(OfficeCalendar.day(at: utc("2026-08-25T06:59:59Z")) == 1, "end of opening day")
        try check(OfficeCalendar.day(at: utc("2026-08-25T07:00:00Z")) == 2, "second day PDT")
        try check(OfficeCalendar.day(at: utc("2026-12-29T07:59:59Z")) == 127, "before winter midnight")
        try check(OfficeCalendar.day(at: utc("2026-12-29T08:00:00Z")) == 128, "winter midnight PST")
        try check(OfficeCalendar.day(at: utc("1991-05-14T12:00:00Z")) == 1, "before opening clamps to day 1")

        // Birthday mapping: first occurrence of month/day on or after August 24, 2026.
        func birthdayDay(month: Int, day: Int) -> Int {
            let cal = OfficeCalendar.calendar
            for year in 2026...2030 {
                var c = DateComponents()
                c.year = year; c.month = month; c.day = day
                if let date = cal.date(from: c),
                   cal.component(.month, from: date) == month,
                   cal.component(.day, from: date) == day,
                   date >= OfficeCalendar.opening {
                    return OfficeCalendar.day(at: date)
                }
            }
            return 1
        }
        try check(birthdayDay(month: 8, day: 24) == 1, "opening birthday is day 1")
        try check(birthdayDay(month: 12, day: 28) == 127, "dec 28 birthday is day 127")
        try check(birthdayDay(month: 2, day: 29) == 555, "leap-day birthday maps to Feb 29, 2028")
        try check(OfficeCalendar.caption(for: 555) == "February 29, 2028", "leap-day caption")

        // Full 1,024-day staff sweep and department partitioning.
        var byDepartment = [String: Int]()
        for day in 1...1024 {
            let date = OfficeCalendar.date(for: day)
            try check(OfficeCalendar.day(at: date) == day, "round-trip day \(day)")
            let noun = roster.noun(on: day)
            let expectedDept = Roster.departments[(day - 1) % Roster.departments.count]
            try check(noun.day == day && noun.department == expectedDept, "department for day \(day)")
            try check(noun.pixels.count == 1024 && noun.pixels.contains(where: { $0 != 0 }), "portrait pixels day \(day)")
            try check(!noun.headLabel.isEmpty && !noun.traits.isEmpty, "caption present day \(day)")
            byDepartment[noun.department, default: 0] += 1
        }
        try check(byDepartment.values.reduce(0, +) == 1024 && byDepartment.count == Roster.departments.count, "all 1,024 days across 10 departments")
        // Verify modular stride partitioning matches the full scan.
        for (deptIndex, dept) in Roster.departments.enumerated() {
            let first = deptIndex + 1
            let last = first + ((1024 - first) / 10) * 10
            let strideDays = Array(stride(from: last, through: first, by: -10))
            try check(strideDays.count == byDepartment[dept], "stride count for \(dept)")
            try check(strideDays.first! > strideDays.last! && strideDays.allSatisfy { roster.noun(on: $0).department == dept }, "stride order for \(dept)")
        }
    }

    // MARK: Lecture (shared 32-second clock)

    private static func lecture(_ lessons: [Lesson]) throws {
        try check(lessons.count == 36, "36 bundled lessons")
        let cycle = lessons.count * 32
        var seen = Set<Int>()
        for second in 0..<cycle {
            let now = Date(timeIntervalSince1970: Double(second))
            let clock = LessonClock(date: now, count: lessons.count)
            seen.insert(clock.index)
            let offset = second % 32
            try check(clock.index == second / 32, "lesson index at \(second)")
            try check(clock.elapsedInLesson == offset && clock.remaining == 32 - offset, "remaining at \(second)")
            try check(abs(clock.lessonProgress - Double(offset) / 32.0) < 0.0001, "progress at \(second)")
            let expectedPhase: LessonClock.Phase = offset < 9 ? .picture : (offset < 23 ? .story : .challenge)
            try check(clock.phase == expectedPhase, "phase at \(second)")
        }
        try check(seen.count == 36, "every lesson visited in one 1,152-second cycle")
        // Two viewers at the same instant always see the same slide, and the clock wraps cleanly.
        let sample = Date(timeIntervalSince1970: 1_798_536_845)
        try check(LessonClock(date: sample, count: lessons.count) == LessonClock(date: sample, count: lessons.count), "deterministic sync")
        try check(LessonClock(date: Date(timeIntervalSince1970: Double(cycle)), count: lessons.count).index == 0, "wraps to 0")
        try check(LessonClock(date: Date(timeIntervalSince1970: -1), count: lessons.count).index == 35, "wraps negative")
    }

    // MARK: Films (real list, store rule, safety & offline cache)

    /// Exact snapshot of https://officenoun.xyz/films/films.json (all 8 published short films).
    static let realFilmsJSON = Data("""
    {
      "title": "Office Noun · Films",
      "version": 1,
      "programs": [
        { "id": "all", "label": "All films" },
        { "id": "meditation", "label": "Meditations" },
        { "id": "story", "label": "Moving stories" },
        { "id": "booster", "label": "Energy boosters" },
        { "id": "nocturne", "label": "Deep focus & nocturnes" }
      ],
      "films": [
        {
          "id": "four-lights",
          "program": "meditation",
          "programLabel": "After Hours · Meditation",
          "title": "Four Lights",
          "subtitle": "Vermeer, Monet, Smithsonian & Tiffany — one quiet breath from morning light to midnight glass.",
          "duration": "3:00",
          "seconds": 180,
          "width": 1280,
          "height": 720,
          "src": "clips/four-lights.mp4",
          "poster": "posters/four-lights.jpg",
          "alt": "Clara Wolcott Driscoll's Tiffany Wisteria Lamp glowing cobalt and amber in velvet darkness beside the title Four Lights.",
          "chapters": [{ "t": 0, "label": "Prelude" }, { "t": 8, "label": "I. The Milkmaid · Vermeer" }]
        },
        {
          "id": "someone-waited",
          "program": "story",
          "programLabel": "Moving Story · 01",
          "title": "Someone Waited for You",
          "subtitle": "People come and go from their chairs. Across twenty-three centuries, the small ones stayed beside us.",
          "duration": "2:15",
          "seconds": 135,
          "width": 1280,
          "height": 720,
          "src": "clips/someone-waited.mp4",
          "poster": "posters/someone-waited.jpg",
          "alt": "Socks the tuxedo cat sitting upright in the black leather chair behind the President's desk with rain outside the tall Oval Office windows.",
          "chapters": [{ "t": 0, "label": "Title" }, { "t": 6, "label": "332 BCE · Egypt" }]
        },
        {
          "id": "the-night-shift",
          "program": "story",
          "programLabel": "Moving Story · 02",
          "title": "The Night Shift",
          "subtitle": "A century of desks after everyone went home (1905–2017). The tools changed. The light didn’t.",
          "duration": "2:08",
          "seconds": 128,
          "width": 1280,
          "height": 720,
          "src": "clips/the-night-shift.mp4",
          "poster": "posters/the-night-shift.jpg",
          "alt": "An ultrawide monitor showing a glowing spiral galaxy bathed in violet desk light.",
          "chapters": [{ "t": 0, "label": "Title" }, { "t": 6, "label": "1905 · After Six" }]
        },
        {
          "id": "first-cup-of-light",
          "program": "booster",
          "programLabel": "Energy Booster · 108 BPM",
          "title": "First Cup of Light",
          "subtitle": "Open the window. Warm cup. Clean page. A 100-second sunlit acoustic morning boost.",
          "duration": "1:40",
          "seconds": 100,
          "width": 1280,
          "height": 720,
          "src": "clips/first-cup-of-light.mp4",
          "poster": "posters/first-cup-of-light.jpg",
          "alt": "Golden morning sunlight pouring across an oak desk beside a laptop and a steaming dark coffee mug.",
          "chapters": [{ "t": 0, "label": "Title" }, { "t": 5, "label": "Morning Window" }]
        },
        {
          "id": "prism-breath",
          "program": "booster",
          "programLabel": "Energy Booster · 116 BPM",
          "title": "Prism Breath",
          "subtitle": "Drop your shoulders. Breathe in light. Real-time generative prism optics synced to a 116 BPM kinetic score.",
          "duration": "1:36",
          "seconds": 96,
          "width": 1280,
          "height": 720,
          "src": "clips/prism-breath.mp4",
          "poster": "posters/prism-breath.jpg",
          "alt": "Luminous turquoise, gold, coral, and sapphire prism light ribbons with floating champagne bokeh.",
          "chapters": [{ "t": 0, "label": "Title" }, { "t": 4, "label": "Dawn Horizon" }]
        },
        {
          "id": "blooming-after-dark",
          "program": "meditation",
          "programLabel": "Vertical Short · 9:16",
          "title": "Blooming After Dark",
          "subtitle": "Monet’s rippling Water Lilies dissolving into Clara Wolcott Driscoll’s glowing Wisteria Lamp.",
          "duration": "0:36",
          "seconds": 36,
          "width": 720,
          "height": 1280,
          "src": "clips/blooming-after-dark.mp4",
          "poster": "posters/blooming-after-dark.jpg",
          "alt": "Vertical portrait of Tiffany's glowing blue-and-green Wisteria Lamp floating in midnight darkness.",
          "chapters": [{ "t": 0, "label": "Water Lilies · Monet" }]
        },
        {
          "id": "rain-on-paper",
          "program": "nocturne",
          "programLabel": "Deep Focus · 76 BPM",
          "title": "Rain on Paper",
          "subtitle": "A warm lamp, a quiet study, and rain that keeps time so you don't have to.",
          "duration": "2:30",
          "seconds": 150,
          "width": 1280,
          "height": 720,
          "src": "clips/rain-on-paper.mp4",
          "poster": "posters/rain-on-paper.jpg",
          "alt": "A 1969 Washington study with tall paneled doors, a dark polished mahogany desk, a brass desk lamp, and rain shadows drifting across the room.",
          "chapters": [{ "t": 0, "label": "Title" }, { "t": 6, "label": "The Quiet Desk" }]
        },
        {
          "id": "midnight-harbor",
          "program": "nocturne",
          "programLabel": "Nocturne · Sleep Drift",
          "title": "Midnight Harbor",
          "subtitle": "A quarter to midnight on the water. A lighthouse turns every fourteen seconds. Then only the sea.",
          "duration": "2:35",
          "seconds": 155,
          "width": 1280,
          "height": 720,
          "src": "clips/midnight-harbor.mp4",
          "poster": "posters/midnight-harbor.jpg",
          "alt": "A dark indigo seascape under a pale crescent moon, faint stars and coastal mist.",
          "chapters": [{ "t": 0, "label": "Title" }, { "t": 6, "label": "Harbor Mist" }]
        }
      ]
    }
    """.utf8)

    private static func filmsRealList() throws {
        let bill = try FilmReader.read(realFilmsJSON, at: Date(timeIntervalSince1970: 1_798_500_000))
        try check(bill.films.count == 8, "all 8 real films decode and pass store rule")
        try check(bill.programs.count == 5, "all 5 programs preserved")
        try check(bill.films(in: "all").count == 8 && bill.films(in: "meditation").count == 2 && bill.films(in: "nocturne").count == 2, "program filters")

        let first = bill.films[0]
        try check(first.id == "four-lights" && first.title == "Four Lights" && first.seconds == 180, "first film")
        try check(first.video.absoluteString == "https://officenoun.xyz/films/clips/four-lights.mp4", "video URL resolved")
        try check(first.poster.absoluteString == "https://officenoun.xyz/films/posters/four-lights.jpg", "poster URL resolved")
        try check(!first.isVertical && abs(first.aspect - 16.0 / 9.0) < 0.01, "16:9 aspect")

        let vertical = bill.films.first { $0.id == "blooming-after-dark" }!
        try check(vertical.isVertical && abs(vertical.aspect - 9.0 / 16.0) < 0.01, "9:16 vertical short")

        // Every published film's displayed strings are store-safe.
        for film in bill.films {
            try check(FilmReader.storeSafe(film.title), "real title store-safe: \(film.id)")
            try check(FilmReader.storeSafe(film.subtitle), "real subtitle store-safe: \(film.id)")
            try check(FilmReader.storeSafe(film.programLabel), "real program label store-safe: \(film.id)")
            try check(FilmReader.storeSafe(film.alt), "real alt store-safe: \(film.id)")
            try check(film.chapters.allSatisfy { FilmReader.storeSafe($0.label) }, "real chapters store-safe: \(film.id)")
        }
    }

    private static func filmsStoreRuleAndSafety() throws {
        // Every forbidden category in the store rule must leave the offending film out.
        let banned: [(String, String, String)] = [
            ("bad-token", "Our Token Story", "A film about the office."),
            ("bad-coin", "Brass Coin", "An afternoon short."),
            ("bad-price", "Quiet Desk", "Watch the price move at dawn."),
            ("bad-fees", "Quiet Desk", "How trading fees work."),
            ("bad-holding", "Quiet Desk", "A short film for everyone holding long term."),
            ("bad-buying", "Buying Time", "A short film."),
            ("bad-money", "Earning Money After Five", "After hours."),
            ("bad-crypto", "Night Shift", "Built for crypto fans."),
            ("bad-sale", "Studio Lamp", "Now for sale online.")
        ]
        var items: [[String: Any]] = [
            ["id": "clean-one", "program": "story", "title": "Clean Light", "subtitle": "Morning sun on an oak desk.",
             "seconds": 90, "width": 1280, "height": 720, "src": "clips/clean.mp4", "poster": "posters/clean.jpg"]
        ]
        for (id, title, subtitle) in banned {
            items.append([
                "id": id, "program": "story", "title": title, "subtitle": subtitle,
                "seconds": 60, "width": 1280, "height": 720, "src": "clips/\(id).mp4", "poster": "posters/\(id).jpg"
            ])
        }
        // Also reject path traversal, external hosts, and non-mp4/non-image files.
        items.append(["id": "bad-traversal", "title": "Okay", "subtitle": "Fine", "src": "../secret.mp4", "poster": "posters/a.jpg"])
        items.append(["id": "bad-host", "title": "Okay", "subtitle": "Fine", "src": "https://evil.example/a.mp4", "poster": "posters/a.jpg"])
        items.append(["id": "bad-ext", "title": "Okay", "subtitle": "Fine", "src": "clips/a.html", "poster": "posters/a.jpg"])
        items.append(["id": "bad-poster", "title": "Okay", "subtitle": "Fine", "src": "clips/a.mp4", "poster": "posters/a.svg"])
        // Duplicate clean ID is deduplicated.
        items.append(["id": "clean-one", "program": "story", "title": "Duplicate", "subtitle": "Ignored.",
                      "src": "clips/clean.mp4", "poster": "posters/clean.jpg"])

        let payload = try JSONSerialization.data(withJSONObject: ["films": items])
        let bill = try FilmReader.read(payload, at: Date(timeIntervalSince1970: 0))
        try check(bill.films.map(\.id) == ["clean-one"], "only clean film survives store rule and path checks: \(bill.films.map(\.id))")

        // Oversized bill rejected.
        let huge = Data(repeating: 0x20, count: FilmReader.limit + 1)
        try check((try? FilmReader.read(huge)) == nil, "oversized films.json rejected")
    }

    private static func filmsStoreOffline() async throws {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent("films-check-\(UUID().uuidString)", isDirectory: true)
        defer { try? FileManager.default.removeItem(at: folder) }

        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [FilmMockNetwork.self]
        let store = FilmStore(folder: folder, session: URLSession(configuration: config))

        try check(await store.kept() == nil, "nothing cached before first fetch")

        // Plant a stale poster file that should be tidied up after refresh.
        let stale = folder.appendingPathComponent("posters-removed.jpg")
        try Data("old".utf8).write(to: stale)

        FilmMockNetwork.state.withLock {
            $0.answers = [FilmReader.feed: realFilmsJSON]
            $0.asked = [:]
        }

        let bill = try await store.refresh(at: Date(timeIntervalSince1970: 1_798_500_000))
        try check(bill.films.count == 8, "refreshed 8 films")
        try check(await store.kept() == bill, "cached bill round-trips from folder")
        try check(!FileManager.default.fileExists(atPath: stale.path), "stale poster tidied")

        // Poster fetch caches to disk and deduplicates concurrent requests.
        let film = bill.films[0]
        FilmMockNetwork.state.withLock { $0.answers[film.poster] = Data("jpg-bytes".utf8) }
        async let firstFetch = store.poster(for: film)
        async let secondFetch = store.poster(for: film)
        let (a, b) = try await (firstFetch, secondFetch)
        try check(a == b && (try Data(contentsOf: a)) == Data("jpg-bytes".utf8), "concurrent poster fetch deduplicated")
        _ = try await store.poster(for: film)
        try check(FilmMockNetwork.state.withLock { $0.asked[film.poster] } == 1, "cached poster served without network")

        // Oversized poster rejected cleanly.
        let secondFilm = bill.films[1]
        FilmMockNetwork.state.withLock { $0.answers[secondFilm.poster] = Data(repeating: 0x01, count: FilmReader.posterLimit + 1) }
        try check((try? await store.poster(for: secondFilm)) == nil, "oversized poster rejected")

        // Offline: network drops, refresh throws, but kept() still serves the cached bill and cached poster stays on disk.
        FilmMockNetwork.state.withLock { $0.answers = [:] }
        try check((try? await store.refresh()) == nil, "offline refresh fails")
        try check(await store.kept() == bill && FileManager.default.fileExists(atPath: a.path), "offline cache preserved")
    }
}

private final class FilmMockNetwork: URLProtocol, @unchecked Sendable {
    struct State {
        var answers: [URL: Data] = [:]
        var asked: [URL: Int] = [:]
    }
    static let state = FilmLock(State())

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func stopLoading() {}
    override func startLoading() {
        let url = request.url!
        let data = Self.state.withLock { state -> Data? in
            state.asked[url, default: 0] += 1
            return state.answers[url]
        }
        let status = data == nil ? 503 : 200
        client?.urlProtocol(self, didReceive: HTTPURLResponse(url: url, statusCode: status, httpVersion: nil, headerFields: nil)!, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: data ?? Data())
        client?.urlProtocolDidFinishLoading(self)
    }
}

private final class FilmLock<Value>: @unchecked Sendable {
    private let lock = NSLock()
    private var value: Value
    init(_ value: Value) { self.value = value }
    func withLock<Result>(_ body: (inout Value) -> Result) -> Result {
        lock.lock()
        defer { lock.unlock() }
        return body(&value)
    }
}
