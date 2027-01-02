import Foundation

/// The front half of the magazine, played with by nobody.
enum LeavesFrontChecks {
    static func run() throws {
        try owl()
        try frames()
        try calendar()
        try crosses()
        try travelling()
        try wrongClocks()
        try saved()
        try clock()
        try pushing()
        try undoing()
        try night()
        print("Magazine, pages 1 to 8 • the owl's patience, a secret between two people, 40 travellers' fortnights in 13 time zones, and a clock pushed about for hours")
    }

    // MARK: 1, the owl

    private static func owl() throws {
        var him = Reader(), seen: [Reader.Pose] = []
        func wait() { while him.lasts != nil { him.next(); seen.append(him.pose) } }
        try check(him.says == "reading" && him.lasts == nil, "he'd read all night if you let him")
        for _ in 1...2 {
            seen = []
            him.touch()
            wait()
            try check(seen.contains(.shush) && him.pose == .reading, "he shushes you and goes back to it")
        }
        him.touch()
        wait()
        try check(him.pose == .back && him.says == "reading", "the third time he turns his back, and he's still reading")
        for _ in 1...5 {
            him.touch()
            try check(him.pose == .round && him.says == "shh.", "his head comes right round")
            wait()
            try check(him.pose == .back, "and goes back again")
        }
        him.forgive()
        try check(him == Reader(), "come back later and he's forgotten all about it")
        // However fast you poke him, he always gets back to it.
        var dice = Dice(1)
        for _ in 0..<4000 {
            if dice.one(in: 3) { him.touch() } else { him.next() }
            var after = him, steps = 0
            while after.lasts != nil { after.next(); steps += 1; try check(steps < 6, "he settles") }
            try check(after.pose == (him.asked > 2 ? .back : .reading), "and he settles the right way round")
            if dice.one(in: 40) { him.forgive() }
        }
    }

    // MARK: 4, the frames

    /// Everything anybody could find out from outside.
    private static func known(_ it: Choosing, looking: Bool) -> String {
        let plates = Choosing.Side.allCases.map { side in Choosing.Person.allCases.map { it.shows($0, on: side, looking: looking) ? "x" : "-" }.joined() }
        return "\(it.step) \(it.pair) \(it.says) \(it.lasts ?? 0) \(it.hung(of: 120)) \(plates)"
    }

    private static func frames() throws {
        for seed in [UInt32(0), 7, .max] {
            var left = Choosing(seed: seed), right = left
            for pair in 0..<130 {
                left.touch(.left)
                right.touch(.right)
                try check(left.shows(.first, on: .left, looking: true) && !left.shows(.first, on: .right, looking: true), "whoever picked it sees the plate go on")
                try check(known(left, looking: false) == known(right, looking: false), "and a picture of the page doesn't tell")
                // They're quick, or they've got a heavy thumb.
                left.touch(.right)
                right.touch(.left)
                left.next()
                right.next()
                for looking in [true, false] { try check(known(left, looking: looking) == known(right, looking: looking), "after that there's no telling which it was") }
                try check(left.step == .handover && left.lasts == nil, "and it waits as long as it takes for the phone to change hands")
                let same = pair % 2 == 0
                left.touch(same ? .left : .right)
                try check(!left.shows(.first, on: .left, looking: true) && left.shows(.second, on: same ? .left : .right, looking: true), "theirs goes on before yours comes back")
                try check(!left.says.contains("one."), "and nothing's said until it does")
                left.next()
                try check(left.step == .both && left.lasts == nil && left.shows(.first, on: .left, looking: false) && left.shows(.second, on: same ? .left : .right, looking: false), "then they both show, on a picture as well")
                try check(left.says.hasPrefix(same ? "the same one" : "the other one"), "and it says the right thing")
                let hung = left.hung(of: 120)
                left.touch(.right)
                try check(left.step == .first && left.pair == pair + 1 && left.hung(of: 120) != hung, "touch either and there are two new ones")
                try check(left.before(pair).hung(of: 120) == hung && left.before(pair) == Choosing(seed: seed).before(pair), "the old ones can be seen off, with nothing on them")
                right.touch(.left)
                right.next()
                right.touch(.left)
            }
        }
        for seed in 0..<40 as Range<UInt32> {
            var it = Choosing(seed: seed), met: [Int] = []
            for _ in 0..<60 {
                let hung = it.hung(of: 120)
                met += [hung.left, hung.right]
                for _ in 0..<3 { it.touch(.left); it.next() }
            }
            try check(Set(met) == Set(0..<120), "everybody's been before anybody's back")
        }
        try check(Choosing(seed: 1).hung(of: 120) != Choosing(seed: 2).hung(of: 120), "it isn't always the same two")
    }

