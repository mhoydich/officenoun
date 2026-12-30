import SwiftUI
import UIKit
import XCTest
@testable import OfficeNoun

/// The way in, the sign in the doorway, the front desk and its bells, inside the finished app.
/// Nothing comes from the internet, nobody's really rung, and there isn't a sound.
final class FrontTests: XCTestCase {
    private static let phones = [CGSize(width: 320, height: 568), CGSize(width: 375, height: 667), CGSize(width: 393, height: 852), CGSize(width: 440, height: 956)]
    /// What the phone does to the size of ordinary type, from the smallest to the largest there is.
    private static let types: [(DynamicTypeSize, CGFloat)] = [(.xSmall, 14 / 17), (.large, 1), (.xxxLarge, 23 / 17), (.accessibility1, 28 / 17), (.accessibility3, 40 / 17), (.accessibility5, 53 / 17)]
    private static func top(_ size: CGSize) -> CGFloat { size.height > 700 ? 59 : 20 }
    private static func bottom(_ size: CGSize) -> CGFloat { size.height > 700 ? 34 : 0 }
    /// The week there's company at the track, and a week when nothing's on but the usual.
    private static let busy = ISO8601DateFormatter().date(from: "2026-12-29T18:47:00Z")!
    private static let quiet = ISO8601DateFormatter().date(from: "2027-01-12T18:47:00Z")!

    /// Sometimes the Mac this runs on is busy. It only takes this long if it's never going to happen.
    private static let ages = 30.0
    /// As soon as it's true, or not at all.
    @MainActor private func within(_ seconds: Double = ages, _ so: () -> Bool) async -> Bool {
        let end = Date.now.addingTimeInterval(seconds)
        while Date.now < end, !so() { try? await Task.sleep(for: .milliseconds(20)) }
        return so()
    }

    // MARK: The way in

    @MainActor func testYouGetOneCardEachTimeYouComeIn() async throws {
        let office = try Office(at: Self.busy), lobby = office.lobby, museum = office.museum
        defer { office.shut() }
        func out(for time: TimeInterval) {
            lobby.leave()
            museum.close()
            office.clock.skip += time
            lobby.arrive(listening: false)
        }
        lobby.arrive(listening: false)
        XCTAssertEqual(lobby.arrival?.day, OfficeCalendar.day(at: Self.busy))
        XCTAssertTrue(museum.expecting, "you’re not standing in there as well")
        lobby.seen()
        XCTAssertTrue(lobby.arrival == nil && !museum.expecting)
        lobby.arrive(listening: false)
        XCTAssertNil(lobby.arrival, "you’ve come in already")
        out(for: 60)
        XCTAssertNil(lobby.arrival, "you’ve only been gone a minute")
        out(for: 1800)
        XCTAssertEqual(lobby.arrival?.stamps.count, 2, "you’re back from lunch")
        out(for: 3 * 86_400)
        XCTAssertEqual(lobby.arrival?.missed?.count, 2, "you’ve been away, and somebody clocked in every day")
        // Nobody's touched it, and nobody's looking at it either.
        let over = await within { lobby.arrival == nil }
        XCTAssertTrue(over && !museum.expecting, "it puts itself away")
    }

    @MainActor func testNobodyWithSomewhereToBeGetsACard() throws {
        for (why, regular, listening, sent) in [("the first time, he finds the switch", false, false, false), ("you’re told instead", true, true, false), ("somebody sent you", true, false, true)] {
            let office = try Office(at: Self.busy)
            defer { office.shut() }
            office.museum.regular = regular
            if sent { office.lobby.sent() }
            office.lobby.arrive(listening: listening)
            XCTAssertTrue(office.lobby.arrival == nil && !office.museum.expecting, why)
            XCTAssertEqual(office.lobby.card.stamps.count, 1, "but you were in, and it says so: \(why)")
        }
        // A link can be a moment behind you.
        let office = try Office(at: Self.busy)
        defer { office.shut() }
        office.lobby.arrive(listening: false)
        XCTAssertNotNil(office.lobby.arrival)
        office.lobby.sent()
        XCTAssertTrue(office.lobby.arrival == nil && !office.museum.expecting, "the card gets out of the way")
    }

