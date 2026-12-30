import XCTest
import SwiftUI
import UIKit
import AVFoundation
import AVKit
import Network
@testable import OfficeNoun

/// Hosted tests use the built product's resources on the target platform.
final class StationTests: XCTestCase {
    private func library() throws -> StationLibrary {
        let root = try XCTUnwrap(Bundle.main.resourceURL)
        return try StationLibrary(directory: root.appendingPathComponent("Station"))
    }

    @MainActor func testBundledArtwork() async throws {
        let collection = try library()
        XCTAssertEqual(collection.lessons.count, 36)
        for path in ["Office.png", "Owl.png"] + collection.lessons.map({ "cards/" + $0.card }) {
            let art = try XCTUnwrap(collection.art(path), path)
            XCTAssertGreaterThan(art.width, 0)
            XCTAssertGreaterThan(art.height, 0)
        }
        let noun = collection.roster.noun(on: 127)
        XCTAssertEqual(noun.department, "IT")
        XCTAssertEqual(collection.roster.portrait(noun, side: 1024)?.width, 1024)
    }

    @MainActor func testNavigationAndRollover() async throws {
        let today = OfficeCalendar.date(for: 127)
        let model = StationModel(library: try library(), now: today, service: BroadcastService(cacheURL: nil))
        func route(_ url: String) throws { model.open(try XCTUnwrap(URL(string: url))) }
        try route("officenoun://watch/walls")
        XCTAssertEqual(model.playing, .walls)
        try route("officenoun://watch/missing")
        XCTAssertEqual(model.playing, .walls)
        try route("officenoun://guide/office")
        XCTAssertNil(model.playing)
        XCTAssertEqual(model.section, .guide)
        XCTAssertEqual(model.selectedStation, .office)
        try route("officenoun://school/gps")
        XCTAssertEqual(model.section, .school)
        XCTAssertEqual(model.selectedLesson, 1)
        try route("officenoun://day/1")
        XCTAssertEqual(model.section, .roster)
        model.now = OfficeCalendar.date(for: 128)
        XCTAssertEqual(model.day, 1)
        try route("officenoun://day/128")
        model.now = OfficeCalendar.date(for: 129)
        XCTAssertEqual(model.day, 129)
    }

    @MainActor func testPlatformLayout() async throws {
        #if os(tvOS)
        XCTAssertTrue(Layout.isTV)
        let widths: [CGFloat] = [1720, 1920]
        #else
        XCTAssertFalse(Layout.isTV)
        let widths: [CGFloat] = [320, 390, 768, 1024]
        #endif
        let model = StationModel(library: try library(), service: BroadcastService(cacheURL: nil))
        model.selectedLesson = 0
        for width in widths {
            let size = CGSize(width: width, height: Layout.isTV ? 960 : 844)
            let layout = Layout(size: size, television: Layout.isTV, accessible: false)
            XCTAssertEqual(layout.wide, width >= 710)
            XCTAssertLessThan(layout.width, width)
            for section in SectionID.allCases {
                model.section = section
                let host = UIHostingController(rootView: StationScreen(model: model))
                host.loadViewIfNeeded()
                host.view.frame = CGRect(origin: .zero, size: size)
                host.view.layoutIfNeeded()
                let fit = host.sizeThatFits(in: size)
                XCTAssertGreaterThan(fit.height, 0)
                XCTAssertLessThanOrEqual(fit.width, size.width + 1, section.rawValue)
            }
        }
    }

    @MainActor func testNoAttributionWithoutBroadcastTime() async {
        let playback = Playback(channel: .walls, service: BroadcastService(cacheURL: nil))
        playback.lookup()
        XCTAssertEqual(playback.credit, .missingTimestamp)
        playback.toggleMute()
        XCTAssertTrue(playback.isMuted)
        playback.setSleepTimer(.minutes(15))
        XCTAssertNotNil(playback.sleepRemaining)
        playback.switchChannel(to: .office)
        XCTAssertEqual(playback.channel, .office)
        XCTAssertEqual(playback.credit, .hidden)
        XCTAssertTrue(playback.isMuted)
        playback.suspendForSleep()
        XCTAssertEqual(playback.phase, .suspended)
        XCTAssertNotNil(playback.sleptNotice)
        XCTAssertNil(playback.sleepRemaining)
        XCTAssertNil(playback.player.currentItem)
        playback.stop()
        XCTAssertEqual(playback.credit, .hidden)
        XCTAssertNil(playback.player.currentItem)
    }

    @MainActor func testCardExporterAndProgress() async throws {
        let collection = try library()
        let noun = collection.roster.noun(on: 127)
        let portrait = try XCTUnwrap(CardExporter.portraitPNG(roster: collection.roster, noun: noun, side: 256))
        XCTAssertEqual(portrait.prefix(4), Data([0x89, 0x50, 0x4E, 0x47]))
        #if !os(tvOS)
        let card = try XCTUnwrap(CardExporter.cardPNG(roster: collection.roster, noun: noun))
        XCTAssertEqual(card.prefix(4), Data([0x89, 0x50, 0x4E, 0x47]))
        #endif
        let model = StationModel(library: collection, now: OfficeCalendar.date(for: 127), service: BroadcastService(cacheURL: nil))
        let firstLesson = collection.lessons[0]
        model.completedLessonsRaw = ""
        model.toggleLessonComplete(firstLesson)
        XCTAssertTrue(model.completedLessons.contains(firstLesson.slug))
        model.toggleLessonComplete(firstLesson)
        XCTAssertFalse(model.completedLessons.contains(firstLesson.slug))
        model.section = .roster
        model.selectedDay = nil
        model.stepActiveItem(-1)
        XCTAssertEqual(model.day, 126)
        model.stepActiveItem(1)
        XCTAssertEqual(model.day, 127)
    }

