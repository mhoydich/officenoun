import XCTest

/// Walks through the four plates in a simulator the way a person would, and keeps a picture of each.
/// It is the only place the app is actually run before somebody holds a phone with it on.
/// Lines that start PINGWALK are printed so the run can be read from its log.
final class PingWalk: XCTestCase {
    override func setUpWithError() throws {
        // One wrong thing shouldn't hide the rest: the walk carries on and says everything it found.
        continueAfterFailure = true
    }

    @MainActor
    func test1TheFourPlates() throws {
        let app = XCUIApplication()
        app.launch()

        // Plate 01: the circle.
        let circle = app.buttons["Send a ping"]
        XCTAssertTrue(circle.waitForExistence(timeout: 40), "the circle is on the first screen")
        note("first open", circle.value)
        XCTAssertEqual(circle.value as? String, "None yet today")
        keep("01-first-open")

        circle.tap()
        XCTAssertTrue(wait(circle, until: NSPredicate(format: "value BEGINSWITH %@", "1 today.")), "one press is one ping")
        note("after one press", circle.value)
        keep("02-pressed-once")

        circle.press(forDuration: 0.9)
        _ = wait(circle, until: NSPredicate(format: "value CONTAINS %@", "a long one."))
        note("after a long press", circle.value)
        XCTAssertTrue((circle.value as? String ?? "").hasPrefix("2 today. a long one."), "holding it is one long ping, and not a short one as well")
        keep("03-a-long-one")

        // Plate 02: later.
        app.buttons["Later"].tap()
        let about = app.textFields["What’s it about? You can leave it empty."]
        XCTAssertTrue(about.waitForExistence(timeout: 10), "the later plate has its box")
        about.tap()
        about.typeText("the oven\n")
        app.buttons["in 20 minutes"].tap()

        let phone = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let allow = phone.buttons["Allow"]
        let asked = allow.waitForExistence(timeout: 12)
        note("the phone asked about notifications", asked)
        if asked { allow.tap() }

        let set = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "It's set for")).firstMatch
        XCTAssertTrue(set.waitForExistence(timeout: 12), "it says when the ping is set for")
        note("later says", set.exists ? set.label : "nothing")
        let row = app.staticTexts.matching(NSPredicate(format: "label ENDSWITH %@", "· the oven")).firstMatch
        XCTAssertTrue(row.waitForExistence(timeout: 6), "the ping that was asked for is listed with its words")
        note("the list says", row.exists ? row.label : "nothing")
        keep("04-later")

        // The calendar page is Apple's. It's enough that it opens and can be put away.
        let calendar = app.buttons["Put it in my calendar"]
        if calendar.waitForExistence(timeout: 4) {
            calendar.tap()
            let cancel = app.buttons["Cancel"]
            let opened = cancel.waitForExistence(timeout: 12)
            note("the calendar page opened", opened)
            keep("05-calendar")
            if opened {
                cancel.tap()
                for words in ["Discard Changes", "Delete Event"] {
                    let sure = app.buttons[words]
                    if sure.waitForExistence(timeout: 2) { sure.tap() }
                }
            }
        }

        let off = app.buttons["Take it off"]
        if off.waitForExistence(timeout: 8) {
            off.tap()
            XCTAssertTrue(app.staticTexts["Taken off."].waitForExistence(timeout: 6), "taking it off says so")
        } else {
            XCTFail("there was nothing to take off")
        }

        // Plate 03: the lamp.
        app.buttons["Lamp"].tap()
        let word = app.textFields["A word to flash in Morse"]
        XCTAssertTrue(word.waitForExistence(timeout: 10), "the lamp plate has its box")
        word.tap()
        word.typeText("hi\n")
        app.buttons["Flash it"].tap()
        let code = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "HI")).firstMatch
        XCTAssertTrue(code.waitForExistence(timeout: 6), "the word is shown in Morse")
        note("the lamp says", code.exists ? code.label : "nothing")
        keep("06-lamp")
        let stop = app.buttons["Stop"]
        note("the lamp can be stopped", stop.exists)
        XCTAssertTrue(wait(stop, until: NSPredicate(format: "exists == false"), seconds: 12), "the lamp finishes by itself")

        // Plate 04: somebody else.
        app.buttons["Send"].tap()
        let name = app.textFields["What do they call you?"]
        XCTAssertTrue(name.waitForExistence(timeout: 10), "the send plate has its boxes")
        name.tap()
        name.typeText("Sam\n")
        let words = app.textFields["A few words, or none"]
        words.tap()
        words.typeText("lunch?\n")
        let made = "https://officenoun.xyz/ping/#p=1.U2Ft.bHVuY2g_"
        let link = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR value == %@", made, made)).firstMatch
        XCTAssertTrue(link.waitForExistence(timeout: 6), "the link is the one the web page makes for the same name and words")
        XCTAssertTrue(app.buttons["Send the link"].exists, "and it can be sent")
        keep("07-send")

        // A ping arriving, by the app's own kind of link.
        if let arriving = URL(string: "officenounping://ping#p=1.U2Ft.bHVuY2g_") {
            app.open(arriving)
            let from = app.staticTexts["A ping from Sam"]
            XCTAssertTrue(from.waitForExistence(timeout: 12), "a link opens the first plate with who it says it's from")
            XCTAssertTrue(app.staticTexts["They say: lunch?"].exists, "and what they said")
            keep("08-arrived")
            let hear = app.buttons["Hear it"]
            if hear.exists {
                hear.tap()
                let after = app.buttons["Send a ping"]
                _ = wait(after, until: NSPredicate(format: "value CONTAINS %@", "it's for you."))
                note("after hearing it", after.value)
            }
        }
        XCTAssertEqual(app.state, .runningForeground, "and it's still running at the end")
    }

    /// The same four plates with the text at one of the largest sizes, for the pictures. Nothing should be cut off.
    @MainActor
    func test2AtALargeTextSize() throws {
        let app = XCUIApplication()
        app.launchArguments += ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityXL"]
        app.launch()
        XCTAssertTrue(app.buttons["Send a ping"].waitForExistence(timeout: 40), "the circle is there at a large text size")
        keep("11-large-ping")
        for (plate, picture) in [("Later", "12-large-later"), ("Lamp", "13-large-lamp"), ("Send", "14-large-send")] {
            let chip = app.buttons[plate]
            XCTAssertTrue(chip.waitForExistence(timeout: 6), "\(plate) can still be reached")
            chip.tap()
            sleep(1)
            keep(picture)
        }
    }

    @MainActor
    private func wait(_ element: XCUIElement, until wanted: NSPredicate, seconds: TimeInterval = 6) -> Bool {
        XCTWaiter().wait(for: [XCTNSPredicateExpectation(predicate: wanted, object: element)], timeout: seconds) == .completed
    }

    @MainActor
    private func keep(_ name: String) {
        let picture = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        picture.name = name
        picture.lifetime = .keepAlways
        add(picture)
    }

    private func note(_ what: String, _ found: Any?) {
        print("PINGWALK \(what): \(found.map { "\($0)" } ?? "nothing")")
    }
}