    // MARK: 6, the fortnight

    private static let zones = ["Pacific/Kiritimati", "Pacific/Auckland", "Australia/Lord_Howe", "Asia/Tokyo", "Asia/Kathmandu", "Africa/Cairo", "Asia/Beirut", "Europe/London",
                                "America/Sao_Paulo", "America/New_York", "America/Los_Angeles", "Pacific/Pago_Pago", "Etc/GMT+12"].map { TimeZone(identifier: $0)! }
    private static let start = Date(timeIntervalSince1970: 1_798_700_400), hour = 3600.0

    /// Every half hour of a year and a bit, all over the world.
    private static func calendar() throws {
        for zone in zones {
            var here = Calendar(identifier: .gregorian)
            here.timeZone = zone
            var last = Fortnight.day(at: start, in: zone), date = here.dateComponents([.day], from: start).day
            for half in 1...(400 * 48) {
                let time = start.addingTimeInterval(Double(half) * 1800), day = Fortnight.day(at: time, in: zone), now = here.dateComponents([.day], from: time).day
                try check(day == last || day == last + 1, "the days come one after another in \(zone.identifier)")
                try check((day != last) == (now != date), "and only when the date changes")
                (last, date) = (day, now)
            }
            try check(last >= Fortnight.day(at: start, in: zone) + 400, "none of them went missing")
        }
        // Clocks go forward and back, and it's still one day.
        let us = TimeZone(identifier: "America/Los_Angeles")!, at = { (text: String) in ISO8601DateFormatter().date(from: text)! }
        try check(Fortnight.day(at: at("2027-03-14T00:00:00-08:00"), in: us) == Fortnight.day(at: at("2027-03-14T23:59:59-07:00"), in: us), "a day with twenty-three hours")
        try check(Fortnight.day(at: at("2027-11-07T00:00:00-07:00"), in: us) == Fortnight.day(at: at("2027-11-07T23:59:59-08:00"), in: us), "a day with twenty-five")
        try check(Fortnight.day(at: at("2028-02-29T12:00:00-08:00"), in: us) + 1 == Fortnight.day(at: at("2028-03-01T00:00:00-08:00"), in: us), "a leap year")
        try check(Fortnight.day(at: at("1970-01-01T00:00:00Z"), in: .gmt) == 0, "and they're counted from somewhere")
    }