    @MainActor func testArcadeGamesAndQRCode() async throws {
        let collection = try library()
        let model = StationModel(library: collection, now: OfficeCalendar.date(for: 127), service: BroadcastService(cacheURL: nil))
        let size = CGSize(width: Layout.isTV ? 1920 : 390, height: Layout.isTV ? 1080 : 844)
        let layout = Layout(size: size, television: Layout.isTV, accessible: false)
        model.section = .arcade
        model.arcade.addBot()
        // Render Arcade hub + all four game stages + QR code
        let views: [AnyView] = [
            AnyView(ArcadeHubScreen(coordinator: model.arcade, model: model, layout: layout)),
            AnyView(DerbyScreen(snapshot: model.arcade.world.derby, players: model.arcade.displayedPlayers,
                                localPlayer: model.arcade.room.localPlayer, isControllerMode: false,
                                library: collection, layout: layout, onAction: { _ in }, onExit: {})),
            AnyView(JamScreen(snapshot: model.arcade.world.jam, players: model.arcade.displayedPlayers,
                              localPlayer: model.arcade.room.localPlayer, isControllerMode: false,
                              library: collection, layout: layout, onAction: { _ in }, onExit: {})),
            AnyView(BellChoirScreen(snapshot: model.arcade.world.bells, players: model.arcade.displayedPlayers,
                                    localPlayer: model.arcade.room.localPlayer, isControllerMode: false,
                                    library: collection, layout: layout, onAction: { _ in }, onExit: {})),
            AnyView(QuizScreen(snapshot: model.arcade.world.quiz, players: model.arcade.displayedPlayers,
                               localPlayer: model.arcade.room.localPlayer, isControllerMode: false,
                               library: collection, layout: layout, onAction: { _ in }, onExit: {})),
            AnyView(QRCodeView(text: "officenoun://join/K7NP/482910").frame(width: 220, height: 220))
        ]
        for view in views {
            let host = UIHostingController(rootView: view)
            host.loadViewIfNeeded()
            host.view.frame = CGRect(origin: .zero, size: size)
            host.view.layoutIfNeeded()
            XCTAssertGreaterThan(host.sizeThatFits(in: size).height, 0)
        }
        // Verify deep-link routing into Play
        model.open(try XCTUnwrap(URL(string: "officenoun://play/derby")))
        XCTAssertEqual(model.section, .arcade)
        XCTAssertEqual(model.arcade.activeGame, .derby)
        model.arcade.leaveGame()
        XCTAssertNil(model.arcade.activeGame)
    }

    /// Somebody puts a channel on in the middle of a game. It's where they left it when they come back.
    @MainActor func testTheGamesWaitWhileSomethingElseIsOn() async throws {
        let model = StationModel(library: try library(), service: BroadcastService(cacheURL: nil)), arcade = model.arcade
        XCTAssertFalse(arcade.isUp)
        model.open(try XCTUnwrap(URL(string: "officenoun://play/jam")))
        XCTAssertTrue(arcade.isUp)
        model.tune(.walls)
        XCTAssertFalse(arcade.isUp)
        XCTAssertEqual(arcade.activeGame, .jam)
        XCTAssertTrue(arcade.world.jam.isPlaying)
        arcade.send(.jamPlayNote(voice: 0, note: 72, velocity: 0.8))
        XCTAssertTrue(arcade.world.jam.recentNotes.isEmpty, "nobody could hear it")
        model.playing = nil
        XCTAssertTrue(arcade.isUp)
        arcade.send(.jamPlayNote(voice: 0, note: 72, velocity: 0.8))
        XCTAssertEqual(arcade.world.jam.recentNotes.count, 1)
        model.section = .guide
        XCTAssertFalse(arcade.isUp)
    }

    /// Whoever's got the remote has gone back to the wall, and there's somebody still drumming. That isn't a reason to go back to the race. Picking a horse is.
    @MainActor func testWhatsLeftOfAGameDoesntBringItBack() async throws {
        let arcade = StationModel(library: try library(), service: BroadcastService(cacheURL: nil)).arcade
        arcade.openGame(.derby)
        arcade.leaveGame()
        for left in [ArcadeAction.derbyCheer(0.2), .jamPlayNote(voice: 0, note: 72, velocity: 0.8), .bellRing(1), .quizAnswer(0), .quizNext] {
            arcade.send(left)
            XCTAssertNil(arcade.activeGame, "\(left)")
        }
        arcade.send(.derbyPickHorse(try XCTUnwrap(arcade.world.derby.runners.first).id))
        XCTAssertEqual(arcade.activeGame, .derby)
    }

