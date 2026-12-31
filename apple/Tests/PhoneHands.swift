import UIKit
import XCTest

/// Real fingers on a real screen, walking round the museum that's open tonight. It needs the internet, like a visitor does.
final class PhoneHands: XCTestCase {
    override func setUp() { continueAfterFailure = false }
    /// Sometimes the Mac this runs on is busy. It only takes this long if it's never going to happen.
    private let ages: TimeInterval = 30
    /// An iPad blows an iPhone app up, and only the window knows by how much. The app's own idea of where it is points at the wallpaper.
    @MainActor private func glass(_ app: XCUIApplication) -> XCUIElement { app.windows.firstMatch }

    @MainActor private func enter() -> XCUIApplication {
        let app = XCUIApplication()
        app.launch()
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: 60), "the lamp comes on")
        return app
    }

    /// What there was to press, for when something should have been and wasn't.
    @MainActor private func only(_ app: XCUIApplication) -> String { "only saw: " + app.buttons.allElementsBoundByIndex.map(\.label).filter { !$0.contains(", by ") }.joined(separator: ", ") }

    @MainActor func testWalkStepUpAndComeBack() {
        let app = enter(), back = app.buttons["Go back to the owl"]
        XCTAssertFalse(back.exists)
        app.swipeLeft()
        XCTAssertTrue(back.waitForExistence(timeout: ages), "one swipe, one picture on, and he stays where he was")
        // A door's not something you can step up to, so walk on through it.
        if app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'The door to room'")).firstMatch.exists { app.swipeLeft(); sleep(1) }

        let middle = glass(app).coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.34)), stepBack = app.buttons["step back"]
        middle.tap()
        XCTAssertTrue(stepBack.waitForExistence(timeout: ages), "touch the picture and you’re in front of it")
        let hours = app.buttons["After hours. Games for a real room"]
        XCTAssertTrue(hours.waitForNonExistence(timeout: ages), "what you can’t see isn’t there; \(only(app))")
        glass(app).pinch(withScale: 2.4, velocity: 2)
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label ENDSWITH 'very close'")).firstMatch.waitForExistence(timeout: ages), "two fingers take you right into it; \(only(app))")
        XCTAssertTrue(stepBack.waitForNonExistence(timeout: ages), "and then there’s only the picture; \(only(app))")
        middle.tap()
        XCTAssertTrue(stepBack.waitForExistence(timeout: ages), "touch it and you’ve got the card back; \(only(app))")
        glass(app).pinch(withScale: 0.4, velocity: -2)
        XCTAssertTrue(stepBack.waitForNonExistence(timeout: ages), "two fingers walk you back out; \(only(app))")
        // He may be catching you up at this very moment, so it's one question and not two.
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label IN {'The owl', 'Go back to the owl'}")).firstMatch.waitForExistence(timeout: ages), only(app))
        if let there = try? back.snapshot().frame { app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: there.midX, dy: there.midY)).tap() }
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: ages), "and back with him")
    }

    @MainActor func testTheOwlHasAMapAndYouHaveAPass() {
        let app = enter()
        app.buttons["The owl"].tap()
        let close = app.buttons["close leaflet"]
        XCTAssertTrue(close.waitForExistence(timeout: ages))
        XCTAssertTrue(app.staticTexts["you"].exists || app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'you'")).firstMatch.exists)
        close.tap()
        XCTAssertTrue(app.buttons["You"].waitForExistence(timeout: ages))
        app.buttons["You"].tap()
        XCTAssertTrue(app.staticTexts["visitor’s pass"].waitForExistence(timeout: ages))
        app.swipeDown(velocity: .fast)
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: ages))
    }

    /// One step back from the picture there's a desk, with the room you were in on a screen.
    @MainActor func testOneStepBackIsTheFrontDesk() {
        let app = enter(), room = app.buttons["Back to the room"], owl = app.buttons["The owl"]
        XCTAssertFalse(room.exists)
        app.buttons["The front desk"].tap()
        XCTAssertTrue(room.waitForExistence(timeout: ages), only(app))
        XCTAssertTrue(owl.waitForNonExistence(timeout: ages), "he’s on a screen now, and you can’t press him; \(only(app))")
        for name in ["The Walls, channel two", "You’re number", "Today’s paper"] {
            XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", name)).firstMatch.waitForExistence(timeout: ages), "\(name); \(only(app))")
        }
        room.tap()
        XCTAssertTrue(owl.waitForExistence(timeout: ages), only(app))
        XCTAssertTrue(room.waitForNonExistence(timeout: ages), "it’s gone when you have; \(only(app))")
        // Nobody has to find a button. Down's always been back.
        app.swipeDown()
        XCTAssertTrue(room.waitForExistence(timeout: ages), "pull down and you’re there; \(only(app))")
        room.tap()
        XCTAssertTrue(owl.waitForExistence(timeout: ages), only(app))
        // And if you pinch the whole room, it goes where you're putting it.
        glass(app).pinch(withScale: 0.4, velocity: -2)
        XCTAssertTrue(room.waitForExistence(timeout: ages), "two fingers put the room on the desk; \(only(app))")
    }

    /// There's a way out of every room off the desk, and it's back to the desk.
    @MainActor func testYouCanLeaveEveryRoomOffTheDesk() {
        let app = enter(), room = app.buttons["Back to the room"]
        app.buttons["The front desk"].tap()
        XCTAssertTrue(room.waitForExistence(timeout: ages), only(app))
        for name in ["colleagues", "lecture hall", "films", "the track"] {
            let door = app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", name + ",")).firstMatch, out = app.buttons["Back to the desk"]
            XCTAssertTrue(door.waitForExistence(timeout: ages), "\(name); \(only(app))")
            door.tap()
            XCTAssertTrue(out.waitForExistence(timeout: ages), "a way out of \(name); \(only(app))")
            // A finger lands in the middle of whatever a thing says it is. If the lamp says it's the whole room, that's the wrong place.
            // On a phone that folds, the corner's this side of the clock and the camera.
            XCTAssertTrue(out.frame.width < glass(app).frame.width * 0.25 && out.frame.midX > glass(app).frame.width * 0.7, "in \(name) the lamp says it's \(out.frame)")
            out.tap()
            XCTAssertTrue(room.waitForExistence(timeout: ages), "and back from \(name); \(only(app))")
        }
    }

    /// A flick's for the next film. Pulling one about and letting go of it isn't touching it, so it doesn't play.
    @MainActor func testAFlickGoesToTheNextFilm() {
        let app = enter(), out = app.buttons["Back to the desk"]
        func showing(_ number: Int) -> XCUIElement { app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "\(number) of ")).firstMatch }
        app.buttons["The front desk"].tap()
        let door = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'films,'")).firstMatch
        XCTAssertTrue(door.waitForExistence(timeout: ages), only(app))
        door.tap()
        XCTAssertTrue(showing(1).waitForExistence(timeout: ages), "the first film; \(only(app))")
        glass(app).swipeLeft()
        XCTAssertTrue(showing(2).waitForExistence(timeout: ages), "one flick, one film on; \(only(app))")
        // The one you've flicked away is still there, off the edge of the glass.
        let posters = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'play '")).allElementsBoundByIndex
        guard let name = posters.first(where: { glass(app).frame.contains(CGPoint(x: $0.frame.midX, y: $0.frame.midY)) })?.label else { return XCTFail("no poster; \(only(app))") }
        let poster = app.buttons[name], from = poster.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.3))
        from.press(forDuration: 0, thenDragTo: from.withOffset(CGVector(dx: 0, dy: 60)), withVelocity: .slow, thenHoldForDuration: 0.4)
        sleep(2)
        XCTAssertTrue(out.exists && showing(2).exists, "letting go of a poster isn’t touching it; \(only(app))")
        poster.tap()
        XCTAssertTrue(out.waitForNonExistence(timeout: ages), "and a touch puts the film on; \(only(app))")
    }

    @MainActor func testSomebodyGetsTheOwl() {
        let app = enter()
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'After hours'")).firstMatch.tap()
        let poster = app.buttons.matching(NSPredicate(format: "label CONTAINS 'wake the owl'")).firstMatch, goodnight = app.buttons["Goodnight"]
        XCTAssertTrue(poster.waitForExistence(timeout: ages))
        poster.tap()
        XCTAssertTrue(goodnight.waitForExistence(timeout: ages), "he tells you how it goes")
        goodnight.tap()
        XCTAssertTrue(goodnight.waitForNonExistence(timeout: ages), "and drops off")
        // Sooner or later a finger lands on him while he's asleep.
        let middle = glass(app).coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        for _ in 0..<60 where !goodnight.exists { middle.tap(); sleep(1) }
        XCTAssertTrue(goodnight.exists, "somebody got him; \(only(app))")
        app.buttons["Back to the museum"].tap()
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: ages), "and he's back at work")
    }

    /// You nod, usually. A touch does as well, for anybody who'd rather, and it has to get past the whole of the rest of the app.
    @MainActor func testNewHereGoesByTouch() {
        let app = enter()
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'After hours'")).firstMatch.tap()
        let poster = app.buttons.matching(NSPredicate(format: "label CONTAINS 'new here'")).firstMatch, start = app.buttons["Start"], got = app.buttons["Got it"]
        XCTAssertTrue(poster.waitForExistence(timeout: ages))
        poster.tap()
        XCTAssertTrue(start.waitForExistence(timeout: ages), only(app))
        sleep(1)
        glass(app).coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.7)).tap()
        XCTAssertTrue(got.waitForExistence(timeout: ages), "somebody touched it and nobody came; \(only(app))")
    }

    /// Nobody gets stuck in a game.
    @MainActor func testYouCanLeaveEveryGame() {
        let app = enter()
        for name in ["wake the owl", "air field", "new here", "look up"] {
            app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'After hours'")).firstMatch.tap()
            let poster = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", name)).firstMatch, out = app.buttons["Back to the museum"]
            XCTAssertTrue(poster.waitForExistence(timeout: ages), "\(name); \(only(app))")
            poster.tap()
            XCTAssertTrue(out.waitForExistence(timeout: ages), "a way out of \(name); \(only(app))")
            out.tap()
            XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: ages), "and back from \(name); \(only(app))")
        }
    }

    @MainActor func testTheWayOutIsThroughTheGiftShop() {
        let app = enter()
        app.buttons["The owl"].tap()
        let coin = app.buttons["one coin, not for sale, flick it"]
        XCTAssertTrue(app.buttons["close leaflet"].waitForExistence(timeout: ages))
        for _ in 0..<40 where !coin.isHittable { app.swipeUp(velocity: .fast) }
        XCTAssertTrue(coin.isHittable, "at the foot of his map; \(only(app))")
        coin.tap()
        let counter = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'A coin'")).firstMatch
        XCTAssertTrue(counter.waitForExistence(timeout: ages), only(app))
        sleep(2)
        counter.tap()
        let said = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'heads.' OR label == 'tails.'")).firstMatch
        XCTAssertTrue(said.waitForExistence(timeout: ages), "it comes down one way or the other")
        app.buttons["Back to the museum"].tap()
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: ages), only(app))
    }

    @MainActor func testTheresAMagazineByTheWayOut() {
        let app = enter()
        app.buttons["The owl"].tap()
        let take = app.buttons["one magazine, free, the winter issue, take one"], out = app.buttons["Back to the museum"]
        XCTAssertTrue(app.buttons["close leaflet"].waitForExistence(timeout: ages))
        for _ in 0..<40 where !take.isHittable { app.swipeUp(velocity: .fast) }
        XCTAssertTrue(take.isHittable, "at the foot of his map; \(only(app))")
        take.tap()
        func page(_ number: Int) -> XCUIElement { app.descendants(matching: .any).matching(NSPredicate(format: "label == %@", "page \(number) of 16")).firstMatch }
        XCTAssertTrue(page(1).waitForExistence(timeout: ages), "it comes up the table; \(only(app))")
        /// Takes the paper by one edge and pulls it nearly to the other. On a phone that folds, the paper stops at the clock and the camera, and so does the way out.
        func turn(_ on: Bool) {
            let all = glass(app).frame, right = (out.frame.maxX - out.frame.width * 0.2 - all.minX) / all.width
            func edge(_ far: Bool) -> XCUICoordinate { glass(app).coordinate(withNormalizedOffset: CGVector(dx: far ? right : 0.05, dy: 0.6)) }
            edge(on).press(forDuration: 0.1, thenDragTo: edge(!on))
        }
        sleep(1)
        turn(true)
        XCTAssertTrue(page(2).waitForExistence(timeout: ages), "it turns; \(only(app))")
        turn(true)
        XCTAssertTrue(page(3).waitForExistence(timeout: ages), "and again; \(only(app))")
        turn(false)
        XCTAssertTrue(page(2).waitForExistence(timeout: ages), "and back; \(only(app))")
        turn(false)
        XCTAssertTrue(page(1).waitForExistence(timeout: ages), "to the cover; \(only(app))")
        app.buttons["exits, page 11"].tap()
        XCTAssertTrue(page(11).waitForExistence(timeout: ages), "a long way at once; \(only(app))")
        for next in 12...14 {
            turn(true)
            XCTAssertTrue(page(next).waitForExistence(timeout: ages), "on to \(next); \(only(app))")
        }
        // There's no name at the top of this one. That corner's only the edge of the paper, and it's one page back. A thumb's as far in as a thumb is, however wide the paper.
        page(14).coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: 25, dy: 21)).tap()
        XCTAssertTrue(page(13).waitForExistence(timeout: ages), "it went a lot further than that; \(only(app))")
        out.tap()
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: ages), only(app))
    }

    @MainActor func testItsATelevisionOnItsSide() {
        let app = enter(), room = app.buttons["Back to the room"], close = app.buttons["close leaflet"]
        // On its side an iPad's only a wider room, so there it's behind its button.
        if UIDevice.current.model.hasPrefix("iPad") {
            XCUIDevice.shared.orientation = .landscapeLeft
            defer { XCUIDevice.shared.orientation = .portrait }
            XCTAssertFalse(room.waitForExistence(timeout: 3), "you’re still in the room; \(only(app))")
            app.buttons["Watch it on television"].tap()
            XCTAssertTrue(room.waitForExistence(timeout: ages), only(app))
            room.tap()
            return XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: ages), only(app))
        }
        let upright = glass(app).frame.size, folds = upright.width > upright.height * 0.6
        app.buttons["The owl"].tap()
        XCTAssertTrue(close.waitForExistence(timeout: ages))
        XCUIDevice.shared.orientation = .landscapeLeft
        XCTAssertFalse(room.waitForExistence(timeout: 3), "not while you’re reading the map")
        close.tap()
        // One that folds won't always turn over because a test asks it to. If it hasn't, there's nothing to see.
        if folds, !room.waitForExistence(timeout: ages) {
            print("note: it's still \(glass(app).frame.size), and it was \(upright)")
            XCTAssertEqual(glass(app).frame.size, upright, "it’s on its side with no television; \(only(app))")
            XCUIDevice.shared.orientation = .portrait
            return XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: ages), only(app))
        }
        XCTAssertTrue(room.waitForExistence(timeout: ages), "put the map down and there’s the television; \(only(app))")
        XCUIDevice.shared.orientation = .portrait
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: ages), only(app))
    }
}