    private static func crosses() throws {
        var it = Fortnight(today: 20_000)
        try check(it.says == "the pencil’s on the string." && !it.done, "nobody's started")
        for day in 1...14 {
            try check(it.mark() && it.days.count == day && it.done, "one a day")
            let before = it
            for _ in 0..<5 { try check(!it.mark() && it.days == before.days, "and no more than that") }
            try check(it.says == (day == 14 ? "fourteen. take tomorrow off." : "that’s today done."), "it says so, once")
            it.wake(on: it.today)
            try check(it.tried, "it's still today")
            // Miss a day, or a month. Nobody mentions it.
            it.wake(on: it.today + (day % 3 == 0 ? 30 : 1))
            try check(it.says == (day == 14 ? "fourteen. take tomorrow off." : "the pencil’s on the string."), "a new day's just a new day")
        }
        try check(!it.mark() && it.days.count == 14, "tomorrow means tomorrow")
        for _ in 0..<40 {
            it.wake(on: it.today + 1)
            try check(it.days.count == 14 && Fortnight(saved: it.saved, today: it.today).days == it.days && it.says == "fourteen. there’s plenty of pencil left.", "they stay up for as long as you like")
        }
        try check(it.mark() && it.days == [it.today] && it.says == "one. the pencil works. come back tomorrow." && !it.mark(), "and then it's a clean sheet")
        try check(Fortnight(saved: it.saved, today: it.today).days == [it.today], "tomorrow as well")
        var says: [String] = []
        it = Fortnight(today: 20_000)
        for _ in 1...14 { _ = it.mark(); says.append(it.says); it.wake(on: it.today + 1) }
        try check(says[0] == "one. the pencil works. come back tomorrow." && says[1] == "two. see you tomorrow." && says[6] == "seven. halfway." && says[12] == "thirteen. see you tomorrow.", "it can count")

        // No two alike, and none of them wander off.
        var seen: [Fortnight.Cross] = []
        for day in 0..<600 {
            it = Fortnight(saved: (0..<14).map { String(20_000 + day * 14 + $0) }.joined(separator: ","), today: 1)
            let all = (0..<14).map { it.cross(in: $0) }
            for cross in all {
                try check(cross.strokes.count == 2 && cross.strokes.allSatisfy { $0.allSatisfy { Fortnight.Cross.reach.contains($0.x) && Fortnight.Cross.reach.contains($0.y) && (0...1).contains($0.press) } }, "it goes in its box, near enough")
            }
            try check(zip(all, all.dropFirst()).allSatisfy { $0 != $1 }, "no two together are the same")
            seen += all.prefix(day < 60 ? 14 : 0)
        }
        for (i, one) in seen.enumerated() { try check(!seen[(i + 1)...].contains(one), "and nobody could draw the same one again") }
    }

    /// Somebody who's never in the same place for long, trying it every few hours for a year.
    private static func travelling() throws {
        var dice = Dice(6)
        for _ in 0..<40 {
            var it = Fortnight(today: 1), dates = Set<Int>(), all = Set<Int>(), sheets = 1, time = start, zone = zones[0], before: [Fortnight.Cross] = []
            while time < start.addingTimeInterval(400 * 24 * hour) {
                if dice.one(in: 5) { zone = zones[dice.between(0, zones.count - 1)] }
                time += Double(dice.between(1, 14)) * hour
                let today = Fortnight.day(at: time, in: zone)
                it.wake(on: today)
                if dice.one(in: 2) {
                    let done = it.done, went = it.mark()
                    try check(went == (!done && (dates.count < 14 || today > all.max()! + 1)), "it marks if it says it will")
                    if went {
                        if dates.count == 14 { (dates, before, sheets) = ([], [], sheets + 1) }
                        try check(all.insert(today).inserted && dates.insert(today).inserted, "no date ever gets two")
                        let now = it.days.indices.map(it.cross)
                        try check(Array(now.dropLast()) == before, "and the others are the same ones that were there yesterday")
                        before = now
                    }
                }
                try check(it.days.count == dates.count && Set(it.days) == dates, "none ever goes missing")
                it = Fortnight(saved: it.saved, today: today)
            }
            try check(sheets > 10, "a year's plenty, wherever you are")
        }
        // Over the date line and back again.
        let noon = Date(timeIntervalSince1970: 1_798_800_000)
        var it = Fortnight(today: Fortnight.day(at: noon, in: zones[0]))
        try check(it.mark(), "one in Kiribati")
        it.wake(on: Fortnight.day(at: noon.addingTimeInterval(hour), in: zones[12]))
        try check(!it.mark() && it.days.count == 1, "it's yesterday now, and that's been and gone")
        it.wake(on: Fortnight.day(at: noon, in: zones[0]) + 1)
        try check(it.mark(), "and it's tomorrow in the end")
    }

