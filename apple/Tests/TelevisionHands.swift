import XCTest

/// A thumb on a real remote. Nobody can touch a television, so this is the only way to know the light goes where the thumb sends it.
final class TelevisionHands: XCTestCase {
    @MainActor private var remote: XCUIRemote { .shared }
    /// Sometimes the Mac this runs on is busy. It only takes this long if it's never going to happen.
    private let ages: TimeInterval = 40
    /// Everything before this is somebody else's screen.
    private var inside = false
    override func setUp() { continueAfterFailure = false }
    @MainActor override func tearDown() async throws { if inside, (testRun?.totalFailureCount ?? 0) > 0 { picture("stopped-" + name.filter(\.isLetter)) } }

    /// Straight to the wall with the four posters on it.
    @MainActor private func enter() -> XCUIApplication {
        let app = XCUIApplication()
        app.launch()
        app.open(URL(string: "officenoun://play")!)
        XCTAssertTrue(app.buttons["room.derby"].waitForExistence(timeout: 90), "the wall; \(all(app))")
        inside = true
        return app
    }

    /// What the remote's on. There has to be something at every moment, or a television stops sending us the presses.
    @MainActor private func on(_ app: XCUIApplication) -> String {
        app.buttons.matching(NSPredicate(format: "hasFocus == true")).allElementsBoundByIndex.first?.identifier ?? ""
    }
    @MainActor private func lit(_ app: XCUIApplication, _ start: String, _ when: String) {
        let there = app.buttons.matching(NSPredicate(format: "hasFocus == true AND identifier BEGINSWITH %@", start)).firstMatch
        XCTAssertTrue(there.waitForExistence(timeout: ages), "\(when): the remote's on “\(on(app))” and not on \(start); \(all(app))")
    }
    @MainActor private func all(_ app: XCUIApplication) -> String { "there was " + app.buttons.allElementsBoundByIndex.prefix(100).map(\.identifier).joined(separator: ", ") }

    /// One way, until it gets there.
    @MainActor private func go(_ way: XCUIRemote.Button, to name: String, most: Int, _ app: XCUIApplication) {
        var been = [on(app)]
        while been.last != name, been.count <= most { remote.press(way); usleep(250_000); been.append(on(app)) }
        XCTAssertEqual(been.last, name, "went " + been.joined(separator: " → "))
    }
    /// Everywhere it goes, one way, until it won't go any further.
    @MainActor private func walk(_ way: XCUIRemote.Button, most: Int, _ app: XCUIApplication) -> [String] {
        var been = [on(app)]
        while been.count <= most {
            remote.press(way)
            usleep(250_000)
            let here = on(app)
            if here == been.last { break }
            been.append(here)
        }
        return been
    }

    @MainActor private func picture(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        (shot.name, shot.lifetime) = ("tv-" + name, .keepAlways)
        add(shot)
    }

    @MainActor func testTheWall() {
        let app = enter()
        lit(app, "room.derby", "just come in")
        picture("wall")
        XCTAssertEqual(walk(.right, most: 6, app), ["room.derby", "room.jam", "room.bells", "room.quiz"])
        picture("wall-end")
        XCTAssertEqual(walk(.left, most: 6, app), ["room.quiz", "room.bells", "room.jam", "room.derby"])
        remote.press(.up)
        remote.press(.down)
        lit(app, "room.", "after going up and down a wall with nothing above it or below it")
        remote.press(.menu)
        XCTAssertTrue(app.buttons["tab-Play"].waitForExistence(timeout: ages), "and back to the television; \(all(app))")
    }

