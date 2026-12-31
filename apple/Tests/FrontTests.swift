import AVFoundation
import SwiftUI
import UIKit
import XCTest
@testable import OfficeNoun

/// The way in, the sign in the doorway, the front desk and its bells, inside the finished app.
/// Nothing comes from the internet, nobody's really rung, and there isn't a sound.
final class FrontTests: XCTestCase {
    private static let phones = [CGSize(width: 320, height: 568), CGSize(width: 375, height: 667), CGSize(width: 393, height: 852), CGSize(width: 440, height: 956)]
    /// The smallest iPad, the usual one and the biggest, both ways up.
    private static let tablets = [CGSize(width: 744, height: 1133), CGSize(width: 820, height: 1180), CGSize(width: 1032, height: 1376)].flatMap { [$0, CGSize(width: $0.height, height: $0.width)] }
    /// And what somebody might pull a window into on one. It won't go any smaller than the smallest phone.
    private static let windows = [CGSize(width: 375, height: 1012), CGSize(width: 507, height: 1012), CGSize(width: 678, height: 1032), CGSize(width: 850, height: 568), CGSize(width: 1376, height: 700)]
    /// What the phone does to the size of ordinary type, from the smallest to the largest there is.
    private static let types: [(DynamicTypeSize, CGFloat)] = [(.xSmall, 14 / 17), (.large, 1), (.xxxLarge, 23 / 17), (.accessibility1, 28 / 17), (.accessibility3, 40 / 17), (.accessibility5, 53 / 17)]
    private static func top(_ size: CGSize) -> CGFloat { size.width > 640 ? 32 : size.height > 700 ? 59 : 0 }
    private static func bottom(_ size: CGSize) -> CGFloat { size.width > 640 ? 20 : size.height > 700 ? 34 : 0 }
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

    /// All of it together, the way it is when you touch the icon. He doesn't find the switch until you've stepped down off the card, so you're there to see it.
    @MainActor func testTheLampWaitsForTheCard() async throws {
        let office = try Office(at: Self.busy), lobby = office.lobby, museum = office.museum
        defer { office.shut() }
        office.open()
        let up = await within { lobby.arrival != nil && !museum.watched } // the room hears about the card a moment after it's up
        XCTAssertTrue(up && museum.asleep && museum.held, "it’s dark behind it")
        let began = Date.now, lit = await within { !museum.asleep }
        XCTAssertTrue(lit)
        XCTAssertGreaterThan(Date.now.timeIntervalSince(began), Opening.leaves, "they’re still on the card")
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
        // Put it away yourself and he gets on with it.
        XCTAssertTrue(museum.held)
        lobby.seen()
        XCTAssertFalse(museum.held)
        let soon = await within { !museum.asleep }
        XCTAssertTrue(soon)
    }

    /// A link's for something, so you're there, and there isn't a card. Nobody else's link does anything it didn't do before.
    @MainActor func testALinkTakesYouStraightThere() async throws {
        let office = try Office(at: Self.busy, channels: Channel.allCases), museum = office.museum, was = (Doorman.indoors, Doorman.upright)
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
        XCTAssertNil(office.lobby.arrival, "and it’s never late")
    }

    /// Sometimes the bell's what opens the app, and sometimes it's just as your card's going up. Either way you're somewhere else before anything's been drawn, and he has to know you're not in there with him.
    @MainActor func testHeKnowsWhereYouAreHoweverQuicklyYouGotThere() async throws {
        let was = (Doorman.indoors, Doorman.upright)
        defer { (Doorman.indoors, Doorman.upright) = was }
        // Whether you're looking at his room, whether you're in one of the others, and whether the phone's to stay the right way up.
        let places: [(String, Bool, Bool, Bool)] = [("home", true, false, false), ("desk", false, false, false), ("track", false, true, false), ("paper", false, false, true), ("magazine/7", false, false, true), ("owl", false, false, true)]
        for (place, watched, indoors, upright) in places {
            let link = try XCTUnwrap(URL(string: "officenoun://" + place))
            for early in [true, false] {
                (Doorman.indoors, Doorman.upright) = (false, false)
                let office = try Office(at: Self.busy), lobby = office.lobby, museum = office.museum, how = "\(place), \(early ? "before it was open" : "as the card went up")"
                var card = false
                office.bell.telling = { card = lobby.arrival != nil }
                if early { office.bell.rang = link }
                office.open()
                let open = await within { office.bell.picked != nil && office.bell.rang == nil }
                XCTAssertTrue(open, how)
                XCTAssertFalse(card, "you’ve got somewhere to be: \(how)")
                if !early {
                    lobby.leave()
                    museum.close()
                    office.clock.skip += 1800
                    lobby.arrive(listening: false)
                    XCTAssertNotNil(lobby.arrival, "you’re back from lunch")
                    office.bell.picked?(link)
                }
                XCTAssertNil(lobby.arrival, how)
                func so() -> Bool { museum.watched == watched && Doorman.indoors == indoors && Doorman.upright == upright }
                let known = await within(3, so)
                XCTAssertTrue(known, "\(how): watched \(museum.watched), indoors \(Doorman.indoors), upright \(Doorman.upright)")
                try await Task.sleep(for: .milliseconds(100))
                XCTAssertTrue(so(), "and it stays that way: \(how)")
                office.shut()
            }
        }
    }

    // MARK: What you can hear

    /// It's one building. The room's air is there next door as well, and at the table, and nobody stops it and starts it again to get you there.
    @MainActor func testItsTheSameAirNextDoor() async throws {
        let was = (Doorman.indoors, Doorman.upright, Sounds.player, Band.byHand, Band.manners)
        var air: Unheard?, sofar: [String] = []
        Sounds.player = { file in
            let player = try Unheard(contentsOf: file)
            if file.lastPathComponent == "air.wav" { air = player }
            return player
        }
        Band.byHand = { _ in }
        let office = try Office(at: Self.busy, sound: true)
        defer { office.shut(); (Doorman.indoors, Doorman.upright, Sounds.player, Band.byHand, Band.manners) = was }
        /// What it's told next, and nothing else.
        func hear(_ next: String..., when: String) async {
            sofar += next
            let so = await within { air?.told.count ?? 0 >= sofar.count }
            XCTAssertTrue(so && air?.told == sofar, "\(when): \(air?.told.suffix(5) ?? [])")
            sofar = air?.told ?? []
        }
        func follow(_ link: String) throws { office.bell.picked?(try XCTUnwrap(URL(string: "officenoun://" + link))) }

        office.open()
        await hear("play", "1.0 in 2.0", when: "you’ve come in")
        try follow("colleagues")
        await hear("0.4 in 0.35", when: "next door")
        for (link, indoors) in [("lecture", true), ("magazine/7", false), ("track", true)] {
            try follow(link)
            let there = await within { Doorman.indoors == indoors && Doorman.upright != indoors }
            XCTAssertTrue(there, link)
            await hear(when: "the same distance away: \(link)")
        }
        try follow("home")
        await hear("1.0 in 0.35", when: "back in the room")
        // The owl's got a whole night of his own to sit through.
        try follow("owl")
        await hear("0.0 in 0.35", "stop", when: "a game")
        try follow("home")
        await hear("play", "1.0 in 2.0", when: "and there’d been none, so it comes up slowly")

        // Wherever you are, these do what they do in the room.
        try follow("magazine/7")
        await hear("0.4 in 0.35", when: "at the table")
        air?.rung()
        NotificationCenter.default.post(name: AVAudioSession.interruptionNotification, object: nil)
        await hear("play", "0.4 in 2.0", when: "somebody rang")
        for (on, what) in [(false, "off by hand"), (true, "and on")] {
            office.house.flipSound()
            if on { await hear("play", "0.4 in 2.0", when: what) } else { await hear("stop", when: what) }
        }
        office.coming.phase = .background
        await hear("stop", when: "you’ve gone")
        office.coming.phase = .active
        await hear("play", "0.4 in 2.0", when: "you’re back")
    }

    // MARK: The doors

    /// You go in through one and come out of it, and you hear it shut. Whatever you leave the desk for after that, it isn't through there.
    @MainActor func testTheDoorShutsBehindYou() async throws {
        let was = (Doorman.indoors, Doorman.upright, Sounds.player, Band.byHand, Band.manners)
        var heard: Band?
        Sounds.player = { try Unheard(contentsOf: $0) }
        Band.byHand = { heard = $0 }
        let office = try Office(at: Self.busy, sound: true), doors = office.house.doors
        defer { office.shut(); (Doorman.indoors, Doorman.upright, Sounds.player, Band.byHand, Band.manners) = was }
        Self.listening(true)
        defer { Self.listening(false) }
        office.open()
        let ready = await within { office.bell.picked != nil }
        XCTAssertTrue(ready)
        office.bell.picked?(try XCTUnwrap(URL(string: "officenoun://desk")))
        func press(_ name: String) async -> Bool {
            var pressed = false // once is enough
            return await within { if !pressed { pressed = office.window.flatMap { Self.heard(name, in: $0) }?.accessibilityActivate() == true }; return pressed }
        }
        let colleagues = "colleagues, \(office.house.day - 1) before you" // one more every day
        let into = await press(colleagues)
        XCTAssertTrue(into && doors.through == .colleagues && !doors.scrolled, "\(office.window.map { Self.everything(in: $0).map(\.name) } ?? [])")
        let band = try XCTUnwrap(heard)
        _ = band.pull(Int(4 * Mixer.rate)) // that was the way in
        let out = await press("Back to the desk")
        XCTAssertTrue(out)
        let shut = await within { doors.through == nil }
        XCTAssertTrue(shut, "somebody’s left it open")
        let sound = band.pull(Int(Mixer.rate)).left, thud = try XCTUnwrap(Touch.behind.last).at
        /// How much of it there is, on average, between two times.
        func much(_ from: Double, _ to: Double) -> Float { let part = sound[Int(from * Mixer.rate)..<Int(to * Mixer.rate)]; return part.reduce(0) { $0 + $1 * $1 } / Float(part.count) }
        XCTAssertGreaterThan(much(thud - 0.01, thud + 0.05), 5 * much(thud - 0.25, thud - 0.05), "it shuts without a sound")

        // Put your head round the door and come straight out again, and there's one door shutting and not two.
        let again = await press(colleagues)
        XCTAssertTrue(again && doors.through == .colleagues)
        _ = band.pull(Int(0.4 * Mixer.rate))
        let straight = await press("Back to the desk")
        XCTAssertTrue(straight)
        let closed = await within { doors.through == nil }
        XCTAssertTrue(closed)
        let after = band.pull(Int(3 * Mixer.rate)).left, end = Int((thud + 0.5) * Mixer.rate)
        func loudest(_ part: ArraySlice<Float>) -> Float { part.reduce(0) { max($0, abs($1)) } }
        XCTAssertLessThan(loudest(after[end...]), 0.1 * loudest(after[..<end]), "that’s the door you went in by, and you’re back at the desk")
    }

