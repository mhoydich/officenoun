import XCTest
import SwiftUI
import UIKit
import AVFoundation
import AVKit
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
    #endif
}
