import Foundation

struct Failure: Error, CustomStringConvertible {
    var description: String
    init(_ message: String) { description = message }
}

func check(_ passed: Bool, _ message: String, line: Int = #line) throws {
    guard passed else { throw Failure("Check \(line) failed • \(message)") }
}

private func instant(_ text: String) -> Date {
    ISO8601DateFormatter().date(from: text)!
}

@main
struct CoreChecks {
    static func main() async throws {
        let root = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        let library = try StationLibrary(directory: root)
        try collection(library)
        try links(library)
        try arcade(library)
        try FairPlayChecks.run(library)
        try await listings()
        try await GalleryChecks.run()
        try await WallsChecks.run(root.deletingLastPathComponent().appendingPathComponent("Walls", isDirectory: true))
        try await PocketChecks.run(library)
        try NapChecks.run()
        try await PuckChecks.run()
        try NewHereChecks.run(library)
        try LookUpChecks.run(library)
        try LookUpNights.run(library)
        try await RoomsChecks.run(library)
        try FrontChecks.run(library)
        try DoorChecks.run()
        try LeafChecks.run()
        try LeavesFrontChecks.run()
        try LeavesBackChecks.run()
        if let path = CommandLine.arguments.dropFirst(2).first {
            let data = try Data(contentsOf: URL(fileURLWithPath: path))
            let now = ProcessInfo.processInfo.environment["OFFICE_DATE"].map(instant) ?? Date()
            let guide = try GuideReader.parse(data, at: now)
            for station in Channel.allCases {
                guard let schedule = guide.channels[station], let live = schedule.current(at: now) else {
                    throw Failure("Missing current show on \(station.name)")
                }
                let count = schedule.shows.count
                let through = schedule.shows.last!.end
                try check(through.timeIntervalSince(now) > 22 * 3600, "short horizon")
                try check(zip(schedule.shows, schedule.shows.dropFirst()).allSatisfy { $0.end == $1.start }, "gap between shows")
                print("\(station.name) • \(live.title) • \(count) listings through \(through)")
            }
        }
        if let path = ProcessInfo.processInfo.environment["OFFICE_MOMENTS"] { try DoorMoments.write(to: path, library) }
        print("Core checks passed")
    }

