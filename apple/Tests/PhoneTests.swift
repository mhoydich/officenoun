import AVFoundation
import Metal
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
        for kind in Picture.Kind.allCases {
            let tune = try AVAudioPlayer(contentsOf: sounds.appendingPathComponent(kind.rawValue + ".m4a"))
            let notes = try XCTUnwrap(score.tunes[kind.rawValue], kind.rawValue)
            XCTAssertEqual(tune.duration, Round.each, accuracy: 0.2, kind.rawValue)
            XCTAssertTrue(notes.count > 8 && notes.allSatisfy { $0.at >= 0 && $0.at < tune.duration }, kind.rawValue)
            for key in try XCTUnwrap(score.glass[kind.rawValue]) { XCTAssertNoThrow(try AVAudioPlayer(contentsOf: sounds.appendingPathComponent("glass-\(key).m4a"))) }
        }
        for small in Sounds.Small.allCases.map(\.rawValue) + (0..<4).map({ "step-\($0)" }) + ["air"] {
            XCTAssertNoThrow(try AVAudioPlayer(contentsOf: sounds.appendingPathComponent(small + ".m4a")), small)
        }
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
        XCTAssertTrue(welcome.next == .done && museum.winks == 1)
        // Tomorrow's another joke. Today's has been told.
        for on in 0..<3 { stand(on, .lamp) }
        try await Task.sleep(for: .seconds(1.4))
        XCTAssertNil(museum.switchedOff)
        XCTAssertEqual(Welcome(museum: museum, memory: memory).next, .done, "and he remembers you")
        XCTAssertTrue(museum.regular)
        museum.close()
    }

    /// A phone that's five minutes fast still finds everybody in front of the same picture.
    @MainActor func testTheClockOnTheWallIsTheOneThatCounts() throws {
        XCTAssertEqual(GalleryStore.time("Tue, 29 Dec 2026 09:33:55 GMT")?.timeIntervalSince1970, 1_798_536_835)
        XCTAssertNil(GalleryStore.time("half past nine"))
    }

    // MARK: Every size of phone, and every size of type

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
                ("map", AnyView(Leaflet(museum: museum, visitor: nil, go: { _ in }, postcards: {}, magazine: {}, shop: {}, help: {}, privacy: {}))),
                ("pass", AnyView(Pass(roster: library.roster))),
                ("cards", AnyView(Postcards(library: library))),
                ("shop", AnyView(Shop(folder: resources, breeze: house.senses.breeze) {})),
                ("magazine", AnyView(Magazine(issue: Issue(folder: resources, roster: library.roster), breeze: house.senses.breeze) {}))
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

    // MARK: The magazine

    @MainActor func testEverythingTheMagazineNeedsIsInTheApp() async throws {
        XCTAssertTrue(Issue.count == 16 && Issue.count % 4 == 0, "or there’s nothing to put the staples through")
        let folder = try phone(), issue = Issue(folder: folder, roster: try library().roster)
        for small in ["slide", "pat", "leaf", "page", "away", "cross", "plate", "shh", "tick", "tock"] {
            XCTAssertNoThrow(try AVAudioPlayer(contentsOf: folder.appendingPathComponent("Sounds/\(small).m4a")), small)
        }
        XCTAssertGreaterThan(issue.everybody.count, 100)
        XCTAssertTrue(issue.everybody.allSatisfy { issue.who($0) != nil }, "anybody can be in it")
        let built = await PaperPainter.kit.value
        XCTAssertTrue(built != nil || MTLCreateSystemDefaultDevice() == nil, "the paper didn’t compile")
        // Every page is a page, whatever size of phone and lettering.
        Look.bringFonts(from: folder)
        for size in [CGSize(width: 355, height: 587), CGSize(width: 420, height: 822)] {
            for type in [DynamicTypeSize.large, .xxxLarge, .accessibility5] {
                for page in 1...Issue.count {
                    let host = UIHostingController(rootView: Leaf(number: page, issue: issue).dynamicTypeSize(type))
                    host.view.frame = CGRect(origin: .zero, size: size)
                    host.view.layoutIfNeeded()
                    XCTAssertLessThanOrEqual(host.sizeThatFits(in: size).width, size.width + 1, "page \(page) at \(size) \(type)")
                }
            }
        }
    }

    @MainActor private func until(_ done: () -> Bool) async throws { for _ in 0..<400 where !done() { try await Task.sleep(for: .milliseconds(50)) } }

    /// The magazine on a table of its own, and whoever's turning the pages, once they've got something printed.
    @MainActor private func open(_ issue: Issue, _ size: CGSize, onDone: @escaping () -> Void = {}) async throws -> (window: UIWindow, turner: PageTurner) {
        let window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene))
        window.frame = CGRect(origin: .zero, size: size)
        window.rootViewController = UIHostingController(rootView: Magazine(issue: issue, breeze: Breeze(), onDone: onDone))
        window.isHidden = false
        func find(_ from: UIViewController?) -> PageTurner? { from as? PageTurner ?? from?.children.lazy.compactMap(find).first }
        try await until { find(window.rootViewController)?.press?.has(issue.page + 1, sharp: true) == true }
        return (window, try XCTUnwrap(find(window.rootViewController)))
    }

    /// A page printed by hand, so we know what's on it: a check, and a red patch where somebody's going to take hold.
    private func printed(_ table: Tabletop, _ ink: SIMD3<UInt8>, red: CGPoint, on device: MTLDevice) throws -> (art: MTLTexture, dots: [UInt8]) {
        let wide = Int(table.page.width), high = Int(table.page.height)
        var dots = [UInt8](repeating: 255, count: wide * high * 4)
        for y in 0..<high {
            for x in 0..<wide {
                let patch = abs(Double(x) - red.x) < 14 && abs(Double(y) - red.y) < 14, light = (x / 24 + y / 24) % 2 == 0
                let color = patch ? SIMD3<UInt8>(200, 30, 20) : light ? ink : SIMD3(ink.x / 2, ink.y / 2, ink.z / 2), at = (y * wide + x) * 4
                (dots[at], dots[at + 1], dots[at + 2]) = (color.z, color.y, color.x)
            }
        }
        let art = try XCTUnwrap(device.makeTexture(descriptor: .texture2DDescriptor(pixelFormat: .bgra8Unorm, width: wide, height: high, mipmapped: false)))
        art.replace(region: MTLRegionMake2D(0, 0, wide, high), mipmapLevel: 0, withBytes: dots, bytesPerRow: wide * 4)
        return (art, dots)
    }

    /// The page you touch gives way to a picture of itself when it lifts, and comes back when it lands. Nobody should be able to tell.
    @MainActor func testNobodySeesThePageAndItsPictureChangePlaces() async throws {
        let built = await PaperPainter.kit.value
        guard let kit = built else { return XCTAssertNil(MTLCreateSystemDefaultDevice(), "the paper didn’t compile") }
        let table = Tabletop(size: CGSize(width: 393, height: 852), top: 59, bottom: 34), held = CGPoint(x: 330, y: 500), page = table.page
        let plan = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: PaperPainter.format, width: 393, height: 852, mipmapped: false)
        plan.usage = [.renderTarget, .shaderRead]
        plan.storageMode = .shared
        let glass = try XCTUnwrap(kit.device.makeTexture(descriptor: plan)), painter = PaperPainter(kit: kit, papers: Array(repeating: SIMD3(1, 1, 1), count: Issue.count))
        let four = try printed(table, SIMD3(240, 230, 200), red: held, on: kit.device), five = try printed(table, SIMD3(40, 90, 220), red: CGPoint(x: -99, y: 0), on: kit.device)
        func paint(_ scene: PaperScene) -> [UInt8] {
            painter.paint(scene, picture: { $0 == 4 ? four.art : $0 == 5 ? five.art : nil }, onto: glass) { $0.commit(); $0.waitUntilCompleted() }
            var dots = [UInt8](repeating: 0, count: 393 * 852 * 4)
            glass.getBytes(&dots, bytesPerRow: 393 * 4, from: MTLRegionMake2D(0, 0, 393, 852), mipmapLevel: 0)
            return dots
        }
        func dot(_ dots: [UInt8], _ x: Double, _ y: Double) -> [Int] { let at = (Int(page.minY + y) * 393 + Int(page.minX + x)) * 4; return (0..<4).map { Int(dots[at + $0]) } }

        var scene = PaperScene(table: table, lying: 4, tilt: SIMD2(0.5, -0.4))
        let picture = paint(scene)
        scene.open = 1
        let hole = paint(scene)
        var most = 0.0
        for y in 0..<Int(page.height) {
            for x in 0..<Int(page.width) {
                let at = ((Int(page.minY) + y) * 393 + Int(page.minX) + x) * 4, under = (y * Int(page.width) + x) * 4, through = Double(255 - Int(hole[at + 3])) / 255
                for ink in 0..<3 { most = max(most, abs(Double(hole[at + ink]) + through * Double(four.dots[under + ink]) - Double(picture[at + ink]))) }
            }
        }
        XCTAssertLessThan(most, 3, "out of 255, on the worst dot of the worst ink")
        XCTAssertLessThan(dot(hole, 180, 370)[3], 60, "it’s the real page you’re looking at")
        XCTAssertEqual(dot(hole, -6, 370)[3], 255, "and a real table round it")

        // Somebody lifts it. What was under their finger still is, the staples hold, and past the bend there's the next page.
        let size = SIMD2(Double(page.width), Double(page.height)), grab = SIMD2(330.0, 500.0)
        (scene.lying, scene.open) = (5, 0)
        scene.sheets = [.init(page: 4, fold: Fold(grab: grab, hand: grab + SIMD2(-30, -8), size: size), gone: 0.05)]
        let lifted = paint(scene), under = dot(lifted, 300, 492)
        XCTAssertGreaterThan(under[2], under[1] + 60, "red, where the finger is")
        for y in stride(from: 20.0, to: 740, by: 60) {
            for (now, before) in zip(dot(lifted, 2, y), dot(picture, 2, y)) { XCTAssertLessThan(abs(now - before), 4, "it’s come off the staples") }
        }
        scene.sheets = [.init(page: 4, fold: Fold(grab: grab, hand: SIMD2(-120, 500), size: size), gone: 0.7)]
        let over = dot(paint(scene), 300, 370)
        XCTAssertGreaterThan(over[0], over[2] + 20, "the next page is blue")
    }

    @MainActor func testTheMagazineOpensTurnsAndGoesBack() async throws {
        let built = await PaperPainter.kit.value
        guard built != nil else { return XCTAssertNil(MTLCreateSystemDefaultDevice(), "the paper didn’t compile") }
        var heard: Band?, home = false
        Band.byHand = { heard = $0 }
        defer { Band.byHand = nil }
        let issue = Issue(folder: try phone(), roster: try library().roster, page: 3)
        let (window, turner) = try await open(issue, CGSize(width: 852, height: 393)) { home = true }
        defer { window.isHidden = true }

        // The phone's on its side when it sets off, and somebody stands it up on the way. It's a different piece of paper, but it isn't a blank one.
        window.frame = CGRect(x: 0, y: 0, width: 393, height: 852)
        window.layoutIfNeeded()
        // And they ask for another page before it's got there.
        issue.wanted = 5
        try await until { turner.press?.picture(3) != nil || issue.page != 3 }
        XCTAssertNotNil(turner.press?.picture(3), "it came up the table with nothing on it")
        try await until { issue.page == 5 }
        XCTAssertEqual(issue.page, 5)
        XCTAssertGreaterThan(heard?.pull(48_000).left.map(abs).max() ?? 0, 0.02, "you can hear it")
        let wide = window.bounds.width
        try await Task.sleep(for: .seconds(1))

        // Taken by the edge, pulled over, and let go of.
        turner.touch(CGPoint(x: wide - 16, y: 500))
        turner.hold(from: CGPoint(x: wide - 16, y: 500), to: CGPoint(x: wide - 16, y: 500))
        for step in 1...20 {
            turner.pull(to: CGPoint(x: wide - 16 - Double(step) * 14, y: 500))
            try await Task.sleep(for: .milliseconds(16))
        }
        XCTAssertEqual(issue.page, 5, "not until you let go")
        turner.letGo(CGPoint(x: wide - 296, y: 500), speed: .zero, moved: true)
        try await until { issue.page == 6 }
        XCTAssertEqual(issue.page, 6)

        // The phone changes shape halfway through a riffle, and it's flat on the page it was going to.
        issue.wanted = 14
        try await Task.sleep(for: .milliseconds(400))
        XCTAssertEqual(issue.page, 6)
        window.frame = CGRect(x: 0, y: 0, width: 375, height: 667)
        window.layoutIfNeeded()
        try await until { issue.page != 6 }
        XCTAssertEqual(issue.page, 14)

        issue.putBack = true
        try await until { home }
        XCTAssertTrue(home, "and it’s back on the rack")
    }

    /// Somebody can be quicker than the printer, and they still don't get shown a page with nothing on it.
    @MainActor func testNobodyGetsABlankPage() async throws {
        let built = await PaperPainter.kit.value
        guard built != nil else { return XCTAssertNil(MTLCreateSystemDefaultDevice(), "the paper didn’t compile") }
        Band.byHand = { _ in }
        defer { Band.byHand = nil }
        let issue = Issue(folder: try phone(), roster: try library().roster, page: 5)
        let (window, turner) = try await open(issue, CGSize(width: 393, height: 852)), press = try XCTUnwrap(turner.press)
        defer { window.isHidden = true }
        let edge = CGPoint(x: 377, y: 500)
        func touch(_ times: Int) {
            for _ in 0..<times {
                turner.hold(from: edge, to: edge)
                turner.letGo(edge, speed: .zero, moved: false)
                XCTAssertEqual(turner.turning.seen.filter { press.picture($0) == nil }, [], "there’s nothing on these")
            }
        }

        // Three quick touches the moment it's down. There are only two pages printed by then.
        try await until { turner.mine(edge) }
        touch(3)
        try await until { issue.page == 8 }
        XCTAssertEqual(issue.page, 8)

        // A page can say something's changed as often as it likes. If nothing has, the rest of them get done all the same.
        func again(_ same: inout Fortnight) {}
        try await until { again(&issue.fortnight); return (1...Issue.count).allSatisfy { press.has($0, sharp: false) } }
        XCTAssertEqual((1...Issue.count).filter { !press.has($0, sharp: false) }, [], "these never got printed")

        // The ones a long way off only have small pictures. It doesn't land on one of those.
        XCTAssertFalse(press.has(12, sharp: true))
        touch(4)
        try await until { issue.page == 12 }
        XCTAssertTrue(issue.page == 12 && press.has(12, sharp: true), "it came down on a small one")
    }

    /// Somebody picks one of the two on page 4 and lifts the page while the plate's still on. It comes down again for somebody else, so it goes up without it.
    @MainActor func testThePlateIsOffBeforeThePageIsUp() async throws {
        let built = await PaperPainter.kit.value
        guard built != nil else { return XCTAssertNil(MTLCreateSystemDefaultDevice(), "the paper didn’t compile") }
        Band.byHand = { _ in }
        defer { Band.byHand = nil }
        let issue = Issue(folder: try phone(), roster: try library().roster, page: 4), edge = CGPoint(x: 377, y: 500)
        let (window, turner) = try await open(issue, CGSize(width: 393, height: 852))
        defer { window.isHidden = true }
        try await until { turner.mine(edge) }
        // The picture of it has to have given way to the page.
        try await Task.sleep(for: .seconds(0.6))
        issue.choosing.touch(.left)
        XCTAssertEqual(issue.choosing.step, .plate)
        turner.hold(from: edge, to: edge)
        XCTAssertFalse(turner.turning.isFlat, "it’s up")
        XCTAssertEqual(issue.choosing.step, .handover, "there’s a picture of it with the plate on")
    }

    /// The phone always says when a finger's gone. If it ever forgot to, nobody could turn another page.
    @MainActor func testAFingerThatGoesMissingLetsGo() {
        final class Reader: Grip.Hands {
            var holding = false
            func mine(_ spot: CGPoint) -> Bool { true }
            func busy(_ spot: CGPoint) -> Bool { false }
            func scrolls(_ spot: CGPoint) -> Bool { false }
            func touch(_ spot: CGPoint) {}
            func hold(from: CGPoint, to: CGPoint) { holding = true }
            func pull(to spot: CGPoint) {}
            func letGo(_ spot: CGPoint, speed: CGVector, moved: Bool) { holding = false }
        }
        let reader = Reader(), grip = Grip(hands: reader), page = UIView()
        page.addGestureRecognizer(grip)
        grip.touchesBegan([UITouch()], with: UIEvent())
        XCTAssertTrue(reader.holding)
        // Nobody hears from that one again, and here comes another.
        grip.touchesBegan([UITouch()], with: UIEvent())
        XCTAssertFalse(reader.holding, "it’s still waiting for the first one")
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
        let window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene))
        let page = UIHostingController(rootView: AirField(folder: try phone(), roster: try library().roster) { })
        window.rootViewController = page
        window.isHidden = false
        defer { window.isHidden = true }
        for _ in 0..<40 where page.preferredScreenEdgesDeferringSystemGestures != .all { try await Task.sleep(for: .milliseconds(50)) }
        XCTAssertEqual(page.preferredScreenEdgesDeferringSystemGestures, .all)
        XCTAssertFalse(page.prefersHomeIndicatorAutoHidden)
    }

    // MARK: The back of the magazine

    @MainActor func testEverybodyAtTheBackIsInTheApp() throws {
        let folder = try phone(), issue = Issue(folder: folder, roster: try library().roster), table = Array(Squad.suits.joined())
        for name in table + ["cow", "book"] { XCTAssertTrue(issue.everybody.contains(name), "nobody’s called \(name)") }
        for name in table + ["cow", "owl", Squad.you] { XCTAssertNotNil(Cutouts.of(name, issue), name) }
        XCTAssertNotNil(Props.opened(issue))
        XCTAssertNotNil(Props.reader(issue))
        XCTAssertNotNil(issue.office, "he’s in with the television’s drawings")
        for small in ["chair", "chair-out", "chair-back", "pen", "lead", "rubber"] + DoorStage.sounds {
            XCTAssertNoThrow(try AVAudioPlayer(contentsOf: folder.appendingPathComponent("Sounds/\(small).m4a")), small)
        }
    }

    /// The table's always where it was, whatever's being said about it. On a page this narrow one of the shorter things to say takes two lines, the way it does on a wider one with bigger lettering.
    @MainActor func testTheTableStaysWhereItIs() throws {
        let folder = try phone(), issue = Issue(folder: folder, roster: try library().roster), size = CGSize(width: 344, height: 740)
        Look.bringFonts(from: folder)
        /// How far down the page the end of it is, looking up the middle from halfway along.
        func end() throws -> Int {
            let page = try XCTUnwrap(ImageRenderer(content: Leaf(number: 9, issue: issue).frame(width: size.width, height: size.height)).cgImage), middle = try XCTUnwrap(page.cropping(to: CGRect(x: page.width / 2, y: 0, width: 1, height: page.height)))
            var dots = [UInt8](repeating: 0, count: page.height * 4)
            let strip = CGContext(data: &dots, width: 1, height: page.height, bitsPerComponent: 8, bytesPerRow: 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            try XCTUnwrap(strip).draw(middle, in: CGRect(x: 0, y: 0, width: 1, height: page.height))
            // The table's brown and the page is pink.
            return try XCTUnwrap((0..<page.height * 2 / 3).last { dots[$0 * 4] > 230 })
        }
        let bare = try end()
        XCTAssertGreaterThan(bare, 200, "there’s no table")
        for place in 0..<Squad.chairs {
            issue.squad.touch(place, at: 0, day: 1, everybody: issue.everybody, still: true)
            XCTAssertEqual(try end(), bare, issue.squad.line)
        }
    }

    /// The pencil on page 6 is made of squares, and they're all the same size. If they weren't, he'd be a dot different whenever the picture of the page took over.
    @MainActor func testThePencilIsAllOneSize() throws {
        let folder = try phone(), issue = Issue(folder: folder, roster: try library().roster)
        Look.bringFonts(from: folder)
        for size in [CGSize(width: 327, height: 560), CGSize(width: 354, height: 740), CGSize(width: 392, height: 820)] {
            let printer = ImageRenderer(content: Leaf(number: 6, issue: issue).frame(width: size.width, height: size.height))
            printer.scale = 3
            let page = try XCTUnwrap(printer.cgImage), wide = page.width
            var dots = [UInt8](repeating: 0, count: wide * page.height * 4)
            let paper = CGContext(data: &dots, width: wide, height: page.height, bitsPerComponent: 8, bytesPerRow: wide * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            try XCTUnwrap(paper).draw(page, in: CGRect(x: 0, y: 0, width: wide, height: page.height))
            // Nothing else on the page is as black as his eyes and his point.
            var all = Set<Int>(), run = 0
            for at in 0..<wide * page.height {
                if dots[at * 4..<at * 4 + 3].allSatisfy({ $0 < 6 }) { run += 1 } else if run > 0 { all.insert(run); run = 0 }
            }
            let one = try XCTUnwrap(all.min(), "he’s not there")
            XCTAssertGreaterThan(one, 5, "\(size)")
            XCTAssertTrue(all.allSatisfy { $0 % one == 0 }, "\(size): \(all.sorted())")
        }
    }

    /// On a phone that shows everything bigger, with bigger lettering as well, there can be more on a page than there's room for. Then it goes up and down, and nothing falls off the bottom.
    @MainActor func testNothingFallsOffNarrowPaper() throws {
        let folder = try phone(), issue = Issue(folder: folder, roster: try library().roster)
        Look.bringFonts(from: folder)
        let window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene))
        // Lettering doesn't grow on a Mac, so the page is short instead.
        window.frame = CGRect(x: 0, y: 0, width: 300, height: 260)
        defer { window.isHidden = true }
        for page in [2, 6, 8, 10, 14, 15] {
            let leaf = UIHostingController(rootView: Leaf(number: page, issue: issue).dynamicTypeSize(.xLarge))
            window.rootViewController = leaf
            window.isHidden = false
            leaf.view.layoutIfNeeded()
            let scroller = try XCTUnwrap(leaf.view.scroller, "page \(page) stops at the bottom")
            XCTAssertGreaterThan(scroller.contentSize.height, 300, "page \(page)")
        }
    }

    /// Whatever somebody's drawn on page 13 is still there tomorrow, on this phone and nowhere else.
    @MainActor func testTheDrawingIsStillThereTomorrow() async throws {
        let usual = Drawer.file
        Drawer.file = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { Drawer.file = usual }
        await Drawer.shut()
        XCTAssertTrue(Drawer.look() == nil, "nobody’s drawn anything")

        var sketch = Sketch(fine: 3)
        sketch.press(CGPoint(x: -120, y: 380), at: 0)
        for step in 1...200 { sketch.move(CGPoint(x: -120 + Double(step) * 1.2, y: 380 + 90 * sin(Double(step) / 9)), at: Double(step) / 60) }
        sketch.lift()
        let folded = try XCTUnwrap(sketch.folded)
        Drawer.put(sketch)
        await Drawer.shut()
        XCTAssertTrue(Drawer.look()?.patches.mapValues(\.lead) == sketch.patches.mapValues(\.lead), "it’s come back different")
        XCTAssertEqual(try Drawer.file.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup, true, "it’d turn up on their next phone")

        sketch.rubOut()
        Drawer.put(sketch)
        await Drawer.shut()
        XCTAssertTrue(Drawer.look() == nil, "it’s been rubbed out")
        XCTAssertFalse(FileManager.default.fileExists(atPath: Drawer.file.path), "and it isn’t there underneath")

        // Something's happened to the file. It's a blank page, and not half a drawing.
        try folded.dropLast(40).write(to: Drawer.file)
        await Drawer.shut()
        XCTAssertTrue(Drawer.look() == nil, "half a drawing")
        try FileManager.default.removeItem(at: Drawer.file)
        await Drawer.shut()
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
