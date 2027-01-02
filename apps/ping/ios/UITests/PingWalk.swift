import XCTest
import UIKit

/// Walks through the four plates in a simulator the way a person would, and keeps a picture of each.
/// It is the only place the app is actually run before somebody holds a phone with it on.
/// Each plate has a test of its own, so one wrong thing doesn't hide the rest.
/// Lines that start PINGWALK are printed so the run can be read from its log.
final class PingWalk: XCTestCase {
    override func setUpWithError() throws {
        continueAfterFailure = true
    }

    // MARK: Plate 01

    @MainActor
    func test1PressAndHold() throws {
        let app = opened()
        let circle = app.buttons["Send a ping"]
        XCTAssertTrue(circle.waitForExistence(timeout: 40), "the circle is on the first screen")
        let before = count(circle)
        note("first open", circle.value)
        keep("01-first-open")

        let noun = app.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH %@", "Today's Office Noun: ")).firstMatch
        XCTAssertTrue(noun.waitForExistence(timeout: 6), "VoiceOver is told who's at the desk")
        note("at the desk", noun.label)

        circle.tap()
        XCTAssertTrue(wait(circle, until: NSPredicate(format: "value BEGINSWITH %@", "\(before + 1) today.")), "one press is one ping")
        note("after one press", circle.value)
        keep("02-pressed-once")

        circle.press(forDuration: 0.9)
        _ = wait(circle, until: NSPredicate(format: "value CONTAINS %@", "a long one."))
        note("after a long press", circle.value)
        XCTAssertTrue((circle.value as? String ?? "").hasPrefix("\(before + 2) today. a long one."), "holding it is one long ping, and not a short one as well")
        keep("03-a-long-one")
    }

    // MARK: Plate 02

    @MainActor
    func test2Later() throws {
        let app = opened()
        guard go(app, to: "Later"), let about = field(app, "What’s it about? You can leave it empty.") else { return }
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
            let came = cancel.waitForExistence(timeout: 12)
            note("the calendar page opened", came)
            keep("05-calendar")
            if came {
                cancel.tap()
                for words in ["Discard Changes", "Delete Event"] {
                    let sure = app.buttons[words]
                    if sure.waitForExistence(timeout: 2) { sure.tap() }
                }
            }
        }

