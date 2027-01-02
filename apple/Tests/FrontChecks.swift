import Foundation

/// The way in, the signs by the doors, and the front desk. What each of them says, when, and when it keeps quiet.
enum FrontChecks {
    static func run(_ library: StationLibrary) throws {
        try doorstep()
        try opening()
        try card()
        try signs()
        try links()
        try desk(library)
        try calls(library.roster)
        print("Front • a card on the way in, a sign at every door, both channels and the calls you asked for")
    }

    private static func at(_ text: String) -> Date { ISO8601DateFormatter().date(from: text)! }

    // MARK: The way in

    private static func doorstep() throws {
        var step = Doorstep()
        try check(step.knock(regular: true, dark: true, listening: false), "a card on the way in")
        try check(!step.knock(regular: true, dark: true, listening: false), "and only the one")
        step.gone()
        try check(step.knock(regular: true, dark: true, listening: false), "another time's another time")

        step = Doorstep()
        step.sentFor()
        try check(!step.knock(regular: true, dark: true, listening: false), "not if a link sent you")
        try check(!step.knock(regular: true, dark: true, listening: false), "and it doesn't turn up late")
        step.gone()
        try check(step.knock(regular: true, dark: true, listening: false), "a link's only for the once")

        step = Doorstep()
        try check(!step.knock(regular: false, dark: true, listening: false), "the first time, he finds the switch")
        try check(!step.knock(regular: true, dark: false, listening: false), "not if you've only been gone a minute")
        try check(!step.knock(regular: true, dark: true, listening: true), "not in the way of anybody listening")
        try check(!step.shown, "and none of those counts as having seen it")
    }

    private static func opening() throws {
        try check(Opening.whole <= 3, "three seconds at the very most")
        for missed in [false, true] {
            for still in [false, true] {
                let start = Opening.sight(0, missed: missed, still: still), end = Opening.sight(Opening.whole, missed: missed, still: still)
                try check(start.card == 0 && start.line == 0 && start.dark == 1 && start.step == 0, "it starts in the dark")
                try check(Opening.sight(Opening.hush, missed: missed, still: still).card == 0, "and stays there until a link's had time to say so")
                try check(end.card == 0 && end.line == 0 && end.dark == 0, "and there's nothing left of it at the end")
                try check(still || end.step == 1, "with somebody standing in the room")
                let read = Opening.sight(1.7, missed: missed, still: still)
                try check(read.card == 1 && read.walk == 1 && read.flick == 1 && read.stamp == 1 && read.line == 1 && read.dark == 1, "time to read it")
                if still { try check((0...60).allSatisfy { Opening.sight(Double($0) / 20, missed: missed, still: true).step == 0 }, "nobody goes anywhere") }
            }
        }
        // Touch it whenever you like and it's gone directly, and never later than it would've been.
        for tenth in 0...29 {
            let left = Double(tenth) / 10, over = stride(from: left, through: 4, by: 0.01).first { Opening.isOver($0, left: left) }!
            try check(over - left < 0.36 || left >= Opening.leaves, "touched at \(left)")
            try check(over <= Opening.whole + 0.011, "touched at \(left), and no longer for it")
            try check(Opening.sight(over, left: left).dark < 0.001 && Opening.sight(over, left: left).card < 0.001, "nothing left behind")
            // A card that's on its way out goes dark before it goes anywhere, or everybody on it flashes past.
            if left < Opening.leaves { try check(Opening.sight(left, left: left).lit == 1 && Opening.sight(left + Opening.hurried / 2 + 0.001, left: left).lit < 0.001, "touched at \(left), the light goes first") }
        }
        try check(!Opening.isOver(Opening.whole - 0.01, left: nil) && Opening.isOver(Opening.whole, left: nil), "left alone")
        // No jumps, unless you count the stamp.
        for left in [nil, 0.5, 1.4] as [Double?] {
            var last = Opening.sight(0, left: left)
            for frame in 1...190 {
                let now = Opening.sight(Double(frame) / 60, left: left)
                for (a, b) in [(last.card, now.card), (last.walk, now.walk), (last.step, now.step), (last.dark, now.dark), (last.line, now.line)] { try check(abs(a - b) < 0.16, "a jump at frame \(frame)") }
                last = now
            }
        }
        // It's you in the window by the time the clock comes down. It hits the card, the card gives, and a quarter of a second later it's back.
        func away(_ age: Double, left: Double? = nil, still: Bool = false) -> Opening.Sight { Opening.sight(age, left: left, missed: true, still: still) }
        let hit = Opening.stamps
        try check(away(hit - 0.1).flick == 1 && away(hit - 0.1).stamp == 0, "that's somebody else's name")
        try check(away(hit).stamp == 1 && away(hit - 0.02).give == 0 && away(hit + 0.02).give == 1 && away(hit + 0.25).give == 0, "it didn't feel a thing")
        for frame in 0...190 {
            let age = Double(frame) / 60
            try check(away(age, still: true).give == 0, "nothing moves for some people")
            try check(away(age, left: hit - 0.1).stamp == 0 && away(age, left: hit - 0.1).give == 0, "it's stamped a card that isn't there")
        }
    }