    /// All of it together, the way it is when you touch the icon.
    @MainActor func testTheLampComesOnBehindTheCard() async throws {
        let office = try Office(at: Self.busy), lobby = office.lobby, museum = office.museum
        defer { office.shut() }
        office.open()
        let up = await within { lobby.arrival != nil }
        XCTAssertTrue(up)
        let began = Date.now, lit = await within { !museum.asleep }
        XCTAssertTrue(lit)
        // If it's taken as long as the card does, the Mac's too busy to say which came first.
        if Date.now.timeIntervalSince(began) < Opening.leaves {
            XCTAssertNotNil(lobby.arrival, "he doesn’t wait for the card")
            XCTAssertFalse(museum.watched, "and you can’t see him yet")
        }
        let gone = await within { lobby.arrival == nil && museum.watched }
        XCTAssertTrue(gone && !museum.expecting, "nobody had to touch anything")
        XCTAssertTrue(museum.withOwl, "you’re where everybody else is")

        // Away to look at something else, and then away for the afternoon.
        for (time, card) in [(60.0, false), (9000, true)] {
            office.coming.phase = .background
            let left = await within { !museum.cold } // he knows when you went
            XCTAssertTrue(left)
            office.clock.skip += time
            office.coming.phase = .active
            let shown = await within(card ? Self.ages : 1.5) { lobby.arrival != nil }
            XCTAssertEqual(shown, card, "gone for \(Int(time)) seconds")
        }
    }

    /// A link's for something, so you're there, and there isn't a card. Nobody else's link does anything it didn't do before.
    @MainActor func testALinkTakesYouStraightThere() async throws {
        let office = try Office(at: Self.busy, channels: [.walls]), museum = office.museum, was = (Doorman.indoors, Doorman.upright)
        defer { office.shut(); (Doorman.indoors, Doorman.upright) = was }
        office.open()
        let ready = await within { office.bell.picked != nil }
        XCTAssertTrue(ready)
        func follow(_ link: String) throws { office.bell.picked?(try XCTUnwrap(URL(string: link))) }
        XCTAssertFalse(office.memory.bool(forKey: "desk"))
        try follow("officenoun://desk")
        XCTAssertNil(office.lobby.arrival, "you’ve got somewhere to be")
        let sat = await within { office.memory.bool(forKey: "desk") && !museum.watched }
        XCTAssertTrue(sat, "you’re at the desk")
        XCTAssertFalse(Doorman.indoors)
        for room in ["colleagues", "lecture"] {
            try follow("officenoun://" + room)
            let there = await within { Doorman.indoors && !Doorman.upright && !museum.watched }
            XCTAssertTrue(there, room)
            // The magazine goes on top of everything, so you're out of there and you're not in the museum either.
            try follow("officenoun://magazine/7")
            let reading = await within { !Doorman.indoors && Doorman.upright && !museum.watched }
            XCTAssertTrue(reading, "out of \(room)")
        }
        // Anything he's never heard of is the front door.
        try follow("officenoun://home")
        let home = await within { museum.watched && !Doorman.upright }
        XCTAssertTrue(home)
        // This copy's only got the one channel, so the office is the desk.
        office.memory.removeObject(forKey: "desk")
        try follow("officenoun://office")
        let back = await within { office.memory.bool(forKey: "desk") && !Doorman.upright && !museum.watched }
        XCTAssertTrue(back)
        XCTAssertNil(office.lobby.arrival, "and it’s never late")
    }

    // MARK: The doors

    /// He waits eight seconds at a door, and that's as long as there's a sign.
    @MainActor func testTheSignGoesWithTheDoor() throws {
        let door = 34 * 20, gallery = Office.gallery(read: Self.busy)
        for half in -20..<70 {
            let into = Double(half) / 2, moment = Round.start(of: door).addingTimeInterval(into)
            let museum = Museum(store: GalleryStore(folder: nil), clock: { moment.addingTimeInterval(Round.delay) })
            museum.hang(gallery)
            XCTAssertEqual(museum.sign(at: museum.stop) != nil, into >= 0 && into < Round.hello, "\(into) seconds after he gets there")
            XCTAssertEqual(museum.atDoor, museum.sign(at: museum.stop) != nil)
            XCTAssertEqual(museum.owlStop, Round.moment(at: moment).stop, "nobody’s kept waiting by it")
        }
        // It's inside the doorway, under the picture at the far end and over your head.
        for size in Self.phones {
            for (_, type) in Self.types {
                let plan = Plan(size: size, top: Self.top(size), bottom: Self.bottom(size), type: min(2.2, type)), sign = Signpost.space(plan)
                XCTAssertTrue(sign.minX >= plan.sill && sign.maxX <= size.width - plan.sill && sign.minY > plan.lintel && sign.maxY < plan.floor, "\(size) \(type) \(sign)")
            }
        }
    }

