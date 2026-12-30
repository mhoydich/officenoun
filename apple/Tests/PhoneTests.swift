import AVFoundation
import Metal
import os
import SwiftUI
import UIKit
import XCTest
@testable import OfficeNoun

/// Runs inside the finished app, on the phone it was built for, with nothing from the internet.
final class PhoneTests: XCTestCase {
    private var resources: URL { get throws { try XCTUnwrap(Bundle.main.resourceURL) } }
    private func library() throws -> StationLibrary { try StationLibrary(directory: resources.appendingPathComponent("Station")) }
    private func phone() throws -> URL { try resources.appendingPathComponent("Phone") }

    /// A museum with our own drawings on the walls: two rooms, and the clock wherever we like.
    @MainActor private func museum(at moment: Date, folder: URL) throws -> Museum {
        let kinds = Picture.Kind.allCases
        let rooms = (0..<2).map { room in
            (0..<Round.perRoom).map { place in
                let i = room * Round.perRoom + place
                return Picture(id: "p\(i)", name: "Picture \(i)", by: "Somebody \(i % 5)", kind: kinds[i % kinds.count], gift: false, line: "it’s number \(i).", know: "they made it.",
                               words: i == 0 ? "three two one go" : nil, year: 2026, site: URL(string: "https://example.com"), page: URL(string: "https://officenoun.xyz"),
                               small: URL(string: "https://officenoun.xyz/wall/art/p\(i).webp")!, large: nil, width: [400, 300, 640][i % 3], height: [400, 500, 280][i % 3])
            }
        }
        let gallery = Gallery(rooms: rooms, round: Round(stretches: [.init(trip: 0, shift: 0, rooms: 2)]), read: moment)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        try JSONEncoder().encode(gallery).write(to: folder.appendingPathComponent("gallery.json"))
        let began = Date()
        let museum = Museum(store: GalleryStore(folder: folder), clock: { moment.addingTimeInterval(Date().timeIntervalSince(began)) })
        for picture in rooms.joined() { museum.art.hang(Self.drawing(picture.width, picture.height), for: picture.small) }
        return museum
    }

    @MainActor private static func drawing(_ width: Int, _ height: Int) -> CGImage {
        UIGraphicsImageRenderer(size: CGSize(width: width, height: height)).image { page in
            UIColor(red: 0.85, green: 0.45, blue: 0.2, alpha: 1).setFill()
            page.fill(CGRect(x: 0, y: 0, width: width, height: height))
        }.cgImage!
    }