    /// On a small phone there's more desk than glass. Come out of a room and it starts from the doors, and after that it starts from the top, like it always does.
    @MainActor func testYouComeBackToTheDoorsOnce() async throws {
        let office = try Office(at: Self.busy), size = CGSize(width: 320, height: 568), desk = Counter(size: size, top: 0, bottom: 0, type: 1, special: true), doors = office.house.doors
        defer { office.shut() }
        XCTAssertTrue(desk.scrolls)
        let host = UIHostingController(rootView: AnyView(EmptyView())), window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene))
        window.frame = CGRect(origin: .zero, size: size)
        window.rootViewController = host
        window.isHidden = false
        defer { (window.isHidden, window.rootViewController) = (true, nil) }
        doors.been = true
        for (time, bottom) in [("out of a room", true), ("back from the television", false)] {
            host.rootView = AnyView(FrontDesk(house: office.house, counter: desk, there: true, live: false) { _ in }.frame(width: size.width, height: size.height).ignoresSafeArea().id(time))
            let sat = await within { !doors.been && Self.scroll(in: host.view).map { $0.contentSize.height > $0.bounds.height && ($0.contentOffset.y > 20) == bottom } == true }
            XCTAssertTrue(sat, "\(time): \(String(describing: Self.scroll(in: host.view)?.contentOffset))")
        }
    }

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
        // And whoever made what's in there is on it: the least it ever says is what the room's called and who that was, and there's always the room for it.
        let words = try XCTUnwrap(Placard(at: door, in: gallery)), museum = Museum(store: GalleryStore(folder: nil))
        for says in [words.credits, words.by] { XCTAssertEqual(says?.contains(try XCTUnwrap(words.makers.first)), true, says ?? "nobody") }
        for size in Self.phones + Self.tablets + Self.windows {
            for (name, type) in Self.types {
                let plan = Plan(size: size, top: Self.top(size), bottom: Self.bottom(size), type: min(2.2, type)), sign = Signpost.space(plan)
                XCTAssertTrue(plan.doorway.contains(sign) && sign.minY > plan.lintel && sign.maxY < plan.floor, "\(size) \(type) \(sign)")
                let least = UIHostingController(rootView: Signpost(sign: words, place: door, museum: museum, plan: plan).card(rows: 0, all: false).dynamicTypeSize(min(name, .accessibility3)))
                XCTAssertLessThanOrEqual(least.sizeThatFits(in: sign.size).height, sign.height + 0.5, "\(size) \(name)") // it's said in whole dots
            }
        }
    }

    // MARK: The desk

    @MainActor func testTheDeskFitsEveryPhone() throws {
        let few = Self.types.filter { [.large, .xxxLarge, .accessibility3].contains($0.0) }
        Look.bringFonts(from: try Office.phone())
        let host = UIHostingController(rootView: AnyView(Color.black)), window = UIWindow(frame: CGRect(origin: .zero, size: Self.phones[0]))
        window.rootViewController = host
        window.isHidden = false
        defer { window.isHidden = true }
        for (moment, special, channels) in [(Self.busy, true, Channel.allCases), (Self.quiet, false, Channel.allCases), (Self.busy, true, []), (Self.quiet, false, [])] {
            let office = try Office(at: moment, channels: channels)
            defer { office.shut() }
            XCTAssertEqual(Brief.specials(office.lobby.bulletin, at: moment, most: 1).isEmpty, !special)
            for size in Self.phones + Self.tablets + Self.windows {
                let phone = Self.phones.contains(size)
                for (name, type) in phone ? Self.types : few {
                    let desk = Counter(size: size, top: Self.top(size), bottom: Self.bottom(size), type: type, special: special), what = "\(size) \(name) \(special) \(channels.count)"
                    let screen = desk.slot.insetBy(dx: -Counter.rim, dy: -Counter.rim)
                    XCTAssertTrue(CGRect(origin: .zero, size: size).contains(screen), what)
                    XCTAssertEqual(desk.slot.width / desk.slot.height, size.width / size.height, accuracy: 0.01, "it’s the whole room, and it isn’t squashed: \(what)")
                    XCTAssertTrue(desk.note.minY >= Self.top(size) && !desk.note.intersects(screen) && desk.note.maxX <= size.width, "his note’s got a place to itself: \(what)")
                    XCTAssertGreaterThan(desk.telly.width, 110, "you can see what’s on: \(what)")
                    if !desk.big { XCTAssertTrue(desk.tellies.x >= screen.maxX + 12 && desk.tellies.x + desk.telly.width + Counter.rim * 2 <= size.width - desk.margin + 1, what) }
                    XCTAssertTrue(desk.rest.minY > screen.maxY && desk.rest.height > (phone ? 150 : 129), what)
                    if Self.tablets.contains(size), type == 1 { XCTAssertFalse(desk.scrolls, "it all goes on an iPad: \(what)") }
                    if !desk.big { XCTAssertTrue(desk.pin.height > 90 && desk.tellies.y + desk.telly.height + Counter.rim * 2 + desk.caption + 12 + desk.pin.height <= desk.rest.minY, "a television, and your card under it: \(what)") }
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
    /// There's never the same thing on it twice. With only the one set there's a gap on the wall under it, and your card goes there and not next to the paper.
    @MainActor func testEverythingsOnTheDeskOnce() async throws {
        Look.bringFonts(from: try Office.phone())
        Self.listening(true)
        defer { Self.listening(false) }
        let window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene))
        defer { (window.isHidden, window.rootViewController) = (true, nil) }
        for channels in [Channel.allCases, []] {
            let office = try Office(at: Self.busy, channels: channels), house = office.house
            defer { office.shut() }
            for size in [CGSize(width: 393, height: 852), CGSize(width: 320, height: 568), CGSize(width: 1032, height: 1376), CGSize(width: 1376, height: 1032)] {
                let desk = Counter(size: size, top: Self.top(size), bottom: Self.bottom(size), type: 1, special: true), what = "\(size) \(channels.count)"
                window.frame = CGRect(origin: .zero, size: size)
                window.rootViewController = UIHostingController(rootView: FrontDesk(house: house, counter: desk, there: false, live: false) { _ in }.frame(width: size.width, height: size.height).ignoresSafeArea())
                window.isHidden = false
                var all: [(name: String, frame: CGRect)] = []
                func frames(_ start: String) -> [CGRect] { all.filter { $0.name.hasPrefix(start) }.map(\.frame) }
                let laid = await within { all = Self.everything(in: window); return !frames("Today’s paper").isEmpty && !frames("You’re number").isEmpty }
                XCTAssertTrue(laid, "\(what): \(all.map(\.name))")
                for channel in Channel.allCases { XCTAssertEqual(frames(channel.name).count, channels.contains(channel) ? 1 : 0, "\(channel.name): \(what)") }
                let cards = frames("You’re number"), papers = frames("Today’s paper"), sets = frames(channels.isEmpty ? "The owl’s screen" : Channel.walls.name)
                XCTAssertTrue(cards.count == 1 && papers.count == 1, "\(what): \(all.map(\.name))")
                guard let card = cards.first, let paper = papers.first, let set = sets.first else { continue }
                if channels.isEmpty {
                    XCTAssertTrue(card.minY >= set.maxY && card.maxY < paper.minY && abs(card.minX - set.minX) < 2 && abs(card.maxX - set.maxX) < 2, "under his screen: \(what) \(card) \(set)")
                    XCTAssertGreaterThan(paper.width, size.width * 0.85, "and the paper’s opened out a bit: \(what)")
                } else {
                    XCTAssertTrue(abs(card.minY - paper.minY) < 2 && card.maxX < paper.minX, "next to the paper: \(what) \(card) \(paper)")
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
        XCTAssertEqual(room.suffix(2).map { $0 }, [page.view.safeAreaInsets.top, page.view.safeAreaInsets.bottom], "this is what the room's told: \(room)")
        (way.sizes, way.steps) = ([], 0)
        for back in [true, false] {
            way.back = back
            try await Task.sleep(for: .milliseconds(1100))
        }
        XCTAssertGreaterThanOrEqual(way.steps, 2, "there and back again")
        XCTAssertEqual(way.sizes.filter { $0 != room }, [], "it was \(room)")
        // You come back to the desk from a room and there's a step. You look up from the television and there isn't, because nobody's walked anywhere.
        for door in [false, true] {
            let way = Way()
            (way.back, way.door) = (true, door)
            window.rootViewController = UIHostingController(rootView: Stood(way: way))
            let stood = await within { way.steps == (door ? 1 : 0) && way.sizes.count > 0 }
            XCTAssertTrue(stood, "\(way.steps)")
            try await Task.sleep(for: .milliseconds(200))
            XCTAssertEqual(way.steps, door ? 1 : 0)
        }
    }
    @MainActor @Observable final class Way {
        var back = false
        @ObservationIgnored var door = false
        @ObservationIgnored var sizes: [[CGFloat]] = []
        @ObservationIgnored var steps = 0
    }
    struct Stood: View {
        @Bindable var way: Way
        var body: some View {
            StepBack(back: $way.back, still: false, type: 1, special: false, walked: { way.door }, onStep: { way.steps += 1 }) { _, _ in
                GeometryReader { space in
                    let now = [space.size.width, space.size.height, space.safeAreaInsets.top, space.safeAreaInsets.bottom]
                    Color.orange.onChange(of: now, initial: true) { way.sizes.append(now) }
                }
            } desk: { _ in Color.blue }
        }
    }

    /// The room's in the app one step inside of StepBack, and that's where it has to know where the clock and the camera are.
    @MainActor func testTheRoomKnowsWhereTheClockIs() async throws {
        @MainActor final class Heard { var edges: [[CGFloat]] = [] }
        struct Page: View {
            let heard: Heard
            @State private var back = false
            var body: some View {
                StepBack(back: $back, still: false, type: 1, special: false) { _, _ in
                    GeometryReader { space in
                        let now = [space.safeAreaInsets.top, space.safeAreaInsets.leading, space.safeAreaInsets.bottom, space.safeAreaInsets.trailing, space.glass.width, space.glass.height]
                        Color.orange.onChange(of: now, initial: true) { heard.edges.append(now) }
                    }
                } desk: { _ in Color.blue }
            }
        }
        let window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene))
        defer { (window.isHidden, window.rootViewController) = (true, nil) }
        for (glass, top, right) in [(CGSize(width: 393, height: 852), 59.0, 0.0), (CGSize(width: 466, height: 678), 0, 84)] {
            let heard = Heard(), page = UIHostingController(rootView: Page(heard: heard))
            page.additionalSafeAreaInsets = UIEdgeInsets(top: top, left: 0, bottom: 34, right: right)
            window.frame = CGRect(origin: .zero, size: glass)
            window.rootViewController = page
            window.isHidden = false
            try await Task.sleep(for: .milliseconds(500))
            let edges = page.view.safeAreaInsets
            XCTAssertGreaterThan(edges.top + edges.right, 50)
            XCTAssertEqual(heard.edges.last ?? [], [edges.top, edges.left, edges.bottom, edges.right, glass.width, glass.height], "top, left, bottom, right, and all of the glass")
        }
    }
    /// The word on the way to the desk isn't printed on anybody's frame.
    @MainActor func testTheDeskSignIsClearOfThePicture() {
        for (phone, top, strip) in [(CGSize(width: 320, height: 568), 0.0, 0.0), (CGSize(width: 375, height: 667), 0, 0), (CGSize(width: 393, height: 852), 59, 0), (CGSize(width: 440, height: 956), 62, 0), (CGSize(width: 466, height: 678), 0, 84), (CGSize(width: 951, height: 669), 0, 84), (CGSize(width: 669, height: 951), 82, 0)] + Self.tablets.map({ ($0, 32, 0) }) {
            let plan = Plan(size: phone, top: top, bottom: 34, type: 1, clear: CGRect(x: 0, y: 0, width: phone.width - strip, height: phone.height))
            let middle = CGPoint(x: plan.inner.maxX - 14, y: max(plan.top, Look.ceiling) + 24), word = CGRect(x: middle.x - 12, y: middle.y + 7, width: 24, height: 11)
            for shape in [0.42, 0.56, 0.68, 0.75, 0.82, 1, 1.2, 1.5, 1.78] {
                let frame = plan.box(shape).insetBy(dx: -Plan.frame, dy: -Plan.frame)
                XCTAssertFalse(frame.intersects(word), "\(phone), a picture \(shape) wide for its height: the word’s at \(word), the frame’s at \(frame)")
            }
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
            // On a phone that folds, the corner's this side of the clock and the camera.
            let clear = window.bounds.inset(by: window.safeAreaInsets)
            XCTAssertTrue(place.midX > clear.minX + clear.width * 0.8 && place.midY < window.bounds.height * 0.2, "in \(name) it says it’s \(place)")
        }
    }
    /// He can be got by somebody who's listening for him as well as by a finger, and either way they're told it's over and can have another go.
    @MainActor func testAnybodyCanGetTheOwl() async throws {
        let resources = try Office.phone(), scene = try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene)
        Self.listening(true)
        (Band.byHand, Shift.number) = ({ _ in }, 7)
        defer { Self.listening(false); (Band.byHand, Shift.number) = (nil, nil) }
        let rooms = ["by ear", "by finger"].map { how in
            let window = UIWindow(windowScene: scene)
            window.rootViewController = UIHostingController(rootView: Perch(folder: resources) {})
            window.isHidden = false
            return (how: how, window: window)
        }
        defer { for room in rooms { (room.window.isHidden, room.window.rootViewController) = (true, nil) } }
        /// All of them, or nothing.
        func find(_ name: String) async -> [NSObject] {
            var all: [NSObject] = []
            _ = await within { all = rooms.compactMap { Self.heard(name, in: $0.window) }; return all.count == rooms.count }
            return all.count == rooms.count ? all : []
        }
        let goodnight = await find("Goodnight")
        XCTAssertFalse(goodnight.isEmpty, "he tells you how it goes")
        for button in goodnight { XCTAssertTrue(button.accessibilityActivate()) }
        let asleep = await find("The owl, asleep")
        XCTAssertFalse(asleep.isEmpty, "there's nothing but him in the dark: \(rooms.map { Self.everything(in: $0.window).map(\.name) })")
        XCTAssertTrue(asleep.first?.accessibilityActivate() == true)
        let window = rooms[1].window, under = window.hitTest(CGPoint(x: window.bounds.midX, y: window.bounds.midY), with: nil)
        under?.touchesBegan([], with: nil)
        let again = await find("Goodnight")
        XCTAssertFalse(again.isEmpty, "somebody got him, \(rooms.map { room in "\(room.how): \(Self.everything(in: room.window).map(\.name))" }), \(String(describing: under))")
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

    // MARK: On its side

    /// What's down either end of the glass, on every phone that lies down: nothing, the camera and its margins, and one that folds, which has them all down one side. Whichever way round you've got it.
    private static let lain: [(glass: CGSize, ends: [CGFloat])] = [
        (CGSize(width: 568, height: 320), [0, 0]), (CGSize(width: 667, height: 375), [0, 0]), (CGSize(width: 693, height: 320), [48, 48]), (CGSize(width: 852, height: 393), [59, 59]),
        (CGSize(width: 874, height: 402), [62, 62]), (CGSize(width: 956, height: 440), [62, 62]), (CGSize(width: 678, height: 466), [84, 0]), (CGSize(width: 678, height: 466), [0, 84])
    ]

    @MainActor func testTheRoomFitsLyingDown() throws {
        for (glass, ends) in Self.lain {
            XCTAssertTrue(Lying.fits(glass) && !Lying.fits(CGSize(width: glass.height, height: glass.width)), "\(glass)")
            for (_, type) in Self.types {
                let clear = CGRect(x: ends[0], y: 0, width: glass.width - ends[0] - ends[1], height: glass.height), screen = CGRect(origin: .zero, size: glass)
                let plan = Plan(size: glass, top: 0, bottom: 21, type: min(2.2, type), clear: clear, lying: true), beside = try XCTUnwrap(plan.lying).beside, how = "\(glass) \(ends) \(type)"
                func seen(_ person: CGRect) -> CGRect { person.insetBy(dx: 14, dy: 0).intersection(screen) }
                XCTAssertTrue(clear.contains(beside) && clear.contains(seen(plan.owl)) && clear.contains(seen(plan.visitor)), how)
                XCTAssertGreaterThan(beside.width, 200, "\(how): there’s room for a word or two")
                XCTAssertGreaterThan(beside.height, 180, how)
                XCTAssertLessThan(beside.maxY, plan.owl.minY, "\(how): and it’s over their heads")
                // Wherever you put your thumb to turn the sound off, it isn't on either of them.
                XCTAssertGreaterThan(seen(plan.visitor).minX - seen(plan.owl).maxX, 48, how)
                for shape in [0.4, 0.72, 1, 1.5, 2.6] {
                    let box = plan.box(shape), hung = box.insetBy(dx: -Plan.frame, dy: -Plan.frame), close = plan.close(shape), bulb = Plan.bulb(box), lamp = Plan.lamp(box) / 2
                    XCTAssertTrue(clear.contains(hung) && hung.maxY < plan.floor, "\(how) \(shape): \(hung)")
                    XCTAssertTrue(bulb.y > 14 && bulb.x - lamp >= clear.minX, "\(how) \(shape): the lamp’s on the wall")
                    XCTAssertTrue(hung.maxX < beside.minX && hung.maxX < seen(plan.owl).minX && bulb.x + lamp < beside.minX, "\(how) \(shape): nothing’s over a picture")
                    XCTAssertEqual(box.width / box.height, shape, accuracy: shape * 0.05, "never stretched")
                    XCTAssertEqual(close.width / close.height, shape, accuracy: 0.01, "never stretched")
                    XCTAssertTrue(clear.insetBy(dx: -0.5, dy: -0.5).contains(close), "\(how) \(shape) up close: \(close)")
                    XCTAssertTrue(abs(close.height - glass.height) < 1 || abs(close.width - clear.width) < 1, "\(how) \(shape): as big as it goes")
                }
                XCTAssertTrue(clear.contains(plan.doorway) && plan.doorway.maxX < Signpost.space(plan).minX, "\(how): the sign’s next to the door")
            }
        }
        // A phone that's been unfolded is only a bigger room.
        for glass in [CGSize(width: 951, height: 669), CGSize(width: 669, height: 951)] + Self.phones { XCTAssertFalse(Lying.fits(glass), "\(glass)") }
    }

    /// He doesn't stop for it, and when you're up again everything's where it was.
    @MainActor func testTheRoomLiesDownWithYou() async throws {
        let office = try Office(at: Self.busy, channels: [], old: true), museum = office.museum
        Self.listening(true)
        defer { office.shut(); Self.listening(false) }
        office.open()
        let window = try XCTUnwrap(office.window)
        func names() -> [String] { Self.everything(in: window).map(\.name) }
        func hears(_ name: String) async -> Bool { await within { names().contains { $0.hasPrefix(name) } } }
        // Turned before you've even stepped in. Nobody holds up a card for you to read sideways.
        let carded = await within { office.lobby.arrival != nil }
        XCTAssertTrue(carded)
        window.frame = CGRect(x: 0, y: 0, width: 874, height: 402)
        let lit = await within { !museum.asleep && office.lobby.arrival == nil }, name = try XCTUnwrap(museum.gallery?.picture(at: museum.stop)?.name), first = await hears(name)
        XCTAssertTrue(lit && first, "\(names())")
        for name in ["The front desk", "The owl", "You", "After hours", "Watch it"] { XCTAssertFalse(names().contains { $0 == name || $0.hasPrefix(name + ".") }, "\(name) isn’t in here: \(names())") }
        XCTAssertFalse(museum.watched, "he keeps his hints for when you can do something about them")
        XCTAssertTrue(office.memory.bool(forKey: "side"), "and there’s one he can keep to himself now")
        // On he goes, and you with him.
        let stop = museum.stop, on = await within { museum.stop > stop && !museum.walking }
        XCTAssertTrue(on && museum.together, "\(stop) to \(museum.stop)")
        window.frame = CGRect(x: 0, y: 0, width: 393, height: 852)
        let up = await hears("The front desk")
        XCTAssertTrue(up && museum.together && museum.stop >= stop, "\(names())")
    }

    // MARK: A phone that folds

    /// It keeps the clock and the camera in a strip down one side. That's where it is shut, open like a book, and open the tall way, where it's along the top.
    private static let folded: [(glass: CGSize, top: CGFloat, strip: CGFloat)] = [(CGSize(width: 466, height: 678), 0, 84), (CGSize(width: 951, height: 669), 0, 84), (CGSize(width: 669, height: 951), 82, 0)]

    /// The wall goes on behind them, and nothing else does.
    @MainActor func testNothingGoesUnderTheClock() throws {
        let resources = try Office.phone(), roster = try StationLibrary(directory: resources.deletingLastPathComponent().appendingPathComponent("Station")).roster
        let intake = try Intake(reading: resources.appendingPathComponent("Heads.json")), people = intake.heads.map { Newcomer($0, intake, roster) }
        for (glass, top, strip) in Self.folded {
            for start in strip > 0 ? [0, strip] : [0] {
                let clear = CGRect(x: start, y: 0, width: glass.width - strip, height: glass.height), ceiling = max(Look.ceiling, top), how = "on \(glass) from \(start)"
                func fits(_ box: CGRect, _ what: String) { XCTAssertTrue(box.width > 0 && box.minX >= clear.minX - 0.5 && box.maxX <= clear.maxX + 0.5, "\(what) \(how): \(box)") }
                func fits(_ middle: CGPoint, _ half: CGFloat, _ what: String) { fits(CGRect(x: middle.x - half, y: middle.y - half, width: half * 2, height: half * 2), what) }
                for (_, type) in Self.types {
                    let plan = Plan(size: glass, top: top, bottom: 34, type: min(2.2, type), clear: clear)
                    for (box, what) in [(plan.owl, "him"), (plan.visitor, "you"), (plan.hanging, "the wall"), (plan.doorway, "a door"), (Signpost.space(plan), "its sign")] { fits(box, what) }
                    for shape in [0.4, 0.72, 1, 1.5, 2.6] {
                        let box = plan.box(shape), close = plan.close(shape)
                        fits(box.insetBy(dx: -Plan.frame, dy: -Plan.frame), "a picture")
                        fits(close, "a picture, up close")
                        // However far in you go, you can always get any bit of it out from under the clock.
                        for pull in [9999.0, -9999] {
                            var camera = Camera(closer: 1, zoom: 5, pan: CGSize(width: pull, height: 0))
                            camera.settle(close, in: clear)
                            let half = close.width * camera.zoom / 2, middle = close.midX + camera.pan.width
                            if half * 2 > clear.width { XCTAssertEqual(pull > 0 ? middle - half : middle + half, pull > 0 ? clear.minX : clear.maxX, accuracy: 0.5, "\(shape) \(how)") } else { fits(CGRect(x: middle - half, y: 0, width: half * 2, height: 1), "all of it") }
                        }
                    }
                    for special in [true, false] {
                        let desk = Counter(size: glass, top: top, bottom: 34, type: type, special: special, clear: clear), screen = desk.slot.insetBy(dx: -Counter.rim, dy: -Counter.rim)
                        fits(desk.inner, "the desk")
                        fits(desk.note, "his note")
                        fits(screen, "the room, on the desk")
                        XCTAssertGreaterThan(desk.telly.width, 110, how)
                        guard !desk.big else { continue }
                        let telly = CGRect(origin: desk.tellies, size: CGSize(width: desk.telly.width + Counter.rim * 2, height: desk.telly.height))
                        fits(telly, "what's on")
                        XCTAssertFalse(telly.intersects(screen), how)
                    }
                }
                let coin = Flip.Spot(size: glass, top: ceiling, bottom: 34, clear: clear), table = Tabletop(size: glass, top: ceiling, bottom: 34, clear: clear), shelf = Perch.Spot(size: glass, top: ceiling, bottom: 34, clear: clear)
                fits(coin.coin, coin.radius, "the coin")
                fits(coin.cross, 24, "the way out of the shop")
                fits(coin.words, "what he says about the coin")
                XCTAssertGreaterThan(glass.height - coin.counter, 220, "room for its card \(how)")
                fits(table.page, "the magazine")
                fits(table.cross, 24, "putting it down")
                fits(CGPoint(x: shelf.owl.midX, y: 0), shelf.square * 10, "him on his shelf")
                fits(shelf.words, "the rules")
                // The games count from the corner of what's clear.
                let spot = Spot(size: clear.size, top: top, bottom: 34, dots: 3, glass: CGRect(x: -start, y: 0, width: glass.width, height: glass.height))
                func page(_ box: CGRect) -> CGRect { box.offsetBy(dx: start, dy: 0) }
                fits(page(spot.way), "the way out of a game")
                fits(page(CGRect(x: spot.lamp.x - spot.tube / 2, y: 0, width: spot.tube, height: 1)), "the lamp")
                XCTAssertEqual(page(spot.top(to: 90)), CGRect(x: 0, y: 0, width: glass.width, height: 90), "and the wall goes right across")
                for who in people {
                    let frame = spot.frame(who), square = frame.width / 32
                    fits(page(CGRect(x: frame.minX + CGFloat(who.columns.lowerBound) * square, y: 0, width: CGFloat(who.columns.count) * square, height: 1)), "somebody new")
                }
                let ground = AirField.Ground(glass, clear: clear), left = clear.midX - ground.size.width / 2
                fits(CGPoint(x: clear.midX, y: 0), Rink.Size.half * ground.unit, "the field")
                fits(CGPoint(x: left + ground.out.x, y: 0), 22, "the way off it")
                XCTAssertTrue(left <= 0.5 && left + ground.size.width >= glass.width - 0.5 && ground.unit > 0.9, "and there's dark to both sides \(how)")
            }
        }
    }

    /// And on a phone that doesn't, there's no strip, and everything's where it always was.
    @MainActor func testAPhoneThatDoesntFoldIsAllClear() {
        for phone in Self.phones {
            let whole = CGRect(origin: .zero, size: phone), top = Self.top(phone), bottom = Self.bottom(phone)
            XCTAssertEqual(AirField.Ground(phone, clear: whole), AirField.Ground(size: phone))
            let plan = Plan(size: phone, top: top, bottom: bottom, type: 1), shelf = Perch.Spot(size: phone, top: top, bottom: bottom, clear: whole)
            XCTAssertEqual(plan.clear, whole)
            XCTAssertEqual(shelf.owl.midX, phone.width / 2, accuracy: 1)
            XCTAssertEqual(Tabletop(size: phone, top: top, bottom: bottom), Tabletop(size: phone, top: top, bottom: bottom, clear: whole))
        }
    }

    // MARK: An iPad

    /// It's a bigger room and not a bigger phone. A door's the shape of a door, nobody's lines go right across it, the desk's in the middle, and nothing on a phone has moved because of any of that.
    @MainActor func testAnIPadIsABiggerRoom() {
        for phone in Self.phones + Self.folded.map({ $0.glass }) + Self.lain.map({ $0.glass }) { XCTAssertFalse(phone.roomy, "\(phone) is a phone") }
        for size in Self.tablets {
            let plan = Plan(size: size, top: Self.top(size), bottom: Self.bottom(size), type: 1), glass = CGRect(origin: .zero, size: size)
            XCTAssertTrue(size.roomy, "\(size)")
            XCTAssertTrue(glass.contains(plan.doorway) && plan.doorway.height > plan.doorway.width && abs(plan.doorway.midX - size.width / 2) < 1, "\(size): a door at \(plan.doorway)")
            XCTAssertTrue(glass.contains(plan.owl.insetBy(dx: 14, dy: 0)) && glass.contains(plan.visitor.insetBy(dx: 14, dy: 0)) && plan.owl.maxX + 200 < plan.visitor.minX, "\(size)")
            XCTAssertTrue(plan.person.truncatingRemainder(dividingBy: 32) == 0 && plan.breath <= 760, "\(size)")
            for shape in [0.4, 0.72, 1, 1.5, 2.6] {
                let box = plan.box(shape)
                XCTAssertTrue(glass.contains(box.insetBy(dx: -Plan.frame, dy: -Plan.frame)) && plan.lamp(box) <= max(64, box.width) && Plan.bulb(box).y > 14, "\(size) \(shape): \(box)")
            }
            for special in [true, false] {
                let desk = Counter(size: size, top: Self.top(size), bottom: Self.bottom(size), type: 1, special: special)
                let left = desk.slot.minX - Counter.rim - desk.inner.minX, right = desk.inner.maxX - desk.tellies.x - desk.telly.width - Counter.rim * 2
                XCTAssertEqual(left, right, accuracy: 2, "his screens are in the middle \(size)")
                XCTAssertEqual(desk.across, size.width > size.height ? 4 : 2, "\(size)")
                XCTAssertGreaterThanOrEqual(desk.room, 80, "\(size)")
            }
        }
        // And nobody can pull a window in any smaller than the smallest phone.
        XCTAssertEqual(Windowed.least, Self.phones[0])
        if Doorman.big, let limits = (UIApplication.shared.connectedScenes.first as? UIWindowScene)?.sizeRestrictions { XCTAssertEqual(limits.minimumSize, Windowed.least) }
    }

    /// The picture goes round with an iPad and the sensors don't. Whichever way up it is, held up straight is held up straight, and the floor's still the floor.
    @MainActor func testAnIPadKnowsWhichWayIsDown() {
        // What the sensors say is down when somebody's holding it straight, and which way's to their right, with the picture this way up.
        let held: [(way: UIInterfaceOrientation, straight: SIMD3<Double>, right: SIMD3<Double>)] = [
            (.portrait, SIMD3(0, -1, 0), SIMD3(1, 0, 0)), (.portraitUpsideDown, SIMD3(0, 1, 0), SIMD3(-1, 0, 0)),
            (.landscapeRight, SIMD3(-1, 0, 0), SIMD3(0, -1, 0)), (.landscapeLeft, SIMD3(1, 0, 0), SIMD3(0, 1, 0))
        ]
        for (way, straight, right) in held {
            for tip in stride(from: -60.0, through: 60, by: 20) {
                let turn = tip * .pi / 180, felt = straight * cos(turn) + SIMD3<Double>(0, 0, 1) * sin(turn), lean = Lean(Plumb.seen(felt, from: way))
                XCTAssertEqual(lean.tip, tip, accuracy: 0.01, "\(way.rawValue)")
                XCTAssertEqual(lean.roll, 0, accuracy: 0.01, "\(way.rawValue): it isn’t on its side")
            }
            XCTAssertEqual(Lean(Plumb.seen(straight + right, from: way)).roll, 45, accuracy: 0.01, "\(way.rawValue): and this is halfway over")
        }
    }

    /// The same again for the pages themselves: anything VoiceOver can find is something you can get a finger to.
    @MainActor func testEverythingYouCanTouchIsClearOfTheClock() async throws {
        let office = try Office(at: Self.busy)
        defer { office.shut() }
        Self.listening(true)
        defer { Self.listening(false) }
        let house = office.house, library = house.library, resources = try Office.phone()
        house.museum.pose(owl: Double(house.museum.owlStop), you: Double(house.museum.owlStop), step: .know)
        let pages: [(String, String, AnyView)] = [
            ("the room", "The owl", AnyView(StepBack(back: .constant(false), still: false, type: 1, special: false) { _, _ in Room(museum: house.museum, senses: house.senses, day: 128) } desk: { _ in Color.clear })),
            ("colleagues", "Back to the desk", AnyView(Colleagues(roster: library.roster, today: 128, onClose: {}))),
            ("the lecture hall", "Back to the desk", AnyView(Lecture(library: library, clock: { Self.busy }, onClose: {}))),
            ("the track", "the track", AnyView(Trackside(roster: library.roster, today: 128, clock: { Self.busy }, onClose: {}))),
            ("the shop", "Back to the museum", AnyView(Shop(folder: resources, breeze: house.senses.breeze) {})),
            ("the magazine", "get in, page 3", AnyView(Magazine(issue: Issue(folder: resources, roster: library.roster), breeze: house.senses.breeze) {}))
        ]
        let window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene))
        defer { (window.isHidden, window.rootViewController) = (true, nil) }
        for (glass, _, strip) in Self.folded where strip > 0 {
            for left in [false, true] {
                for (name, landmark, view) in pages {
                    let host = UIHostingController(rootView: view)
                    host.additionalSafeAreaInsets = UIEdgeInsets(top: 0, left: left ? strip : 0, bottom: 34, right: left ? 0 : strip)
                    window.frame = CGRect(origin: .zero, size: glass)
                    window.rootViewController = host
                    window.isHidden = false
                    let clear = window.bounds.inset(by: host.view.safeAreaInsets), how = "\(name) on \(glass)" + (left ? ", from the other side" : "")
                    var all: [(name: String, frame: CGRect)] = []
                    let found = await within { all = Self.everything(in: window); return all.contains { $0.name.hasPrefix(landmark) } }
                    XCTAssertTrue(found, "\(how): \(all.map(\.name))")
                    XCTAssertLessThan(clear.width, glass.width - strip + 1, how)
                    // Some things are the whole page. They're allowed to be, because there's always somewhere on them you can reach.
                    for one in all where !one.name.isEmpty && one.frame.width > 0 && one.frame.width < glass.width - 1 {
                        XCTAssertTrue(one.frame.minX >= clear.minX - 1 && one.frame.maxX <= clear.maxX + 1, "\(how): \(one.name) is at \(one.frame)")
                    }
                }
            }
        }
    }
    /// Everything VoiceOver could read, and where it says it is.
    @MainActor private static func everything(in thing: NSObject, _ depth: Int = 0) -> [(name: String, frame: CGRect)] {
        guard depth < 60, !thing.accessibilityElementsHidden else { return [] }
        if thing.isAccessibilityElement { return [(thing.accessibilityLabel ?? "", thing.accessibilityFrame)] }
        let inside = (thing.accessibilityElements ?? []).compactMap { $0 as? NSObject } + ((thing as? UIView)?.subviews ?? [])
        return inside.flatMap { everything(in: $0, depth + 1) }
    }

    /// You go in through the door you touched, wherever it is on the desk, and there's never a gap round the edge of anything.
    func testYouWalkInThroughTheDoorYouTouched() {
        for phone in Self.phones + Self.tablets {
            let glass = CGRect(origin: .zero, size: phone), top = Self.top(phone), room = CGRect(x: 0, y: top, width: phone.width, height: phone.height - top - Self.bottom(phone))
            let wide = (phone.width - 45) / 2
            for tile in [CGRect(x: 20, y: phone.height - 220, width: wide, height: 92), CGRect(x: 25 + wide, y: phone.height - 84, width: wide, height: 92), CGRect(x: 20, y: 300, width: phone.width - 40, height: 170)] {
                let way = Approach(tile: tile, glass: glass, room: room)
                func drawn(_ rect: CGRect, _ how: CGAffineTransform) -> CGRect { rect.offsetBy(dx: -room.minX, dy: -room.minY).applying(how).offsetBy(dx: room.minX, dy: room.minY) }
                func same(_ a: CGRect, _ b: CGRect) -> Bool { abs(a.minX - b.minX) + abs(a.minY - b.minY) + abs(a.maxX - b.maxX) + abs(a.maxY - b.maxY) < 0.01 }
                XCTAssertTrue(same(way.doorway(0), tile) && same(way.wood(0), tile), "it starts as the door on the desk, and so does the wood round it")
                XCTAssertTrue(way.wood(1).insetBy(dx: way.nearer(1), dy: way.nearer(1)).insetBy(dx: -0.01, dy: -0.01).contains(glass), "that’s off the edges by the time you’re in")
                XCTAssertTrue(same(way.doorway(1), glass) && same(drawn(glass, way.inside(1)), glass), "and then you’re in")
                XCTAssertTrue(same(drawn(glass, way.outside(0)), glass), "the desk’s where it was until you go")
                for part in stride(from: 0.0, through: 1, by: 0.05) {
                    let door = way.doorway(part).insetBy(dx: 0.01, dy: 0.01)
                    XCTAssertTrue(drawn(glass, way.inside(part)).contains(door), "there’s a room behind all of the doorway, \(part) of the way into \(tile) on \(phone)")
                    XCTAssertTrue(drawn(glass, way.outside(part)).contains(glass.insetBy(dx: 0.01, dy: 0.01)), "and a desk behind all of that")
                    if part <= Approach.sill { XCTAssertTrue(same(way.doorway(part), drawn(tile, way.outside(part)).intersection(drawn(glass, way.inside(part)))), "while there’s any of the desk’s own door to see, it’s the same door") }
                    else { XCTAssertEqual(Approach.there(part), 1, "and then there isn’t") }
                }
            }
        }
        // There's writing on the walls in there. Right under the lamp you can still read the gilt, and the faintest of the cream: four and a half to one.
        func light(_ value: SIMD3<Double>) -> Double {
            let each = value.indices.map { value[$0] <= 0.03928 ? value[$0] / 12.92 : pow((value[$0] + 0.055) / 1.055, 2.4) }
            return 0.2126 * each[0] + 0.7152 * each[1] + 0.0722 * each[2] + 0.05
        }
        let cream = SIMD3<Double>(255, 240, 214) / 255, gilt = SIMD3<Double>(212, 176, 110) / 255
        for (door, faintest) in [(NextDoor.colleagues, 0.74), (.lecture, 0.64), (.films, 0.72)] {
            let wall = Indoors.brightest(door)
            for ink in [gilt, cream * faintest + wall * (1 - faintest)] { XCTAssertGreaterThan(light(ink) / light(wall), 4.5, door.name) }
        }
    }

    @MainActor func testThePaperAndTheTrackFitEveryPhone() async throws {
        let office = try Office(at: Self.busy)
        defer { office.shut() }
        let roster = office.house.library.roster, race = Track(number: 2893, hex: String(repeating: "0123456789abcdef", count: 4))
        let story = #"{"items":[{"id":"a","title":"there’s a horse track now, and it doesn’t close.","content_text":"there’s a race every five minutes.\n\neverybody sees the same one.","url":"https://officenoun.xyz/track/","date_published":"2026-12-28T20:00:00Z"}]}"#
        let wire = try OfficeNoun.Wire.parse(Data(story.utf8), read: Self.busy)
        XCTAssertEqual(wire.items.count, 1)
        let arrival = TimeCard.Arrival(day: 128, stamps: [Self.busy, Self.busy], missed: 120...127)
        let views: [(String, AnyView)] = [
            ("paper", AnyView(Newspaper(wire: wire, roster: roster, channels: Channel.allCases, now: Self.busy) { _ in })),
            ("no paper", AnyView(Newspaper(wire: nil, roster: roster, channels: [], now: Self.busy) { _ in })),
            ("track", AnyView(Trackside(roster: roster, today: 128, race: race, mine: 3) { Track.start(2893).addingTimeInterval(150) })),
            ("card", AnyView(ClockIn(arrival: arrival, roster: roster, still: false, line: { "on tv, the street with five doors. i’m in room nine." }) {}))
        ]
        for size in Self.phones + Self.tablets.suffix(2) {
            for (name, view) in views {
                for type in [DynamicTypeSize.large, .accessibility5] {
                    let host = UIHostingController(rootView: view.dynamicTypeSize(type))
                    host.view.frame = CGRect(origin: .zero, size: size)
                    host.view.layoutIfNeeded()
                    XCTAssertLessThanOrEqual(host.sizeThatFits(in: size).width, size.width + 1, "\(name) at \(size) \(type)")
                }
            }
        }
        // However big the lettering is, there's a race to look at. If that means there's more page than phone, it goes up and down.
        let track = Trackside(roster: roster, today: 128, race: Track(number: 1500)) { Track.start(1500).addingTimeInterval(40) }
        let host = UIHostingController(rootView: AnyView(EmptyView())), window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene))
        window.rootViewController = host
        window.isHidden = false
        defer { (window.isHidden, window.rootViewController) = (true, nil) }
        var pages: [(CGSize, DynamicTypeSize, Bool)] = [(Self.phones[0], .large, false), (Self.phones[1], .large, false), (Self.phones[2], .xxxLarge, false), (Self.phones[2], .accessibility1, true)]
        #if !targetEnvironment(macCatalyst) // a Mac's letters don't grow
        pages += [(Self.phones[0], .xxxLarge, true), (Self.phones[1], .xxxLarge, true)]
        #endif
        for (size, type, scrolls) in pages {
            window.frame = CGRect(origin: .zero, size: size)
            host.rootView = AnyView(track.dynamicTypeSize(type).frame(width: size.width, height: size.height).ignoresSafeArea().id("\(size) \(type)"))
            try await Task.sleep(for: .milliseconds(250)) // if it's going to, it does by then
            let so = await within { (Self.scroll(in: host.view) != nil) == scrolls }
            XCTAssertTrue(so, "\(size) \(type)")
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

    /// The store's copy of the app hasn't got a television. So nothing in it asks what's on, says it's on, or rings about it.
    @MainActor func testACopyWithNoTelevisionNeverAsksWhatsOn() async throws {
        #if OFFICE_COIN
        XCTAssertEqual(Lobby.everything, Channel.allCases)
        #else
        XCTAssertEqual(Lobby.everything, [])
        #endif
        let start = Self.busy.addingTimeInterval(-60), noon = Self.busy.addingTimeInterval(3600)
        let film = #"{"T":360,"title":"one film","at":0,"chapters":[{"at":0,"name":"the first bit"},{"at":180,"name":"the second bit"}],"guide":[{"at":"\#(start.ISO8601Format())","title":"one film"}]}"#
        let walls = #"{"part":2,"of":9,"now":{"name":"a frog","by":"somebody"}}"#
        for channels in [Channel.allCases, []] {
            let both = channels.contains(.office), show = Calls.Show(channel: .office, at: noon, title: "one night at the office")
            var calls = Calls()
            calls.flip(show)
            let office = try Office(at: Self.busy, channels: channels, calls: calls, kept: ["office.json": film, "walls.json": walls]), lobby = office.lobby
            defer { office.shut() }
            NoAnswer.asked = []
            lobby.arrive(listening: false)
            // The paper's asked for last, so by then we've asked about everything we're going to.
            let looked = await within { NoAnswer.asked.contains { $0.contains("wire") } }
            XCTAssertTrue(looked)
            for one in ["live.officenoun", "walls-tv"] { XCTAssertEqual(NoAnswer.asked.contains { $0.contains(one) }, both, "who’s asked: \(NoAnswer.asked)") }
            XCTAssertTrue((lobby.bulletin.office != nil) == both && (lobby.bulletin.walls != nil) == both)
            XCTAssertEqual(lobby.hello.contains("on tv"), both, lobby.hello)
            XCTAssertEqual(lobby.calls.wants(show), both, "what you asked for before it went")
        }
    }

    // MARK: How old you are

    /// Away for a while, and back. By the time there's a card up, it's been looked into if it's going to be.
    @MainActor private func out(of office: Office, for time: TimeInterval) async {
        office.coming.phase = .background
        let left = await within { !office.museum.cold } // he knows when you went
        XCTAssertTrue(left)
        office.clock.skip += time
        office.coming.phase = .active
        let back = await within { office.lobby.arrival != nil }
        XCTAssertTrue(back)
        office.lobby.seen()
        try? await Task.sleep(for: .milliseconds(200))
    }

    /// That's nearly everybody. The phone says there's no need, and nothing ever comes of it.
    @MainActor func testNobodysAskedHowOldTheyAreWithoutALaw() async throws {
        let phone = Told(), office = try Office(at: Self.busy, clerk: phone)
        defer { office.shut() }
        office.open()
        for times in 1...3 {
            let looked = await within { phone.looked == times }
            XCTAssertTrue(looked, "it can say something else next time, so it’s looked into every time")
            await out(of: office, for: 7200)
        }
        XCTAssertTrue(phone.asked == 0 && !office.house.ages.up)
        XCTAssertTrue(!office.asked && office.kept["asking"] == nil, "and there’s nothing to remember")
    }

    /// Somewhere with a law like that it's asked once, over the museum, and he keeps what he was going to say until you're back.
    @MainActor func testSomebodysAskedOnceAndHeWaits() async throws {
        let phone = Told(), office = try Office(at: Self.busy, clerk: phone), museum = office.museum
        defer { office.shut() }
        office.memory.removeObject(forKey: "met")
        museum.regular = false // your first time in
        (phone.law, phone.page, phone.covered) = (true, true, true)
        office.open()
        let looked = await within { phone.looked == 1 }
        XCTAssertTrue(looked)
        try await Task.sleep(for: .milliseconds(700))
        XCTAssertTrue(phone.asked == 0 && museum.watched, "not while there’s something else in the way")
        phone.covered = false
        let up = await within { phone.asked == 1 && !museum.watched }
        XCTAssertTrue(up, "Apple’s page is over the room")
        let lit = await within { !museum.asleep && museum.regular } // he's found the switch, and there's nobody to say hello to
        XCTAssertTrue(lit && museum.says?.hasPrefix("hello.") != true, museum.says ?? "nothing")
        phone.answer()
        let back = await within { museum.watched }
        XCTAssertTrue(back && !office.house.ages.up)
        museum.beat?(.line)
        XCTAssertEqual(museum.says?.hasPrefix("hello."), true, "and he goes on from there")
        for time in [7200.0, 172_800] { await out(of: office, for: time) }
        XCTAssertTrue(phone.asked == 1 && phone.looked == 1, "once is enough")
    }

    /// Now and then a phone just doesn't answer. Nobody waits for it, and nobody's sent to see what's keeping it.
    @MainActor func testNothingWaitsForAPhoneThatNeverAnswers() async throws {
        for asking in [false, true] {
            let phone = Told(), office = try Office(at: Self.busy, clerk: phone), museum = office.museum, how = asking ? "asking you" : "asking whether to"
            defer { phone.giveUp(); office.shut() }
            office.memory.removeObject(forKey: "met")
            museum.regular = false
            (phone.law, phone.silent, phone.mute) = (true, !asking, asking)
            office.open()
            let stuck = await within { asking ? phone.asked == 1 : phone.looked == 1 }
            XCTAssertTrue(stuck, how)
            let hello = await within { museum.says?.hasPrefix("hello.") == true }
            XCTAssertTrue(hello && museum.watched && !office.house.ages.up, "he’s got on with it: \(how)")
            for time in [7200.0, 172_800] { await out(of: office, for: time) }
            XCTAssertTrue(phone.looked == 1 && phone.asked == (asking ? 1 : 0), "there’s still only the one: \(how)")
        }
    }

    /// If the phone couldn't, it might tomorrow. It isn't asked again today, however often you come in.
    @MainActor func testAPhoneThatCouldntIsAskedAnotherDay() async throws {
        let phone = Told(), office = try Office(at: Self.busy, clerk: phone), museum = office.museum
        defer { office.shut() }
        (phone.law, phone.broken) = (true, true)
        office.open()
        let asked = await within { phone.asked == 1 && office.lobby.arrival == nil }
        XCTAssertTrue(asked)
        let on = await within { museum.watched }
        XCTAssertTrue(on)
        for _ in 0..<3 { await out(of: office, for: 1800) }
        XCTAssertTrue(phone.asked == 1 && !office.asked, "that’s enough for one day")
        phone.broken = false
        await out(of: office, for: 86_400)
        let again = await within { phone.asked == 2 && office.asked }
        XCTAssertTrue(again, "it’s tomorrow")
        await out(of: office, for: 86_400)
        XCTAssertEqual(phone.asked, 2)
    }

    /// After three days of that it's left alone, until the phone or the app is a newer one.
    @MainActor func testAPhoneThatNeverCanIsLeftAlone() async throws {
        let box = "ages-\(UUID().uuidString)", memory = try XCTUnwrap(UserDefaults(suiteName: box)), notes = FileManager.default.temporaryDirectory.appendingPathComponent(box)
        defer { memory.removePersistentDomain(forName: box) }
        let phone = Told()
        (phone.law, phone.broken) = (true, true)
        for (day, edition, times) in [(1, "26 a", 1), (2, "26 a", 2), (3, "26 a", 3), (4, "26 a", 3), (9, "26 a", 3), (10, "27 a", 4), (10, "27 b", 4), (11, "27 b", 5)] {
            Ages(clerk: phone, memory: memory, notes: notes, edition: edition, here: { true }) { day }.look()
            try await Task.sleep(for: .milliseconds(900))
            XCTAssertEqual(phone.asked, times, "day \(day), \(edition)")
        }
        XCTAssertFalse(FileManager.default.fileExists(atPath: notes.appendingPathComponent("asked").path))
    }

    /// Not over the card you had stamped, and not in a game. It waits until you're standing in the room.
    @MainActor func testNobodysAskedInTheMiddleOfSomething() async throws {
        let phone = Told(), office = try Office(at: Self.busy, clerk: phone), museum = office.museum
        defer { office.shut() }
        phone.law = true
        office.open()
        let card = await within { office.lobby.arrival != nil && !museum.watched }
        XCTAssertTrue(card)
        office.bell.picked?(try XCTUnwrap(URL(string: "officenoun://field")))
        let playing = await within { office.lobby.arrival == nil && !museum.watched }
        XCTAssertTrue(playing)
        try await Task.sleep(for: .seconds(2.5))
        XCTAssertTrue(phone.looked == 1 && phone.asked == 0, "you’re in a game")
        office.bell.picked?(try XCTUnwrap(URL(string: "officenoun://nowhere"))) // that's the front door
        let asked = await within { phone.asked == 1 }
        XCTAssertTrue(asked && museum.watched, "and now you’re back")
    }

    /// The phone's got two ways of saying there's a law, and one yes is enough.
    @MainActor func testEitherWayOfSayingYesWillDo() {
        for (listed, plainly, wanted) in [(true, false, true), (false, true, true), (nil, true, true), (true, nil, true), (false, false, false), (nil, false, false), (nil, nil, false)] as [(Bool?, Bool?, Bool)] {
            XCTAssertEqual(TownClerk.wanted(listed: listed, plainly: plainly), wanted, "\(String(describing: listed)) \(String(describing: plainly))")
        }
    }

    /// You'd rather not say. That's an answer, so he doesn't ask twice, and it's the same museum.
    @MainActor func testNoIsAnAnswer() async throws {
        let phone = Told(), office = try Office(at: Self.busy, clerk: phone), museum = office.museum, walls = museum.gallery
        defer { office.shut() }
        (phone.law, phone.page) = (true, true)
        office.open()
        let up = await within { office.house.ages.up }
        XCTAssertTrue(up)
        phone.answer("no")
        let on = await within { museum.watched && !museum.asleep && office.asked }
        XCTAssertTrue(on)
        XCTAssertTrue(museum.gallery == walls && museum.withOwl && office.lobby.arrival == nil)
        await out(of: office, for: 2 * 86_400)
        XCTAssertEqual(phone.asked, 1)
    }

    /// Whatever anybody says, all that's left of it is that they were asked.
    @MainActor func testNothingYouSaidIsWrittenDown() async throws {
        var plain: (kept: Set<String>, files: Set<String>)?
        for said in [nil, "under thirteen", "eighteen and over", "no"] {
            let phone = Told(), office = try Office(at: Self.busy, clerk: said == nil ? nil : phone)
            defer { office.shut() }
            (phone.law, phone.page) = (true, true)
            office.open()
            if let said {
                let up = await within { office.house.ages.up }
                XCTAssertTrue(up, said)
                phone.answer(said)
            }
            let done = await within { !office.museum.asleep && office.lobby.arrival == nil && (said == nil || office.asked) && NoAnswer.asked.contains { $0.contains("wire") } }
            XCTAssertTrue(done, said ?? "nobody asked")
            guard let plain else { plain = (Set(office.kept.keys), office.files); continue }
            XCTAssertEqual(Set(office.kept.keys), plain.kept, said ?? "")
            XCTAssertEqual(office.files.subtracting(plain.files), ["asked"], said ?? "")
            let note = office.folder.appendingPathComponent("asked")
            XCTAssertEqual(try Data(contentsOf: note).count, 0, "there’s nothing in it")
            XCTAssertEqual(try note.resourceValues(forKeys: Set([URLResourceKey.isExcludedFromBackupKey])).isExcludedFromBackup, true, "and it stays on this phone")
        }
    }

    /// The phone's asked beside everything else. You're in just as soon.
    @MainActor func testYoureInJustAsSoon() async throws {
        var took: [Double] = []
        for phone in [nil, Told()] {
            let office = try Office(at: Self.busy, clerk: phone)
            defer { phone?.giveUp(); office.shut() }
            office.museum.regular = false
            phone?.silent = true
            office.house.ages.look()
            XCTAssertEqual(phone?.looked ?? 0, 0, "nobody stands at the door while it’s asked")
            let began = Date.now
            office.open()
            let lit = await within { !office.museum.asleep }
            XCTAssertTrue(lit)
            took.append(Date.now.timeIntervalSince(began))
        }
        XCTAssertLessThan(took[1], took[0] + 2, "\(took)")
    }

    // MARK: The old pictures that came with the app

    /// Whichever ones are up, they're the right ones, and our own copy still asks for the lists it always did.
    @MainActor func testEachCopyHasItsOwnWalls() async throws {
        let up = await GalleryStore.standard(ours: !Lobby.everything.isEmpty).kept()
        #if OFFICE_COIN
        XCTAssertNil(up?.titles, "ours come from the website")
        #else
        XCTAssertEqual(up?.count, 64)
        #endif
        NoAnswer.asked = []
        let nothing = try? await GalleryStore(folder: nil, session: NoAnswer.session).refresh()
        XCTAssertNil(nothing)
        for list in [GalleryReader.show, GalleryReader.guide, GalleryReader.sizes, GalleryReader.notes] { XCTAssertTrue(NoAnswer.asked.contains("GET \(list)"), "\(list) in \(NoAnswer.asked)") }
        let kept = await GalleryStore(folder: nil, crate: Office.crate).kept(), old = try XCTUnwrap(kept)
        XCTAssertEqual(old.count, 64)
        for picture in old.rooms.joined() {
            for (file, most) in [(picture.small, 640), (try XCTUnwrap(picture.large), 1600)] {
                let opened = Look.open(file, most: most)
                XCTAssertEqual(opened.map { Double($0.width) / Double($0.height) } ?? 0, picture.shape, accuracy: 0.02 * picture.shape, file.lastPathComponent)
            }
        }
    }

    /// Opening a picture means waiting for something else to do its bit, and nobody's to be kept waiting with it. GitHub's phones have one thread for everybody, and there a single picture used to stop the lot.
    @MainActor func testNobodyWaitsForAPicture() async throws {
        let kept = await GalleryStore(folder: nil, crate: Office.crate).kept(), files = try XCTUnwrap(kept).rooms.joined().compactMap(\.large)
        let others = Task.detached(priority: .userInitiated) { () -> Int in
            var turns = 0
            while !Task.isCancelled { try? await Task.sleep(for: .milliseconds(5)); turns += 1 }
            return turns
        }
        let opened = await withTaskGroup(of: Bool.self) { all in
            for file in files { all.addTask(priority: .userInitiated) { await Look.opened(file, most: 1600) != nil } }
            var good = 0
            for await one in all where one { good += 1 }
            return good
        }
        others.cancel()
        let turns = await others.value
        XCTAssertEqual(opened, 64)
        XCTAssertGreaterThan(turns, 20, "everybody else got on with it")
    }

    /// Nobody answers, whatever you ask. There's a picture in front of you all the same, and nobody's asked for one of the artists'.
    @MainActor func testTheOldPicturesWorkOnAPlane() async throws {
        Self.listening(true)
        defer { Self.listening(false) }
        let stop = Round.moment(at: Self.busy).stop, before = Round.start(of: stop - Round.split(stop).place + 3).addingTimeInterval(Round.delay + 3) // his fourth, with the lamp on
        let office = try Office(at: before, channels: [], old: true), museum = office.museum, was = (Doorman.indoors, Doorman.upright)
        defer { office.shut(); (Doorman.indoors, Doorman.upright) = was }
        NoAnswer.asked = []
        office.open()
        let lit = await within { !museum.asleep && museum.picture.flatMap { museum.art.still($0) } != nil }
        XCTAssertTrue(lit && !museum.dark)
        let picture = try XCTUnwrap(museum.picture), window = try XCTUnwrap(office.window)
        var all: [String] = []
        func says(_ words: String) -> Bool { all = Self.everything(in: window).map(\.name); return all.contains { $0.contains(words) } }
        let there = await within { says("\(picture.name), by \(picture.by), \(picture.when ?? "?"). \(picture.alt ?? "?")") }
        XCTAssertTrue(there, "\(all)")
        XCTAssertFalse(says("television"), "\(all)")
        XCTAssertFalse(Doorman.indoors, "the room lies down when you do")

        // He's got a screen with himself on it. Wander off, sit down, touch it, and you're back next to him.
        museum.walk(by: 3)
        let gone = await within { !museum.walking && !museum.owlHere }
        XCTAssertTrue(gone)
        func follow(_ link: String) throws { office.bell.picked?(try XCTUnwrap(URL(string: link))) }
        for desk in ["officenoun://office", "officenoun://desk"] {
            try follow(desk)
            let sat = await within { !museum.watched && says("The owl’s screen. He’s at ") }
            XCTAssertTrue(sat, "\(desk): \(all)")
        }
        let screen = Self.everything(in: window).first { $0.name.hasPrefix("The owl’s screen") }?.name ?? ""
        XCTAssertTrue(Self.heard(screen, in: window)?.accessibilityActivate() == true)
        let back = await within { museum.watched && museum.withOwl && !museum.walking }
        XCTAssertTrue(back, "in the room, with him")
        // The films can lie down as well, and nothing else off the desk can. There's nothing at the old address for the television but the room.
        for (link, stands) in [("officenoun://colleagues", true), ("officenoun://films", false)] {
            try follow(link)
            let right = await within { Doorman.indoors == stands }
            XCTAssertTrue(right, link)
        }
        for link in ["officenoun://tv", "officenoun://walls"] {
            try follow(link)
            let room = await within { museum.watched && !Doorman.indoors }
            XCTAssertTrue(room && !says("Turns the television"), link)
        }
        let clock = await within { NoAnswer.asked.contains("HEAD \(GalleryReader.clock)") }
        XCTAssertTrue(clock, "and the phone’s clock’s put right if it can be")
        for ask in NoAnswer.asked { XCTAssertFalse(ask.contains("walls-tv") || ask.contains("/wall/") || ask.contains("/live/"), ask) }
    }

    /// The sign says what the room's called and what he thinks of it, the map has the names on, and the card says where the real one is.
    @MainActor func testTheOldPicturesAreLabelled() async throws {
        Self.listening(true)
        defer { Self.listening(false) }
        let office = try Office(at: Self.busy, channels: [], old: true), museum = office.museum
        defer { office.shut() }
        let kept = await museum.store.kept(), gallery = try XCTUnwrap(kept), titles = try XCTUnwrap(gallery.titles)
        museum.hang(gallery)
        let door = 17 * 40 + 17 * 2
        museum.pose(owl: Double(door - 1), you: Double(door), step: .line)
        let sign = try XCTUnwrap(museum.sign(at: door))
        XCTAssertTrue(sign.heading == "room three of four" && sign.name == titles[2].name && sign.credits == titles[2].door, "\(sign)")
        let picture = gallery.rooms[2][0], window = UIWindow(windowScene: try XCTUnwrap(UIApplication.shared.connectedScenes.first as? UIWindowScene))
        defer { (window.isHidden, window.rootViewController) = (true, nil) }
        let card = Card(picture: picture, note: museum.notes(picture), hung: .init(top: 100, floor: 800, roof: 20), lift: 0, whole: .constant(300), onLift: {}, onBack: {})
        let map = Leaflet(museum: museum, visitor: nil, go: { _ in }, postcards: {}, magazine: {}, shop: {}, help: {}, privacy: {})
        for (what, view, words) in [("the card", AnyView(card), [picture.made, "the real one’s at \(picture.home ?? "?").", "the real one", "Send it to somebody"]),
                                    ("the map", AnyView(map), titles.enumerated().map { "room \($0 + 1), \($1.name), door" })] {
            window.rootViewController = UIHostingController(rootView: view)
            window.isHidden = false
            var all: [String] = []
            let found = await within { all = Self.everything(in: window).map(\.name); return words.allSatisfy { word in all.contains { $0.contains(word) } } }
            XCTAssertTrue(found, "\(what): \(words) in \(all)")
        }
    }
}