    // MARK: The desk

    @MainActor func testTheDeskFitsEveryPhone() throws {
        Look.bringFonts(from: try Office.phone())
        let host = UIHostingController(rootView: AnyView(Color.black)), window = UIWindow(frame: CGRect(origin: .zero, size: Self.phones[0]))
        window.rootViewController = host
        window.isHidden = false
        defer { window.isHidden = true }
        for (moment, special) in [(Self.busy, true), (Self.quiet, false)] {
            let office = try Office(at: moment)
            defer { office.shut() }
            XCTAssertEqual(Brief.specials(office.lobby.bulletin, at: moment, most: 1).isEmpty, !special)
            for size in Self.phones {
                for (name, type) in Self.types {
                    let desk = Counter(size: size, top: Self.top(size), bottom: Self.bottom(size), type: type, special: special), what = "\(size) \(name) \(special)"
                    let screen = desk.slot.insetBy(dx: -Counter.rim, dy: -Counter.rim)
                    XCTAssertTrue(CGRect(origin: .zero, size: size).contains(screen), what)
                    XCTAssertEqual(desk.slot.width / desk.slot.height, size.width / size.height, accuracy: 0.01, "it’s the whole room, and it isn’t squashed: \(what)")
                    XCTAssertTrue(desk.note.minY >= Self.top(size) && !desk.note.intersects(screen) && desk.note.maxX <= size.width, "his note’s got a place to itself: \(what)")
                    XCTAssertGreaterThan(desk.telly.width, 110, "you can see what’s on: \(what)")
                    if !desk.big { XCTAssertTrue(desk.tellies.x >= screen.maxX + 12 && desk.tellies.x + desk.telly.width + Counter.rim * 2 <= size.width - desk.margin + 1, what) }
                    XCTAssertTrue(desk.rest.minY > screen.maxY && desk.rest.height > 150, what)
                    // Either there's room for all of it, or you can get to the rest.
                    window.frame = CGRect(origin: .zero, size: size)
                    host.rootView = AnyView(FrontDesk(house: office.house, counter: desk, there: false, live: false) { _ in }.frame(width: size.width, height: size.height).ignoresSafeArea().dynamicTypeSize(name).id(what))
                    window.layoutIfNeeded()
                    let rest = try XCTUnwrap(Self.scroll(in: host.view), what)
                    XCTAssertLessThanOrEqual(rest.contentSize.width, size.width + 1, what)
                    if !desk.scrolls { XCTAssertLessThanOrEqual(rest.contentSize.height, rest.bounds.height + 4, "nothing’s fallen off the end, give or take the margin: \(what)") }
                }
            }
        }
    }
    @MainActor private static func scroll(in view: UIView) -> UIScrollView? {
        if let found = view as? UIScrollView { return found }
        for one in view.subviews { if let found = scroll(in: one) { return found } }
        return nil
    }