    private func folder() -> URL { FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true) }
    /// Three seconds into the fourth picture of a room, by the owl's clock.
    private var midPicture: Date { Round.start(of: 34 * 20 + 4).addingTimeInterval(Round.delay + 3) }

    // MARK: What's in the box

    @MainActor func testEverythingTheMuseumNeedsIsInTheApp() throws {
        let library = try library()
        XCTAssertEqual(library.lessons.count, 36)
        for lesson in library.lessons {
            let card = try XCTUnwrap(library.art("cards/" + lesson.card, maxPixels: 600), lesson.card)
            XCTAssertGreaterThan(card.height, 300)
        }
        Look.bringFonts(from: try phone())
        XCTAssertNotNil(UIFont(name: "Jost-Medium", size: 20))
        XCTAssertNotNil(UIFont(name: "Jost-Bold", size: 20))
        let sounds = try phone().appendingPathComponent("Sounds")
        let score = try JSONDecoder().decode(Score.self, from: Data(contentsOf: sounds.appendingPathComponent("Score.json")))
        for (name, notes) in score.tunes {
            let tune = try AVAudioPlayer(contentsOf: sounds.appendingPathComponent(name + ".m4a"))
            XCTAssertEqual(tune.duration, Round.each, accuracy: 0.2, name)
            XCTAssertTrue(notes.count > 8 && notes.allSatisfy { $0.at >= 0 && $0.at < tune.duration }, name)
            XCTAssertTrue(try XCTUnwrap(score.glass[name], name).allSatisfy(Band.keys.contains), "\(name) wants a glass we haven’t got")
        }
        // They take turns, and between them every one of them gets played.
        let band = Sounds(folder: sounds), turns = Picture.Kind.allCases.flatMap { kind in (0..<12).map { band.tune(for: kind, turn: $0) } }
        XCTAssertEqual(Set(turns), Set(score.tunes.keys))
        XCTAssertTrue(Picture.Kind.allCases.allSatisfy { band.tune(for: $0, turn: 0) == $0.rawValue })
        // Everything the code can ask for has a file, and there isn't a file that nobody asks for.
        let small = Small.allCases.flatMap(\.files) + Band.keys.map { "glass-\($0)" } + score.tunes.keys, asked = Set(small.map { $0 + ".m4a" } + ["air.wav", "nothing.wav", "Score.json"])
        let there = Set(try FileManager.default.contentsOfDirectory(at: sounds, includingPropertiesForKeys: nil, options: .skipsHiddenFiles).map(\.lastPathComponent))
        XCTAssertEqual(asked.subtracting(there), [], "there’s no file for these")
        XCTAssertEqual(there.subtracting(asked), [], "nobody asks for these")
        for name in there.subtracting(["Score.json"]) { XCTAssertNoThrow(try AVAudioPlayer(contentsOf: sounds.appendingPathComponent(name)), name) }
        XCTAssertEqual(try AVAudioPlayer(contentsOf: sounds.appendingPathComponent("nothing.wav")).duration, 0.25, accuracy: 0.01)
        XCTAssertNotNil(Bundle.main.url(forResource: "PrivacyInfo", withExtension: "xcprivacy"))
        let plugins = try XCTUnwrap(Bundle.main.builtInPlugInsURL)
        XCTAssertTrue(FileManager.default.fileExists(atPath: plugins.appendingPathComponent("OfficeNounWidget.appex/Roster.json").path), "the widget brings its own list of visitors")
    }

    @MainActor func testEverybodyCanWalkAndBlink() throws {
        Cast.folder = try phone()
        Cast.roster = try library().roster
        let owl = try XCTUnwrap(Cast.owl)
        for pose in [owl.standing, owl.left, owl.right, owl.glasses, owl.lids] { XCTAssertEqual(pose?.width, 384) }
        for day in [1, 60, 127, 128, 400] {
            let visitor = try XCTUnwrap(Cast.visitor(on: day), "day \(day)")
            XCTAssertTrue(visitor.standing != nil && visitor.left != nil && visitor.right != nil, "day \(day)")
            // The first ten were drawn in one piece, so there's no taking their glasses off.
            XCTAssertEqual(visitor.glasses != nil, day > 10, "day \(day)")
        }
    }

    // MARK: The light

    @MainActor func testTheLightIsBuiltAndPaints() async throws {
        let built = await AirPainter.kit.value
        guard let kit = built else {
            // A machine with no graphics card at all still opens the museum. A phone always has one.
            return XCTAssertNil(MTLCreateSystemDefaultDevice(), "the light didn’t compile")
        }
        let plan = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: AirPainter.format, width: 201, height: 437, mipmapped: false)
        plan.usage = [.renderTarget, .shaderRead]
        plan.storageMode = .shared
        let paper = try XCTUnwrap(kit.device.makeTexture(descriptor: plan)), painter = AirPainter(kit: kit)
        func brightness(lit: Bool) -> Float {
            let hung = AirScene.Hung(place: 1, box: CGRect(x: 40, y: 200, width: 320, height: 320), bulb: CGPoint(x: 200, y: 174), half: 50, lit: lit, wall: SIMD3(0.3, 0.2, 0.4), still: nil)
            let scene = AirScene(size: CGSize(width: 402, height: 874), floor: 790, you: 1, hung: [hung])
            for frame in 0..<3 { painter.paint(scene, Breeze(), headroom: 1, onto: paper, at: 100 + Double(frame) * 3 + (lit ? 0 : 30)) { $0.commit(); $0.waitUntilCompleted() } }
            var row = [Float16](repeating: 0, count: 201 * 4)
            paper.getBytes(&row, bytesPerRow: 201 * 8, from: MTLRegionMake2D(0, 91, 201, 1), mipmapLevel: 0)
            return row.enumerated().filter { $0.offset % 4 != 3 }.reduce(0) { $0 + Float($1.element) }
        }
        let on = brightness(lit: true), off = brightness(lit: false)
        XCTAssertGreaterThan(on, 1)
        XCTAssertLessThan(off, on * 0.4)

        // The light moves and the pictures don't. Whatever you do to the room, nothing lands on one of them.
        let breeze = Breeze(), art = CGRect(x: 40, y: 200, width: 320, height: 320), now = CACurrentMediaTime()
        breeze.tilt = SIMD2(0.9, -0.7)
        for spot in [CGPoint(x: 200, y: 360), CGPoint(x: 30, y: 210), CGPoint(x: 300, y: 540)] { breeze.ring(at: spot) }
        breeze.finger = (CGPoint(x: 200, y: 400), CGSize(width: 900, height: -400))
        breeze.notes = try JSONDecoder().decode([Score.Note].self, from: Data("[[0,1,80]]".utf8))
        breeze.tune = now
        let hung = AirScene.Hung(place: 1, box: art, bulb: CGPoint(x: 200, y: 174), half: 50, lit: true, wall: SIMD3(0.3, 0.2, 0.4), still: Self.drawing(320, 320))
        var most: Float16 = 0, beside: Float16 = 0
        for frame in 0..<40 {
            painter.paint(AirScene(size: CGSize(width: 402, height: 874), floor: 790, you: 1, hung: [hung]), breeze, headroom: 2, onto: paper, at: now + Double(frame) / 20) { $0.commit(); $0.waitUntilCompleted() }
            var inside = [Float16](repeating: 0, count: 158 * 158 * 4), under = [Float16](repeating: 0, count: 158 * 4)
            paper.getBytes(&inside, bytesPerRow: 158 * 8, from: MTLRegionMake2D(21, 101, 158, 158), mipmapLevel: 0)
            paper.getBytes(&under, bytesPerRow: 158 * 8, from: MTLRegionMake2D(21, 268, 158, 1), mipmapLevel: 0)
            most = max(most, inside.max() ?? 0)
            beside = max(beside, under.max() ?? 0)
        }
        XCTAssertEqual(most, 0, "not a speck")
        XCTAssertGreaterThan(beside, 0.02, "and there’s plenty just underneath")
    }

    // MARK: The band

    @MainActor func testNobodyDoesAThingTheSameWayTwice() throws {
        let band = Band(folder: try phone().appendingPathComponent("Sounds")), steps = (0..<200).map { _ in band.play(.step) }
        XCTAssertEqual(Set(steps), Set(0..<8))
        for (last, next) in zip(steps, steps.dropFirst()) { XCTAssertNotEqual(last % 2, next % 2, "left, right, left, right") }
        for (last, next) in zip(steps, steps.dropFirst(2)) { XCTAssertNotEqual(last, next, "that foot did that one last time") }
        for small in Small.allCases where small.takes > 1 && small != .step {
            let takes = (0..<60).map { _ in band.play(small) }
            XCTAssertEqual(Set(takes), Set(0..<small.takes), small.rawValue)
            XCTAssertTrue(zip(takes, takes.dropFirst()).allSatisfy { $0 != $1 }, small.rawValue)
        }
    }

    /// You feel a thing when you hear it. Put another sound in, and this says which bumps have to move, and where its knocks are.
    @MainActor func testYouFeelItWhenYouHearIt() throws {
        let sounds = try phone().appendingPathComponent("Sounds")
        // The clock's second bump is the paper.
        let felt: [(Small, [Touch.Bump])] = [
            (.step, Touch.step), (.on, Touch.lamp), (.off, Touch.off), (.door, Touch.door), (.paper, Touch.paper), (.fold, Touch.fold), (.knock, Array(Touch.stamp.prefix(1))),
            (.hoot, Touch.hoot), (.ow, Touch.ow), (.saw, Touch.saw), (.stood, Touch.stood)
        ]
        XCTAssertEqual(Touch.landings.count, Small.clink.takes)
        var pairs = Array(zip(Small.clink.files, Touch.landings))
        for (small, bumps) in felt { pairs += small.files.map { ($0, bumps) } }
        for (name, bumps) in pairs {
            let file = try AVAudioFile(forReading: sounds.appendingPathComponent(name + ".m4a")), page = try XCTUnwrap(AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(file.length)))
            try file.read(into: page)
            let sound = UnsafeBufferPointer(start: try XCTUnwrap(page.floatChannelData)[0], count: Int(page.frameLength)), tick = Int(file.processingFormat.sampleRate / 500)
            // How much of it there is, every two thousandths of a second.
            let row: [Float] = stride(from: 0, to: sound.count - tick, by: tick).map { from in sound[from..<from + tick].reduce(0) { $0 + $1 * $1 } / Float(tick) }
            func much(_ from: Int, _ ticks: Int) -> Float { row[min(row.count, max(0, from))..<min(row.count, max(0, from + ticks))].reduce(0, +) / Float(ticks) }
            /// How much louder it suddenly gets. If it doesn't, that's 1 or less.
            func jump(_ at: Int) -> Float { (much(at, 5) / max(4e-6, much(at - 7, 6))).squareRoot() }
            let top = row.indices.map { much($0, 5) }.max() ?? 0
            let knocks = row.indices.filter { at in much(at, 5) > top / 150 && jump(at) > 1.5 && (max(0, at - 10)...at + 10).allSatisfy { jump($0) <= jump(at) } }.map { Double($0) / 500 }
            for bump in bumps {
                let at = Int((bump.at * 500).rounded())
                if bump.lasts > 0 {
                    XCTAssertGreaterThan(much(at, Int(bump.lasts * 500)), top / 16, "\(name): there’s nothing to hear from \(bump.at) for \(bump.lasts) s")
                } else {
                    XCTAssertGreaterThan((max(0, at - 6)...at + 6).map(jump).max() ?? 0, 1.2, "\(name): there’s a bump at \(bump.at) s and no knock. Its knocks are at \(knocks)")
                }
            }
        }
    }

    /// A finger on a glass is made up while it's playing, and each bit of it shoves the next. So it mustn't run away with itself, and it has to stop when it's told to.
    @MainActor func testAGlassOnlyHumsWhileItsRubbed() throws {
        var heard: Band?
        Band.byHand = { heard = $0 }
        defer { Band.byHand = nil }
        Band(folder: try phone().appendingPathComponent("Sounds")).insist()
        let band = try XCTUnwrap(heard)
        func loudest(_ seconds: Double) -> Float { let sound = band.pull(Int(seconds * Mixer.rate)); return (sound.left + sound.right).map(abs).max() ?? 0 }
        XCTAssertEqual(loudest(0.1), 0)
        // As low, as high and as loud as the games ever ask for, and a bit more.
        for key in stride(from: 50.0, through: 90, by: 4) {
            band.hum(key, 0.13)
            _ = loudest(0.5)
            let loud = loudest(0.2)
            XCTAssertTrue(loud > 0.03 && loud < 0.5, "\(key) is \(loud)")
        }
        band.hum(60, 0)
        _ = loudest(2)
        XCTAssertLessThan(loudest(0.1), 0.001, "it’s let go")
        band.buzz(0.035)
        XCTAssertGreaterThan(loudest(0.5), 0.01)
        band.hush()
        _ = loudest(0.5)
        XCTAssertLessThan(loudest(0.1), 0.001, "the lamp’s off")
    }

    // MARK: The round, and wandering off

    @MainActor func testYouGoWithTheOwlUntilYouDont() async throws {
        let walls = folder()
        defer { try? FileManager.default.removeItem(at: walls) }
        let museum = try museum(at: midPicture, folder: walls)
        var heard: [Museum.Cue] = []
        museum.tell = { heard.append($0) }
        let opening = Task { await museum.open() }
        for _ in 0..<60 where museum.asleep { try await Task.sleep(for: .milliseconds(100)) }
        XCTAssertFalse(museum.asleep, "the lamp comes on with the list the phone already has")
        XCTAssertTrue(museum.withOwl && museum.lit(museum.stop))
        XCTAssertNotNil(museum.says)
        XCTAssertTrue(heard.contains { if case .lamp(_, mine: false) = $0 { true } else { false } })

        let start = museum.stop
        museum.walk(by: 1)
        try await Task.sleep(for: .milliseconds(600))
        XCTAssertEqual(museum.stop, start + 1)
        XCTAssertFalse(museum.together)
        XCTAssertEqual(museum.toOwl, -1)
        XCTAssertTrue(museum.lit(start + 1), "your own lamp, where you stopped")

        museum.flick()
        XCTAssertFalse(museum.lit(start + 1))
        museum.flick()
        XCTAssertTrue(museum.lit(start + 1))

        museum.join()
        try await Task.sleep(for: .milliseconds(600))
        XCTAssertTrue(museum.withOwl)
        opening.cancel()
        museum.close()
    }

    /// He says one thing at a time, and once is enough.
    @MainActor func testHeOnlyTellsYouOnce() async throws {
        let walls = folder(), memory = try XCTUnwrap(UserDefaults(suiteName: "welcome"))
        memory.removePersistentDomain(forName: "welcome")
        defer { try? FileManager.default.removeItem(at: walls); memory.removePersistentDomain(forName: "welcome") }
        let museum = try museum(at: midPicture, folder: walls), kept = await museum.store.kept()
        museum.hang(try XCTUnwrap(kept))
        let here = museum.owlStop
        func stand(_ on: Int, _ step: Round.Step) { museum.pose(owl: Double(here + on), you: Double(here + on), step: step); museum.beat?(step) }
        func until(_ time: Double, _ done: () -> Bool) async throws { for _ in 0..<Int(time * 20) where !done() { try await Task.sleep(for: .milliseconds(50)) } }

        let welcome = Welcome(museum: museum, memory: memory)
        museum.pose(owl: Double(here), you: Double(here), step: .line)
        XCTAssertNil(museum.says, "he says hello before he says anything else")
        await welcome.hello()
        XCTAssertEqual(museum.says?.hasPrefix("hello."), true)
        stand(0, .leaving)
        XCTAssertEqual(museum.says?.hasPrefix("come with me."), true)

        // The lamp goes, he can't reach it, and you can.
        stand(1, .lamp)
        try await until(3) { museum.switchedOff != nil }
        XCTAssertEqual(museum.switchedOff, here + 1)
        try await until(5) { museum.asking }
        XCTAssertTrue(museum.asking && museum.tries == 2)
        museum.flick()
        XCTAssertTrue(museum.lit(here + 1) && !museum.asking)
        XCTAssertEqual(museum.says, "thank you.")
        try await until(4) { museum.says != "thank you." }

        stand(1, .line)
        XCTAssertEqual(welcome.next, .you, "never two on the same picture")
        stand(2, .line)
        XCTAssertEqual(museum.says?.hasPrefix("that’s you"), true)
        stand(3, .line)
        XCTAssertTrue(welcome.next == .desk && museum.winks == 1)
        stand(4, .line)
        XCTAssertEqual(museum.says?.contains("front desk"), true)
        XCTAssertEqual(welcome.next, .done)
        // Tomorrow's another joke. Today's has been told.
        for on in 0..<3 { stand(on, .lamp) }
        try await Task.sleep(for: .seconds(1.4))
        XCTAssertNil(museum.switchedOff)
        XCTAssertEqual(Welcome(museum: museum, memory: memory).next, .done, "and he remembers you")
        XCTAssertTrue(museum.regular)
        // If you've been to the desk already, there's no need to tell you where it is.
        try await until(5) { museum.says?.contains("front desk") != true }
        memory.set(Welcome.Thing.desk.rawValue, forKey: "met")
        memory.set(true, forKey: "desk")
        let again = Welcome(museum: museum, memory: memory)
        stand(5, .line)
        XCTAssertEqual(again.next, .done)
        XCTAssertNotEqual(museum.says?.contains("front desk"), true)
        museum.close()
    }

    /// A phone that's five minutes fast still finds everybody in front of the same picture.
    @MainActor func testTheClockOnTheWallIsTheOneThatCounts() throws {
        XCTAssertEqual(GalleryStore.time("Tue, 29 Dec 2026 09:33:55 GMT")?.timeIntervalSince1970, 1_798_536_835)
        XCTAssertNil(GalleryStore.time("half past nine"))
    }

    // MARK: Every size of phone, and every size of type

    /// What's on the walls comes in four small letters. They're only sent for once, and not at all if they've just been read.
    @MainActor func testTheListIsOnlySentForOnce() async throws {
        let folder = folder(), setup = URLSessionConfiguration.ephemeral, rooms = 0..<2, places = 0..<rooms.count * Round.perRoom
        defer { try? FileManager.default.removeItem(at: folder) }
        setup.protocolClasses = [Postman.self]
        func letter(_ name: String, _ lines: [[String: Any]]) throws -> Data { try JSONSerialization.data(withJSONObject: [name: lines]) }
        let bag = [
            GalleryReader.show: try letter("pieces", places.map { ["slug": "p\($0)", "c": "KT1", "t": "\($0)", "name": "Picture \($0)", "by": "Somebody", "kind": "cat", "how": "bought", "line": "it's a cat.", "know": "they made it.", "part": $0 / Round.perRoom + 1] }),
            GalleryReader.guide: try letter("guide", rooms.map { ["at": Date(timeIntervalSince1970: Round.opening + Double(100 + $0) * 360).formatted(Date.ISO8601FormatStyle(includingFractionalSeconds: true)), "part": $0 + 1, "of": rooms.count] }),
            GalleryReader.sizes: try letter("pieces", places.map { ["c": "KT1", "t": "\($0)", "pic": "kt1-\($0).webp", "w": 400, "h": 400] }),
            GalleryReader.notes: try letter("pieces", [["c": "KT1", "t": "0", "year": 2022]])
        ]
        let picture = UIImage(cgImage: Self.drawing(8, 8)).pngData()!, began = Date()
        Postman.bag.withLock { $0 = bag }
        Postman.picture.withLock { $0 = picture }
        func visit(after wait: TimeInterval) async -> Int {
            Postman.sent.withLock { $0 = [] }
            let museum = Museum(store: GalleryStore(folder: folder, session: URLSession(configuration: setup)), clock: { began.addingTimeInterval(wait) })
            await museum.open()
            museum.close()
            XCTAssertEqual(museum.gallery?.count, places.count, "and there are pictures")
            return Postman.sent.withLock { $0.count { bag[$0] != nil } }
        }
        let first = await visit(after: 0), again = await visit(after: 60), later = await visit(after: 3600)
        XCTAssertEqual(first, 4, "there's nothing up yet")
        XCTAssertEqual(again, 0, "they've only just been read")
        XCTAssertEqual(later, 4, "somebody may have rehung it")
    }

    @MainActor func testTheRoomFitsEveryPhone() async throws {
        let walls = folder(), memory = try XCTUnwrap(UserDefaults(suiteName: "room")), resources = try phone(), library = try library()
        defer { try? FileManager.default.removeItem(at: walls); memory.removePersistentDomain(forName: "room") }
        for size in [CGSize(width: 320, height: 568), CGSize(width: 375, height: 667), CGSize(width: 393, height: 852), CGSize(width: 440, height: 956)] {
            for type: CGFloat in [0.82, 1, 1.35, 3] {
                let plan = Plan(size: size, top: size.height > 700 ? 59 : 20, bottom: size.height > 700 ? 34 : 0, type: min(2.2, type))
                for shape in [0.4, 0.72, 1, 1.5, 2.6] {
                    let box = plan.box(shape), close = plan.close(shape), screen = CGRect(origin: .zero, size: size)
                    XCTAssertTrue(screen.contains(box.insetBy(dx: -Plan.frame, dy: -Plan.frame)), "\(size) \(type) \(shape)")
                    XCTAssertLessThan(box.maxY + Plan.frame + plan.label, plan.speechBottom + 1, "\(size) \(type) \(shape): the label has room")
                    XCTAssertEqual(box.width / box.height, shape, accuracy: shape * 0.05, "never stretched")
                    XCTAssertTrue(close.minX >= -1 && close.maxX <= size.width + 1 && close.maxY < size.height, "\(size) \(type) \(shape) up close")
                    // The card stays on the phone, however much there is to read, and there's always some of it to read.
                    let hung = Card.Hung(top: close.maxY + Plan.frame * close.width / box.width + 16, floor: size.height - max(14, plan.bottom), roof: plan.top + 8)
                    for whole: CGFloat in [150, 260, 420, 900, 3000] {
                        for lift in [0, 0.5, 1] {
                            let y = hung.y(whole, lift), height = hung.height(whole, lift)
                            XCTAssertGreaterThanOrEqual(y, min(hung.top, hung.roof) - 0.5, "\(size) \(type) \(shape) \(whole)")
                            XCTAssertLessThanOrEqual(y + height, hung.floor + 0.5, "\(size) \(type) \(shape) \(whole)")
                            XCTAssertGreaterThanOrEqual(height, min(whole, 150), "\(size) \(type) \(shape) \(whole)")
                        }
                        XCTAssertTrue(hung.isEndless(whole) || hung.height(whole, 1) == whole, "all of it, once it's up")
                    }
                }
            }
            // The coin's on the counter, under the lamp and over a card you can read.
            let spot = Flip.Spot(size: size, top: size.height > 700 ? 59 : 20, bottom: size.height > 700 ? 34 : 0)
            XCTAssertTrue(spot.coin.x - spot.radius > 16 && spot.coin.y - spot.radius > spot.bulb.y && spot.coin.y + spot.radius < spot.counter, "\(size)")
            XCTAssertGreaterThan(spot.words.height, 54, "\(size): two lines of the owl")
            XCTAssertGreaterThan(size.height - spot.counter, 220, "\(size)")
            let museum = try museum(at: midPicture, folder: walls)
            let kept = await museum.store.kept()
            museum.hang(try XCTUnwrap(kept))
            museum.pose(owl: Double(museum.owlStop), you: Double(museum.owlStop), step: .know)
            let house = House(library: library, folder: resources, museum: museum, memory: memory)
            let views: [(String, AnyView)] = [
                ("room", AnyView(Room(museum: museum, senses: house.senses, day: 127))),
                ("map", AnyView(Leaflet(museum: museum, visitor: nil, go: { _ in }, postcards: {}, shop: {}, help: {}, privacy: {}))),
                ("pass", AnyView(Pass(roster: library.roster))),
                ("cards", AnyView(Postcards(library: library))),
                ("shop", AnyView(Shop(folder: resources, breeze: house.senses.breeze) {}))
            ]
            for (name, view) in views {
                for type in [DynamicTypeSize.large, .accessibility3] {
                    let host = UIHostingController(rootView: view.dynamicTypeSize(type))
                    host.view.frame = CGRect(origin: .zero, size: size)
                    host.view.layoutIfNeeded()
                    let fit = host.sizeThatFits(in: size)
                    XCTAssertLessThanOrEqual(fit.width, size.width + 1, "\(name) at \(size) \(type)")
                }
            }
        }
    }

    /// The longest name and the most words there could ever be, on the smallest phone, with the largest type. None of it's shortened.
    @MainActor func testTheCardHasAllOfItOn() throws {
        Look.bringFonts(from: try phone())
        let words = String(repeating: "a small figure in a red coat ", count: 13), here = try XCTUnwrap(URL(string: "https://officenoun.xyz/"))
        let picture = Picture(id: "one", name: "three holes in the body and one beside it, painted twice", by: "somebody with rather a long name of their own", kind: .place, gift: false, line: nil, know: nil,
                              words: words, year: 2026, site: here, page: here, small: here, large: nil, width: 3, height: 4)
        for type in [DynamicTypeSize.large, .xxxLarge, .accessibility5] {
            let hung = Card.Hung(top: 380, floor: 653, roof: 28), seen = Seen()
            let card = Card(picture: picture, note: "he’s only looking. probably.", hung: hung, lift: 0, whole: Binding { seen.whole } set: { seen.whole = $0 }, onLift: {}, onBack: {})
            let host = UIHostingController(rootView: card.frame(width: 331).dynamicTypeSize(type)), window = UIWindow(frame: CGRect(x: 0, y: 0, width: 375, height: 667))
            window.rootViewController = host
            window.isHidden = false
            host.view.layoutIfNeeded()
            let soon = expectation(description: "measured")
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { soon.fulfill() }
            wait(for: [soon], timeout: 60)
            XCTAssertTrue(hung.isLong(seen.whole), "\(type) \(seen.whole)")
            // Thirteen lines and more, never four and a row of dots.
            XCTAssertGreaterThan(seen.whole, type == .large ? 480 : type == .xxxLarge ? 700 : 2000, "\(type)")
        }
    }

    // MARK: After hours

    @MainActor func testTheOwlDropsOffAndHisLampMakesANoise() throws {
        let folder = try phone(), pieces = try XCTUnwrap(Sitter.Pieces(folder.appendingPathComponent("Guard.png")))
        for piece in [pieces.head, pieces.body, pieces.frames] { XCTAssertEqual(piece?.width, 384) }
        var heard: Band?
        Band.byHand = { heard = $0 }
        Band.manners = .asked // whoever had the museum last may have left the sound off
        defer { Band.byHand = nil }
        let shift = Shift(band: Band(folder: folder.appendingPathComponent("Sounds")))
        shift.begin()
        XCTAssertTrue(shift.idle && shift.part == .hello && Shift.rules.allSatisfy { shift.line?.contains($0) == true }, "all four rules at once")
        XCTAssertGreaterThan(try XCTUnwrap(heard).pull(4800).left.map(abs).max() ?? 0, 0.05, "the lamp’s click")
        shift.touched()
        XCTAssertEqual(shift.part, .hello, "you can’t win before he’s asleep")
        shift.goodnight()
        XCTAssertTrue(!shift.idle && shift.part == .goodnight)
        shift.leave()
        XCTAssertTrue(shift.part == .hello && heard?.playing == false, "and he’s quiet when you go home")
    }

    // MARK: The gift shop

    @MainActor func testTheCoinComesDownOneWayOrTheOther() async throws {
        let folder = try phone()
        Look.bringFonts(from: folder)
        var heard: Band?
        Band.byHand = { heard = $0 }
        Band.manners = .asked // whoever had the museum last may have left the sound off
        Flip.fixed = [false, false, true]
        defer { (Band.byHand, Flip.fixed) = (nil, []) }
        let flip = Flip(band: Band(folder: folder.appendingPathComponent("Sounds")))
        await flip.toss(1, still: false)
        XCTAssertTrue(flip.dark && flip.run == 0, "not until the lamp’s on")
        await flip.open()
        _ = try XCTUnwrap(heard).pull(96_000)
        await flip.toss(0, still: false)
        XCTAssertTrue(!flip.flying && !flip.headsUp && flip.run == 1)
        XCTAssertGreaterThan(heard?.pull(4800).left.map(abs).max() ?? 0, 0.05, "it lands")
        await flip.toss(0, still: true)
        XCTAssertTrue(!flip.dark && !flip.headsUp && flip.run == 2)
        await flip.toss(0, still: false)
        XCTAssertTrue(flip.headsUp && flip.run == 1)

        let art = try XCTUnwrap(Look.sprite(folder.appendingPathComponent("Guard.png"))), glasses = try XCTUnwrap(Look.sprite(folder.appendingPathComponent("Glasses.png")))
        let built = await CoinPainter.kit(heads: Die(top: "HEADS", bottom: "UP", art: art), tails: Die(top: "TAILS", bottom: "UP", art: glasses, fills: 2.95))
        guard let kit = built else { return XCTAssertNil(MTLCreateSystemDefaultDevice(), "the coin didn’t compile") }
        let spot = Flip.Spot(size: CGSize(width: 393, height: 852), top: 59, bottom: 34)
        let plan = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: CoinPainter.format, width: 393, height: Int(spot.stage.height), mipmapped: false)
        plan.usage = [.renderTarget, .shaderRead]
        plan.storageMode = .shared
        let paper = try XCTUnwrap(kit.device.makeTexture(descriptor: plan)), painter = CoinPainter(kit: kit), now = CACurrentMediaTime() + 5
        painter.paint(flip.scene(spot, at: now, shutter: 0, tilt: .zero, still: true), headroom: 1, onto: paper, at: now) { $0.commit(); $0.waitUntilCompleted() }
        func solid(_ x: CGFloat, _ y: CGFloat) -> Float16 {
            var dot = [Float16](repeating: 0, count: 4)
            paper.getBytes(&dot, bytesPerRow: 393 * 8, from: MTLRegionMake2D(Int(x), Int(y), 1, 1), mipmapLevel: 0)
            return dot[3]
        }
        XCTAssertGreaterThan(solid(spot.coin.x + 5, spot.coin.y + 5), 0.95, "a coin where the coin is")
        XCTAssertLessThan(solid(6, 6), 0.05, "and nothing where it isn’t")
        flip.close()
        XCTAssertEqual(heard?.playing, false)
    }

    // MARK: The air field

    @MainActor private func umpire(on day: Int = 129) throws -> AirField.Umpire {
        Band.byHand = { _ in }
        AirField.Umpire.tonight = { day }
        let umpire = AirField.Umpire(folder: try phone(), roster: try library().roster)
        umpire.lay(AirField.Ground(size: CGSize(width: 402, height: 874)))
        return umpire
    }

    @MainActor func testTheAirFieldKeepsItsMatch() async throws {
        let built = await AirField.Painter.kit.value
        XCTAssertTrue(built != nil || MTLCreateSystemDefaultDevice() == nil, "the light didn’t compile")
        let umpire = try umpire()
        umpire.open()
        umpire.land(.near, at: Rink.Spot(30, 200))
        umpire.land(.far, at: Rink.Spot(30, -200))
        for frame in 0...120 { umpire.run(to: 10 + Double(frame) / 60) }
        XCTAssertEqual(umpire.rink.phase, .playing)
        let end = umpire.rink.end
        umpire.lay(AirField.Ground(size: CGSize(width: 874, height: 402)))
        XCTAssertEqual(umpire.rink.phase, .playing, "somebody’s turned the phone on its side")
        XCTAssertEqual(umpire.rink.end, end)
        umpire.close()
        XCTAssertEqual(umpire.rink.pace, 0, "somebody’s rung up")
        umpire.run(to: 20)
        XCTAssertEqual(umpire.rink.phase, .playing)
    }

    @MainActor func testTwoPeopleCanTellTheirRingsApart() throws {
        for day in 127..<187 {
            let umpire = try umpire(on: day), apart = umpire.color(.near) - umpire.color(.far)
            XCTAssertGreaterThan((apart * apart).sum().squareRoot(), 0.2, "night \(day)")
        }
    }

    /// The museum listens for touches too. If it got hold of the first finger, the second person's would never arrive.
    @MainActor func testNothingTakesAFingerOffTheAirField() throws {
        let pad = AirField.Pad(umpire: try umpire())
        XCTAssertTrue(pad.isMultipleTouchEnabled)
        XCTAssertFalse(pad.gestureRecognizerShouldBegin(UIPanGestureRecognizer()))
        XCTAssertEqual(pad.editingInteractionConfiguration, .none)
    }

    /// Pushing up from the bottom edge is also how you leave the app. The phone waits for a second push, but only while its bar's there to see.
    @MainActor func testAPushFromYourOwnGoalDoesntSendYouHome() async throws {
        Band.byHand = { _ in }
        try await stays(AirField(folder: try phone(), roster: try library().roster) { })
    }

    /// Nor does running a finger up the glass, and the lowest bar's right at the foot of the phone.
    @MainActor func testARunUpTheGlassDoesntSendYouHome() async throws {
        let was = Usher.cable
        Usher.cable = { _ in TinCan() }
        defer { Usher.cable = was }
        try await stays(LookUp { })
    }

    /// The phone only waits for a second push if there's a bar at the foot of it.
    @MainActor private func stays(_ game: some View) async throws {
        let window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene)), page = UIHostingController(rootView: game)
        window.rootViewController = page
        window.isHidden = false
        defer { window.isHidden = true }
        for _ in 0..<40 where page.preferredScreenEdgesDeferringSystemGestures != .all { try await Task.sleep(for: .milliseconds(50)) }
        XCTAssertEqual(page.preferredScreenEdgesDeferringSystemGestures, .all)
        XCTAssertFalse(page.prefersHomeIndicatorAutoHidden)
    }

    // MARK: Look up

    /// As soon as it's true, or not at all. A borrowed Mac can stop dead for a few seconds, and then the time's up before anybody's had a look, so the looks are counted as well.
    @MainActor private func within(_ seconds: Double, _ so: () -> Bool) async -> Bool {
        let end = Date.now.addingTimeInterval(seconds)
        var looks = 0
        while Date.now < end || looks < Int(seconds * 25), !so() { try? await Task.sleep(for: .milliseconds(20)); looks += 1 }
        return so()
    }

    @MainActor func testEveryHorseHasACoatAndSomebodyOnHisBack() throws {
        Cast.folder = try phone()
        Cast.roster = try library().roster
        for horse in RaceHorse.catalog {
            XCTAssertNotNil(Horse.face(horse.id), horse.name)
            let ridden = try XCTUnwrap(Horse.picture(horse.id, rider: 71), horse.name)
            XCTAssertEqual(ridden.width * Horse.tall, ridden.height * Horse.wide, horse.name)
        }
        for day in [1, 60, 128, 400] { XCTAssertNotNil(Horse.noun(day), "day \(day)") }
    }

    @MainActor func testTheSquareOnTheTelevisionIsAnInvitation() throws {
        func read(_ link: String) throws -> Invitation? { Invitation(try XCTUnwrap(URL(string: link))) }
        XCTAssertEqual(try read("officenoun://join/KEY5/482915"), Invitation(code: "KEY5", number: "482915"))
        for no in ["officenoun://join/KEY5/48291", "officenoun://join/KEY/482915", "officenoun://join/KEY5", "officenoun://up", "https://officenoun.xyz/join/KEY5/482915"] { XCTAssertNil(try read(no), no) }
        XCTAssertEqual(Game(rawValue: "up"), .up)
    }

    /// Two thumbs, or ten fingers, and none of them's meant for anybody else.
    @MainActor func testNothingTakesAThumbOffTheDrum() {
        let pad = LookUp.Pad()
        XCTAssertTrue(pad.isMultipleTouchEnabled)
        XCTAssertFalse(pad.gestureRecognizerShouldBegin(UIPanGestureRecognizer()))
        XCTAssertEqual(pad.editingInteractionConfiguration, .none)
    }

    /// An usher with nothing to remember, and somebody to send him home afterwards.
    @MainActor private func hired(_ wire: TinCan) throws -> (Usher, home: () -> Void) {
        let was = Usher.cable, box = "look-up-" + UUID().uuidString, memory = try XCTUnwrap(UserDefaults(suiteName: box))
        Usher.cable = { _ in wire }
        let usher = Usher(memory: memory), going = Task { await usher.open() }
        return (usher, { going.cancel(); usher.close(); Usher.cable = was; memory.removePersistentDomain(forName: box) })
    }

    /// It was the one upstairs all along, and they only found out by trying the number.
    @MainActor func testYouCanGoBackForTheOtherTelevision() async throws {
        let wire = TinCan(), (usher, home) = try hired(wire)
        defer { home() }
        let here = DiscoveredHost(id: "a", serviceName: "a", roomCode: "KEY5", hostName: "The living room"), there = DiscoveredHost(id: "b", serviceName: "b", roomCode: "B2WX", hostName: "Upstairs")
        usher.press()
        wire.rooms = [here, there]
        let both = await within(5) { usher.page == .pick }
        XCTAssertTrue(both)
        usher.go(here)
        XCTAssertEqual(usher.sets, [here])
        usher.another()
        XCTAssertEqual(usher.page, .pick)
        XCTAssertEqual(usher.sets, [here, there])

        usher.go(here)
        for _ in 0..<6 { usher.key(1) }
        // A real one forgets what it's found as soon as it's trying one of them.
        (wire.rooms, wire.line) = ([], .off(.wrongNumber))
        let shaken = await within(3) { usher.wrong == 1 }
        XCTAssertTrue(shaken)
        usher.another()
        XCTAssertEqual(usher.page, .looking)
        wire.rooms = [here, there]
        let again = await within(5) { usher.page == .pick }
        XCTAssertTrue(again)
        usher.go(there)
        XCTAssertEqual(usher.wrong, 0, "nobody’s got that one’s number wrong yet")
    }

    /// The number's wrong, and then it's right, and then the Wi-Fi goes, and then the television does.
    @MainActor func testHeKeepsYourSeat() async throws {
        let wire = TinCan(), (usher, home) = try hired(wire)
        defer { home() }

        XCTAssertEqual(usher.page, .ask)
        XCTAssertEqual(wire.line, .quiet, "nobody’s said he can look yet")
        usher.press()
        wire.rooms = [DiscoveredHost(id: "a", serviceName: "a", roomCode: "KEY5", hostName: "The living room")]
        let found = await within(5) { usher.page == .number }
        XCTAssertTrue(found)

        for _ in 0..<7 { usher.key(1) }
        XCTAssertEqual(wire.asked, [Invitation(code: "KEY5", number: "111111")])
        wire.line = .off(.wrongNumber)
        let shaken = await within(3) { usher.wrong == 1 && usher.digits.isEmpty && !usher.joining }
        XCTAssertTrue(shaken)
        XCTAssertEqual(usher.page, .number)

        for digit in [4, 8, 2, 9, 1, 5] { usher.key(digit) }
        wire.say(ArcadeEngine(lessons: try library().lessons, today: 127), .derby)
        wire.line = .on
        let inside = await within(3) { usher.page == .you }
        XCTAssertTrue(inside)
        usher.called("Grandma Jo")
        usher.press()
        let seated = await within(5) { usher.page == .seat }
        XCTAssertTrue(seated)
        XCTAssertEqual(wire.me.name, "Grandma Jo")
        if case .stable(let stalls, nil) = usher.part { XCTAssertEqual(stalls.count, 6) } else { XCTFail("\(usher.part)") }

        // It's only the Wi-Fi, so he has a go by himself, and you don't have to be asked who you are again.
        wire.line = .off(.lost)
        let trying = await within(3) { usher.page == .back && wire.asked.count == 3 }
        XCTAssertTrue(trying)
        wire.line = .on
        let back = await within(3) { usher.page == .seat }
        XCTAssertTrue(back)

        // The television's gone. He tries once, and then he says so, and it's one touch to look again.
        wire.line = .off(.lost)
        let again = await within(3) { wire.asked.count == 4 }
        XCTAssertTrue(again)
        wire.line = .off(.missing)
        let sorry = await within(3) { usher.page == .trouble(.missing) }
        XCTAssertTrue(sorry)
        usher.press()
        XCTAssertEqual(usher.page, .looking)
        XCTAssertEqual(usher.badge.name, "Grandma Jo")
    }

    /// In by the square, and you're happy with who you are.
    @MainActor private func seat(_ usher: Usher, _ wire: TinCan, _ engine: ArcadeEngine, _ game: ArcadeGameID) async {
        usher.invited(Invitation(code: "KEY5", number: "482915"))
        wire.say(engine, game)
        wire.line = .on
        let inside = await within(3) { usher.page == .you }
        XCTAssertTrue(inside)
        usher.press()
        let seated = await within(5) { usher.page == .seat }
        XCTAssertTrue(seated)
    }

    /// Somebody's pressed home on the remote. The line's still open, and there's nobody at the other end of it.
    @MainActor func testNobodyIsLeftPressingAButtonThatDoesNothing() async throws {
        let wire = TinCan(), (usher, home) = try hired(wire)
        defer { home() }
        let engine = ArcadeEngine(lessons: try library().lessons, today: 127), horse = engine.derby.runners[0].id
        await seat(usher, wire, engine, .derby)
        // It's got nothing to say when nobody's asked it for anything, and that's all right.
        let fine = await within(3.5) { usher.page != .seat }
        XCTAssertFalse(fine)

        usher.pick(horse)
        let told = await within(5) { usher.page == .stopped }
        XCTAssertTrue(told)
        wire.say(engine, .derby)
        let back = await within(2) { usher.page == .seat }
        XCTAssertTrue(back, "one word from it and you’re back")

        usher.pick(horse)
        let again = await within(5) { usher.page == .stopped }
        XCTAssertTrue(again)
        let waits = await within(3.5) { usher.page != .stopped }
        XCTAssertFalse(waits, "it’s up to you when to carry on")
        usher.press()
        let trying = await within(5) { usher.page == .back && wire.asked.count == 2 }
        XCTAssertTrue(trying, "\(usher.page)")
        wire.line = .on
        let seated = await within(3) { usher.page == .seat }
        XCTAssertTrue(seated)
    }

    /// The Wi-Fi went just as you answered. If the television never heard it, you haven't answered.
    @MainActor func testAnAnswerThatNeverGotThereCanBeGivenAgain() async throws {
        let wire = TinCan(), (usher, home) = try hired(wire)
        defer { home() }
        let lessons = try library().lessons
        var engine = ArcadeEngine(lessons: lessons, today: 127)
        _ = engine.apply(.quizStart, from: wire.me.id, players: [TinCan.television, wire.me], lessons: lessons, today: 127)
        await seat(usher, wire, engine, .quiz)

        usher.choose(2)
        XCTAssertEqual(usher.chosen?.plate, 2)
        usher.choose(1)
        XCTAssertEqual(usher.chosen?.plate, 2, "you only get one")
        wire.line = .off(.lost)
        let trying = await within(3) { wire.asked.count == 2 }
        XCTAssertTrue(trying)
        wire.say(engine, .quiz)
        wire.line = .on
        let back = await within(3) { usher.page == .seat && usher.chosen == nil }
        XCTAssertTrue(back)
        usher.choose(1)
        XCTAssertEqual(usher.chosen?.plate, 1)
    }

    /// If you go off somewhere while he's looking he stops, and he takes it up again when you're back. He's never lost one he hadn't found.
    @MainActor func testHeDoesntLookBehindYourBack() async throws {
        let wire = TinCan(), (usher, home) = try hired(wire)
        defer { home() }
        func gone() async { usher.hold(gone: true); let going = Task { await usher.open() }; try? await Task.sleep(for: .milliseconds(60)); going.cancel() }

        usher.hold(gone: true)
        XCTAssertEqual(wire.left, 0, "he wasn’t looking for anything")
        usher.press()
        usher.hold(gone: false)
        XCTAssertEqual(wire.line, .looking, "somebody’s only pulled the clock down")
        usher.hold(gone: true)
        XCTAssertEqual(wire.line, .quiet)
        await gone()
        XCTAssertEqual(wire.line, .looking)
        XCTAssertEqual(usher.page, .looking)

        wire.rooms = [DiscoveredHost(id: "a", serviceName: "a", roomCode: "KEY5", hostName: "The living room")]
        let found = await within(5) { usher.page == .number }
        XCTAssertTrue(found)
        for digit in [4, 8] { usher.key(digit) }
        await gone()
        XCTAssertEqual(usher.digits, "48", "it’s where you left it")
        XCTAssertEqual(usher.page, .number)

        // And if he was halfway in, he tries the same one again.
        for digit in [2, 9, 1, 5] { usher.key(digit) }
        await gone()
        XCTAssertEqual(wire.asked, Array(repeating: Invitation(code: "KEY5", number: "482915"), count: 2))
    }

    /// You're in one room, and somebody shows you the square for another. If the number's no good, it's the other one's number you're asked for.
    @MainActor func testTheSquareIsForTheOtherTelevision() async throws {
        let wire = TinCan(), (usher, home) = try hired(wire)
        defer { home() }
        let engine = ArcadeEngine(lessons: try library().lessons, today: 127), there = Invitation(code: "B2WX", number: "111111")
        usher.press()
        usher.go(DiscoveredHost(id: "a", serviceName: "a", roomCode: "KEY5", hostName: "The living room"))
        for digit in [4, 8, 2, 9, 1, 5] { usher.key(digit) }
        wire.say(engine, .derby)
        // It's said yes, and he hasn't so much as blinked.
        wire.line = .on
        usher.invited(there)
        XCTAssertEqual(wire.left, 1, "out of one before he’s into the other")
        XCTAssertEqual(wire.asked.last, there)
        wire.line = .off(.wrongNumber)
        let shaken = await within(3) { usher.wrong == 1 }
        XCTAssertTrue(shaken)
        XCTAssertEqual(usher.page, .number)
        XCTAssertEqual(usher.room?.roomCode, "B2WX")
        XCTAssertEqual(usher.digits, "")
    }

    /// The television hung up without saying why. He has another go, and if that's no better it might be the number, so you get to look at the keys again.
    @MainActor func testYouCanAlwaysTypeAnotherNumber() async throws {
        let wire = TinCan(), (usher, home) = try hired(wire), wrong = Invitation(code: "KEY5", number: "111111")
        defer { home() }
        usher.invited(wrong)
        for _ in 1...2 {
            wire.line = .off(.lost)
            let told = await within(3) { usher.page == .trouble(.lost) }
            XCTAssertTrue(told, "\(usher.page)")
            usher.press()
        }
        XCTAssertEqual(wire.asked, [wrong, wrong])
        XCTAssertEqual(usher.page, .looking)
        XCTAssertEqual(wire.line, .looking)
    }

    /// Anybody can say they're a television. If it's talking rubbish, everything still draws and he's still there afterwards.
    @MainActor func testAPhoneOnlyShrugsAtRubbish() async throws {
        (Cast.folder, Cast.roster) = (try phone(), try library().roster)
        let wire = TinCan(), (usher, home) = try hired(wire)
        defer { home() }
        let window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene)), spot = Spot(size: CGSize(width: 375, height: 667), top: 20, bottom: 0, dots: 2)
        window.rootViewController = UIHostingController(rootView: ZStack { LookUp.Glow(usher: usher); LookUp.Seat(usher: usher, spot: spot, still: false) })
        window.isHidden = false
        defer { window.isHidden = true }
        let lessons = try library().lessons, long = String(repeating: "Ω", count: 6000)
        var engine = ArcadeEngine(lessons: lessons, today: 127)
        await seat(usher, wire, engine, .derby)

        for horse in [2, -1, .max] {
            let runner = engine.derby.runners[0]
            engine.derby.runners = (0..<300).map { DerbyRunnerState(id: $0 % 40 - 3, lane: .max, jockeyDay: .min, progress: 1e300, speed: -1e300, strideFrame: .min, cheerEnergy: 9, finishSeconds: 1, supporterIDs: []) } + [runner]
            (engine.derby.raceNumber, engine.derby.countdown, engine.derby.picks[wire.me.id], engine.derby.winnerHorseID) = (.min, .max, horse, .min)
            for phase in [DerbySnapshot.Phase.paddock, .countdown, .racing, .finished] { engine.derby.phase = phase; wire.say(engine, .derby); try await Task.sleep(for: .milliseconds(120)) }
        }
        for voice in [Int.max, .min, 9, 3] {
            engine.jam.recentNotes = (0..<400).map { _ in JamNoteEvent(id: UUID(), playerID: TinCan.television.id, voice: voice, note: .max, timestamp: 0) }
            wire.say(engine, .jam)
            try await Task.sleep(for: .milliseconds(120))
        }
        for bell in [-1, Int.min, .max, 6] {
            for phase in [BellChoirSnapshot.Phase.listening, .playing] { (engine.bells.phase, engine.bells.highlightedBell) = (phase, bell); wire.say(engine, .bells); try await Task.sleep(for: .milliseconds(120)) }
        }
        for right in [-1, Int.max] {
            engine.quiz.question = QuizQuestion(id: long, category: long, prompt: long, options: Array(repeating: long, count: 9), correctIndex: right, explanation: long, lessonCard: nil, nounDay: nil)
            engine.quiz.roundIndex = .min
            for phase in [QuizSnapshot.Phase.question, .reveal, .podium] { engine.quiz.phase = phase; wire.say(engine, .quiz); try await Task.sleep(for: .milliseconds(120)) }
        }
        XCTAssertEqual(usher.page, .seat)
    }

    /// A real television and two real phones, all in here, with a table between them so nobody has to look round the network.
    @MainActor func testTheRightNumberGetsYouInAndTheWrongOneDoesnt() async throws {
        let table = FileManager.default.temporaryDirectory.appendingPathComponent("table-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: table, withIntermediateDirectories: true)
        setenv("OFFICE_TABLE", table.path, 1)
        defer { unsetenv("OFFICE_TABLE"); try? FileManager.default.removeItem(at: table) }

        let television = PartyRoom(localName: "The test card"), zoe = Wireless(Badge(day: 71, typed: "Zoë"))
        defer { zoe.leave(); television.disconnect() }
        var engine = ArcadeEngine(lessons: try library().lessons, today: 127)
        func world() -> ArcadeWorldSnapshot { engine.snapshot(room: RoomInfo(code: television.roomCode, pin: "", hostName: television.hostName, activeGame: .derby, players: television.players)) }
        television.currentSnapshotProvider = { world() }
        television.onHostReceiveAction = { who, action in
            _ = engine.apply(action, from: who, players: television.players, lessons: [], today: 127)
            television.broadcast(world())
        }
        television.startHosting(activeGame: .derby, initialSnapshot: world())
        let open = await within(10) { television.state == .hosting }
        XCTAssertTrue(open, television.statusNote)
        zoe.look()
        let found = await within(10) { zoe.rooms.contains { $0.roomCode == television.roomCode } }
        XCTAssertTrue(found, "\(zoe.line)")

        // Getting it wrong is one thing and being cut off is another, and they get told which, every time.
        let code = television.roomCode, number = television.pairingPIN
        for go in 1...5 {
            let stranger = PartyRoom(localName: "Stranger \(go)", nounDay: 38)
            stranger.join(roomCode: code, pin: number == "000000" ? "111111" : "000000")
            var why = ""
            let told = await within(15) { if case .failed(let reason) = stranger.state { why = reason; return true } else { return false } }
            XCTAssertTrue(told, "nobody told them, on go \(go). \(stranger.state) \(stranger.statusNote)")
            XCTAssertEqual(Snag(why), .wrongNumber, "on go \(go) they were told: \(why)")
            XCTAssertNil(stranger.remoteSnapshot)
            XCTAssertEqual(television.players.count, 1)
            stranger.disconnect()
        }

        zoe.join(Invitation(code: code, number: number))
        let joined = await within(25) { zoe.line == .on }
        XCTAssertTrue(joined, "\(zoe.line)")
        XCTAssertEqual(television.players.map(\.name), ["The test card", "Zoë"])
        XCTAssertEqual(zoe.me.colorHex, PlayerIdentity.palette[1], "the television says what colour you are")

        // What you do gets there, and what it does gets back.
        let horse = engine.derby.runners[0].id
        zoe.send(.derbyPickHorse(horse))
        let backed = await within(10) { zoe.world?.derby.picks[zoe.me.id] == horse }
        XCTAssertTrue(backed)
        XCTAssertEqual(try Part(XCTUnwrap(zoe.world), you: zoe.me.id), .paddock(.init(horse: horse, others: [])))

        zoe.leave()
        let gone = await within(10) { television.players.count == 1 }
        XCTAssertTrue(gone)
    }

    // MARK: Paper

    @MainActor func testThePassCanBeSentToSomebody() throws {
        Look.bringFonts(from: try phone())
        let picture = PassPicture(roster: try library().roster, day: 127, now: OfficeCalendar.date(for: 127).addingTimeInterval(3600))
        let image = try XCTUnwrap(UIImage(data: picture.pngData())?.cgImage)
        XCTAssertEqual(image.width, 1200)
        XCTAssertEqual(image.height, 1500)
    }

    /// The paper cards once had a line at the foot asking for a wallet. It doesn't come with them.
    @MainActor func testTheFootOfEveryCardIsClear() throws {
        let library = try library()
        for lesson in library.lessons {
            let card = try XCTUnwrap(library.art("cards/" + lesson.card, maxPixels: 640)), high = card.height * 8 / 100
            let foot = try XCTUnwrap(card.cropping(to: CGRect(x: 0, y: card.height - high, width: card.width, height: high)))
            var bytes = [UInt8](repeating: 0, count: foot.width * foot.height * 4)
            let page = try XCTUnwrap(CGContext(data: &bytes, width: foot.width, height: foot.height, bitsPerComponent: 8, bytesPerRow: foot.width * 4,
                                               space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
            page.draw(foot, in: CGRect(x: 0, y: 0, width: foot.width, height: foot.height))
            for channel in 0..<3 {
                let values = stride(from: channel, to: bytes.count, by: 4).map { bytes[$0] }
                XCTAssertLessThan(Int(values.max()!) - Int(values.min()!), 14, lesson.card)
            }
        }
    }
}

private final class Seen { var whole: CGFloat = 0 }

/// A television that isn't there. It does as it's told.
@MainActor private final class TinCan: Cable {
    var line = Line.quiet, rooms: [DiscoveredHost] = [], asked: [Invitation] = []
    private(set) var left = 0
    private(set) var me = PlayerIdentity(id: UUID(), name: "Accounts", nounDay: 2, colorHex: PlayerIdentity.palette[1], device: .phone, isHost: false, isBot: false, isVerified: true, isReady: false)
    private(set) var world: ArcadeWorldSnapshot?, heard = 0
    static let television = PlayerIdentity(id: UUID(), name: "The living room", nounDay: 1, colorHex: PlayerIdentity.palette[0], device: .tv, isHost: true, isBot: false, isVerified: true, isReady: true)

    /// How things are, with the two of you in the room.
    func say(_ engine: ArcadeEngine, _ game: ArcadeGameID) { (world, heard) = (engine.snapshot(room: RoomInfo(code: "KEY5", pin: "", hostName: "The living room", activeGame: game, players: [Self.television, me])), heard + 1) }
    func look() { line = .looking }
    func join(_ invitation: Invitation) { asked.append(invitation); line = .joining }
    func called(_ badge: Badge) { (me.name, me.nounDay) = (badge.name, badge.day) }
    func send(_ action: ArcadeAction) {}
    func leave() { (line, left) = (.quiet, left + 1) }
}

/// Hands over whatever's in the bag, and a picture for anything else. He keeps count.
private final class Postman: URLProtocol {
    static let bag = OSAllocatedUnfairLock<[URL: Data]>(initialState: [:]), picture = OSAllocatedUnfairLock(initialState: Data()), sent = OSAllocatedUnfairLock<[URL]>(initialState: [])

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func stopLoading() {}
    override func startLoading() {
        let url = request.url!
        Self.sent.withLock { $0.append(url) }
        client?.urlProtocol(self, didReceive: HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil, headerFields: nil)!, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: Self.bag.withLock { $0[url] } ?? Self.picture.withLock { $0 })
        client?.urlProtocolDidFinishLoading(self)
    }
}