    static func collection(_ library: StationLibrary) throws {
        try check(OfficeCalendar.day(at: instant("2025-01-01T00:00:00Z")) == 1, "before opening")
        try check(OfficeCalendar.day(at: instant("2026-08-25T06:59:59Z")) == 1, "end of day one")
        try check(OfficeCalendar.day(at: instant("2026-08-25T07:00:00Z")) == 2, "summer midnight")
        try check(OfficeCalendar.day(at: instant("2026-12-28T07:59:59Z")) == 126, "winter midnight")
        try check(OfficeCalendar.day(at: instant("2026-12-28T08:00:00Z")) == 127, "day of launch fixture")
        for day in 1...800 {
            let date = OfficeCalendar.date(for: day)
            try check(OfficeCalendar.day(at: date) == day, "round trip at Pacific midnight")
            try check(OfficeCalendar.day(at: date.addingTimeInterval(-1)) == max(1, day - 1), "DST transitions")
            let noun = library.roster.noun(on: day)
            try check(noun.pixels.count == 1024 && noun.pixels.contains(where: { $0 != 0 }), "complete portrait")
            try check(noun == library.roster.noun(on: day), "stable portrait")
        }
        try check(library.roster.noun(on: 1).traits == "Calendar head. Office ID.", "first drawing")
        try check(library.roster.noun(on: 127).department == "IT", "department order")
        try check(library.lessons.count == 36, "bundled lessons")
        for lesson in library.lessons {
            let path = library.directory.appendingPathComponent("cards/" + lesson.card)
            let data = try Data(contentsOf: path)
            try check(data.count > 50 && data[8..<12] == Data("WEBP".utf8), "missing card " + lesson.card)
        }
        let tick = { (s: Int) in LessonClock(date: Date(timeIntervalSince1970: Double(s)), count: 36) }
        try check(tick(0).phase == .picture && tick(8).phase == .picture, "picture length")
        try check(tick(9).phase == .story && tick(22).phase == .story, "story length")
        try check(tick(23).phase == .challenge && tick(31).remaining == 1, "try it")
        try check(tick(32).index == 1 && tick(32 * 36).index == 0 && tick(-1).index == 35, "projector wraps")
        var saved = SavedDays("1,1,0,nan,-2,128,3", through: 127)
        try check(saved.days == [1, 3], "filter damaged local preferences")
        saved.toggle(1)
        saved.toggle(127)
        try check(saved.encoded == "127,3", "remember and forget")
        try check(saved.departmentsCollected(using: library.roster) == 2, "department collection count")

        // Sky mood, countdown & trait filtering
        try check(SkyMood.current(pacificHour: 6) == .dawn, "dawn sky")
        try check(SkyMood.current(pacificHour: 12) == .day, "day sky")
        try check(SkyMood.current(pacificHour: 17) == .golden, "golden hour sky")
        try check(SkyMood.current(pacificHour: 22) == .night, "night sky")
        try check(!OfficeCalendar.countdownToNextDay(at: instant("2026-12-28T20:00:00Z")).isEmpty, "rollover countdown")
        try check(library.roster.noun(on: 1).isOriginal, "day 1 is original")
        try check(!library.roster.noun(on: 127).isOriginal, "day 127 is generated")
        try check(library.roster.noun(on: 127).traitParts.count == 4, "structured traits")
        try check(library.roster.filteredDays(through: 127, department: "IT", saved: saved).contains(127), "filter by department")
        try check(library.roster.filteredDays(through: 127, query: "127", saved: saved) == [127], "search by exact day")
        try check(library.roster.filteredDays(through: 127, originalsOnly: true, saved: saved).count == 10, "filter originals")
        try check(library.roster.filteredDays(through: 127, savedOnly: true, saved: saved) == [127, 3], "filter saved")

        // Lesson progress, search & empty era kicker fix
        var done = CompletedLessons("gps,gps,missing,why-el-segundo", validLessons: library.lessons)
        try check(done.count == 2 && done.contains("gps") && done.contains("why-el-segundo"), "dedupe and validate completed lessons")
        done.toggle("gps")
        try check(done.count == 1 && !done.contains("gps"), "unmark lesson")
        try check(done.firstUnreadIndex(in: library.lessons) == 1, "first unread lesson")
        let noEra = library.lessons.first(where: { $0.slug == "how-a-noun-is-made" })!
        try check(!noEra.kicker(index: 11, count: 36).contains("·"), "no dangling separator for empty era")
        try check(noEra.matches("noun"), "lesson search")
        try check(tick(0).phaseProgress(.picture) == 0 && tick(9).phaseProgress(.picture) == 1, "phase progress picture")
        try check(tick(16).phaseProgress(.story) == 0.5 && tick(31).phaseProgress(.challenge) > 0.8, "phase progress story/challenge")
        print("Collection • 800 days, traits, filters, lessons progress, \(library.lessons.count) lessons, saved days")
    }