    /// You step back and the room gets smaller, and that's only the drawing of it. When the room was told, it measured itself against the edges of the phone on every step, and the lamp jumped.
    @MainActor func testTheRoomDoesntKnowYouveSteppedBack() async throws {
        let way = Way(), page = UIHostingController(rootView: Stood(way: way))
        let window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene))
        page.additionalSafeAreaInsets = UIEdgeInsets(top: 59, left: 0, bottom: 34, right: 0)
        window.rootViewController = page
        window.isHidden = false
        defer { window.isHidden = true }
        try await Task.sleep(for: .milliseconds(400))
        let room = try XCTUnwrap(way.sizes.last)
        (way.sizes, way.steps) = ([], 0)
        for back in [true, false] {
            way.back = back
            try await Task.sleep(for: .milliseconds(1100))
        }
        XCTAssertGreaterThanOrEqual(way.steps, 2, "there and back again")
        XCTAssertEqual(way.sizes.filter { $0 != room }, [], "it was \(room)")
    }
    @MainActor @Observable final class Way {
        var back = false
        @ObservationIgnored var sizes: [[CGFloat]] = []
        @ObservationIgnored var steps = 0
    }
    struct Stood: View {
        @Bindable var way: Way
        var body: some View {
            StepBack(back: $way.back, still: false, type: 1, special: false, onStep: { way.steps += 1 }) { _, _ in
                GeometryReader { space in
                    let now = [space.size.width, space.size.height, space.safeAreaInsets.top, space.safeAreaInsets.bottom]
                    Color.orange.onChange(of: now, initial: true) { way.sizes.append(now) }
                }
            } desk: { _ in Color.blue }
        }
    }

    /// One of the pictures goes light and dark too fast for some people to look at safely. It keeps still, and they all do for anybody who's asked their phone to go easy on that.
    @MainActor func testWhatFlashesKeepsStill() throws {
        let pictures = ["calm", "hzvd9cjc-1014073669330649"].map {
            Picture(id: $0, name: "Picture", by: "Somebody", kind: .skeleton, gift: false, line: nil, know: nil, words: nil, year: nil, site: nil, page: nil, small: URL(string: "https://officenoun.xyz/p.webp")!, large: URL(string: "https://officenoun.xyz/\($0).mp4"), width: 400, height: 400)
        }
        let office = try Office(at: Self.busy), calm = pictures[0]
        defer { office.shut() }
        XCTAssertEqual(pictures.map(office.museum.moving), [true, false], "just the one of them")
        office.museum.dimmed = true
        XCTAssertFalse(office.museum.moving(calm), "and then none of them")
    }

    /// The lamp's the way out of every room, so it has to be where it looks like it is, for anybody who's listening instead of looking. Even in a room that opens with nothing else in it yet.
    @MainActor func testWhereTheEdgesAre() async throws {
        let office = try Office(at: Self.busy)
        defer { office.shut() }
        Self.listening(true)
        defer { Self.listening(false) }
        let scene = try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene), window = UIWindow(windowScene: scene), library = office.house.library
        defer { (window.isHidden, window.rootViewController) = (true, nil) }
        var said = ["scene \(scene.coordinateSpace.bounds) screen \(scene.screen.bounds) scale \(scene.screen.scale) way up \(scene.interfaceOrientation.rawValue)"]
        let rooms: [(String, AnyView)] = [
            ("an empty one", AnyView(Color.black.wayOut {}.accessibilityAction(.escape) {})),
            ("colleagues", AnyView(Colleagues(roster: library.roster, today: 128, onClose: {}))),
            ("the lecture hall", AnyView(Lecture(library: library, clock: { Self.busy }, onClose: {}))),
            ("the track", AnyView(Trackside(roster: library.roster, today: 128, clock: { Self.busy }, onClose: {}))),
            ("colleagues again", AnyView(Colleagues(roster: library.roster, today: 128, onClose: {})))
        ]
        for (name, room) in rooms {
            window.rootViewController = UIHostingController(rootView: room)
            window.isHidden = false
            try await Task.sleep(for: .seconds(2))
            said.append("\(name): window \(window.bounds) edges \(window.safeAreaInsets) wide \(window.traitCollection.horizontalSizeClass.rawValue) tall \(window.traitCollection.verticalSizeClass.rawValue) lamp \(Self.heard("Back to the desk", in: window)?.accessibilityFrame ?? .zero)")
        }
        let notes = XCTAttachment(string: said.joined(separator: "\n"))
        (notes.name, notes.lifetime) = ("tv-duo-edges", .keepAlways)
        add(notes)
    }
    @MainActor func testTheLampIsWhereItLooksLikeItIs() async throws {
        let office = try Office(at: Self.busy)
        defer { office.shut() }
        Self.listening(true)
        defer { Self.listening(false) }
        let library = office.house.library
        let rooms: [(String, AnyView)] = [
            ("colleagues", AnyView(Colleagues(roster: library.roster, today: 128, onClose: {}))),
            ("the lecture hall", AnyView(Lecture(library: library, clock: { Self.busy }, onClose: {}))),
            ("the track", AnyView(Trackside(roster: library.roster, today: 128, clock: { Self.busy }, onClose: {}))),
            ("an empty one", AnyView(Color.black.wayOut {}.accessibilityAction(.escape) {}))
        ]
        let window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene))
        defer { (window.isHidden, window.rootViewController) = (true, nil) }
        for (name, room) in rooms {
            window.rootViewController = UIHostingController(rootView: room)
            window.isHidden = false
            var lamp: NSObject?
            let found = await within { lamp = Self.heard("Back to the desk", in: window); return lamp != nil }
            guard found, let place = lamp?.accessibilityFrame else { XCTFail("nobody could find the lamp in \(name)"); continue }
            XCTAssertTrue(place.width < 80 && place.height < 80, "in \(name) it says it’s \(place)")
            XCTAssertTrue(place.midX > window.bounds.width * 0.8 && place.midY < window.bounds.height * 0.2, "in \(name) it says it’s \(place)")
        }
    }
    /// A phone only says where things are when there's somebody to say it to. In a test there isn't, unless you tell it there is, and this is how the test kits do it.
    @MainActor private static func listening(_ on: Bool) {
        let root = ProcessInfo.processInfo.environment["IPHONE_SIMULATOR_ROOT"] ?? ""
        guard let library = dlopen(root + "/usr/lib/libAccessibility.dylib", RTLD_LAZY), let place = dlsym(library, "_AXSSetAutomationEnabled") else { return }
        unsafeBitCast(place, to: (@convention(c) (Int32) -> Void).self)(on ? 1 : 0)
    }
    /// The first thing that's called this, out of everything VoiceOver could read.
    @MainActor private static func heard(_ name: String, in thing: NSObject, _ depth: Int = 0) -> NSObject? {
        guard depth < 60, !thing.accessibilityElementsHidden else { return nil }
        if thing.isAccessibilityElement { return thing.accessibilityLabel == name ? thing : nil }
        let inside = (thing.accessibilityElements ?? []).compactMap { $0 as? NSObject } + ((thing as? UIView)?.subviews ?? [])
        for one in inside { if let found = heard(name, in: one, depth + 1) { return found } }
        return nil
    }

    /// You go in through the door you touched, wherever it is on the desk, and there's never a gap round the edge of anything.
    func testYouWalkInThroughTheDoorYouTouched() {
        for phone in Self.phones {
            let glass = CGRect(origin: .zero, size: phone), top = Self.top(phone), room = CGRect(x: 0, y: top, width: phone.width, height: phone.height - top - Self.bottom(phone))
            let wide = (phone.width - 45) / 2
            for tile in [CGRect(x: 20, y: phone.height - 220, width: wide, height: 92), CGRect(x: 25 + wide, y: phone.height - 84, width: wide, height: 92), CGRect(x: 20, y: 300, width: phone.width - 40, height: 170)] {
                let way = Approach(tile: tile, glass: glass, room: room)
                func drawn(_ rect: CGRect, _ how: CGAffineTransform) -> CGRect { rect.offsetBy(dx: -room.minX, dy: -room.minY).applying(how).offsetBy(dx: room.minX, dy: room.minY) }
                func same(_ a: CGRect, _ b: CGRect) -> Bool { abs(a.minX - b.minX) + abs(a.minY - b.minY) + abs(a.maxX - b.maxX) + abs(a.maxY - b.maxY) < 0.01 }
                XCTAssertTrue(same(way.doorway(0), tile), "it starts as the door on the desk")
                XCTAssertTrue(same(way.doorway(1), glass) && same(drawn(glass, way.inside(1)), glass), "and then you’re in")
                XCTAssertTrue(same(drawn(glass, way.outside(0)), glass), "the desk’s where it was until you go")
                for part in stride(from: 0.0, through: 1, by: 0.05) {
                    let door = way.doorway(part).insetBy(dx: 0.01, dy: 0.01)
                    XCTAssertTrue(drawn(glass, way.inside(part)).contains(door), "there’s a room behind all of the doorway, \(part) of the way into \(tile) on \(phone)")
                    XCTAssertTrue(drawn(glass, way.outside(part)).contains(glass.insetBy(dx: 0.01, dy: 0.01)), "and a desk behind all of that")
                }
            }
        }
    }

    @MainActor func testThePaperAndTheTrackFitEveryPhone() throws {
        let office = try Office(at: Self.busy)
        defer { office.shut() }
        let roster = office.house.library.roster, race = Track(number: 2893, hex: String(repeating: "0123456789abcdef", count: 4))
        let story = #"{"items":[{"id":"a","title":"there’s a horse track now, and it doesn’t close.","content_text":"there’s a race every five minutes.\n\neverybody sees the same one.","url":"https://officenoun.xyz/track/","date_published":"2026-12-28T20:00:00Z"}]}"#
        let wire = try OfficeNoun.Wire.parse(Data(story.utf8), read: Self.busy)
        XCTAssertEqual(wire.items.count, 1)
        let arrival = TimeCard.Arrival(day: 128, stamps: [Self.busy, Self.busy], missed: 120...127)
        let views: [(String, AnyView)] = [
            ("paper", AnyView(Newspaper(wire: wire, roster: roster, channels: Channel.allCases, now: Self.busy) { _ in })),
            ("no paper", AnyView(Newspaper(wire: nil, roster: roster, channels: [.walls], now: Self.busy) { _ in })),
            ("track", AnyView(Trackside(roster: roster, today: 128, race: race, mine: 3) { Track.start(2893).addingTimeInterval(150) })),
            ("card", AnyView(ClockIn(arrival: arrival, roster: roster, still: false, line: { "on tv, the street with five doors. i’m in room nine." }) {}))
        ]
        for size in Self.phones {
            for (name, view) in views {
                for type in [DynamicTypeSize.large, .accessibility5] {
                    let host = UIHostingController(rootView: view.dynamicTypeSize(type))
                    host.view.frame = CGRect(origin: .zero, size: size)
                    host.view.layoutIfNeeded()
                    XCTAssertLessThanOrEqual(host.sizeThatFits(in: size).width, size.width + 1, "\(name) at \(size) \(type)")
                }
            }
        }
        // Everybody's got a coat and a name, and so has the company.
        XCTAssertEqual(race.runs, Array(12...19))
        for horse in Set(race.runs + Track(number: 1500).runs) { XCTAssertNotNil(Horse.picture(horse, rider: 71, .running(1)), Downs.name(horse)) }
        XCTAssertEqual(Set((0..<20).map(Downs.name)).count, 20)
    }

    // MARK: Being rung

    /// The phone's only asked when you touch a bell, and it's only asked once.
    @MainActor func testNobodysRungUntilTheyAsk() async throws {
        let office = try Office(at: Self.busy), lobby = office.lobby, bell = office.bell
        defer { office.shut() }
        lobby.arrive(listening: false)
        lobby.seen()
        let looked = await within { bell.looked > 0 && bell.checked > 0 }
        XCTAssertTrue(looked)
        XCTAssertTrue(bell.asked == 0 && bell.calls.isEmpty, "nobody’s said anything about being rung")
        XCTAssertTrue(lobby.card.isNew, "and there’s no bell to touch, your first time in")

        bell.will = false
        await lobby.ringMornings()
        XCTAssertTrue(bell.asked == 1 && bell.calls.isEmpty && !lobby.calls.mornings, "no means no")
        XCTAssertTrue(lobby.shut && lobby.word != nil, "and he tells you where to change your mind")
        await lobby.ringMornings()
        XCTAssertTrue(bell.asked == 1 && bell.calls.isEmpty, "he doesn’t ask twice")

        bell.says = .yes
        await lobby.ringMornings()
        XCTAssertTrue(lobby.calls.mornings && !lobby.shut && bell.asked == 1)
        XCTAssertTrue(bell.calls.count == 7 && bell.calls.allSatisfy { $0.isMorning && $0.link.absoluteString == "officenoun://you" }, "a week of mornings, and that’s all")
        for call in bell.calls {
            let noun = office.house.library.roster.noun(on: OfficeCalendar.day(at: call.reminder.fire)), face = try XCTUnwrap(bell.pictures[call.reminder.id])
            XCTAssertTrue(FileManager.default.fileExists(atPath: face.path), "with their picture: \(PassCopy.quiet(noun.headLabel))")
        }
        let show = try XCTUnwrap(Brief.specials(lobby.bulletin, at: lobby.now, most: 1).first)
        await lobby.ring(about: show)
        XCTAssertTrue(bell.calls.count == 8 && bell.calls.contains { $0.link == show.errand.link }, "and something you’d rather not miss")

        // It's all still down when you come back, so nothing's done twice. Then you've had enough.
        let (booked, checked) = (bell.booked, bell.checked)
        lobby.leave()
        lobby.arrive(listening: false)
        let again = await within { bell.checked > checked }
        XCTAssertTrue(again && bell.booked == booked)
        XCTAssertTrue(Lobby(museum: office.museum, roster: office.house.library.roster, memory: office.memory, exchange: bell).calls.wants(show), "and he remembers")
        await lobby.ringMornings()
        await lobby.ring(about: show)
        XCTAssertTrue(bell.calls.isEmpty && lobby.calls.isEmpty && bell.asked == 1)
    }

    /// The store's copy of the app hasn't got channel one. So nothing in it asks about it, says it's on, or rings about it.
    @MainActor func testACopyWithOnlyTheWallsKeepsToThem() async throws {
        #if OFFICE_COIN
        XCTAssertEqual(Lobby.everything, Channel.allCases)
        #else
        XCTAssertEqual(Lobby.everything, [.walls])
        #endif
        let start = Self.busy.addingTimeInterval(-60), noon = Self.busy.addingTimeInterval(3600)
        let film = #"{"T":360,"title":"one film","at":0,"chapters":[{"at":0,"name":"the first bit"},{"at":180,"name":"the second bit"}],"guide":[{"at":"\#(start.ISO8601Format())","title":"one film"}]}"#
        let walls = #"{"part":2,"of":9,"now":{"name":"a frog","by":"somebody"}}"#
        for channels in [Channel.allCases, [.walls]] {
            let both = channels.contains(.office), show = Calls.Show(channel: .office, at: noon, title: "one night at the office")
            var calls = Calls()
            calls.flip(show)
            let office = try Office(at: Self.busy, channels: channels, calls: calls, kept: ["office.json": film, "walls.json": walls]), lobby = office.lobby
            defer { office.shut() }
            NoAnswer.asked = []
            lobby.arrive(listening: false)
            let heard = await within { lobby.bulletin.walls != nil && NoAnswer.asked.contains { $0.contains("walls-tv") } }
            XCTAssertTrue(heard)
            let tried = await within(both ? Self.ages : 1) { NoAnswer.asked.contains { $0.contains("live.officenoun") } }
            XCTAssertEqual(tried, both, "who’s asked: \(NoAnswer.asked)")
            XCTAssertEqual(lobby.bulletin.office != nil, both)
            XCTAssertEqual(lobby.hello.contains("on tv"), both, lobby.hello)
            XCTAssertEqual(lobby.calls.wants(show), both, "what you asked for before it went")
        }
    }
}