    private static func card() throws {
        var card = TimeCard()
        try check(card.isNew, "nobody's been in yet")
        let first = card.stamp(at: at("2026-12-25T16:02:00Z"))
        try check(first == .init(day: 124, stamps: [at("2026-12-25T16:02:00Z")], missed: nil) && first.new == 1, "your first day")
        try check(card.isNew, "still your first time in")
        let again = card.stamp(at: at("2026-12-25T20:40:00Z"))
        try check(again.stamps.count == 2 && !card.isNew, "in twice on the same card")
        let next = card.stamp(at: at("2026-12-26T16:02:00Z"))
        try check(next.day == 125 && next.stamps.count == 1 && next.missed == nil, "a new day's a new card")
        let back = card.stamp(at: at("2026-12-29T18:47:00Z"))
        try check(back.day == 128 && back.missed == 126...127 && back.new == 3, "two days away is two you missed, and today's")
        // The day turns over at midnight in El Segundo and nowhere else.
        var late = TimeCard()
        _ = late.stamp(at: at("2026-12-29T07:59:59Z"))
        try check(late.stamp(at: at("2026-12-29T08:00:00Z")).stamps.count == 1, "midnight")
        try check(late.stamp(at: at("2026-12-20T08:00:00Z")).missed == nil, "a clock that's gone backwards")
        for minute in 0..<40 { _ = late.stamp(at: at("2026-12-29T18:00:00Z").addingTimeInterval(Double(minute) * 60)) }
        try check(late.stamps.count == TimeCard.most, "there's only so much room on a card")
        try check(try JSONDecoder().decode(TimeCard.self, from: JSONEncoder().encode(late)) == late, "and it keeps")
        try check(["2026-12-29T18:05:00Z", "2026-12-29T08:00:00Z", "2026-12-29T20:30:00Z", "2026-07-01T07:00:00Z"].map { TimeCard.time(at($0)) } == ["10:05 am", "12:00 am", "12:30 pm", "12:00 am"], "the clock on the office wall")
    }

    // MARK: The doors

    /// Rooms with these in, and somebody different behind each one.
    private static func gallery(_ rooms: [[Picture.Kind]]) -> Gallery {
        let made = rooms.enumerated().map { room, kinds in
            kinds.enumerated().map { place, kind in
                Picture(id: "\(room)-\(place)", name: "Picture \(place)", by: place == 5 ? "" : place == 6 ? "Somebody very lo…" : "Maker \(place)", kind: kind, gift: false, line: nil, know: nil, words: nil, year: nil, site: nil, page: nil,
                        small: URL(string: "https://officenoun.xyz/a.webp")!, large: URL(string: "https://officenoun.xyz/a." + (place < 4 ? "mp4" : "webp")), width: 1, height: 1)
            }
        }
        return Gallery(rooms: made, round: Round(stretches: [.init(trip: 0, shift: 0, rooms: rooms.count)]), read: .now)
    }