    private static func wrongClocks() throws {
        for wrong in [-9000, -400, -30, -3, -2, -1, 1, 2, 3, 30, 400, 9000] {
            var it = Fortnight(today: 20_000)
            _ = it.mark()
            it.wake(on: 20_000 + wrong)
            let went = it.mark()
            try check(went == (wrong > 0), "put it back and it's not having it")
            it.wake(on: 20_000)
            try check(!it.mark() && it.days.count == (went ? 2 : 1), "it's still only the once for today")
            // However wrong it was, it's never more than a couple of days before the pencil works again.
            var waited = 0
            repeat { waited += 1; it.wake(on: 20_000 + waited) } while !it.mark() && waited < 5
            try check(waited <= 3 && Set(it.days).count == it.days.count, "and it sorts itself out")
        }
        // Somebody who can't leave their clock alone.
        var dice = Dice(11)
        for _ in 0..<300 {
            var it = Fortnight(today: 20_000), marked: [Int] = []
            for _ in 0..<200 {
                it.wake(on: dice.one(in: 4) ? dice.between(1, 40_000) : 20_000 + dice.between(-4, 20))
                if it.mark() { marked = (marked.count == 14 ? [] : marked) + [it.today] }
                try check(it.days == marked && Set(marked).count == marked.count && marked.count <= 14, "one cross for one date, and they all stay put")
            }
        }
    }

    private static func saved() throws {
        for junk in ["", ",", "|", "a,b", "-4,0,99999999999999999999,100000", "20000,20000,20000", "|||", "nan,1.5", "🦉"] {
            var it = Fortnight(saved: junk, today: 20_001)
            try check(it.days.count == (junk.hasPrefix("20000") ? 1 : 0) && it.mark(), "whatever was in there, it still works")
        }
        try check(Fortnight(saved: (1...40).map(String.init).joined(separator: ","), today: 20_000).days.count == 14, "and there's no fifteenth box")
        var it = Fortnight(today: 30_000)
        _ = it.mark()
        it.wake(on: 20_000)
        _ = it.mark()
        it = Fortnight(saved: it.saved, today: 20_000)
        try check(it.done && it.days == [30_000], "it remembers the clock was wrong")
        it.wake(on: 20_001)
        try check(it.mark() && Fortnight(saved: it.saved, today: 20_001).days == it.days, "and carries on from there")
    }

    // MARK: 7, the clock

    private static let frame = 1.0 / 60

    /// The hands, the lights and the line all say the same thing.
    private static func agree(_ day: Tuesday) throws {
        try check((0..<720).contains(day.minutes), "it's a time")
        let big = day.big - day.big.rounded(.down), small = day.small * 12 - (day.small * 12).rounded(.down), apart = abs(big - small)
        try check(min(apart, 1 - apart) < 1e-9, "twelve of one is always one of the other")
        try check(day.lit ? day.minutes < 555 || day.minutes > 718 : day.minutes >= 553, "the lights go by the clock")
        guard day.lit else { return try check(day.moment == nil, "nothing's happening at night") }
        let at = Tuesday.moments[day.now].at, next = day.now < 4 ? Tuesday.moments[day.now + 1].at : 555
        try check(day.minutes > 718 ? day.now == 0 : day.minutes >= at - 1 && day.minutes < next, "and so does the line")
    }

    private static func settle(_ day: inout Tuesday, most: Double = 30) throws {
        var time = 0.0
        while day.moves(calm: false) { _ = day.pass(frame); try agree(day); time += frame; try check(time < most, "it always comes to rest") }
        try check(day.lit && day.minutes == day.minutes.rounded(), "in the daytime, and dead on a minute")
    }