    @MainActor func testGuideSurvivesRelaunchUntilTheLastListingEnds() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let cache = directory.appendingPathComponent("guide.json")
        let now = try XCTUnwrap(ISO8601DateFormatter().date(from: "2026-12-28T19:24:00Z"))
        let xml = """
        <tv>
          <programme channel="walls.officenoun" start="20261228112400 -0800" stop="20261228113000 -0800">
            <title>The walls</title><desc>In this part: Emotion Grapher, John Karel</desc>
          </programme>
        </tv>
        """
        let guide = try GuideReader.parse(Data(xml.utf8), at: now)
        await BroadcastService(cacheURL: cache).store(guide)
        let nextSession = BroadcastService(cacheURL: cache)
        let reloaded = await nextSession.cached(at: now)
        XCTAssertTrue(try XCTUnwrap(reloaded.current(.walls, at: now)).matches("emotion grapher"))
        XCTAssertNil(reloaded.current(.office, at: now))
        let expired = await nextSession.cached(at: now.addingTimeInterval(360))
        XCTAssertTrue(expired.channels.isEmpty)
    }

    #if os(tvOS)
    @MainActor func testArtistTabOnlyOnTheWalls() async throws {
        let model = StationModel(library: try library(), service: BroadcastService(cacheURL: nil))
        for channel in Channel.allCases {
            let playback = Playback(channel: channel, service: BroadcastService(cacheURL: nil))
            let tvPlayer = TelevisionPlayer(playback: playback, model: model)
            let coordinator = tvPlayer.makeCoordinator()
            let controller = tvPlayer.makePlayerController()
            XCTAssertTrue(controller.player === playback.player)
            let titles = controller.customInfoViewControllers.compactMap(\.title)
            if channel == .walls {
                XCTAssertEqual(titles, ["Artist", "Up Next"])
                let tab = try XCTUnwrap(controller.customInfoViewControllers.first)
                XCTAssertGreaterThan(tab.preferredContentSize.height, 0)
            } else {
                XCTAssertEqual(titles, ["Up Next"])
            }
            TelevisionPlayer.dismantleUIViewController(controller, coordinator: coordinator)
            XCTAssertNil(controller.player)
            XCTAssertTrue(controller.customInfoViewControllers.isEmpty)
        }
    }

    /// A phone that hasn't got the app, at the real side door. It's on 127.0.0.1, where nobody else can get at it.
    @MainActor func testAPhoneWithoutTheAppGetsIn() async throws {
        SideDoor.only = "127.0.0.1"
        let hub = ArcadeCoordinator(library: try library(), today: 127), room = hub.room
        defer { hub.stopHosting(); SideDoor.only = nil }
        func within(_ seconds: Double, _ test: () -> Bool) async throws -> Bool {
            let end = Date().addingTimeInterval(seconds)
            while !test(), Date() < end { try await Task.sleep(for: .milliseconds(50)) }
            return test()
        }
        hub.startHosting()
        let open = try await within(20) { hub.sideDoor.place != nil }
        XCTAssertTrue(open, "the side door didn't open")
        let place = try XCTUnwrap(hub.sideDoor.place), at = try XCTUnwrap(URL(string: "ws://\(place)/room"))
        XCTAssertEqual(hub.pairingURLString, "http://\(place)/#\(room.roomCode)\(room.pairingPIN)")

        // The page is the one in the app, and there's nothing else to be had.
        func ask(_ path: String) async throws -> Data {
            let caller = NWConnection(host: "127.0.0.1", port: try XCTUnwrap(at.port.flatMap { NWEndpoint.Port(rawValue: UInt16($0)) }), using: .tcp)
            defer { caller.cancel() }
            caller.start(queue: .main)
            caller.send(content: Data("GET \(path) HTTP/1.1\r\nHost: \(place)\r\n\r\n".utf8), completion: .idempotent)
            var said = Data()
            while let more = await withCheckedContinuation({ next in caller.receive(minimumIncompleteLength: 1, maximumLength: 65_536) { data, _, _, _ in next.resume(returning: data) } }) { said += more }
            return said
        }
        let page = try Data(contentsOf: XCTUnwrap(Bundle.main.resourceURL).appendingPathComponent("Door/index.html")), told = try await ask("/"), nosy = try await ask("/../Station/Roster.json")
        XCTAssertTrue(told.starts(with: Data("HTTP/1.1 200 ".utf8)) && told.suffix(page.count) == page)
        XCTAssertTrue(nosy.starts(with: Data("HTTP/1.1 404 ".utf8)))

        // Apple's own WebSocket, on the other end of ours. It forgets the port if it isn't told, and a browser doesn't.
        let socket = NWProtocolWebSocket.Options(), parameters = NWParameters.tcp
        socket.setAdditionalHeaders([("Origin", "http://\(place)"), ("Host", place)])
        parameters.defaultProtocolStack.applicationProtocols.insert(socket, at: 0)
        let phone = NWConnection(to: .url(at), using: parameters)
        defer { phone.cancel() }
        phone.start(queue: .main)
        func hear() async throws -> RoomWireMessage {
            let words: Data = try await withCheckedThrowingContinuation { next in
                phone.receiveMessage { data, _, _, error in
                    if let data { next.resume(returning: data) } else { next.resume(throwing: error ?? .posix(.ECONNABORTED)) }
                }
            }
            return try JSONDecoder().decode(RoomWireMessage.self, from: words)
        }
        func say(_ message: RoomWireMessage) throws {
            let text = NWConnection.ContentContext(identifier: "text", metadata: [NWProtocolWebSocket.Metadata(opcode: .text)])
            phone.send(content: try JSONEncoder().encode(message), contentContext: text, completion: .idempotent)
        }
        guard case .challenge(let nonce, let code, _) = try await hear() else { return XCTFail("nobody asked who it was") }
        XCTAssertEqual(code, room.roomCode)
        let me = PlayerIdentity(id: UUID(), name: "Reception", nounDay: 71, colorHex: 0, device: .phone, isHost: false, isBot: false, isVerified: false, isReady: false)
        try say(.authRequest(player: me, proof: RoomAuth.makeProof(roomCode: code, pin: room.pairingPIN, nonce: nonce, playerID: me.id, playerName: me.name)))
        guard case .authAccepted(let token, let seat, _) = try await hear() else { return XCTFail("the right number didn't get in") }
        XCTAssertEqual(seat.colorHex, PlayerIdentity.palette[1])
        XCTAssertEqual(room.players.last?.name, "Reception")
        // Nobody's going to touch the remote for a while, and it mustn't go to its screensaver.
        XCTAssertTrue(UIApplication.shared.isIdleTimerDisabled)

        // What it does gets there.
        let horse = hub.world.derby.runners[0].id
        try say(.action(token: token, action: .derbyPickHorse(horse)))
        let backed = try await within(10) { hub.world.derby.picks[me.id] == horse }
        XCTAssertTrue(backed)
        hub.stopHosting()
        XCTAssertFalse(UIApplication.shared.isIdleTimerDisabled)
        XCTAssertTrue(hub.pairingURLString.hasPrefix("officenoun://join/"))
    }
    #endif
}

// MARK: - What it sounds like

/// None of this is ever heard. Somebody stands where the sound card would be, and pulls the sound out by hand.
extension StationTests {
    private static let rate = 48_000.0
    /// Something that can be found again to the sample, a louder one for whoever's playing softly, and something that takes up room and can't be heard.
    private static let click = click(0.5), clack = click(5), nothing = [Float](repeating: 0, count: 48_000)
    private static func click(_ loud: Float, after: Int = 0) -> [Float] { [Float](repeating: 0, count: after) + [loud] + [Float](repeating: 0, count: 2_400) }

