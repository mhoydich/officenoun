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
        app.pinch(withScale: 2.4, velocity: 2)
        sleep(1)
        app.pinch(withScale: 0.3, velocity: -2)
        sleep(1)
        if stepBack.exists { stepBack.tap() }
        XCTAssertTrue(app.buttons["The owl"].exists || back.waitForExistence(timeout: 5))
        if back.exists { back.tap() }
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

    @MainActor func testItsATelevisionOnItsSide() {
        let app = enter()
        XCUIDevice.shared.orientation = .landscapeLeft
        let room = app.buttons["Back to the room"]
        XCTAssertTrue(room.waitForExistence(timeout: 10))
        XCUIDevice.shared.orientation = .portrait
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: 15))
    }
}