// MARK: Somewhere to try it

/// Everything on the ground floor, with a clock of its own, no memory of last time, and a telephone that isn't plugged in.
@MainActor private final class Office {
    let house: House, bell = Unplugged(), clock: Clock, memory: UserDefaults, coming = Coming()
    var lobby: Lobby { house.lobby }
    var museum: Museum { house.museum }
    private let box = "front-" + UUID().uuidString
    let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
    private(set) var window: UIWindow?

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
    static let crate = Bundle.main.resourceURL!.appendingPathComponent("Walls", isDirectory: true)

    /// `old` is with the pictures that came with the app, and he hangs those himself.
    init(at moment: Date, channels: [Channel] = Lobby.everything, old: Bool = false, calls: Calls? = nil, kept: [String: String] = [:], sound: Bool = false, clerk: (any Clerk)? = nil) throws {
        let library = try StationLibrary(directory: XCTUnwrap(Bundle.main.resourceURL).appendingPathComponent("Station")), clock = Clock(moment)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let gallery = Self.gallery(read: moment)
        try JSONEncoder().encode(gallery).write(to: folder.appendingPathComponent("gallery.json"))
        for (name, text) in kept { try JSONEncoder().encode(Kept(data: Data(text.utf8), read: moment)).write(to: folder.appendingPathComponent(name)) }
        memory = try XCTUnwrap(UserDefaults(suiteName: box))
        memory.set(Welcome.Thing.done.rawValue, forKey: "met")
        memory.set(OfficeCalendar.day(at: .now), forKey: "joked")
        memory.set(sound, forKey: "sound")
        if let calls { memory.set(try JSONEncoder().encode(calls), forKey: "calls") }
        let museum = Museum(store: old ? GalleryStore(folder: nil, crate: Self.crate, session: NoAnswer.session) : GalleryStore(folder: folder, session: NoAnswer.session), clock: { clock.now })
        if !old {
            museum.hang(gallery)
            for picture in gallery.rooms.joined() { museum.art.hang(Self.drawing, for: picture.small) }
        }
        let lobby = Lobby(museum: museum, roster: library.roster, memory: memory, channels: channels, exchange: bell, bulletins: BulletinStore(folder: folder, session: NoAnswer.session),
                          papers: WireStore(folder: folder, session: NoAnswer.session), films: FilmStore(folder: folder, session: NoAnswer.session))
        self.clock = clock
        house = House(library: library, folder: try Self.phone(), museum: museum, memory: memory, lobby: lobby, clerk: clerk, notes: folder)
    }

