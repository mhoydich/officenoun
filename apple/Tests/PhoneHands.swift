import ObjectiveC
import UIKit
import XCTest

/// Only for looking at Apple's folding phone. Nothing in here goes into the app.
final class PhoneHands: XCTestCase {
    override func setUp() { continueAfterFailure = true }
    private var said: [String] = []
    @MainActor private func say(_ words: String) { said.append(words) }
    @MainActor private func keep(_ app: XCUIApplication, _ name: String) {
        let shot = XCUIScreen.main.screenshot(), kept = XCTAttachment(data: shot.pngRepresentation, uniformTypeIdentifier: "public.png")
        (kept.name, kept.lifetime) = ("tv-\(name)", .keepAlways)
        add(kept)
        note(app, name)
    }
    @MainActor private func note(_ app: XCUIApplication, _ name: String) {
        say("== \(name): window \(app.windows.firstMatch.frame), screen \(XCUIScreen.main.screenshot().image.size), way up \(XCUIDevice.shared.orientation.rawValue)")
        for button in app.buttons.allElementsBoundByIndex.prefix(40) { say("   \(button.label.contains(", by ") ? "a picture" : button.label) \(button.frame)") }
    }
    @MainActor private func go(_ app: XCUIApplication, _ link: String, _ wait: UInt32 = 5) { app.open(URL(string: "officenoun://\(link)")!); sleep(wait) }

    @MainActor func testWhatItLooksLike() {
        for one in [XCUIDevice.self, object_getClass(XCUIDevice.self)!] as [AnyClass] {
            var count: UInt32 = 0
            if let all = class_copyMethodList(one, &count) { for i in 0..<Int(count) { let name = NSStringFromSelector(method_getName(all[i])); if ["old", "osture", "inge", "isplay", "rient", "lid"].contains(where: name.contains) { say("device: \(name)") } } }
        }
        let app = XCUIApplication()
        app.launch()
        XCTAssertTrue(app.buttons["The owl"].waitForExistence(timeout: 60))
        note(app, "the room")
        for way in [UIDeviceOrientation.portrait, .landscapeLeft] {
            XCUIDevice.shared.orientation = way
            sleep(3)
            let up = way == .portrait ? "up" : "side"
            note(app, "the room \(up)")
            for link in ["colleagues", "lecture", "track", "hours", "play/owl", "play/field", "play/here", "magazine", "magazine/7"] {
                go(app, link, link == "play/owl" ? 7 : 5)
                keep(app, "duo-\(up)-" + link.replacingOccurrences(of: "/", with: "-"))
            }
            for link in ["films", "desk", "map"] { go(app, link); note(app, "\(link) \(up)") }
        }
        XCUIDevice.shared.orientation = .portrait
        let notes = XCTAttachment(string: said.joined(separator: "\n"))
        (notes.name, notes.lifetime) = ("tv-duo-notes", .keepAlways)
        add(notes)
    }
}