    /// The television's sound with everything open, and with some of it swapped for sounds that are easier to measure. If there are four of something, all four are.
    @MainActor private func listen(with some: [String: [Float]] = [:], to body: (StationSynth, Band) async throws -> Void) async throws {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: folder) }
        for (name, sound) in some.flatMap({ one in ["", "-0", "-1", "-2", "-3"].map { (one.key + $0, one.value) } }) {
            let file = try AVAudioFile(forWriting: folder.appendingPathComponent(name + ".wav"),
                                       settings: [AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: Self.rate, AVNumberOfChannelsKey: 1, AVLinearPCMBitDepthKey: 32, AVLinearPCMIsFloatKey: true])
            let page = try XCTUnwrap(AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(sound.count)))
            page.frameLength = AVAudioFrameCount(sound.count)
            for (i, x) in sound.enumerated() { page.floatChannelData?[0][i] = x }
            try file.write(from: page)
        }
        var heard: Band?
        // The first one's ours, whoever else might want to play something.
        Band.byHand = { heard = heard ?? $0 }
        defer { Band.byHand = nil }
        let synth = StationSynth(first: [folder], seed: 5)
        synth.isUp = true
        await synth.ready()
        try await body(synth, try XCTUnwrap(heard))
    }

    /// A television and that many phones.
    private func room(_ phones: Int) -> [PlayerIdentity] {
        (0...phones).map { PlayerIdentity(id: UUID(), name: "\($0)", nounDay: 1 + $0, colorHex: PlayerIdentity.palette[$0 % PlayerIdentity.palette.count], device: $0 == 0 ? .tv : .phone, isHost: $0 == 0, isBot: false, isVerified: true, isReady: true) }
    }
    private func world(_ engine: ArcadeEngine, _ players: [PlayerIdentity], _ game: ArcadeGameID) -> ArcadeWorldSnapshot {
        engine.snapshot(room: RoomInfo(code: "", pin: "", hostName: "", activeGame: game, players: players))
    }

    /// The next stretch of it, 512 at a time, the way a sound card asks.
    @MainActor private func pull(_ band: Band, _ seconds: Double) -> [Float] {
        var rest = Int((seconds * Self.rate).rounded()), out: [Float] = []
        while rest > 0 { let some = band.pull(min(512, rest)); out += zip(some.left, some.right).map { abs($0) > abs($1) ? $0 : $1 }; rest -= min(512, rest) }
        return out
    }
    private func clicks(_ sound: [Float]) -> [Int] {
        sound.indices.filter { abs(sound[$0]) > 0.01 && ($0 == 0 || abs(sound[$0 - 1]) <= 0.01) }
    }
    private func loudest(_ sound: [Float]) -> Float { sound.map(abs).max() ?? 0 }

    /// A name with nothing behind it is only silence, and it doesn't say so. So everything on the list is really there, and nothing's there that nobody asks for.
    @MainActor func testEverySoundOnTheListCanBeOpened() async throws {
        let app = try XCTUnwrap(Bundle.main.resourceURL), asked = Set(HouseSound.plain + HouseSound.loops)
        let ours = try FileManager.default.contentsOfDirectory(atPath: app.appendingPathComponent("Station/Sounds").path).filter { $0 != "Feel.json" }
        XCTAssertEqual(ours.filter { !asked.contains(String($0.prefix { $0 != "." })) }, [], "nobody asks for these")
        // The museum's tunes are the phone's. Whatever it's got, it can be heard next door.
        struct Tunes: Decodable { let glass: [String: [Int]] }
        let tunes = try JSONDecoder().decode(Tunes.self, from: Data(contentsOf: app.appendingPathComponent("Phone/Sounds/Score.json"))).glass.keys.sorted()
        XCTAssertEqual(tunes.filter { !HouseSound.list[.nextDoor]!.files.contains($0) }, [])
        try await listen { _, band in
            XCTAssertEqual(asked.filter { !band.has($0) }.sorted(), [], "there’s nothing to play for these")
            await band.open(tunes, as: .nextDoor)
            for tune in tunes { XCTAssertGreaterThan(band.length(tune), 10, tune) }
        }
    }

    /// Whatever else is bent to fit, he never is.
    @MainActor func testNobodyBendsTheOwl() async throws {
        for (what, line) in HouseSound.list where line.files.contains(where: { $0.hasPrefix("hoo") || ["huh", "wrong"].contains($0) }) { XCTAssertTrue(HouseSound.his.contains(what), "\(what)") }
        try await listen(with: ["wrong": Self.click(0.5, after: 4_800) + Self.click]) { synth, band in
            for _ in 0..<5 {
                synth.playQuizTick(correct: false)
                XCTAssertEqual(clicks(pull(band, 0.3)).first, 4_800)
            }
        }
    }

    private func feel() throws -> HouseFeel { try XCTUnwrap(HouseFeel.read(in: [try XCTUnwrap(Bundle.main.resourceURL).appendingPathComponent("Station/Sounds")])) }

    /// All three of the building's tunes have been learned, and anything else is played like the night shift.
    func testTheBuildingKnowsItsTunes() throws {
        let feel = try feel(), night = try XCTUnwrap(JamGroove.presets.first { $0.name == "Night Shift" })
        for one in JamGroove.presets {
            XCTAssertEqual(feel.tune(one, at: one.bpm)?.bpm, one.bpm, one.name)
            XCTAssertEqual(feel.tune(one, at: one.bpm + 1)?.bpm, night.bpm)
        }
        XCTAssertEqual(feel.tune(nil, at: 96)?.bpm, night.bpm)
    }

    /// Whoever's looking after the clock is late every time, and never by the same amount. Nobody can tell.
    @MainActor func testSixteenNotesLandWhereTheyShould() async throws {
        let players = room(2), step = 15.0 / 96, feel = try feel(), tune = try XCTUnwrap(feel.tune(JamGroove.presets[0], at: 96))
        try await listen(with: ["hat": Self.clack, "on": Self.nothing]) { synth, band in
            var world = world(ArcadeEngine(lessons: [], today: 1, seed: 1), players, .jam), sound: [Float] = [], now = 0.0
            for i in 0..<16 {
                let due = 0.1 + Double(i) * step, late = due + .random(in: 0...0.02)
                sound += pull(band, late - now)
                now = late
                world.jam.currentStep = i
                synth.hear([.drum(2, 0.8)], due: try XCTUnwrap(band.began) + .seconds(due), in: world, game: .jam)
            }
            sound += pull(band, 0.2)
            let found = clicks(sound)
            XCTAssertEqual(found.count, 16)
            for (i, at) in found.enumerated() {
                // Every one of them's a bit late or a bit early on purpose.
                XCTAssertEqual(Double(at), (0.1 + HouseBand.lead + (Double(i) + tune.swing[i]) * step + tune.late(.hat, i)) * Self.rate, accuracy: 1.01, "sixteenth \(i)")
            }
        }
    }

    /// At the end of every four bars the drums leave some room. But if somebody's lit a window there, they hear it.
    @MainActor func testTheBuildingLeavesSomeRoom() async throws {
        let players = room(1), step = 15.0 / 96
        try await listen(with: ["kick": Self.clack, "on": Self.nothing]) { synth, band in
            var world = world(ArcadeEngine(lessons: [], today: 1, seed: 1), players, .jam), played = 0
            /// How many of the next sixteenths have got a drum in them.
            @MainActor func bars(_ many: Int) throws -> Int {
                let heard = try (0..<many * 16).map { i in
                    world.jam.currentStep = i % 16
                    synth.hear([.drum(0, 0.9)], due: try XCTUnwrap(band.began) + .seconds(Double(played) * step), in: world, game: .jam)
                    played += 1
                    return clicks(pull(band, step)).count
                }
                return heard.reduce(0, +)
            }
            XCTAssertEqual(try bars(4), 57, "nothing after the third beat of the fourth")
            XCTAssertEqual(try bars(4), 57, "and then it comes round again")
            world.jam.steps[0][12] = true
            synth.hear([], by: players[1].id, in: world, game: .jam)
            XCTAssertEqual(try bars(4), 58)
        }
    }

    /// Somebody a little early meant the next one. Somebody a lot early meant now.
    @MainActor func testAThumbThatsNearlyRightIsRight() async throws {
        let players = room(2), step = 15.0 / 96, feel = try feel(), swing = try XCTUnwrap(feel.tune(JamGroove.presets[0], at: 96)).swing
        for (early, waits) in [(0.03, true), (0.06, false)] {
            try await listen(with: ["snare": Self.click, "kick": Self.nothing, "on": Self.nothing]) { synth, band in
                var world = world(ArcadeEngine(lessons: [], today: 1, seed: 1), players, .jam)
                world.jam.currentStep = 0
                synth.hear([.drum(0, 0.8)], due: try XCTUnwrap(band.began) + .seconds(0.1), in: world, game: .jam)
                let next = 0.1 + HouseBand.lead + (2 + swing[2]) * step
                _ = pull(band, next - early)
                synth.hear([.drum(1, 0.8)], by: players[1].id, in: world, game: .jam)
                let at = try XCTUnwrap(clicks(pull(band, 0.2)).first)
                XCTAssertEqual(Double(at), waits ? early * Self.rate : 0, accuracy: 1.01)
            }
        }
    }

    /// Shut your eyes and you know who that was.
    @MainActor func testEverybodyIsHeardFromWhereTheyStand() async throws {
        let players = room(7)
        try await listen(with: ["snap": Self.click, "on": Self.nothing]) { synth, band in
            let world = world(ArcadeEngine(lessons: [], today: 1, seed: 1), players, .jam)
            var sides: [Float] = []
            for one in players.dropFirst() {
                synth.hear([.drum(4, 1)], by: one.id, in: world, game: .jam)
                let some = band.pull(4_800), left = loudest(some.left), right = loudest(some.right)
                sides.append((right - left) / (right + left))
                XCTAssertEqual(HousePlaces.side(of: one.id, in: world, .jam), 0, accuracy: 0.7)
            }
            XCTAssertEqual(sides, sides.sorted(), "they’re heard from left to right, the way they’re drawn")
            XCTAssertLessThan(try XCTUnwrap(sides.first), -0.2)
            XCTAssertGreaterThan(try XCTUnwrap(sides.last), 0.2)
        }
        // And if they've all picked the same horse there's a crowd at his door, but they still aren't all in one place.
        var stable = world(ArcadeEngine(lessons: [], today: 1, seed: 1), players, .derby)
        stable.derby.runners[0].supporterIDs = players.dropFirst().map(\.id)
        let crowd = players.dropFirst().map { HousePlaces.side(of: $0.id, in: stable, .derby) }
        XCTAssertEqual(crowd, crowd.sorted())
        XCTAssertGreaterThan(Set(crowd).count, 5)
    }

    /// For the questions he's at the left end of the row, and whoever's winning is next to him.
    func testWhoeverIsWinningIsNextToTheOwl() {
        for many in 1...7 {
            let players = room(many), phones = players.dropFirst()
            var world = world(ArcadeEngine(lessons: [], today: 1, seed: 1), players, .quiz)
            world.quiz.phase = .question
            // The last one in is winning, and whoever came before them is second.
            for (i, one) in phones.enumerated() { world.quiz.scores[one.id] = i * 100 }
            let sides = [HousePlaces.owl(.quiz, in: world)] + phones.reversed().map { HousePlaces.side(of: $0.id, in: world, .quiz) }
            XCTAssertEqual(sides, sides.sorted(), "\(many) of them")
            XCTAssertTrue(sides.allSatisfy { abs($0) <= 0.7 })
        }
    }

    /// Somebody's rung the wrong one, so there's a hand on all of them.
    @MainActor func testAWrongBellStopsTheOthers() async throws {
        let players = room(2), ringing = (0..<96_000).map { 0.3 * sin(Float($0) * 0.05) }
        try await listen(with: ["desk-4": ringing, "desk-1": Self.nothing, "damp": Self.nothing, "huh": Self.nothing, "on": Self.nothing]) { synth, band in
            var world = world(ArcadeEngine(lessons: [], today: 1, seed: 1), players, .bells)
            world.bells.phase = .playing
            synth.hear([.bell(4)], by: players[1].id, in: world, game: .bells)
            XCTAssertGreaterThan(loudest(pull(band, 0.2)), 0.1)
            synth.hear([.bell(1)], by: players[2].id, in: world, game: .bells)
            XCTAssertGreaterThan(loudest(pull(band, 0.2)), 0.1, "a right one leaves the last one ringing")
            world.bells.phase = .missed
            synth.hear([.bell(1), .drum(3, 0.5)], by: players[2].id, in: world, game: .bells)
            _ = pull(band, 0.1)
            XCTAssertLessThan(loudest(pull(band, 0.1)), 0.005)
        }
    }

    /// Seven phones and the remote, as fast as thumbs go, with the building playing underneath.
    @MainActor func testEightPeopleFlatOut() async throws {
        let players = room(7), step = 15.0 / 96
        // Everybody's on the toms, and those can't be heard, so what's left is the building's own.
        for (some, counts) in [(["tom": Self.nothing, "hat": Self.clack, "on": Self.nothing], true), ([:], false)] {
            try await listen(with: some) { synth, band in
                var world = world(ArcadeEngine(lessons: [], today: 1, seed: 1), players, .jam), sound: [Float] = [], most = 0
                for i in 0..<16 {
                    world.jam.currentStep = i
                    synth.hear([.drum(2, 0.9)], due: try XCTUnwrap(band.began) + .seconds(0.1 + Double(i) * step), in: world, game: .jam)
                    for _ in 0..<2 {
                        for one in players { synth.hear([.drum(3, 1)], by: one.id, in: world, game: .jam) }
                        sound += pull(band, step / 2)
                        most = max(most, band.busy.heard)
                    }
                }
                sound += pull(band, 0.3)
                if counts { XCTAssertEqual(clicks(sound).count, 16, "nobody pushes the beat out") }
                XCTAssertGreaterThan(most, counts ? 40 : 8)
                XCTAssertLessThanOrEqual(most, 72)
                XCTAssertLessThan(loudest(sound), 1)
            }
        }
    }

    /// Three lamps a second apart, and the gates open a second after the last of them. The bell on them's already been ringing for a bit by then.
    @MainActor func testTheGatesOpenWhenTheySayTheyDo() async throws {
        let players = room(1), opens = 20_160
        try await listen(with: ["gate": Self.click(0.5, after: opens), "count": Self.nothing, "call": Self.nothing, "stand": Self.nothing, "on": Self.nothing]) { synth, band in
            var engine = ArcadeEngine(lessons: [], today: 1, seed: 3), due = 0.0, opened: Double?, sound: [Float] = []
            synth.hear(engine.apply(.derbyStartRace, from: players[1].id, players: players, lessons: [], today: 1), by: players[1].id, in: world(engine, players, .derby), game: .derby)
            for _ in 0..<100 {
                let cues = engine.tickDerby(dt: 1 / 30, players: players)
                if cues.contains(.gateBell) { opened = due }
                // The horses are on their way after that, and they'd be in the way.
                if opened == nil || cues.contains(.gateBell) { synth.hear(cues, due: try XCTUnwrap(band.began) + .seconds(due), in: world(engine, players, .derby), game: .derby) }
                sound += pull(band, 1.0 / 30)
                due += 1.0 / 30
            }
            XCTAssertEqual(clicks(sound).count, 1)
            XCTAssertEqual(Double(try XCTUnwrap(clicks(sound).first)), (try XCTUnwrap(opened) + HouseBand.lead) * Self.rate, accuracy: 2)
        }
    }

    /// It takes two hooves for all four feet to come down, so they go in order, and they finish the two they're in before it's the last straight. When it's over they don't stop dead.
    @MainActor func testTheHorsesKeepTheirFeetInOrder() async throws {
        let players = room(1), stride = 7.0 / 30
        // Each of them says which it is by how long it waits.
        var some = ["over": Self.click(0.5, after: 24 * 40), "gate": Self.nothing, "stand": Self.nothing, "on": Self.nothing]
        for i in 0..<12 { (some["run-\(i)"], some["fast-\(i)"]) = (Self.click(0.5, after: i * 40), Self.click(0.5, after: (12 + i) * 40)) }
        try await listen(with: some) { synth, band in
            var world = world(ArcadeEngine(lessons: [], today: 1, seed: 1), players, .derby), sound: [Float] = []
            world.derby.phase = .racing
            for i in 0..<20 {
                world.derby.runners[0].progress = i < 16 ? 0.4 : 0.8
                synth.hear(i == 0 ? [.gateBell, .hoof(1)] : [.hoof(1)], due: try XCTUnwrap(band.began) + .seconds(Double(i) * stride), in: world, game: .derby)
                sound += pull(band, stride)
            }
            world.derby.phase = .finished
            synth.hear([], due: try XCTUnwrap(band.began) + .seconds(20 * stride), in: world, game: .derby)
            sound += pull(band, 0.5)
            // The first of them's in with the gates.
            let which = clicks(sound).enumerated().map { i, at in Int(((Double(at) - (HouseBand.lead + Double(i + 1) * stride) * Self.rate) / 40).rounded()) }
            XCTAssertEqual(which, Array(0..<12) + [0, 1, 2, 3] + [12, 13, 14] + [24])
        }
    }

    /// Five people have answered, and three of them were right. That's three small bells, one after another, over the lamp.
    @MainActor func testEverybodyWhoGotItRightHasABell() async throws {
        let players = room(5)
        var some = ["right": Self.nothing, "plate": Self.nothing, "on": Self.nothing]
        for i in 0..<8 { some["yes-\(i)"] = Self.click(0.5, after: i * 40) }
        try await listen(with: some) { synth, band in
            var world = world(ArcadeEngine(lessons: [], today: 1, seed: 1), players, .quiz)
            world.quiz.phase = .reveal
            world.quiz.question = QuizQuestion(id: "", category: "", prompt: "", options: ["", ""], correctIndex: 1, explanation: "", lessonCard: nil, nounDay: nil)
            for (i, one) in players.dropFirst().enumerated() { world.quiz.answers[one.id] = i < 3 ? 1 : 0 }
            synth.hear([.quizTick(true)], by: players[5].id, in: world, game: .quiz)
            let found = clicks(pull(band, 2))
            XCTAssertEqual(found.count, 3)
            for (i, at) in found.enumerated() { XCTAssertEqual(Double(at), (0.5 + 0.17 * Double(i)) * Self.rate + Double(i * 40), accuracy: 1.01) }
        }
    }

    /// A whole race: eight people, the gates, the gallop, and somebody winning it.
    @MainActor func testARaceIsNeverTooLoud() async throws {
        let players = room(7)
        try await listen { synth, band in
            var engine = ArcadeEngine(lessons: [], today: 1, seed: 3), due = 0.0, sound: [Float] = [], won: Double?
            @MainActor func tell(_ cues: [ArcadeSoundCue], by who: UUID? = nil, due: Double? = nil) {
                synth.hear(cues, by: who, due: due.flatMap { due in band.began.map { $0 + .seconds(due) } }, in: world(engine, players, .derby), game: .derby)
            }
            for (i, one) in players.enumerated() { tell(engine.apply(.derbyPickHorse(engine.derby.runners[i % 6].id), from: one.id, players: players, lessons: [], today: 1), by: one.id) }
            tell(engine.apply(.derbyStartRace, from: players[0].id, players: players, lessons: [], today: 1), by: players[0].id)
            // There's nothing to hear for most of it, so only the gates and the last few yards are listened to.
            for i in 0..<1_200 where won == nil {
                let cues = engine.tickDerby(dt: 1 / 30, players: players), first = engine.derby.runners.map(\.progress).max() ?? 0, listening = first < 0.1 || first > 0.93
                if listening { tell(cues, due: due) }
                if engine.derby.phase == .racing, i % 6 == 0 {
                    for one in players {
                        let cheer = engine.apply(.derbyCheer(1), from: one.id, players: players, lessons: [], today: 1)
                        if listening { tell(cheer, by: one.id) }
                    }
                }
                guard listening else { continue }
                due += 1 / 30
                sound += pull(band, 1 / 30)
                if engine.derby.winnerHorseID != nil { won = due }
            }
            XCTAssertNotNil(won)
            let running = loudest(sound), winning = pull(band, 1.5)
            XCTAssertGreaterThan(running, 0.05)
            XCTAssertGreaterThan(loudest(winning), 0.1)
            // That's a decibel to spare.
            XCTAssertLessThan(max(running, loudest(winning)), 0.891)
        }
    }

    @MainActor func testMutedMeansSilentAndItComesBack() async throws {
        try await listen { synth, band in
            synth.playBell(2)
            XCTAssertGreaterThan(loudest(pull(band, 0.1)), 0.05)
            synth.isMuted = true
            _ = pull(band, 0.06)
            XCTAssertLessThan(loudest(pull(band, 0.1)), 0.001)
            synth.playBell(3)
            XCTAssertLessThan(loudest(pull(band, 0.1)), 0.001)
            // Long enough for the sound card to be given a rest.
            try await Task.sleep(for: .milliseconds(500))
            XCTAssertFalse(band.playing)
            synth.isMuted = false
            XCTAssertTrue(band.playing)
            synth.playBell(4)
            XCTAssertGreaterThan(loudest(pull(band, 0.1)), 0.05)
        }
    }

    /// Everything at once, and then the remote's back button.
    @MainActor func testStopAllLeavesNothing() async throws {
        let players = room(3)
        try await listen(with: ["stand": Self.click + Self.nothing + Self.click]) { synth, band in
            var world = world(ArcadeEngine(lessons: [], today: 1, seed: 1), players, .derby)
            world.derby.phase = .racing
            synth.hear([.fanfare, .hoof(1)], due: try XCTUnwrap(band.began) + .seconds(0.1), in: world, game: .derby)
            for one in players { synth.hear([.drum(4, 0.85)], by: one.id, in: world, game: .derby) }
            synth.playNote(voice: 0, midi: 76)
            _ = pull(band, 0.4)
            XCTAssertGreaterThan(band.busy.waiting, 0)
            synth.stopAll()
            XCTAssertEqual(band.busy.waiting, 0)
            _ = pull(band, 0.06)
            XCTAssertLessThan(loudest(pull(band, 0.1)), 0.001)
            XCTAssertTrue(band.busy == (0, 0))
        }
    }

    /// The same question's always the same, it isn't long, and it goes up at the end.
    func testHowHeReadsAQuestion() {
        for question in ["Name the lesson on this card.", "How many picture lessons hang in the University of El Segundo?", String(repeating: "Which lesson sends you off with something, and then some more? ", count: 5)] {
            let said = HouseOwl.reads(question)
            XCTAssertTrue((2...14).contains(said.count), "\(said.count) for \(question)")
            XCTAssertEqual(said.map(\.at), HouseOwl.reads(question).map(\.at))
            XCTAssertEqual(said.last?.which, 2)
            XCTAssertLessThan(said.last?.at ?? 0, 4)
            XCTAssertTrue(zip(said, said.dropFirst()).allSatisfy { $1.at - $0.at > 0.04 && $0.which != $1.which })
        }
    }

    /// Seven phones find the Wi-Fi in the same breath, and there's only one door. He says hello once, and not before it's shut.
    @MainActor func testEverybodyComesBackAtOnce() async throws {
        let players = room(8)
        try await listen(with: ["come-in": Self.click, "hoot": Self.click(0.5, after: 40)]) { synth, band in
            synth.hear([], in: world(ArcadeEngine(lessons: [], today: 1, seed: 1), [players[0]], .derby), game: nil)
            synth.room([players[0]], open: true)
            for i in 1...7 { synth.room(Array(players[...i]), open: true) }
            var sound = pull(band, 1.5)
            // The last of them's nearly in time, so he waits for that as well.
            synth.room(players, open: true)
            sound += pull(band, 4)
            XCTAssertEqual(clicks(sound), [0, 91_200, 91_200 + 115_200 + 40])
        }
    }

    /// The television goes off to somebody else's room in the middle of a race, and nobody tells the sound. The stand doesn't stay behind.
    @MainActor func testTheStandGoesHomeWhenTheRaceStopsBeingRun() async throws {
        let players = room(2)
        try await listen(with: ["stand": [Float](repeating: 0.3, count: 9_600), "air": Self.nothing]) { synth, band in
            var world = world(ArcadeEngine(lessons: [], today: 1, seed: 1), players, .derby)
            world.derby.phase = .racing
            for _ in 0..<30 { synth.hear([], in: world, game: .derby); _ = pull(band, 1.0 / 30) }
            XCTAssertGreaterThan(loudest(pull(band, 0.5)), 0.02)
            await synth.breathe()
            XCTAssertGreaterThan(loudest(pull(band, 1.2)), 0.02, "a second without a word isn’t the end of a race")
            await synth.breathe()
            _ = pull(band, 1.5)
            XCTAssertLessThan(loudest(pull(band, 0.2)), 0.001)
        }
    }

    /// A game that's put on and started by the same thumb gets one lamp. Two at once is one that's twice as loud.
    @MainActor func testOneLampForAGameThatsPutOnAndStartedAtOnce() async throws {
        let players = room(1)
        try await listen(with: ["on": Self.click, "off": Self.click]) { synth, band in
            var engine = ArcadeEngine(lessons: [], today: 1, seed: 1)
            _ = engine.apply(.jamTogglePlay, from: players[1].id, players: players, lessons: [], today: 1)
            synth.hear([], in: world(engine, players, .jam), game: nil)
            let cues = engine.apply(.jamTogglePlay, from: players[1].id, players: players, lessons: [], today: 1)
            synth.hear(cues, by: players[1].id, in: world(engine, players, .jam), game: .jam)
            let lamp = loudest(pull(band, 0.2))
            XCTAssertGreaterThan(lamp, 0.2)
            XCTAssertLessThan(lamp, 0.5)
        }
    }

    /// A loop that's too small to be one, and a sound card that asks a long way ahead. Neither's the end of anything.
    func testALoopOfTwoSamplesAndACardThatAsksAhead() {
        let mixer = Mixer(most: 64, level: 1, crowded: true), tiny = Mixer.Sample(left: [0.5, -0.5], right: [0.5, -0.5], rate: 96_000).ready(.loop)
        var left = [Float](repeating: 0, count: 1_024), right = left
        mixer.bed("tiny", tiny, volume: 1, side: 0, loops: true, over: 0.001)
        for i in 0..<20 {
            mixer.render(1_024, at: 5 + Double(i) * 1_024 / 48_000, asked: 5 + Double(i - 1) * 1_024 / 48_000, &left, &right)
            XCTAssertTrue(left.allSatisfy { $0.isFinite && abs($0) < 0.51 })
        }
        XCTAssertEqual(mixer.reach, 2 * 1_024 / 48_000, accuracy: 0.001)
    }

    /// A tenth of a second at a time, and how loud each of them ends up. Everything in these is one long flat note.
    private func tenths(_ mixer: Mixer, _ many: Int) -> [Float] {
        (0..<many).map { _ in
            var left = [Float](repeating: 0, count: 480), right = left
            for _ in 0..<10 { mixer.render(480, &left, &right) }
            return left[479]
        }
    }
    private func flat(_ loud: Float, _ seconds: Double = 5) -> Mixer.Sample {
        let some = [Float](repeating: loud, count: Int(seconds * Self.rate))
        return Mixer.Sample(left: some, right: some, rate: Self.rate)
    }

    /// The piano's one note at a time, but three at once is a chord, and all of it stays until there's another.
    func testAChordStaysTogether() {
        let mixer = Mixer(most: 64, level: 1, crowded: true)
        for i in 0..<3 { mixer.strike(flat(0.1), volume: 1, bend: 1, side: 0, after: Double(i) * 0.01, whose: 1, atOnce: 1, letsGo: 0.005) }
        mixer.strike(flat(0.1), volume: 1, bend: 1, side: 0, after: 0.35, whose: 1, atOnce: 1, letsGo: 0.005)
        for (was, loud) in zip(tenths(mixer, 5), [0.3, 0.3, 0.3, 0.1, 0.1]) { XCTAssertEqual(was, Float(loud), accuracy: 0.002) }
    }

    /// There's a hand on it after a bit, even if nobody plays another.
    func testAHandComesDownByItself() {
        let mixer = Mixer(most: 64, level: 1, crowded: true)
        mixer.strike(flat(0.4), volume: 1, bend: 1, side: 0, hand: (after: 0.25, quickly: 0.01))
        for (was, loud) in zip(tenths(mixer, 4), [0.4, 0.4, 0, 0]) { XCTAssertEqual(was, Float(loud), accuracy: 0.01) }
    }

    /// While the crowd's at its loudest everybody else is turned down, and then they come back. A tune isn't turned down for anybody.
    func testEverybodyMakesWay() {
        let mixer = Mixer(most: 64, level: 1, crowded: true)
        mixer.strike(flat(0.4), volume: 1, bend: 1, side: 0)
        mixer.strike(flat(0), volume: 1, bend: 1, side: 0, clears: (to: 0.5, when: 0.2...0.4))
        for (was, loud) in zip(tenths(mixer, 15).enumerated().filter { [0, 1, 3, 14].contains($0.offset) }.map(\.element), [0.4, 0.4, 0.2, 0.4]) { XCTAssertEqual(was, Float(loud), accuracy: 0.01) }
        mixer.strike(flat(0.2), volume: 1, bend: 1, side: 0, clears: (to: 1, when: 0...0))
        mixer.strike(flat(0), volume: 1, bend: 1, side: 0, clears: (to: 0.5, when: 0...1))
        XCTAssertEqual(tenths(mixer, 2)[1], 0.4, accuracy: 0.01)
    }

    /// The sound card stops asking for a second and a half, and then carries on. What was struck in between isn't all let out at once.
    func testNothingPilesUpWhileTheCardIsntAsking() {
        let mixer = Mixer(most: 64, level: 1, crowded: true), knock = Mixer.Sample(left: Self.click, right: Self.click, rate: 48_000)
        var left = [Float](repeating: 0, count: 512), right = left
        mixer.render(512, at: 10, asked: 10, &left, &right)
        for i in 0..<40 { mixer.strike(knock, volume: 1, bend: 1, side: 0, at: 10.1 + Double(i) * 0.03) }
        mixer.strike(knock, volume: 1, bend: 1, side: 0)
        mixer.strike(knock, volume: 1, bend: 1, side: 0, at: 11.6)
        mixer.render(512, at: 11.5, asked: 11.5, &left, &right)
        XCTAssertLessThan(left.map(abs).max() ?? 1, 0.001)
        XCTAssertEqual(mixer.busy.waiting, 1, "the one that’s still to come is still to come")
    }
}
