import CoreImage
import UIKit
import XCTest

/// A real television and two real phones, all on one Mac, playing together. Everything else we've got only ever asks one of them at a time.
/// The television opens its door, and after that it keeps its hands to itself: whatever happens on it, a phone did. `Tools/party.sh` has all three of them round.
/// They leave each other notes on a table, because the one thing a test can't do is look up.
final class Party: XCTestCase {
    private let table = URL(fileURLWithPath: ProcessInfo.processInfo.environment["OFFICE_TABLE"] ?? "/nowhere")
    private let seat = ProcessInfo.processInfo.environment["OFFICE_SEAT"] ?? ""
    /// It only takes this long if it's never going to happen.
    private let ages: TimeInterval = 90
    override func setUp() { continueAfterFailure = false }
    @MainActor override func tearDown() async throws {
        guard (testRun?.totalFailureCount ?? 0) > 0 else { return }
        picture("stopped")
        // Nobody has to wait for somebody who isn't coming.
        note("over")
    }

    /// The app, told where the table is. The television leaves a note on it saying which door it's behind, because a simulator can't look round the network.
    @MainActor private func officeNoun() -> XCUIApplication {
        let app = XCUIApplication()
        app.launchEnvironment["OFFICE_TABLE"] = table.path
        return app
    }

    // MARK: Notes, and what it looked like

    private func note(_ name: String, _ words: String = "") { try? words.write(to: table.appendingPathComponent(name), atomically: true, encoding: .utf8) }
    private func read(_ name: String) -> String? { try? String(contentsOf: table.appendingPathComponent(name), encoding: .utf8) }
    private func hear(_ name: String, within time: TimeInterval) throws -> String {
        let until = Date().addingTimeInterval(time)
        while Date() < until {
            if let words = read(name) { return words }
            try XCTSkipIf(read("over") != nil, "somebody else had to stop")
            usleep(200_000)
        }
        return try XCTUnwrap(read(name), "\(seat) waited for “\(name)”, and it never came")
    }
    /// In the order they happened, whoever took them. None of the museum's, because what's on its walls is the artists' and these get passed about.
    @MainActor private var inside = false
    @MainActor private func picture(_ name: String) {
        guard inside else { return }
        let screen = XCUIScreen.main.screenshot().image, format = UIGraphicsImageRendererFormat()
        // A television's is far bigger than anybody needs to see what went on, and there are hundreds of them.
        format.scale = screen.size.width > 1000 ? 0.75 : 2
        format.opaque = true
        let paint = UIGraphicsImageRenderer(size: screen.size, format: format).jpegData(withCompressionQuality: 0.72) { _ in screen.draw(at: .zero) }
        try? paint.write(to: table.appendingPathComponent(String(format: "%.1f-%@-%@.jpg", Date().timeIntervalSince1970, seat, name)), options: .atomic)
    }

    #if os(tvOS)
    @MainActor func testTheTelevisionHasCompany() throws {
        let app = officeNoun()
        for door in ["door", "door-again"] {
            app.launch()
            app.open(URL(string: "officenoun://play")!)
            XCTAssertTrue(app.buttons["room.derby"].waitForExistence(timeout: ages), "the wall")
            inside = true
            // Off the screen, like anybody's camera would.
            var link: String?
            for _ in 0..<45 where link == nil { link = square(); if link == nil { sleep(1) } }
            picture(door)
            note(door, try XCTUnwrap(link, "nobody could read the square on the television"))
            // And from here on it's the phones.
            let until = Date().addingTimeInterval(2700), end = door == "door" ? "turn-it-off" : "goodnight"
            while Date() < until, read(end) == nil, read("over") == nil { picture("room"); sleep(3) }
            XCTAssertNotNil(read(end) ?? read("over"), "nobody ever went home")
            picture("last")
            app.terminate()
            try? FileManager.default.removeItem(at: table.appendingPathComponent("door.json"))
            if read("over") != nil { return }
        }
    }

    /// It's for anybody's browser. These two have got the app, so they take the same letters and number to its own door.
    @MainActor private func square() -> String? {
        guard let screen = CIImage(image: XCUIScreen.main.screenshot().image) else { return nil }
        let camera = CIDetector(ofType: CIDetectorTypeQRCode, context: nil, options: [CIDetectorAccuracy: CIDetectorAccuracyHigh])
        let squares = camera?.features(in: screen).compactMap { ($0 as? CIQRCodeFeature)?.messageString } ?? []
        return squares.compactMap { said in
            guard said.hasPrefix("http://"), let key = said.split(separator: "#").last, key.count == 10 else { return said.hasPrefix("officenoun://join/") ? said : nil }
            return "officenoun://join/\(key.prefix(4))/\(key.suffix(6))"
        }.first
    }
    #else
    private var first: Bool { seat == "one" }
    private var other: String { first ? "two" : "one" }
    /// Both of you have got this far.
    private func together(_ name: String) throws { note(name + "-" + seat); _ = try hear(name + "-" + other, within: 400) }