    private static func signs() throws {
        func room(_ counts: [Picture.Kind: Int]) -> [Picture.Kind] { Picture.Kind.allCases.flatMap { Array(repeating: $0, count: counts[$0] ?? 0) } }
        // What was really on the walls on December 29.
        let walls = gallery([
            room([.animal: 3, .thing: 3, .frog: 2, .skeleton: 2, .cat: 2, .place: 2, .dozen: 1, .present: 1]),
            room([.thing: 4, .cat: 2, .frog: 2, .dozen: 2, .animal: 2, .place: 2, .skeleton: 1, .present: 1]),
            room([.animal: 4, .thing: 3, .frog: 2, .skeleton: 2, .place: 2, .cat: 1, .dozen: 1, .present: 1]),
            room([.thing: 4, .place: 3, .frog: 2, .cat: 2, .animal: 2, .skeleton: 1, .dozen: 1, .present: 1]),
            room([.animal: 3, .thing: 3, .frog: 2, .dozen: 2, .cat: 2, .place: 2, .skeleton: 1, .present: 1]),
            room([.thing: 4, .skeleton: 2, .frog: 2, .cat: 2, .animal: 2, .place: 2, .dozen: 1, .present: 1]),
            room([.thing: 3, .animal: 3, .frog: 2, .dozen: 2, .cat: 2, .place: 2, .skeleton: 1, .present: 1]),
            room([.thing: 4, .place: 3, .cat: 2, .frog: 2, .animal: 2, .skeleton: 1, .dozen: 1, .present: 1]),
            room([.thing: 6, .animal: 5, .cat: 3, .place: 2])
        ])
        let names = walls.rooms.indices.map(walls.name(of:))
        try check(names[0] == "frogs and skeletons" && names[8] == "things and animals", "what there's more of in here: \(names)")
        try check(Set(names.map { Set($0.components(separatedBy: " and ")) }).count == 9, "no two rooms have the same name: \(names)")
        for (room, name) in names.enumerated() {
            for word in name.components(separatedBy: " and ") { try check(walls.rooms[room].count { $0.kind.many == word } > 1, "there really are \(word) in room \(room + 1)") }
        }
        try check(gallery([room([.cat: 16])]).name(of: 0) == "cats" && gallery([]).name(of: 0) == "pictures", "all cats, and nothing at all")

        // A sign's for a door. Wherever you stand in a room there isn't one, so it can't outstay its eight seconds.
        let hour = 17 * 240, one = Placard(at: hour + 17, in: walls)!
        for stop in (hour - 17)...(hour + 34) { try check((Placard(at: stop, in: walls) != nil) == Round.isDoor(stop), "a sign at \(stop)") }
        for second in stride(from: 0.0, to: Round.room, by: 0.5) {
            let moment = Round.moment(at: Round.start(of: hour).addingTimeInterval(second))
            try check((Placard(at: moment.stop, in: walls) != nil) == (second < Round.hello), "\(second) seconds after he gets to it")
        }
        try check(one.kinds.count == 16 && one.of == 9 && one.occasion == nil && one.heading == one.place, "an ordinary door")
        try check(one.place == "room \(Tally.word(one.number)) of nine" && one.name == names[one.number - 1], "which one, of how many")
        try check(one.credits == "sixteen pictures, by Maker 0, Maker 1, Maker 2 and eleven more.", one.credits)
        try check(!one.credits.contains("…") && one.extra == "four of them move.", "nobody's name cut short")
        try check(one.by == "by Maker 0 and thirteen more.", "and when that's all there's room for: \(one.by ?? "nobody")")

        // On the hour, every hour, ten doors apart.
        let clock = OfficeCalendar.calendar.component(.hour, from: Round.start(of: hour))
        try check(Placard(at: hour, in: walls)?.occasion == .hour(clock % 12 == 0 ? 12 : clock % 12), "the top of the hour")
        try check(Placard(at: hour, in: walls, withOwl: false)?.occasion == nil, "without him it's only a door")
        for door in 1..<10 { try check(Placard(at: hour + door * 17, in: walls)?.occasion == nil, "door \(door)") }
        let midnight = Round.moment(at: at("2026-12-30T08:00:00Z")).stop, late = Placard(at: midnight, in: walls)
        try check(late?.occasion == .midnight(day: 129) && late?.heading.hasPrefix("midnight.") == true, "midnight, and somebody new")
        try check(Placard(at: Round.moment(at: at("2026-12-29T20:00:00Z")).stop, in: walls)?.heading == "the twelve o’clock round", "noon")
        try check(late!.spoken.hasPrefix("midnight. somebody new’s clocked in. ") && !late!.spoken.contains(".."), late!.spoken)
        try check(Tally.word(16) == "sixteen" && Tally.word(21) == "21" && Tally.list(["a"]) == "a" && Tally.list(["a", "b", "c"]) == "a, b and c", "counting")
    }