    static func links(_ library: StationLibrary) throws {
        let route = { (s: String) in URL(string: s).flatMap { Route(url: $0, today: 127, lessons: library.lessons) } }
        try check(route("officenoun://watch/office") == .watch(.office), "office link")
        try check(route("officenoun://watch/walls") == .watch(.walls), "walls link")
        try check(route("officenoun://guide/walls") == .guide(.walls), "guide link")
        try check(route("officenoun://day/127") == .day(127), "day link")
        try check(route("officenoun://school/gps") == .lesson(1), "lesson link")
        try check(route("officenoun://saved") == .saved, "saved link")
        try check(route("officenoun://settings") == .settings, "settings link")
        try check(route("officenoun://play") == .play(nil), "arcade hub link")
        try check(route("officenoun://play/derby") == .play(.derby), "derby link")
        try check(route("officenoun://play/jam") == .play(.jam), "jam link")
        try check(route("officenoun://join/K7NP/482910") == .join(code: "K7NP", pin: "482910"), "join room link")
        for link in ["https://watch/office", "officenoun://watch/evil", "officenoun://u@watch/office",
                     "officenoun://day/128", "officenoun://day/-1", "officenoun://day/0", "officenoun://school/abc",
                     "officenoun://play/unknown", "officenoun://join/ABC/123456", "officenoun://join/ABCD/12345",
                     "officenoun://join/ABCD/123456/extra", "officenoun://join/ABCD/123456?x=1",
                     "officenoun://watch/walls?src=1", "officenoun://watch/walls%2Foffice", "officenoun://watch/office/"] {
            try check(route(link) == nil, link)
        }
        try check(Piece(slug: "../bad", name: "A", by: "B", line: nil).page == nil, "untrusted slug")
        try check(Piece(slug: "three-3", name: "A", by: "B", line: nil).page?.absoluteString ==
                  "https://officenoun.xyz/piece/three-3/", "first party page")
        try check(Piece.creditURL(at: Date(timeIntervalSince1970: 123.99)).query == "at=123", "playback date")
        let gap = Data(#"{"now":null,"next":{"slug":"frame-2","name":"Two","by":"Artist"}}"#.utf8)
        let moment = try JSONDecoder().decode(WallMoment.self, from: gap)
        try check(moment.now == nil && moment.next?.name == "Two", "never credit the next artist early")
        let art = Data(#"{"now":{"slug":"frame-1","name":"One","by":"Artist"},"next":null}"#.utf8)
        let selected = try JSONDecoder().decode(WallMoment.self, from: art)
        try check(selected.now?.name == "One" && selected.next == nil, "selection independent of next work")
        try check((try? JSONDecoder().decode(WallMoment.self, from: Data("{}".utf8))) == nil, "missing response")
        print("Routes • allowlisted channels, bounded dates, known lessons, artwork page, arcade pairing")
    }

    static func arcade(_ library: StationLibrary) throws {
        // RoomAuth HMAC-SHA256 handshake & RoomCodec framing
        let code = RoomAuth.generateRoomCode()
        let pin = RoomAuth.generatePIN()
        let nonce = RoomAuth.generateNonce()
        try check(RoomAuth.isValidRoomCode(code) && RoomAuth.isValidPIN(pin) && nonce.count == 32, "generated room credentials")
        try check(!RoomAuth.isValidRoomCode("AB") && !RoomAuth.isValidPIN("12345a"), "reject malformed room credentials")
        let player = PlayerIdentity(id: UUID(), name: "Alice", nounDay: 7, colorHex: 0xffc446,
                                    device: .phone, isHost: false, isBot: false, isVerified: false, isReady: true)
        let proof = RoomAuth.makeProof(roomCode: code, pin: pin, nonce: nonce, playerID: player.id, playerName: player.name)
        try check(RoomAuth.verifyProof(proof, roomCode: code, pin: pin, nonce: nonce, playerID: player.id, playerName: player.name), "valid HMAC proof")
        try check(!RoomAuth.verifyProof(proof, roomCode: code, pin: "000000", nonce: nonce, playerID: player.id, playerName: player.name), "wrong PIN rejected")
        try check(!RoomAuth.verifyProof(proof, roomCode: code, pin: pin, nonce: nonce, playerID: player.id, playerName: "Mallory"), "tampered name rejected")

        let wireA = RoomWireMessage.challenge(nonce: nonce, roomCode: code, hostName: "Living Room TV")
        let wireB = RoomWireMessage.action(token: "tok", action: .derbyCheer(1.0))
        var buffer = try RoomCodec.encode(wireA)
        buffer.append(try RoomCodec.encode(wireB))
        let decoded = RoomCodec.decodeFrames(from: &buffer)
        try check(decoded == [wireA, wireB] && buffer.isEmpty, "framed wire codec round-trip")
        var oversized = Data(repeating: 0x41, count: RoomCodec.maxMessageBytes + 10)
        oversized.append(0x0a)
        oversized.append(try RoomCodec.encode(wireA))
        try check(RoomCodec.decodeFrames(from: &oversized) == [wireA], "oversized frame dropped cleanly")

        // All four Arcade engines
        try check(RaceHorse.catalog.count == 12, "12 CC0 Office Noun horses")
        var engine = ArcadeEngine(lessons: library.lessons, today: 127, seed: 42)
        let players = [player]
        try check(engine.derby.runners.count == 6, "six-horse heat")
        _ = engine.apply(.derbyPickHorse(engine.derby.runners[0].id), from: player.id, players: players, lessons: library.lessons, today: 127)
        _ = engine.apply(.derbyStartRace, from: player.id, players: players, lessons: library.lessons, today: 127)
        for _ in 0..<700 {
            if engine.derby.phase == .finished { break }
            _ = engine.tickDerby(dt: 0.05, players: players)
            if engine.derby.phase == .racing {
                _ = engine.apply(.derbyCheer(0.8), from: player.id, players: players, lessons: library.lessons, today: 127)
            }
        }
        try check(engine.derby.phase == .finished && engine.derby.winnerHorseID != nil && engine.derby.standings.count == 6, "derby completes cleanly")

        _ = engine.apply(.jamToggleStep(track: 0, step: 1), from: player.id, players: players, lessons: library.lessons, today: 127)
        let stepCues = engine.tickJamStep()
        try check(engine.jam.currentStep == 1 && !stepCues.isEmpty, "jam sequencer advances and emits sound cues")

        _ = engine.apply(.bellStart, from: player.id, players: players, lessons: library.lessons, today: 127)
        try check(engine.bells.phase == .listening && !engine.bells.sequence.isEmpty, "bell choir starts round")

        _ = engine.apply(.quizStart, from: player.id, players: players, lessons: library.lessons, today: 127)
        try check(engine.quiz.phase == .question && engine.quiz.question != nil, "quiz builds question from bundled lessons")
        if let correct = engine.quiz.question?.correctIndex {
            _ = engine.apply(.quizAnswer(correct), from: player.id, players: players, lessons: library.lessons, today: 127)
            _ = engine.tickQuizSecond(players: players)
            try check((engine.quiz.scores[player.id] ?? 0) > 0, "quiz awards score for correct answer")
        }
        print("Arcade • HMAC pairing, framed codec, 12 horses, Derby, Jam, Bell Choir, and Quiz")
    }

    static func listings() async throws {
        let now = instant("2026-12-28T18:54:00Z")
        let office = """
        <programme channel="office.officenoun" start="20261228190000 +0000" stop="20261228190600 +0000"><title>Two</title></programme>
        <programme channel="office.officenoun" start="20261228105400 -0800" stop="20261228110000 -0800"><title>Sun &amp; Sea</title></programme>
        <programme channel="office.officenoun" start="20261228190000 +0000" stop="20261228190600 +0000"><title>Two</title></programme>
        <programme channel="office.officenoun" start="20261228184800 +0000" stop="20261228185400 +0000"><title>Over</title></programme>
        <programme channel="office.officenoun" start="20261228190000 +0000" stop="20261228185900 +0000"><title>Broken</title></programme>
        <programme channel="other" start="20261228190000 +0000" stop="20261228190600 +0000"><title>Other</title></programme>
        """
        let walls = """
        <programme channel="walls.officenoun" start="20261228185400 +0000" stop="20261228190000 +0000">
        <title><![CDATA[海 • part one]]></title><desc>Art by Erwän, lucas &amp; P1</desc></programme>
        """
        func read(_ body: String) throws -> Guide {
            try GuideReader.parse(Data(("<tv>" + body + "</tv>").utf8), at: now)
        }
        var guide = try read(office + walls)
        try check(guide.channels[.office]?.shows.count == 2, "sort, drop expired, reversed, duplicate and unrelated rows")
        try check(guide.current(.office, at: now)?.title == "Sun & Sea", "XML fragments and time offset")
        try check(guide.current(.office, at: now)?.progress(at: now.addingTimeInterval(180)) == 0.5, "progress")
        try check(guide.current(.office, at: now.addingTimeInterval(360))?.title == "Two", "half-open boundary")
        try check(guide.next(.office, at: now)?.title == "Two", "next")
        try check(guide.current(.walls, at: now)?.title == "海 • part one", "CDATA")
        try check(guide.current(.walls, at: now)?.matches("lucas") == true, "artist search")
        try check(guide.current(.walls, at: now)?.featuredArtists == [], "non-standard desc yields no chip")
        let wallsWithParts = try read("""
        <programme channel="walls.officenoun" start="20261228185400 +0000" stop="20261228190000 +0000">
        <title>The walls, part 1 of 2</title><desc>Pictures. In this part: Alice, Bob, alice.</desc></programme>
        <programme channel="walls.officenoun" start="20261228190000 +0000" stop="20261228190600 +0000">
        <title>The walls, part 2 of 2</title><desc>Pictures. In this part: Alice, Cara.</desc></programme>
        """)
        try check(wallsWithParts.artists(on: .walls, at: now).first == ArtistCount(name: "Alice", count: 2), "artist frequency")
        let grouped = wallsWithParts.grouped(.walls, at: now, artist: "Bob")
        try check(grouped.count == 1 && grouped[0].section == .onNow && grouped[0].shows.count == 1, "group and artist filter")

        var reminders = SavedReminders(encoded: "", now: now)
        let future = wallsWithParts.next(.walls, at: now)!
        reminders.add(future)
        reminders.add(future)
        try check(reminders.count == 1 && reminders.contains(future.id), "dedupe reminders")
        let reloadedReminders = SavedReminders(encoded: reminders.encoded, now: now)
        try check(reloadedReminders.count == 1, "persist reminders")
        let prunedReminders = SavedReminders(encoded: reminders.encoded, now: future.start.addingTimeInterval(1))
        try check(prunedReminders.count == 0, "prune started reminders")
        try check(guide.current(.office, at: now.addingTimeInterval(720)) == nil, "no invented programme")
        guide.merge(try read(office), at: now)
        try check(guide.current(.walls, at: now) != nil, "partial response keeps good station")
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let service = BroadcastService(cacheURL: directory.appendingPathComponent("guide.json"))
        await service.store(guide)
        let cached = await service.cached(at: now)
        try check(cached == guide, "offline cache")
        let stats = await service.cacheStats(at: now)
        try check(stats.officeCount == 2 && stats.wallsCount == 1 && stats.byteCount > 0, "cache stats")
        await service.clearCache()
        let cleared = await service.cached(at: now)
        try check(cleared.channels.isEmpty, "clear cache")
        await service.store(guide)
        let expired = await service.cached(at: now.addingTimeInterval(720))
        try check(expired.channels.isEmpty, "cache expiry")
        for bad in ["", "<tv>", "<tv></tv>", "<wrong>" + office + "</wrong>",
                    "<!DOCTYPE tv><tv>" + office + "</tv>", "<tv>" + office + "</tv><bad/>",
                    String(repeating: "X", count: GuideReader.maxBytes + 1)] {
            try check((try? GuideReader.parse(Data(bad.utf8), at: now)) == nil, "malformed guide")
        }
        print("Guide • partial feeds, XML, boundaries, expiry and file cache")
    }
}