    private static func clock() throws {
        var day = Tuesday()
        try check(day.says == "" && !day.lit && day.owl == nil, "it's dark, and it doesn't say why")
        try settle(&day, most: 2)
        try check(day == Tuesday.ready && day.minutes == 0 && day.clock == "8:45", "it winds itself up to a quarter to nine")
        // Five minutes at a time, all the way round, and all the way back.
        for way in [1, -1] {
            var heard: [String] = [day.says], ticks = 0
            for _ in 0..<144 {
                let rings = day.nudge(way)
                try agree(day)
                if rings.contains(.tock) || rings.contains(.off) { heard.append(day.says) } else { ticks += 1; try check(rings == [.tick], "every five minutes ticks") }
            }
            let lines = Tuesday.moments.map(\.says)
            try check(heard == (way > 0 ? lines + [Tuesday.night, lines[0]] : [lines[0], Tuesday.night] + lines.reversed()), "every line's in it, in order, and nothing else")
            try check(day.minutes == 0 && ticks == 144 - 6, "and it comes out where it went in")
        }
        for (i, moment) in Tuesday.moments.enumerated() {
            try check(day.now == i && day.clock == moment.clock, "it's the time it says it is")
            _ = day.skip(1)
        }
        try check(day.owl == Tuesday.Guard(eyes: 0) && !day.lit, "the owl's there in the middle of the night, looking at you")
        _ = day.skip(1)
        try check(day == Tuesday.ready, "and then it's a quarter to nine")
        for want in [Tuesday.looks, 525, 480, 405, 105, 0, Tuesday.looks] { _ = day.skip(-1); try check(day.minutes == want, "back the way it came") }
        var tapped = Tuesday.ready
        for _ in 0..<10 { tapped.tap() }
        try settle(&tapped)
        try check(tapped.minutes == 50, "ten taps are ten fives, however quick they are")
    }

    /// Hours of somebody being silly with it.
    private static func pushing() throws {
        var dice = Dice(8)
        for go in 0..<60 {
            var day = go % 2 == 0 ? Tuesday() : Tuesday.ready, asked = 0.0
            for _ in 0..<50 {
                day.take()
                let from = day.minutes, fast = Double(dice.between(-500, 500)) / 1000
                asked = 0
                var went = 0.0, last = from
                for _ in 0..<dice.between(1, 240) {
                    let turn = fast * Double(dice.between(0, 1000)) / 1000
                    day.push(turn)
                    asked += turn * 60
                    _ = day.pass(dice.one(in: 20) ? 0.3 : frame)
                    try agree(day)
                    let moved = day.minutes - last
                    went += moved - (moved / 720).rounded() * 720
                    last = day.minutes
                }
                for _ in 0..<60 {
                    _ = day.pass(frame)
                    let moved = day.minutes - last
                    went += moved - (moved / 720).rounded() * 720
                    last = day.minutes
                }
                try check(abs(went - asked) < 0.01, "it goes exactly as far as it's pushed")
                if dice.one(in: 2) {
                    day.letGo()
                    if dice.one(in: 2) { for _ in 0..<dice.between(0, 60) { _ = day.pass(frame) }; try agree(day) } else { try settle(&day) }
                }
            }
            day.letGo()
            try settle(&day)
        }
        // A finger that's shaking right on the edge of something.
        for edge in [105.0, 405, 480, 525, 555, 720] {
            var day = Tuesday.ready, rings: [Tuesday.Ring] = []
            day.take()
            day.push(edge / 60)
            for _ in 0..<120 { _ = day.pass(frame) }
            for i in 0..<400 { day.push((i % 2 == 0 ? -0.4 : 0.4) / 60); rings += day.pass(frame) }
            try check(rings.count <= 2, "doesn't set it off over and over")
        }
        // Let go of, it stops near where you left it. It's a clock, and not a roulette wheel.
        var day = Tuesday.ready
        day.take()
        for _ in 0..<60 { day.push(0.3 / 60); _ = day.pass(frame) }
        for _ in 0..<30 { _ = day.pass(frame) }
        day.letGo()
        try settle(&day)
        try check(day.minutes == 18, "it stays where it's put")
        // Two minutes to six is near enough to go home. Not on the way back from it, though.
        for (pushes, home) in [([553.0], true), ([551], false), ([560, -8], false)] {
            var day = Tuesday.ready, rings: [Tuesday.Ring] = []
            day.take()
            for push in pushes { day.push(push / 60); for _ in 0..<120 { _ = day.pass(frame) } }
            day.letGo()
            for _ in 0..<30 { rings += day.pass(frame) }
            try check(rings.contains(.off) == home && day.lit != home, "nobody's left at the door with the lights on")
        }
    }