    // MARK: The desk

    private static func links() throws {
        func goes(_ link: String) -> Errand? { Errand(URL(string: link)!) }
        try check(goes("officenoun://desk") == .desk && goes("officenoun://office") == .watch(.office) && goes("officenoun://walls") == .watch(.walls) && goes("officenoun://tv") == .watch(.walls), "the desk and both channels")
        for room in NextDoor.allCases { try check(goes("officenoun://" + room.rawValue) == .visit(room), room.rawValue) }
        for other in ["https://desk", "officenoun:", "officenoun://", "officenoun://map", "officenoun://desks"] { try check(goes(other) == nil, other) }
        for errand in [Errand.desk, .paper, .watch(.office), .watch(.walls)] + NextDoor.allCases.map(Errand.visit) { try check(Errand(errand.link) == errand, "\(errand) there and back") }
        // The magazine's got its own address, and it isn't one of ours.
        for other in ["officenoun://magazine", "officenoun://magazine/7", "officenoun://join/KEY5/123456"] { try check(goes(other) == nil, other) }
        // Without channel one, the office is wherever you're standing.
        try check(Errand(URL(string: "officenoun://office")!, channels: [.walls]) == .desk && Errand(URL(string: "officenoun://walls")!, channels: [.walls]) == .watch(.walls), "a copy with only the one channel")
        try check(Errand(URL(string: "officenoun://office")!, channels: []) == .desk && Errand(URL(string: "officenoun://walls")!, channels: []) == nil && Errand(URL(string: "officenoun://tv")!, channels: []) == nil, "and one with no television")

        // What the paper's about, if it's something in here.
        func page(_ path: String, _ channels: [Channel] = Channel.allCases) -> Errand? { Errand(page: URL(string: path)!, channels: channels) }
        try check(page("https://officenoun.xyz/track/") == .visit(.track) && page("https://officenoun.xyz/films") == .visit(.films) && page("https://officenoun.xyz/nouns/") == .visit(.colleagues), "rooms with a page of their own")
        try check(page("https://officenoun.xyz/live/") == .watch(.office) && page("https://officenoun.xyz/live/#walls") == .watch(.walls), "and both channels")
        try check(page("https://officenoun.xyz/live/", [.walls]) == nil && page("https://officenoun.xyz/live/#walls", [.walls]) == .watch(.walls), "unless there's only the one")
        try check(page("https://officenoun.xyz/live/", []) == nil && page("https://officenoun.xyz/live/#walls", []) == nil && page("https://officenoun.xyz/films/", []) == .visit(.films), "or there isn't one")
        for other in ["https://officenoun.xyz/", "https://officenoun.xyz/live/floor/", "https://officenoun.xyz/lamp/", "https://pointcast.xyz/track/", "http://officenoun.xyz/track/", "https://officenoun.xyz/track/2893/"] { try check(page(other) == nil, other) }
    }