// MARK: Somewhere to try it

/// Everything on the ground floor, with a clock of its own, no memory of last time, and a telephone that isn't plugged in.
@MainActor private final class Office {
    let house: House, bell = Unplugged(), clock: Clock, memory: UserDefaults, coming = Coming()
    var lobby: Lobby { house.lobby }
    var museum: Museum { house.museum }
    private let box = "front-" + UUID().uuidString, folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
    private var window: UIWindow?

    /// The time, and it can be put on.
    final class Clock {
        let start: Date, began = Date()
        var skip: TimeInterval = 0
        init(_ start: Date) { self.start = start }
        var now: Date { start.addingTimeInterval(Date().timeIntervalSince(began) + skip) }
    }
    /// Whether you're in, as far as the phone's concerned.
    @Observable final class Coming { var phase = ScenePhase.active }
    private struct Doors: View {
        let house: House, coming: Coming
        var body: some View { Front(house: house).environment(\.scenePhase, coming.phase) }
    }
    private struct Kept: Encodable { let data: Data, read: Date }

    static func phone() throws -> URL { try XCTUnwrap(Bundle.main.resourceURL).appendingPathComponent("Phone") }

    init(at moment: Date, channels: [Channel] = Lobby.everything, calls: Calls? = nil, kept: [String: String] = [:]) throws {
        let library = try StationLibrary(directory: XCTUnwrap(Bundle.main.resourceURL).appendingPathComponent("Station")), clock = Clock(moment)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let gallery = Self.gallery(read: moment)
        try JSONEncoder().encode(gallery).write(to: folder.appendingPathComponent("gallery.json"))
        for (name, text) in kept { try JSONEncoder().encode(Kept(data: Data(text.utf8), read: moment)).write(to: folder.appendingPathComponent(name)) }
        memory = try XCTUnwrap(UserDefaults(suiteName: box))
        memory.set(Welcome.Thing.done.rawValue, forKey: "met")
        memory.set(OfficeCalendar.day(at: .now), forKey: "joked")
        memory.set(false, forKey: "sound")
        if let calls { memory.set(try JSONEncoder().encode(calls), forKey: "calls") }
        let museum = Museum(store: GalleryStore(folder: folder, session: NoAnswer.session), clock: { clock.now })
        museum.hang(gallery)
        for picture in gallery.rooms.joined() { museum.art.hang(Self.drawing, for: picture.small) }
        let lobby = Lobby(museum: museum, roster: library.roster, memory: memory, channels: channels, exchange: bell, bulletins: BulletinStore(folder: folder, session: NoAnswer.session),
                          papers: WireStore(folder: folder, session: NoAnswer.session), films: FilmStore(folder: folder, session: NoAnswer.session))
        self.clock = clock
        house = House(library: library, folder: try Self.phone(), museum: museum, memory: memory, lobby: lobby)
    }

