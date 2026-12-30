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