    private static func desk(_ library: StationLibrary) throws {
        let start = at("2026-12-29T18:18:00Z")
        let bulletin = Bulletin(office: try Bulletin.parseOffice(Data(PocketChecks.film.utf8), read: start.addingTimeInterval(273.409)), walls: nil)
        let now = Brief.office(bulletin, at: start.addingTimeInterval(270))
        try check(now.title == "cancel or allow" && now.next == "university of el segundo" && now.part == 0.5, "\(now)")
        try check(now.nextAt.map { abs($0.timeIntervalSince(start) - 276) < 0.01 } == true, "and when")
        let quiet = Brief.office(bulletin, at: start.addingTimeInterval(310))
        try check(quiet.title == "the street with five doors, and everything we've made", "some of it hasn't got a name you'd put on a sign: \(quiet)")
        let other = Brief.office(bulletin, at: start.addingTimeInterval(400))
        try check(other.title == "everything we've made, live" && other.next == nil, "the other film, which we've only got the name of")
        try check(Brief.office(Bulletin(office: nil, walls: nil), at: start) == Showing(channel: .office), "no signal")
        try check(Brief.office(bulletin, at: start.addingTimeInterval(90_000)).title == nil, "yesterday's paper")

        // Two films all day, and one thing at noon.
        func listing(_ row: Int) -> String {
            let time = ISO8601DateFormatter().string(from: start.addingTimeInterval(Double(row) * 360))
            return #"{"at":"\#(time)","title":"\#(row == 12 ? "one night at the office" : row.isMultiple(of: 2) ? "one film" : "the other")"}"#
        }
        let guide = "{\"T\":360,\"chapters\":[],\"guide\":[" + (0..<30).map(listing).joined(separator: ",") + "]}"
        let day = Bulletin(office: try Bulletin.parseOffice(Data(guide.utf8), read: start), walls: nil), noon = start.addingTimeInterval(12 * 360)
        let film = Calls.Show(channel: .office, at: noon, title: "one night at the office"), sunday = Calls.Show(channel: nil, at: at("2027-01-03T23:00:00Z"), title: "company at the track")
        try check(Brief.specials(day, at: start) == [film, sunday], "the only two worth ringing about")
        try check(Brief.specials(day, at: noon.addingTimeInterval(-60)) == [sunday] && Brief.special(day, at: noon.addingTimeInterval(-60)) == nil, "too late to ring")
        try check(Brief.when(film, from: start) == TimeCard.time(noon) && Brief.when(sunday, from: start) == "sunday, 3:00 pm", "today, and another day")
        try check(Brief.special(day, at: noon.addingTimeInterval(60)) == "one night at the office", "it's on")
        try check(Brief.specials(bulletin, at: start) == [sunday], "two listings aren't enough to know")
        // Company comes once in a while, and you hear about it the week before.
        try check(Brief.guests(at: sunday.at.addingTimeInterval(-7 * 86_400 - 1)) == nil && Brief.guests(at: sunday.at.addingTimeInterval(-7 * 86_400 + 1)) == sunday, "not until the week before")
        try check(Brief.guests(at: sunday.at.addingTimeInterval(-60)) == nil && Track(number: Track.number(at: sunday.at)).runs == Array(12...19), "all eight from out of town")

        // The walls are his round, picture for picture.
        let walls = gallery([Array(repeating: .cat, count: 16), Array(repeating: .frog, count: 16)])
        let third = Brief.walls(walls, stop: 34 * 20 + 3, elapsed: 11, bulletin: bulletin), last = Brief.walls(walls, stop: 34 * 20 + 16, elapsed: 0, bulletin: bulletin), door = Brief.walls(walls, stop: 34 * 20 + 17, elapsed: 4, bulletin: bulletin)
        try check(third.title == "Picture 2" && third.by == "Maker 2" && third.next == "Picture 3" && third.part == 0.5, "\(third)")
        try check(last.next == "Picture 0" && door.title == "room two" && door.next == "Picture 0" && door.part == 0.5, "over the doorstep")

        let morning = at("2026-12-29T18:47:00Z")
        try check(Brief.note(at: morning, owl: .init(room: 2, here: false), special: nil, race: 130) == "it’s 10:47 am in el segundo. i’m in room two, and there’s a race in two minutes.", "his note")
        try check(Brief.note(at: morning, owl: .init(room: 2, here: true), special: "the art hour", race: -3) == "it’s 10:47 am in el segundo, and the art hour is on. we’re in room two, and they’re off at the track.", "when you're standing next to him")
        try check(Brief.note(at: morning, owl: nil, special: nil, race: nil) == "it’s 10:47 am in el segundo.", "and with nothing to say")
        try check(Brief.hello(now, owl: .init(room: 2, here: true), race: 100) == "on tv, cancel or allow. i’m in room two.", "on the way in")
        try check(Brief.hello(Showing(channel: .office), owl: nil, race: nil) == "come in. mind the step.", "on the way in, with no signal")
        let street = Showing(channel: .office, title: "the street with five doors, and everything we've made")
        try check(Brief.hello(street, owl: nil, race: nil) == "on tv, the street with five doors.", "no longer than you've got")
        let bell = Track.start(1500)
        try check([0, 100, 115, 180, 186, 299].map { Brief.race(at: bell.addingTimeInterval($0)) } == [115, 15, 0, -65, 229, 116], "how long until they're off")
        try check(abs(Track(number: 1500).moment(at: bell.addingTimeInterval(20)).next - Brief.race(at: bell.addingTimeInterval(20))) < 0.001, "and the track says the same")
        try check(Brief.missed(1) == "somebody clocked in" && Brief.missed(4) == "four people clocked in", "who you missed")
        // However it goes, there's nothing in it that oughtn't to be.
        for race in [-60.0, 0, 20, 60, 299] { for owl in [nil, Brief.Owl(room: 9, here: true)] { try check(Wire.suitable(Brief.note(at: morning, owl: owl, special: "the art hour", race: race)), "a clean note") } }
    }

