import UIKit
import XCTest

/// Real fingers on a real screen, walking round the museum that's open tonight. It needs the internet, like a visitor does.
final class PhoneHands: XCTestCase {
    override func setUp() { continueAfterFailure = false }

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
        XCTAssertTrue(back.waitForExistence(timeout: 5), "one swipe, one picture on, and he stays where he was")
        // A door's not something you can step up to, so walk on through it.
        if app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'The door to room'")).firstMatch.exists { app.swipeLeft(); sleep(1) }

        let middle = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.34)), stepBack = app.buttons["step back"]
        middle.tap()
        XCTAssertTrue(stepBack.waitForExistence(timeout: 5), "touch the picture and you’re in front of it")
        let hours = app.buttons["After hours. Games for a real room"]
        XCTAssertTrue(hours.waitForNonExistence(timeout: 3), "what you can’t see isn’t there; \(only(app))")
        app.pinch(withScale: 2.4, velocity: 2)
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label ENDSWITH 'very close'")).firstMatch.waitForExistence(timeout: 5), "two fingers take you right into it; \(only(app))")
        XCTAssertTrue(stepBack.waitForNonExistence(timeout: 3), "and then there’s only the picture; \(only(app))")
        middle.tap()
        XCTAssertTrue(stepBack.waitForExistence(timeout: 5), "touch it and you’ve got the card back; \(only(app))")
        app.pinch(withScale: 0.4, velocity: -2)
        XCTAssertTrue(stepBack.waitForNonExistence(timeout: 5), "two fingers walk you back out; \(only(app))")
        // He may be catching you up at this very moment, so it's one question and not two.
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label IN {'The owl', 'Go back to the owl'}")).firstMatch.waitForExistence(timeout: 10), only(app))
        if let there = try? back.snapshot().frame { app.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: there.midX, dy: there.midY)).tap() }
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: 8), "and back with him")
    }

    @MainActor func testTheOwlHasAMapAndYouHaveAPass() {
        let app = enter()
        app.buttons["The owl"].tap()
        let close = app.buttons["close leaflet"]
        XCTAssertTrue(close.waitForExistence(timeout: 8))
        XCTAssertTrue(app.staticTexts["you"].exists || app.staticTexts.matching(NSPredicate(format: "label CONTAINS 'you'")).firstMatch.exists)
        close.tap()
        XCTAssertTrue(app.buttons["You"].waitForExistence(timeout: 8))
        app.buttons["You"].tap()
        XCTAssertTrue(app.staticTexts["visitor’s pass"].waitForExistence(timeout: 8))
        app.swipeDown(velocity: .fast)
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: 8))
    }

    @MainActor func testSomebodyGetsTheOwl() {
        let app = enter()
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'After hours'")).firstMatch.tap()
        let poster = app.buttons.matching(NSPredicate(format: "label CONTAINS 'wake the owl'")).firstMatch, goodnight = app.buttons["Goodnight"]
        XCTAssertTrue(poster.waitForExistence(timeout: 8))
        poster.tap()
        XCTAssertTrue(goodnight.waitForExistence(timeout: 8), "he tells you how it goes")
        goodnight.tap()
        XCTAssertTrue(goodnight.waitForNonExistence(timeout: 5), "and drops off")
        // Sooner or later a finger lands on him while he's asleep.
        let middle = app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        for _ in 0..<60 where !goodnight.exists { middle.tap(); sleep(1) }
        XCTAssertTrue(goodnight.exists, "somebody got him")
        app.buttons["Back to the museum"].tap()
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: 15), "and he's back at work")
    }

    /// Nobody gets stuck in a game.
    @MainActor func testYouCanLeaveEveryGame() {
        let app = enter()
        for name in ["wake the owl", "air field", "new here"] {
            app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'After hours'")).firstMatch.tap()
            let poster = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", name)).firstMatch, out = app.buttons["Back to the museum"]
            XCTAssertTrue(poster.waitForExistence(timeout: 8), "\(name); \(only(app))")
            poster.tap()
            XCTAssertTrue(out.waitForExistence(timeout: 12), "a way out of \(name); \(only(app))")
            out.tap()
            XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: 15), "and back from \(name); \(only(app))")
        }
    }

    @MainActor func testTheWayOutIsThroughTheGiftShop() {
        let app = enter()
        app.buttons["The owl"].tap()
        let coin = app.buttons["one coin, not for sale, flick it"]
        XCTAssertTrue(app.buttons["close leaflet"].waitForExistence(timeout: 8))
        for _ in 0..<40 where !coin.isHittable { app.swipeUp(velocity: .fast) }
        XCTAssertTrue(coin.isHittable, "at the foot of his map; \(only(app))")
        coin.tap()
        let counter = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'A coin'")).firstMatch
        XCTAssertTrue(counter.waitForExistence(timeout: 10), only(app))
        sleep(2)
        counter.tap()
        let said = app.descendants(matching: .any).matching(NSPredicate(format: "label == 'heads.' OR label == 'tails.'")).firstMatch
        XCTAssertTrue(said.waitForExistence(timeout: 8), "it comes down one way or the other")
        app.buttons["Back to the museum"].tap()
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: 15), only(app))
    }

    @MainActor func testItsATelevisionOnItsSide() {
        let app = enter(), room = app.buttons["Back to the room"], close = app.buttons["close leaflet"]
        // An iPad stays upright, so there it's behind its button.
        if UIDevice.current.model.hasPrefix("iPad") {
            app.buttons["Watch it on television"].tap()
            XCTAssertTrue(room.waitForExistence(timeout: 10), only(app))
            room.tap()
            return XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: 15), only(app))
        }
        app.buttons["The owl"].tap()
        XCTAssertTrue(close.waitForExistence(timeout: 8))
        XCUIDevice.shared.orientation = .landscapeLeft
        XCTAssertFalse(room.waitForExistence(timeout: 3), "not while you’re reading the map")
        close.tap()
        XCTAssertTrue(room.waitForExistence(timeout: 10), "put the map down and there’s the television; \(only(app))")
        XCUIDevice.shared.orientation = .portrait
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: 15), only(app))
    }
}