    private static func undoing() throws {
        var dice = Dice(3)
        for _ in 0..<200 {
            var day = Tuesday.ready
            day.take()
            let far = Double(dice.between(0, 5540)) / 600
            func push(_ turns: Double) throws { for _ in 0..<200 { day.push(turns / 200); _ = day.pass(frame); try agree(day) }; for _ in 0..<60 { _ = day.pass(frame) } }
            try push(far)
            let there = (day.now, day.says, day.minutes)
            // Right on the edge of a line it depends which side you came from, and that's on purpose.
            guard ![105.0, 405, 480, 525, 555].contains(where: { ($0 - 2.1...$0).contains(day.minutes) }) else { continue }
            try push(20)
            try push(-20)
            try check(abs(day.minutes - there.2) < 0.01 && day.now == there.0 && day.says == there.1, "twenty turns on and twenty back, and nothing's happened")
            try push(-far)
            let near = min(day.minutes, 720 - day.minutes)
            try check(near < 0.01 && day.lit && day.now == 0, "all the way back's a quarter to nine")
        }
    }

    private static func night() throws {
        for minute in 555..<720 {
            var day = Tuesday.ready
            day.take()
            day.push(Double(minute) / 60)
            for _ in 0..<120 { _ = day.pass(frame) }
            let before = day.owl
            for _ in 0..<60 { _ = day.pass(frame) }
            try check(!day.lit && day.owl == before, "he waits while you've got hold of it")
            day.letGo()
            var last = Tuesday.Guard(way: 0), seen = 0
            while day.moves(calm: false) {
                _ = day.pass(frame)
                guard let owl = day.owl else { continue }
                try check(owl.way > last.way - 0.001, "he only goes one way")
                try check(seen == 0 || abs(owl.lamp - last.lamp) < 0.2 && abs(owl.up - last.up) < 0.2 && abs(owl.lamp) <= 1 && (0...1).contains(owl.up), "and he's careful with the lamp")
                (last, seen) = (owl, seen + 1)
            }
            try check(day == Tuesday.ready, "let go in the dark and it's a quarter to nine in the end")
            if minute < 560 { try check(last.way > 0.98 && seen > 450, "and he's been right across, without hurrying") }
        }
        // For anybody who's asked for things to keep still, it does.
        var day = Tuesday.ready
        _ = day.skip(-1)
        try check(!day.moves(calm: true) && day.pass(1, calm: true).isEmpty && day.minutes == Tuesday.looks && day.owl?.eyes == 0, "he stands there until you've finished looking")
        var looks: [Tuesday.Guard] = []
        for i in 0..<330 {
            var day = Tuesday.ready
            day.take()
            day.push((586.5 + Double(i) / 10) / 60)
            for _ in 0..<200 { _ = day.pass(frame) }
            if let owl = day.owl, owl.way == 0.5, looks.last?.eyes != owl.eyes { looks.append(owl) }
        }
        try check(looks.map(\.eyes) == [1, -1, 1, 0], "one robot, the other robot, and you")
    }
}