    // MARK: Being rung

    private static func calls(_ roster: Roster) throws {
        let now = at("2026-12-29T18:47:00Z"), pacific = TimeZone(identifier: "America/Los_Angeles")!
        let noon = Calls.Show(channel: .office, at: at("2026-12-29T20:00:00Z"), title: "one night at the office"), room = Calls.Show(channel: .walls, at: at("2026-12-29T21:01:00Z"), title: "room three")
        var calls = Calls()
        for answer in [Calls.Answer.notAsked, .yes, .no] { try check(calls.plan(at: now, roster: roster, answer: answer, zone: pacific).isEmpty, "nobody asked for anything") }
        calls.mornings = true
        calls.flip(noon)
        calls.flip(room)
        try check(calls.plan(at: now, roster: roster, answer: .notAsked, zone: pacific).isEmpty && calls.plan(at: now, roster: roster, answer: .no, zone: pacific).isEmpty, "not without a yes")
        let plan = calls.plan(at: now, roster: roster, answer: .yes, zone: pacific)
        try check(plan.count == 9 && plan.count { $0.isMorning } == 7, "a week of mornings and two programmes: \(plan.count)")
        try check(plan.first?.reminder.fire == noon.at.addingTimeInterval(-60) && plan.first?.link == Errand.watch(.office).link, "a minute's notice, and it takes you there")
        try check(plan[1].link == Errand.watch(.walls).link && plan[2].link.host() == "you", "and so do the others")
        for call in plan where call.isMorning {
            let day = OfficeCalendar.day(at: call.reminder.fire)
            try check(call.reminder.title.contains("\(day)") && OfficeCalendar.pacificHour(at: call.reminder.fire) == 9, "whoever's really on that day")
        }
        try check(plan.allSatisfy { Wire.suitable($0.reminder.title + ". " + $0.reminder.body) }, "nothing that oughtn't to be on a lock screen")
        // One race, not every race, and it's down to be rung in the last minute.
        let company = Calls.Show(channel: nil, at: at("2027-01-03T23:00:00Z"), title: "company at the track")
        calls.flip(company)
        let guests = calls.plan(at: now, roster: roster, answer: .yes, zone: pacific).filter { $0.link == Errand.visit(.track).link }
        try check(guests.count == 1 && guests[0].reminder.fire == company.at.addingTimeInterval(Track.off - 60) && Wire.suitable(guests[0].reminder.title + guests[0].reminder.body), "company at the track")
        // If this copy hasn't got channel one, nobody rings about it.
        var one = calls
        one.tidy(at: now, channels: [.walls])
        try check(one.shows == [room, company] && one.mornings, "a channel you haven't got")
        calls.flip(company)
        calls.flip(noon)
        try check(!calls.wants(noon) && calls.wants(room), "changed your mind")
        calls.tidy(at: room.at)
        try check(calls.shows.isEmpty && calls.mornings, "been and gone")
        try check(try JSONDecoder().decode(Calls.self, from: JSONEncoder().encode(calls)) == calls, "and it keeps")

        // It's morning where you are, not where we are.
        for (zone, hour) in [("America/Los_Angeles", 9), ("America/New_York", 6), ("Europe/London", 1), ("Asia/Tokyo", 16), ("Asia/Kolkata", 19), ("Pacific/Auckland", 12)] {
            let zone = TimeZone(identifier: zone)!, plan = calls.plan(at: now, roster: roster, answer: .yes, zone: zone)
            try check(Calls.morning(in: zone, at: now) == hour, "\(zone.identifier): \(Calls.morning(in: zone, at: now))")
            var local = Calendar(identifier: .gregorian)
            local.timeZone = zone
            try check(plan.count == 7 && plan.allSatisfy { (8...9).contains(local.component(.hour, from: $0.reminder.fire)) }, "\(zone.identifier), and never at night")
        }
    }
}