    /// On the glass, the way the app is.
    func open() {
        let upright = CGRect(x: 0, y: 0, width: 393, height: 852), window = UIWindow(frame: upright)
        window.windowScene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        window.frame = upright // any wider and it's a television
        window.rootViewController = UIHostingController(rootView: Doors(house: house, coming: coming))
        window.isHidden = false
        self.window = window
    }

    func shut() {
        lobby.leave()
        museum.close()
        window?.isHidden = true
        window?.rootViewController = nil
        window = nil
        memory.removePersistentDomain(forName: box)
        try? FileManager.default.removeItem(at: folder)
    }

    /// Two rooms, with something in every frame.
    static func gallery(read: Date) -> Gallery {
        let kinds = Picture.Kind.allCases
        let rooms = (0..<2).map { room in
            (0..<Round.perRoom).map { place in
                let i = room * Round.perRoom + place
                return Picture(id: "p\(i)", name: "Picture \(i)", by: "Somebody \(i % 5)", kind: kinds[(i + room) % kinds.count], gift: false, line: "it’s number \(i).", know: nil, words: nil, year: 2026, site: nil, page: nil,
                               small: URL(string: "https://officenoun.xyz/wall/art/p\(i).webp")!, large: nil, width: 400, height: 400)
            }
        }
        return Gallery(rooms: rooms, round: Round(stretches: [.init(trip: 0, shift: 0, rooms: 2)]), read: read)
    }
    private static let drawing = UIGraphicsImageRenderer(size: CGSize(width: 40, height: 40)).image { page in
        UIColor.orange.setFill()
        page.fill(CGRect(x: 0, y: 0, width: 40, height: 40))
    }.cgImage!
}