    /// Everything that's been written down since you first came in.
    var kept: [String: Any] { memory.persistentDomain(forName: box) ?? [:] }
    var asked: Bool { files.contains("asked") }
    var files: Set<String> { Set((try? FileManager.default.subpathsOfDirectory(atPath: folder.path)) ?? []) }

    /// On the glass, the way the app is.
    func open() {
        let upright = CGRect(x: 0, y: 0, width: 393, height: 852), window = UIWindow(frame: upright)
        window.windowScene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        window.frame = upright // any wider and it's lying down, or it's a television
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

/// Something to play it on that nobody can hear. It writes down what it's told.
private final class Unheard: AVAudioPlayer, @unchecked Sendable {
    private(set) var told: [String] = []
    private var going = false
    override var isPlaying: Bool { going }
    override func prepareToPlay() -> Bool { true }
    override func play() -> Bool { told.append("play"); going = true; return true }
    override func stop() { told.append("stop"); going = false }
    override func setVolume(_ volume: Float, fadeDuration duration: TimeInterval) { told.append("\(volume) in \(duration)") }
    /// The phone stops it for a call without telling anybody.
    func rung() { going = false }
}

/// A telephone that isn't plugged in. It says what it's told to, and remembers what it was asked.
@MainActor private final class Unplugged: Exchange {
    var says = Calls.Answer.notAsked, will = true
    private(set) var looked = 0, asked = 0, checked = 0, booked = 0
    private(set) var calls: [Calls.Call] = [], pictures: [String: URL] = [:]
    /// He's rung already, and nobody was in. The first one who says they're listening gets told, the way the phone's own bell does it.
    var rang: URL?
    var telling: (() -> Void)?
    var picked: ((URL) -> Void)? {
        didSet {
            guard let picked, let rang else { return }
            self.rang = nil
            telling?()
            picked(rang)
        }
    }

    func answer() async -> Calls.Answer { looked += 1; return says }
    func ask() async -> Bool { asked += 1; says = will ? .yes : .no; return will }
    func booked() async -> Set<String> { checked += 1; return Set(calls.map(\.slip)) }
    func book(_ calls: [Calls.Call], pictures: [String: URL]) async { (self.calls, self.pictures) = (calls, pictures); booked += 1 }
}

/// A phone that's been told what to say about ages. It can put a page up, or take its time, or never answer at all.
@MainActor private final class Told: Clerk {
    /// There's a law like that where you are. Nothing comes back about it, or nothing comes back from you, or it can't ask at all.
    var law = false, silent = false, mute = false, broken = false
    /// Asking puts a page up, and it stays there until somebody's answered.
    var page = false
    /// Something else is up.
    var covered = false
    private(set) var looked = 0, asked = 0
    private var up = false
    var clear: Bool { !up && !covered }

    func needed() async -> Bool {
        looked += 1
        while silent { try? await Task.sleep(for: .milliseconds(20)) }
        return law
    }
    func ask() async throws {
        asked += 1
        up = page
        while up || mute { try? await Task.sleep(for: .milliseconds(20)) }
        if broken { throw CancellationError() }
    }
    /// It doesn't matter what you say. Nobody's told.
    func answer(_ words: String = "eighteen and over") { up = false }
    /// So there's nobody still waiting when the test's over.
    func giveUp() { (law, broken, silent, mute, up) = (false, true, false, false, false) }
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
        if let url = request.url { Self.lock.withLock { Self.list.append("\(request.httpMethod ?? "") \(url)") } }
        client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet))
    }
    override func stopLoading() {}
}