        let off = app.buttons["Take it off"]
        guard off.waitForExistence(timeout: 8) else { return XCTFail("there was nothing to take off") }
        off.tap()
        XCTAssertTrue(app.staticTexts["Taken off."].waitForExistence(timeout: 6), "taking it off says so")
    }

    // MARK: Plate 03

    @MainActor
    func test3Lamp() throws {
        let app = opened()
        guard go(app, to: "Lamp"), let word = field(app, "A word to flash in Morse") else { return }
        word.tap()
        word.typeText("hi\n")
        app.buttons["Flash it"].tap()
        let code = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "HI")).firstMatch
        XCTAssertTrue(code.waitForExistence(timeout: 6), "the word is shown in Morse")
        note("the lamp says", code.exists ? code.label : "nothing")
        keep("06-lamp")
        let stop = app.buttons["Stop"]
        note("the lamp can be stopped while it runs", stop.exists)
        XCTAssertTrue(wait(stop, until: NSPredicate(format: "exists == false"), seconds: 12), "the lamp finishes by itself")
    }

    // MARK: Plate 04

    @MainActor
    func test4Send() throws {
        let app = opened()
        guard go(app, to: "Send"), let name = field(app, "What do they call you?"), let words = field(app, "A few words, or none") else { return }
        name.tap()
        if let already = name.value as? String, !already.isEmpty, already != name.placeholderValue {
            name.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: already.count))
        }
        name.typeText("Sam\n")
        words.tap()
        words.typeText("lunch?\n")
        let made = "https://officenoun.xyz/ping/#p=1.U2Ft.bHVuY2g_"
        let link = app.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR value == %@", made, made)).firstMatch
        XCTAssertTrue(link.waitForExistence(timeout: 6), "the link is the one the web page makes for the same name and words")
        XCTAssertTrue(app.buttons["Send the link"].exists, "and it can be sent")
        keep("07-send")
    }

    // MARK: One arriving

    @MainActor
    func test5OneArrives() throws {
        let app = opened()
        XCTAssertTrue(app.buttons["Send a ping"].waitForExistence(timeout: 40))
        let from = app.staticTexts["A ping from Sam"]

        // The way most people will get one in: copy what somebody sent, then press Paste on the pink plate.
        UIPasteboard.general.string = "look at this https://officenoun.xyz/ping/#p=1.U2Ft.bHVuY2g_"
        if go(app, to: "Send") {
            let paste = app.buttons["Paste"]
            if paste.waitForExistence(timeout: 10) {
                note("paste can be pressed", paste.isEnabled)
                paste.tap()
            } else {
                XCTFail("there's no Paste button")
            }
        }
        let pasted = from.waitForExistence(timeout: 12)
        note("a pasted link arrived", pasted)
        XCTAssertTrue(pasted, "a pasted link opens the first plate with who it says it's from")
        XCTAssertTrue(app.staticTexts["They say: lunch?"].exists, "and what they said")
        keep("08-arrived")

        let hear = app.buttons["Hear it"]
        if hear.exists {
            hear.tap()
            let circle = app.buttons["Send a ping"]
            _ = wait(circle, until: NSPredicate(format: "value CONTAINS %@", "it's for you."))
            let heard: Any? = circle.exists ? circle.value : "the circle is off the screen"
            note("after hearing it", heard)
        } else {
            XCTFail("there was nothing to hear")
        }
        let away = app.buttons["Put it away"]
        if away.exists { away.tap() }
        note("the card was put away", !from.exists)

        // The app's own kind of link, opened the way the phone opens any link.
        if let arriving = URL(string: "officenounping://ping#p=1.U2Ft.bHVuY2g_") {
            XCUIDevice.shared.system.open(arriving)
            let sure = XCUIApplication(bundleIdentifier: "com.apple.springboard").buttons["Open"]
            let askedFirst = sure.waitForExistence(timeout: 6)
            note("the phone asked before opening the app's own link", askedFirst)
            if askedFirst { sure.tap() }
            let linked = from.waitForExistence(timeout: 12)
            note("the app's own link arrived", linked)
            XCTAssertTrue(linked, "the app's own kind of link opens the first plate too")
            keep("09-arrived-by-link")
        }
        XCTAssertEqual(app.state, .runningForeground, "and it's still running")
    }

    // MARK: Large text

    /// The same four plates with the text at one of the largest sizes, for the pictures. No word should be broken in two.
    @MainActor
    func test6AtALargeTextSize() throws {
        let app = XCUIApplication()
        app.launchArguments += ["-UIPreferredContentSizeCategoryName", "UICTContentSizeCategoryAccessibilityXL"]
        app.launch()
        XCTAssertTrue(app.buttons["Send a ping"].waitForExistence(timeout: 40), "the circle is there at a large text size")
        keep("11-large-ping")
        for (plate, picture) in [("Later", "12-large-later"), ("Lamp", "13-large-lamp"), ("Send", "14-large-send")] {
            if go(app, to: plate) {
                sleep(1)
                keep(picture)
            }
        }
    }

    // MARK: Helpers

    @MainActor
    private func opened() -> XCUIApplication {
        let app = XCUIApplication()
        app.launch()
        return app
    }

    /// Today's count, read from what VoiceOver would say about the circle.
    @MainActor
    private func count(_ circle: XCUIElement) -> Int {
        Int((circle.value as? String ?? "").split(separator: " ").first ?? "") ?? 0
    }

    @MainActor
    private func go(_ app: XCUIApplication, to plate: String) -> Bool {
        let chip = app.buttons[plate]
        guard chip.waitForExistence(timeout: 40) else {
            XCTFail("\(plate) can't be reached")
            return false
        }
        chip.tap()
        return true
    }

    /// A box to type in, found by the name VoiceOver reads for it. If it isn't there, say what is.
    @MainActor
    private func field(_ app: XCUIApplication, _ name: String) -> XCUIElement? {
        let box = app.textFields[name]
        if box.waitForExistence(timeout: 10) { return box }
        let there = app.textFields.allElementsBoundByIndex.map { "label \"\($0.label)\" placeholder \"\($0.placeholderValue ?? "")\"" }
        note("boxes on the screen", there)
        XCTFail("no box is called \(name)")
        return nil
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