    @MainActor func testARace() {
        let app = enter(), again = app.buttons["race.again"]
        remote.press(.select)
        lit(app, "race.horse.", "in the stable")
        XCTAssertEqual(Set(walk(.right, most: 8, app) + walk(.left, most: 8, app)).filter { $0.hasPrefix("race.horse.") }.count, 6, "six of them, and you can get to every one")
        picture("stable")
        remote.press(.select)
        lit(app, "race.go", "once you’ve picked")
        picture("picked")
        remote.press(.select)
        sleep(2)
        picture("gate")
        for i in 0..<200 where !again.exists {
            remote.press(.select)
            if i % 8 == 3 { picture("race-\(i)") }
            XCTAssertFalse(on(app).isEmpty && !again.exists, "somewhere to press, all the way round")
        }
        lit(app, "race.again", "at the end")
        picture("winner")
        remote.press(.menu)
        lit(app, "room.", "back at the wall")
    }

    @MainActor func testTheLights() {
        let app = enter()
        go(.right, to: "room.jam", most: 3, app)
        remote.press(.select)
        lit(app, "lights.", "at the building")
        picture("lights")
        // Every floor from the street, and every window along the ground floor.
        let up = walk(.up, most: 8, app)
        XCTAssertTrue(up.last?.hasPrefix("lights.4.") == true, "up to the top: " + up.joined(separator: " → "))
        let down = walk(.down, most: 9, app)
        XCTAssertEqual(down.filter { $0.split(separator: ".").count == 3 }.count, 5, "down past all five floors: " + down.joined(separator: " → "))
        XCTAssertEqual(down.last?.split(separator: ".").count, 2, "and out into the street: " + down.joined(separator: " → "))
        let street = Set(walk(.left, most: 8, app) + walk(.right, most: 8, app))
        for word in ["play", "slower", "faster", "tune", "out"] { XCTAssertTrue(street.contains("lights." + word), "\(word), along the street: " + street.sorted().joined(separator: ", ")) }
        picture("street")
        remote.press(.up)
        lit(app, "lights.0.", "back at the ground floor")
        XCTAssertGreaterThanOrEqual(Set(walk(.left, most: 18, app) + walk(.right, most: 18, app)).count, 16, "all the way along")
        remote.press(.select)
        remote.press(.playPause)
        sleep(1)
        picture("lights-stopped")
        remote.press(.menu)
        lit(app, "room.", "back at the wall")
    }

    @MainActor func testTheBells() {
        let app = enter()
        go(.right, to: "room.bells", most: 4, app)
        remote.press(.select)
        lit(app, "bells.start", "before anybody’s started")
        picture("bells")
        remote.press(.select)
        sleep(1)
        picture("bells-listen")
        for i in 0..<24 {
            XCTAssertFalse(on(app).isEmpty, "somewhere to press, all the way through")
            remote.press(i % 3 == 2 ? .right : .select)
            if i % 6 == 5 { picture("bells-\(i)") }
            usleep(400_000)
        }
        remote.press(.menu)
        lit(app, "room.", "back at the wall")
    }

    @MainActor func testTheQuestions() {
        let app = enter(), again = app.buttons["quiz.again"]
        go(.right, to: "room.quiz", most: 5, app)
        remote.press(.select)
        lit(app, "quiz.start", "before the first question")
        picture("quiz")
        remote.press(.select)
        lit(app, "quiz.", "the first question")
        XCTAssertTrue(app.buttons["quiz.3"].waitForExistence(timeout: ages), all(app))
        var been = Set([on(app)])
        for way in [XCUIRemote.Button.right, .down, .left, .up] { remote.press(way); usleep(250_000); been.insert(on(app)) }
        XCTAssertEqual(been, ["quiz.0", "quiz.1", "quiz.2", "quiz.3"], "round all four plates")
        picture("quiz-question")
        remote.press(.select)
        sleep(2)
        picture("quiz-answer")
        for i in 0..<220 where !again.exists {
            XCTAssertFalse(on(app).isEmpty && !again.exists, "somewhere to press, all the way through")
            if i % 6 == 0 { remote.press(.select) }
            sleep(1)
        }
        lit(app, "quiz.again", "at the end")
        picture("quiz-end")
        remote.press(.menu)
        lit(app, "room.", "back at the wall")
    }
}