/// A telephone that isn't plugged in. It says what it's told to, and remembers what it was asked.
@MainActor private final class Unplugged: Exchange {
    var says = Calls.Answer.notAsked, will = true
    private(set) var looked = 0, asked = 0, checked = 0, booked = 0
    private(set) var calls: [Calls.Call] = [], pictures: [String: URL] = [:]
    var picked: ((URL) -> Void)?

    func answer() async -> Calls.Answer { looked += 1; return says }
    func ask() async -> Bool { asked += 1; says = will ? .yes : .no; return will }
    func booked() async -> Set<String> { checked += 1; return Set(calls.map(\.slip)) }
    func book(_ calls: [Calls.Call], pictures: [String: URL]) async { (self.calls, self.pictures) = (calls, pictures); booked += 1 }
}

/// Nobody's in, whoever you ring. It writes down who you tried.
private final class NoAnswer: URLProtocol {
    private static let lock = NSLock()
    nonisolated(unsafe) private static var list: [String] = []
    static var asked: [String] { get { lock.withLock { list } } set { lock.withLock { list = newValue } } }
    static var session: URLSession {
        let setup = URLSessionConfiguration.ephemeral
        setup.protocolClasses = [NoAnswer.self]
        return URLSession(configuration: setup)
    }
    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }
    override func startLoading() {
        if let host = request.url?.host() { Self.lock.withLock { Self.list.append(host) } }
        client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet))
    }
    override func stopLoading() {}
}