    private static let horses = ["True Copper", "Second Coffee", "Reply All", "Casual Friday", "Out of Office", "Paper Jam", "Per My Last Email", "Lost Badge", "Fire Drill", "The Other Monday", "Snack Drawer", "Quick Question"]
    private static let places = ["first.", "second.", "third.", "fourth.", "fifth.", "sixth."]

    /// An iPad blows an iPhone app up, and only the window knows by how much.
    @MainActor private func glass(_ app: XCUIApplication, _ x: Double, _ y: Double) -> XCUICoordinate { app.windows.firstMatch.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)) }
    @MainActor private func button(_ app: XCUIApplication, _ start: String) -> XCUIElement { app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", start)).firstMatch }
    @MainActor private func thing(_ app: XCUIApplication, _ words: [String]) -> XCUIElement { app.descendants(matching: .any).matching(NSPredicate(format: "label IN %@", words)).firstMatch }
    @MainActor private func only(_ app: XCUIApplication) -> String { "\(seat) only saw: " + app.descendants(matching: .any).allElementsBoundByIndex.map(\.label).filter { !$0.isEmpty }.prefix(60).joined(separator: " | ") }
    @MainActor private func press(_ app: XCUIApplication, _ name: String, _ why: String) {
        let it = button(app, name)
        XCTAssertTrue(it.waitForExistence(timeout: ages), "\(why); \(only(app))")
        it.tap()
    }
    /// The first of you puts it on, and it's on for both of you.
    @MainActor private func on(_ app: XCUIApplication, _ game: String) {
        guard first else { return }
        press(app, "Another game", "a way to something else")
        press(app, game, "all four of them")
    }

    @MainActor func testAPhoneComesRound() throws {
        let app = officeNoun(), link = try hear("door", within: 600)
        if first {
            // The camera's read the square, and the app wasn't even open.
            app.open(try XCTUnwrap(URL(string: link)))
        } else {
            // This one came in the front way, and it's got to look for it and be told the number.
            app.launch()
            press(app, "After hours", "the way to the games")
            let poster = app.buttons.matching(NSPredicate(format: "label CONTAINS 'look up'")).firstMatch
            XCTAssertTrue(poster.waitForExistence(timeout: ages), only(app))
            poster.tap()
            press(app, "look for it", "he offers")
            number(app, link)
            let name = app.textFields["Your name"]
            XCTAssertTrue(name.waitForExistence(timeout: ages), only(app))
            name.tap()
            name.typeText("Grandma Jo\n")
        }
        XCTAssertTrue(button(app, "that’s me").waitForExistence(timeout: ages), "in, and who are you; \(only(app))")
        inside = true
        picture("you")
        button(app, "that’s me").tap()

        try race(app)
        try lights(app)
        try bells(app)
        try questions(app)

        // Somebody's had a message. The television keeps your seat.
        if !first {
            XCUIDevice.shared.press(.home)
            sleep(5)
            app.activate()
            XCTAssertTrue(button(app, "again").waitForExistence(timeout: ages), "back where you were; \(only(app))")
            picture("back")
        }
        try together("seated")
        // One of you goes home. Then somebody turns the television off, and the other one ought to be told.
        if first {
            inside = false
            app.buttons["Back to the museum"].tap()
            XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: ages), only(app))
            sleep(4)
            note("turn-it-off")
            return
        }
        _ = try hear("turn-it-off", within: 240)
        XCTAssertTrue(button(app, "look again").waitForExistence(timeout: ages), "he’s lost the television, and says so; \(only(app))")
        picture("lost")
        let anew = try hear("door-again", within: 300)
        XCTAssertNotEqual(link, anew, "it gets a new number every time it’s opened")
        // The old room isn't there any more, so he'll say that before he finds you the new one.
        for _ in 0..<4 where !app.buttons["Rub one out"].exists {
            if button(app, "look again").waitForExistence(timeout: 20) { button(app, "look again").tap() }
            if app.buttons["Rub one out"].waitForExistence(timeout: 20) { break }
        }
        number(app, anew)
        press(app, "that’s me", "in the new room")
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label IN %@", Self.horses)).firstMatch.waitForExistence(timeout: ages), only(app))
        picture("new-room")
        sleep(3)
        note("goodnight")
    }

    /// Six brass keys' worth, read off the television.
    @MainActor private func number(_ app: XCUIApplication, _ link: String) {
        XCTAssertTrue(app.buttons["Rub one out"].waitForExistence(timeout: ages), "he’s found it, and wants the number; \(only(app))")
        inside = true
        picture("number")
        for digit in link.suffix(6) { app.buttons[String(digit)].tap() }
    }

    @MainActor private func race(_ app: XCUIApplication) throws {
        let stable = app.buttons.matching(NSPredicate(format: "label IN %@", Self.horses)), again = button(app, "again")
        XCTAssertTrue(stable.firstMatch.waitForExistence(timeout: ages), "six horses; \(only(app))")
        XCTAssertEqual(stable.count, 6)
        try together("sat")
        picture("stable")
        stable.element(boundBy: first ? 1 : 4).tap()
        XCTAssertTrue(button(app, "they’re off").waitForExistence(timeout: ages), "he’s yours; \(only(app))")
        try together("picked")
        sleep(1)
        picture("yours")
        if first { button(app, "they’re off").tap() }
        let drum = app.descendants(matching: .any)["Drum"]
        XCTAssertTrue(drum.waitForExistence(timeout: ages), "they’re running; \(only(app))")
        for i in 0..<60 where !again.exists {
            for x in [0.3, 0.7] { glass(app, x, 0.62).tap() }
            if i % 3 == 1 { picture("race") }
        }
        XCTAssertTrue(again.waitForExistence(timeout: ages), "everybody’s home; \(only(app))")
        let came = thing(app, Self.places)
        XCTAssertTrue(came.waitForExistence(timeout: ages), only(app))
        note("place-" + seat, came.label)
        picture("home")
        XCTAssertNotEqual(try hear("place-" + other, within: 120), came.label, "two horses, two places")
        try together("raced")
    }

    @MainActor private func lights(_ app: XCUIApplication) throws {
        on(app, "el segundo jam")
        let holding = button(app, "You’ve got the")
        XCTAssertTrue(holding.waitForExistence(timeout: ages), "something to play; \(only(app))")
        let mine = holding.label
        note("holding-" + seat, mine)
        XCTAssertNotEqual(try hear("holding-" + other, within: 120), mine, "a different one each")
        for _ in 0..<3 {
            glass(app, 0.5, 0.86).press(forDuration: 0.05, thenDragTo: glass(app, 0.5, 0.3))
            picture("glass")
        }
        holding.tap()
        XCTAssertTrue(holding.waitForExistence(timeout: ages))
        XCTAssertNotEqual(holding.label, mine, "and you can swap")
        try together("played")
    }

    @MainActor private func bells(_ app: XCUIApplication) throws {
        on(app, "desk bell choir")
        let mine = app.descendants(matching: .any).matching(NSPredicate(format: "label MATCHES 'The .+ bell'"))
        XCTAssertTrue(mine.firstMatch.waitForExistence(timeout: ages), "your bells; \(only(app))")
        let names = Set(mine.allElementsBoundByIndex.map(\.label)).sorted().joined(separator: ", ")
        note("bells-" + seat, names)
        let theirs = try hear("bells-" + other, within: 120)
        XCTAssertTrue(Set(names.components(separatedBy: ", ")).isDisjoint(with: theirs.components(separatedBy: ", ")), "nobody’s got anybody else’s: \(names); \(theirs)")
        picture("bells")
        if first { press(app, "play us a tune", "he’ll start it") }
        XCTAssertTrue(button(app, "play us a tune").waitForNonExistence(timeout: ages), only(app))
        sleep(3)
        for i in 0..<8 {
            mine.element(boundBy: i % max(1, mine.count)).coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
            if i % 3 == 0 { picture("ring") }
        }
        try together("rung")
    }

    @MainActor private func questions(_ app: XCUIApplication) throws {
        on(app, "office blitz")
        let ask = button(app, "ask us something"), again = button(app, "again")
        XCTAssertTrue(ask.waitForExistence(timeout: ages), only(app))
        try together("ready")
        if first { ask.tap() }
        XCTAssertTrue(button(app, "A, ").waitForExistence(timeout: ages), "four plates; \(only(app))")
        var answered = 0
        for i in 0..<240 where !again.exists {
            let plate = button(app, first ? "B, " : "C, ")
            if plate.exists, plate.isEnabled { plate.tap(); answered += 1; picture("plates") } else if i % 4 == 0 { picture("told") }
            usleep(300_000)
        }
        XCTAssertTrue(again.waitForExistence(timeout: ages), "all eight of them; \(only(app))")
        XCTAssertGreaterThanOrEqual(answered, 7, "you got to answer them")
        picture("podium")
        try together("clever")
    }
    #endif
}
