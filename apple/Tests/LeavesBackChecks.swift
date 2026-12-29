import CoreGraphics
import Foundation

/// The back half of the magazine, played with by nobody.
enum LeavesBackChecks {
    static func run() throws {
        let intake = try Intake(reading: URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true).appendingPathComponent("../Phone/Heads.json"))
        let everybody = intake.heads.map(\.name)
        try cast(everybody)
        try fillingUp(everybody)
        let touches = try evenings(everybody)
        try chairs()
        try copies()
        try written()
        let moments = try doors()
        try clock()
        try pencil()
        let kept = try drawer()
        try rubber()
        try still()
        print("the back half • \(touches) touches of the table, \(moments) moments of six doors, and \(kept) drawings put away and got out again")
    }

    /// Every part of an evening that comes down to luck.
    private struct Luck {
        var dice: Dice
        init(_ seed: Int) { dice = Dice(UInt32(seed)) }
        mutating func below(_ most: Int) -> Int { Int(dice.roll() % UInt32(most)) }
        mutating func part() -> Double { Double(dice.roll()) / Double(UInt32.max) }
    }

    /// The same as `check`, for things looked at a hundred times a second. What went wrong is only written down if something did.
    private static func hold(_ passed: Bool, _ message: @autoclosure () -> String, line: Int = #line) throws { if !passed { try check(false, message(), line: line) } }

    // MARK: The long table

    private static func cast(_ everybody: [String]) throws {
        let suits = Squad.suits.joined()
        try check(Squad.suits.count == 12 && Squad.suits.allSatisfy { $0.count > 3 }, "somebody to be the second, and the third, and so on up to the thirteenth")
        try check(Set(suits).count == suits.count, "nobody's right for two chairs")
        try check((suits + Squad.busy).allSatisfy(everybody.contains), "they all work here")
        try check(Squad.lines.count == Squad.chairs + 2, "a line for none, for twelve chairs and for the one who stands")
        for said in Squad.lines + Doors.lines + Doors.told {
            try check((said.hasSuffix(".") || said.hasSuffix("?")) && said == said.lowercased() && !said.contains(where: "!—'\"".contains), "house voice: \(said)")
        }
    }

    /// One evening after another, everybody sits down in no particular order and nobody comes twice.
    private static func fillingUp(_ everybody: [String]) throws {
        var luck = Luck(3), asked = Set<String>()
        for day in 1...400 {
            var squad = Squad(), now = Double(day) * 1000, places = Array(0..<Squad.chairs)
            for i in places.indices.dropLast() { places.swapAt(i, i + luck.below(places.count - i)) }
            for (n, place) in places.enumerated() {
                try check(squad.line == Squad.lines[n] && squad.next == nil, "\(n) of them")
                squad.touch(place, at: now, day: day, everybody: everybody)
                let guest = squad.guest(place)
                try check(guest?.staying == true && guest?.seated(at: now) == false, "he's coming, and he isn't here yet")
                try check(n == 0 ? guest?.name == Squad.you : Squad.suits[n - 1].contains(guest?.name ?? ""), "you're first, and then somebody it suits to be number \(n + 1)")
                now += 0.15 + luck.part()
            }
            guard let next = squad.next else { throw Failure("nobody came to see what was going on") }
            try check(next >= squad.settled + 2, "he lets them sit down first")
            squad.thirteenth(at: next, day: day, everybody: everybody)
            try check(squad.count == 13 && squad.line == Squad.lines[13] && Squad.suits[11].contains(squad.guest(Squad.end)?.name ?? ""), "and he's got a clipboard")
            try check(Set(squad.guests.map(\.name)).count == 13 && squad.guests.allSatisfy { !Squad.busy.contains($0.name) }, "thirteen different people")
            squad.thirteenth(at: next + 1, day: day, everybody: everybody)
            try check(squad.count == 13 && squad.next == nil, "there's only one of him")
            // He takes a hint, until somebody touches a chair.
            squad.touch(Squad.end, at: next + 3, day: day, everybody: everybody)
            try check(squad.count == 12 && squad.next == nil, "he's gone")
            squad.touch(4, at: next + 9, day: day, everybody: everybody)
            squad.touch(4, at: next + 14, day: day, everybody: everybody)
            try check(squad.count == 12 && squad.next != nil, "and he's back")
            asked.formUnion(squad.guests.map(\.name))
        }
        try check(asked.count > 45, "it isn't always the same crowd: \(asked.count)")
    }

    /// Fingers all over the place, two at a time, quicker than anybody can sit down. Whatever's been done, it always adds up.
    private static func evenings(_ everybody: [String]) throws -> Int {
        let seating = Seating(room: CGSize(width: 382, height: 560), dots: 3)
        var touches = 0
        for evening in 1...300 {
            var luck = Luck(evening), squad = Squad(), now = 5000.0, heard = 0.0
            let still = evening % 5 == 0, busy = luck.below(3)
            for _ in 0..<(60 + luck.below(200)) {
                // Two fingers at once, or as fast as a thumb goes, or somebody having a think.
                now += luck.below(4) == 0 ? 0 : busy == 0 ? luck.part() * 0.12 : busy == 1 ? luck.part() * 0.9 : luck.part() * 4
                if let next = squad.next, next < now { squad.thirteenth(at: next, day: evening, everybody: everybody, still: still) }
                // Every chair that's sat on is heard, once, and in order. Two at the very same moment make one knock.
                let due = Set(squad.guests.filter { $0.staying && $0.arrives > heard && $0.arrives < now }.map(\.arrives)).sorted()
                for knock in due { try hold(squad.sits(after: heard)?.arrives == knock, "somebody sat down and you didn't hear it"); heard = knock }
                let place = luck.below(Squad.chairs + 1), before = squad, there = squad.guest(place), was = there.flatMap { seating.spot($0, at: now) }
                squad.touch(place, at: now, day: evening, everybody: everybody, still: still)
                touches += 1
                let guest = squad.guest(place), known = there.map { $0.staying || !$0.unseen(at: now) } ?? false
                if place == Squad.end, !known {
                    try hold(guest == nil && squad.count == before.count, "there's nothing there to touch")
                } else if let there, known {
                    // Whoever you could see is still exactly where he was, and he's changed his mind.
                    try hold(guest?.name == there.name, "it's still him")
                    let hidden = there.staying && there.unseen(at: now)
                    try hold(guest?.staying == (hidden ? true : !there.staying), hidden ? "he gets a move on" : "he turns round")
                    if !hidden, !still {
                        guard let was, let spot = guest.flatMap({ seating.spot($0, at: now) }) else { throw Failure("he's vanished") }
                        try hold(abs(spot.x - was.x) <= 2 && abs(spot.y - was.y) <= 1, "nobody's anywhere else all of a sudden: \(was) \(spot)")
                    }
                } else {
                    try hold(guest?.staying == true && before.guests.allSatisfy { ($0.unseen(at: now) && !$0.staying) || $0.name != guest?.name }, "somebody new")
                }
                try hold(squad.guests.filter { $0.place != place }.allSatisfy { other in before.guests.contains(other) }, "nobody else was asked to move")
                try adds(squad, now)
            }
            // Turn the page on them, and they've all got there by the time you're back.
            var turned = squad
            turned.finish(at: now)
            try hold(turned.guests.allSatisfy { $0.staying ? $0.seated(at: now) : $0.unseen(at: now) } && turned.sits(after: now) == nil && turned.count == squad.count, "nobody's left standing about")
            // Leave them alone, and everybody ends up where he was going.
            let settled = squad.settled
            now = max(now, settled) + 0.01
            try hold(squad.guests.allSatisfy { $0.staying ? $0.seated(at: now) : $0.unseen(at: now) && seating.spot($0, at: now) == nil }, "they've all sat down or gone home")
            for guest in squad.guests where guest.staying {
                let seat = seating.seat(guest.place), spot = seating.spot(guest, at: now + 1)
                try hold(spot?.x == seat.x && spot?.y == seat.y && spot?.back == seat.back && spot?.walking == false, "in his own place, facing the table")
            }
            try hold(squad.sits(after: now) == nil, "and there's nothing left to hear")
        }
        return touches
    }

    private static func adds(_ squad: Squad, _ now: Double) throws {
        try hold(Set(squad.guests.map(\.name)).count == squad.guests.count, "nobody's here twice")
        try hold(Set(squad.guests.map(\.place)).count == squad.guests.count, "one to a chair")
        try hold(squad.guests.allSatisfy { (0...Squad.end).contains($0.place) && !Squad.busy.contains($0.name) }, "in a chair, or at the end")
        try hold((0...13).contains(squad.count) && squad.line == Squad.lines[squad.count], "what's said is how many there are")
        try hold(squad.guests.allSatisfy { (0...$0.long).contains($0.along(at: now)) && $0.arrives <= now + $0.long + 0.001 && $0.leaves <= now + $0.long + 0.001 }, "nobody's further away than the door")
        if let next = squad.next { try hold(squad.count == 12 && next > squad.settled, "he only comes for a full table") }
    }

    /// Twelve of them, whole, on any page there is, and a thumb can tell them apart.
    private static func chairs() throws {
        for dots in [CGFloat(2), 3] {
            for (wide, high) in [(CGFloat(300), CGFloat(330)), (355, 380), (355, 404), (366, 520), (382, 560), (420, 640), (662, 720), (355, 430)] {
                let seating = Seating(room: CGSize(width: wide, height: high), dots: dots), name = "\(wide) by \(high) at \(dots)"
                try check((seating.square * dots).truncatingRemainder(dividingBy: 1) == 0 && seating.square > 0, "whole dots, \(name)")
                try check(CGFloat(seating.wide) * seating.square >= wide && CGFloat(seating.high) * seating.square <= high, "it fills the page and doesn't go off the top, \(name)")
                var luck = Luck(7)
                for sat in [Set<Int>(), Set(0...12)] + (0..<40).map({ _ in Set((0...12).filter { _ in luck.below(2) == 0 }) }) {
                    let reach = (0..<Squad.chairs).map { seating.reach($0, margin: 24, taken: sat.contains) }
                    for place in 0..<Squad.chairs {
                        let seat = seating.seat(place), middle = (CGFloat(seat.x) + 16) * seating.square
                        try check(seat.x >= 0 && seat.x + 32 <= seating.wide && seat.y >= 0 && seat.y + 38 <= seating.high, "all of him's on the page, \(name)")
                        try check(reach[place].minX - seating.over >= 24 && reach[place].maxX - seating.over <= wide - 23, "clear of the edges, \(name)")
                        // The smallest phone there is with everything zoomed in is the only one that's tight.
                        try check(reach[place].height >= (wide < 355 ? 30 : 35) && reach[place].width >= 44, "big enough for a thumb, \(name): \(reach[place])")
                        for row in sat.contains(place) ? 8...30 : 18...30 { try check(reach[place].contains(CGPoint(x: middle, y: (CGFloat(seat.y + row) + 0.5) * seating.square)), "his face and his front, or the back of the chair and the edge of the seat, \(name)") }
                        for other in 0..<place { try check(!reach[place].insetBy(dx: 0.01, dy: 0.01).intersects(reach[other]), "and nobody else's, \(name)") }
                        if !sat.contains(place) {
                            let then = seating.reach(place, margin: 24) { $0 == place || sat.contains($0) }
                            try check(then.insetBy(dx: -0.01, dy: -0.01).contains(reach[place]), "touch the same spot again and it's still him, \(name)")
                        }
                    }
                    let end = seating.reach(Squad.end, margin: 24, taken: sat.contains)
                    try check(reach.allSatisfy { !$0.insetBy(dx: 0.1, dy: 0.1).intersects(end) } && end.height >= 44, "you can't miss the one who's standing, \(name)")
                }
            }
        }
    }

    /// What "take a copy" sends, to the letter.
    private static func copies() throws {
        let date = ISO8601DateFormatter().date(from: "2026-12-29T20:00:00Z")!, zone = TimeZone(identifier: "America/Los_Angeles")!
        var squad = Squad()
        try check(squad.page(on: date, in: zone).hasPrefix("one page for us\ndecember 29, 2026\n\nhow does"), "nobody's sat down")
        squad.touch(0, at: 1, day: 1, everybody: [])
        try check(squad.page(on: date, in: zone).hasPrefix("one page for just me\n"), "just you")
        for place in 1...4 { squad.touch(place, at: 2, day: 1, everybody: ["a", "b", "c", "d"]) }
        try check(squad.page(on: date, in: zone) == """
            one page for 5 of us
            december 29, 2026

            how does somebody leave?

            what are we making?

            who's in?

            when do we meet?

            (answer the first one before anybody puts money in.)
            """, "five of you")
        try check(squad.page(on: date.addingTimeInterval(9 * 3600), in: zone).contains("december 29") && squad.page(on: date.addingTimeInterval(13 * 3600), in: zone).contains("december 30"), "it's today where you are")
    }

    // MARK: Six doors

    /// Every door, touched while he's at any moment of any other, or of the same one.
    private static func doors() throws -> Int {
        var moments = 0
        let outside = -70.0
        for first in Doors.Kind.allCases {
            for second in Doors.Kind.allCases {
                for step in 0..<14 {
                    var doors = Doors(), last: Doors.Scene?
                    // A different moment every time, from straight away to when he's long finished.
                    let began = 1000 + Double(step) * 0.86, then = began + (Double(step) + Double(first.rawValue * 6 + second.rawValue) / 36) * 0.36
                    doors.touch(first, at: began, outside: outside)
                    var heard = began - 1
                    func hear(until end: Double) throws {
                        var count = 0
                        while let next = doors.cue(after: heard), next.at < end {
                            try hold(next.at > heard && next.at <= doors.settled + 0.1 && next.much > 0 && next.much <= 1.2, "one noise after another, and all of them while something's happening")
                            (heard, count) = (next.at, count + 1)
                            try hold(count < 60, "it goes on a bit")
                        }
                    }
                    func watch(from: Double, to: Double) throws {
                        for frame in 0...Int((to - from) * 120) {
                            let now = from + Double(frame) / 120, scene = doors.scene(at: now)
                            moments += 1
                            try sound(scene, doors.out, outside)
                            if let last, last.place != .gone, scene.place != .gone {
                                try hold(abs(scene.x - last.x) < 3 && abs(scene.up - last.up) < 2.6, "he's never anywhere else all of a sudden: \(first) then \(second) at \(now - began), \(last.x) \(last.up) to \(scene.x) \(scene.up)")
                            }
                            last = scene
                        }
                    }
                    try hear(until: then)
                    try watch(from: began, to: then)
                    let was = doors.scene(at: then)
                    doors.touch(second, at: then, outside: outside)
                    let now = doors.scene(at: then)
                    if was.place != .gone { try hold(abs(now.x - was.x) < 0.01 && abs(now.up - was.up) < 0.01, "he sets off from where he is") } else { try hold(now.x == outside, "he comes in from outside") }
                    try hold(doors.before == (first == second ? nil : first), "the last one goes back")
                    heard = then
                    try hear(until: .infinity)
                    try watch(from: then, to: doors.settled + 0.3)
                    try rests(doors, second)
                }
            }
        }
        return moments
    }

    /// The stage directions go forwards, and everything that's meant to be heard is.
    private static func written() throws {
        for kind in Doors.Kind.allCases {
            let play = Play.all[kind.rawValue]
            func rises(_ times: [Double]) -> Bool { zip(times, times.dropFirst()).allSatisfy { $0 < $1 } }
            try check(rises(play.steps.map(\.by)) && rises(play.swings.map(\.by)) && rises(play.cues.map(\.at)), "one thing and then the next: \(kind)")
            try check(play.steps[0].by == 0 && play.steps[0].x == Doors.mark && play.cues.allSatisfy { $0.at > 0 && $0.at < play.long + 0.1 }, "from his mark, and nothing's heard once it's over: \(kind)")
            var doors = Doors(), heard = 700.0, cues: [Doors.Cue] = []
            // The first one's up there already, so it has to go back before anybody can hear it come.
            doors.touch(kind == .revolving ? .ordinary : .revolving, at: heard - 60, outside: -70)
            doors.touch(kind, at: heard, outside: -70)
            while let next = doors.cue(after: heard) { heard = next.at; cues.append(next.cue) }
            try check(cues.first == .floor && cues.filter { $0 != .floor && $0 != .tick } == play.cues.map(\.cue), "it all gets heard: \(kind) \(cues)")
        }
    }

    private static func sound(_ scene: Doors.Scene, _ kind: Doors.Kind, _ outside: Double) throws {
        try hold(scene.x.isFinite && scene.x >= outside && scene.x < 12, "on the page, or on his way to it: \(kind) \(scene.x)")
        try hold((0...13).contains(scene.up) && (0.6...1.6).contains(scene.wide) && (0.6...1.2).contains(scene.tall), "still a person: \(kind) \(scene)")
        try hold((0...1).contains(scene.risen) && (0...1).contains(scene.sunk) && scene.door >= 0 && scene.door <= 2.25 && abs(scene.shake) <= 1, "still a door: \(kind) \(scene)")
        switch kind {
        case .locked: try hold(scene.door == 0 && scene.place != .doorway && scene.place != .behind, "it's locked")
        case .window: try hold(scene.door == 0 && scene.place != .doorway, "it's a window")
        case .sliding: try hold(scene.x < -9 || scene.risen < 1, "he never gets through it")
        case .revolving: try hold(scene.place != .doorway && scene.place != .gone, "round, and nowhere else")
        case .ordinary, .clock: try hold(scene.place != .behind && scene.place != .round, "through it, or in front of it")
        }
    }

    /// How each of them ends, and that it stays ended.
    private static func rests(_ doors: Doors, _ kind: Doors.Kind) throws {
        let end = doors.scene(at: doors.settled + 0.01), later = doors.scene(at: doors.settled + 40)
        if kind != .clock { try check(end == later, "nothing else happens") }
        try check(doors.cue(after: doors.settled + 0.2) == nil, "and it's quiet")
        switch kind {
        case .revolving: try check(end.place == .front && end.x < -20 && (end.door * 4).truncatingRemainder(dividingBy: 1) == 0, "back where he went in, with a way in facing him")
        case .ordinary: try check(end.place == .gone && end.door == 0, "through, and it's shut behind him")
        case .sliding: try check(end.place == .front && end.door == 1 && end.x < -20, "he's given up, so it's open")
        case .window: try check(end.place == .behind && end.up == 0 && end.wide == 1, "still outside, on his feet")
        case .clock: try check(end.place == .gone, "it did open")
        case .locked: try check(end.place == .front && end.doing == .standing && end.up == 0, "up again, and no further in")
        }
    }

    /// It opens for a bit more than a second in every twelve, whoever's there, and he only goes in when it does.
    private static func clock() throws {
        for tenth in 0..<240 {
            let now = 600 + Double(tenth) / 10, open = Doors.open(at: now), time = now.truncatingRemainder(dividingBy: Doors.round)
            try check((open > 0) == (time > 0.0001 && time < 1.58), "open at the top and shut the rest of the time: \(time) \(open)")
            try check(Doors.hand(at: now) == Int(time) && Doors.opens(after: now) >= now && Doors.opens(after: now) - now < Doors.round, "it keeps time")
        }
        for start in 0..<130 {
            for still in [false, true] {
                let began = 2400 + Double(start) / 10
                var doors = Doors(), looked = false, ticks = 0, heard = began, through = false
                doors.touch(.clock, at: began, outside: -70, still: still)
                try check(doors.settled - began > 3 && doors.settled - began < 18, "he waits, but not all night: \(doors.settled - began)")
                for frame in 0...Int((doors.settled - began) * 60) {
                    let now = began + Double(frame) / 60, scene = doors.scene(at: now)
                    if scene.place == .doorway { try check(Doors.open(at: now) > 0.3, "he goes through it while it's open"); through = true }
                    if scene.doing == .wrist { looked = true }
                    if still { try check(scene.doing != .walking, "he's there or he isn't") }
                }
                while let next = doors.cue(after: heard) { heard = next.at; if next.cue == .tick { ticks += 1; try check(next.at.rounded() == next.at, "on the second") } }
                try check(looked && ticks >= 2 && through, "he looked at his wrist, and it ticked, and he got in")
            }
        }
        for kind in Doors.Kind.allCases where kind != .clock {
            var doors = Doors(), seen: [Doors.Scene] = []
            doors.touch(kind, at: 100, outside: -70, still: true)
            for frame in 0...200 { let scene = doors.scene(at: 100 + Double(frame) / 60); if seen.last != scene { seen.append(scene) } }
            try check(seen.count == 2, "with less motion there's one picture and then there's another: \(kind) \(seen.count)")
            try check(doors.cue(after: 100)?.cue != nil && doors.cue(after: 101) == nil, "and one noise")
        }
        // Nobody's touched anything, or somebody has and then turned the page.
        for kind in Doors.Kind.allCases {
            for later in [0.1, 0.9, 2.2, 60] {
                var doors = Doors()
                try check(doors.out == .revolving && doors.isFirst, "that's the door the page before was about")
                if kind != .revolving || later > 1 { doors.touch(kind, at: 500, outside: -70); doors.finish() }
                let scene = doors.scene(at: 500 + later)
                try check(scene.x == Doors.mark && scene.up == 0 && scene.doing == .standing && scene.place != .gone && scene.risen == 1 && scene.sunk == 0, "he's ready to go: \(kind)")
                try check(doors.out == kind || later < 1, "at the same door")
                try check(doors.cue(after: 0) == nil && doors.settled == 0, "and nobody's making a noise")
                try check(doors.isFirst == (kind == .revolving), "he's stopped looking down at the others: \(kind)")
            }
        }
    }

    // MARK: The blank page

    /// How much lead there is near a place, from 0 to 255.
    private static func lead(_ sketch: Sketch, _ x: Double, _ y: Double, near: Double = 1) -> Int {
        let fine = Double(sketch.fine), dots = sketch.dots, reach = Int((near * fine).rounded(.up))
        func patch(_ dot: Int) -> Int { Int((Double(dot) / Double(dots)).rounded(.down)) }
        let middle = (x: Int((x * fine).rounded(.down)), y: Int((y * fine).rounded(.down)))
        var most = 0
        for row in (middle.y - reach)...(middle.y + reach) {
            for column in (middle.x - reach)...(middle.x + reach) {
                let spot = Sketch.Spot(x: patch(column), y: patch(row))
                if let patch = sketch.patches[spot] { most = max(most, Int(patch.lead[(row - spot.y * dots) * dots + column - spot.x * dots])) }
            }
        }
        return most
    }
    /// All of it, and how many dots of the page it's on.
    private static func weigh(_ sketch: Sketch) -> (lead: Int, dots: Int) {
        sketch.patches.values.reduce((0, 0)) { all, patch in patch.lead.reduce(all) { ($0.0 + Int($1), $0.1 + ($1 > 0 ? 1 : 0)) } }
    }

    private static func pencil() throws {
        /// Two hundred points across the page at so many points a second.
        func line(_ speed: Double, fine: Int = 3) throws -> Sketch {
            var sketch = Sketch(fine: fine), now = 10.0
            sketch.press(CGPoint(x: -100, y: 200), at: now)
            var x = -100.0
            while x < 99.7 {
                now += 1 / 120
                x = min(100, x + speed / 120)
                let before = sketch.version
                sketch.move(CGPoint(x: x, y: 200), at: now)
                try hold(sketch.finger == CGPoint(x: x, y: 200) && lead(sketch, x, 200, near: 1.5) > 5 && sketch.version > before, "it's under your finger straight away, at \(speed)")
            }
            sketch.lift()
            try hold(sketch.finger == nil && abs(sketch.length - 200) < 0.5, "two hundred points of it")
            return sketch
        }
        for fine in 2...3 {
            let weights = try [40.0, 150, 400, 1000, 2600].map { weigh(try line($0, fine: fine)) }
            for (slow, fast) in zip(weights, weights.dropFirst()) { try check(slow.lead > fast.lead && slow.dots > fast.dots, "the faster the thinner and the fainter: \(weights)") }
            try check(Double(weights[0].lead) / Double(weights[0].dots) > 1.25 * Double(weights[4].lead) / Double(weights[4].dots), "slow is darker as well as fatter: \(weights)")
        }
        // A dot, and going over something twice.
        var sketch = Sketch()
        try check(sketch.isBlank && sketch.length == 0, "blank on purpose")
        sketch.press(CGPoint(x: 0.3, y: 64), at: 1)
        sketch.lift()
        try check(!sketch.isBlank && lead(sketch, 0.3, 64) > 180 && sketch.patches.count == 4, "a tap's a dot, even on the corner of four patches")
        let once = try line(500)
        var twice = once
        twice.press(CGPoint(x: -100, y: 200), at: 50)
        for i in 1...60 { twice.move(CGPoint(x: -100 + Double(i) * 200 / 60, y: 200), at: 50 + Double(i) * 0.0067) }
        twice.lift()
        try check(weigh(twice).lead > weigh(once).lead, "twice is darker")
        for (spot, patch) in once.patches { try check(zip(patch.lead, twice.patches[spot]!.lead).allSatisfy { $0 <= $1 }, "a pencil never rubs anything out") }
        // Nothing marks the paper if nobody's got the pencil.
        var idle = Sketch()
        idle.move(CGPoint(x: 5, y: 5), at: 1)
        idle.lift()
        try check(idle == Sketch() && idle.isBlank, "it isn't on the paper")
        // Guessing where it's off to is only for show.
        var going = Sketch()
        going.press(.zero, at: 1)
        going.move(CGPoint(x: 10, y: 10), at: 1.02)
        let copy = going, ahead = going.soon([(CGPoint(x: 20, y: 20), 1.03), (CGPoint(x: 30, y: 30), 1.04)])
        try check(lead(ahead, 30, 30) > 0 && lead(going, 30, 30) == 0 && going == copy && ahead != going, "a guess doesn't mark the page")
        let versions = Set(going.patches.values.map(\.version)), guessed = Set(ahead.patches.values.map(\.version)).subtracting(versions)
        try check(!guessed.isEmpty && guessed.allSatisfy { $0 > 1 << 39 }, "and never looks the same as the real thing")
        func unlike(_ a: Int, _ b: Int) -> Int { (0..<256).reduce(0) { $0 + abs(Int(Sketch.tooth[$1 * 256 + a]) - Int(Sketch.tooth[$1 * 256 + b])) } }
        try check(unlike(0, 255) < 2 * unlike(100, 101) && Set(Sketch.tooth).count > 250, "the paper's rough all over, and you can't see where it starts again")
    }

    /// Put away and got out again, however long it was. If the file's been damaged it's a blank page, and never half a drawing.
    private static func drawer() throws -> Int {
        var kept = 0, luck = Luck(41)
        func same(_ a: Sketch, _ b: Sketch) -> Bool { a.fine == b.fine && a.patches.count == b.patches.count && a.patches.allSatisfy { b.patches[$0.key]?.lead == $0.value.lead } }
        func again(_ sketch: Sketch) throws -> Sketch {
            guard let folded = sketch.folded, let back = Sketch(folded: folded) else { throw Failure("it didn't come back out of the drawer") }
            try check(same(sketch, back) && back.version > 0 && back.length == 0 && back.rub == nil && back.peek == nil, "exactly as it was, and nothing's going on")
            kept += 1
            return back
        }
        try check(try again(Sketch()).isBlank, "even if there's nothing on it")
        for (fine, strokes) in [(1, 1), (2, 1), (3, 1), (4, 1), (1, 60), (2, 9), (3, 9)] {
            var sketch = Sketch(fine: fine), now = 1.0
            for _ in 0..<strokes {
                var at = CGPoint(x: luck.part() * 420 - 210, y: luck.part() * 822)
                sketch.press(at, at: now)
                for _ in 0..<(1 + luck.below(12)) {
                    now += 1 / 60
                    at = CGPoint(x: min(260, max(-260, at.x + luck.part() * 40 - 20)), y: min(860, max(-40, at.y + luck.part() * 40 - 20)))
                    sketch.move(at, at: now)
                }
                sketch.lift()
            }
            let folded = sketch.folded!
            for _ in 0..<10 {
                var spoilt = folded
                spoilt[spoilt.startIndex + luck.below(spoilt.count)] ^= UInt8(1 + luck.below(255))
                try check(Sketch(folded: spoilt).map { same(sketch, $0) } ?? true, "half a drawing")
                try check(Sketch(folded: folded.prefix(luck.below(folded.count))).map { same(sketch, $0) } ?? true, "the end of it's missing")
            }
            // Tomorrow you carry on with it, and that's kept too.
            var more = try again(sketch)
            let was = weigh(more).lead
            more.press(CGPoint(x: 0, y: 100), at: 9000)
            more.move(CGPoint(x: 40, y: 100), at: 9000.1)
            more.lift()
            try check(weigh(more).lead > was && more != sketch, "tomorrow's goes on top")
            _ = try again(more)
        }
        // The whole page scribbled on, edge to edge, on the biggest phone there is. It can't get any bigger than that, however long somebody goes on.
        var full = Sketch(fine: 3), now = 1.0
        full.press(CGPoint(x: -215, y: 8), at: now)
        for row in 0..<15 {
            for side in row % 2 == 0 ? [-215.0, 215] : [215.0, -215] { now += 0.3; full.move(CGPoint(x: side, y: 8 + Double(row) * 62), at: now) }
        }
        full.lift()
        let patches = full.patches.count, length = full.length, size = full.folded?.count ?? .max
        try check(patches >= 8 * 14 && patches <= 10 * 17 && length > 6000 && size < 2_500_000, "\(patches) patches, \(length) points and \(size) bytes")
        _ = try again(full)
        full.press(CGPoint(x: -215, y: 8), at: now + 1)
        full.move(CGPoint(x: 215, y: 8), at: now + 1.3)
        full.lift()
        try check(full.patches.count == patches && full.length > length, "going over it doesn't take any more room")
        for junk in [Data(), Data([13]), Data(repeating: 13, count: 900), Data("a drawing".utf8), try (Data([13, 3, 0, 0]) as NSData).compressed(using: .lzfse) as Data] {
            try check(Sketch(folded: junk) == nil, "that isn't a drawing")
        }
        return kept
    }

    /// Slow to start with, all gone in the end, and all back again if you think better of it.
    private static func rubber() throws {
        var sketch = Sketch()
        sketch.press(CGPoint(x: 0, y: 300), at: 1)
        sketch.move(CGPoint(x: 60, y: 340), at: 1.2)
        sketch.lift()
        let kept = sketch
        sketch.rub(CGPoint(x: 0, y: 300), at: 10)
        guard let rub = sketch.rub else { throw Failure("nobody's rubbing") }
        var last = 0.0
        for frame in 0...180 { let clean = rub.clean(at: 10 + Double(frame) / 60); try check(clean >= last && clean <= 1, "it only gets cleaner"); last = clean }
        try check(rub.clean(at: 9) == 0 && rub.clean(at: 10.6) < 0.1 && rub.clean(at: 10.01 + Sketch.Rub.long) == 1, "there's time to change your mind")
        sketch.stopRubbing(at: 11.5)
        sketch.stopRubbing(at: 11.7)
        guard let stopped = sketch.rub else { throw Failure("it's still coming back") }
        last = stopped.clean(at: 11.5)
        for frame in 0...30 { let clean = stopped.clean(at: 11.5 + Double(frame) / 60); try check(clean <= last && clean >= 0, "and it comes back"); last = clean }
        try check(last == 0 && sketch.patches.allSatisfy { kept.patches[$0.key]?.lead == $0.value.lead }, "all of it")
        sketch.forget()
        try check(sketch == kept, "as if you'd never touched it")
        sketch.rubOut()
        try check(sketch.isBlank && sketch.length == 0 && sketch.rub == nil && sketch.finger == nil && sketch.version > kept.version, "and this time it's gone")
        // He looks over the edge, and he's gone again. If you start drawing he ducks.
        sketch.ask(at: 20)
        try check(sketch.peek?.up(at: 20) == 0 && sketch.peek?.up(at: 21) == 1 && sketch.peek?.up(at: 23.6) == 0, "up and down")
        sketch.duck(at: 21)
        try check((sketch.peek?.up(at: 21) ?? 0) > 0.99 && sketch.peek?.up(at: 21.3) == 0, "down he goes")
        sketch.ask(at: 30)
        sketch.duck(at: 30.05)
        try check((sketch.peek?.up(at: 30.05) ?? 1) < 0.3 && sketch.peek?.up(at: 30.2) == 0, "even if he's only halfway up")
        // Let go of it, put the pencil straight back down, and it's a pencil.
        sketch = kept
        sketch.rub(CGPoint(x: 0, y: 300), at: 40)
        sketch.stopRubbing(at: 41)
        sketch.press(CGPoint(x: -90, y: 600), at: 41.1)
        sketch.move(CGPoint(x: -30, y: 600), at: 41.3)
        try check(sketch.rub == nil && lead(sketch, -30, 600) > 0 && kept.patches.allSatisfy { sketch.patches[$0.key]?.lead == $0.value.lead }, "it draws, and what was there still is")
        // The page goes, and somebody was in the middle of something.
        sketch.leave()
        try check(sketch.finger == nil && lead(sketch, -30, 600) > 0, "the pencil's up")
        sketch = kept
        sketch.rub(CGPoint(x: 0, y: 300), at: 50)
        sketch.leave()
        try check(sketch == kept, "nothing's half rubbed out when you come back to it")
    }

    /// There's only half a second to tell a finger that's holding still from one that's drawing something very small.
    private static func still() throws {
        func held(every beat: Double, _ way: (Double) -> CGPoint) -> Bool {
            var sketch = Sketch(fine: 2), now = 0.0
            sketch.press(way(0), at: 0)
            while now < 0.55, sketch.isHeld { now += beat; sketch.move(way(now), at: now) }
            return sketch.isHeld
        }
        var luck = Luck(31)
        for beat in [1.0 / 60, 1.0 / 120] {
            for _ in 0..<60 {
                // It trembles, and it leans over to one side as it presses.
                let most = luck.part() * (beat > 0.01 ? 0.6 : 0.4), lean = (x: luck.part() * 3 - 1.5, y: luck.part() * 3 - 1.5)
                var x = 0.0, y = 0.0
                let trembling = held(every: beat) { now in
                    (x, y) = (x * 0.9 + (luck.part() * 2 - 1) * most, y * 0.9 + (luck.part() * 2 - 1) * most)
                    return CGPoint(x: 40 + x + lean.x * min(1, now * 6), y: 300 + y + lean.y * min(1, now * 6))
                }
                try hold(trembling, "nobody's finger is quite still: \(most) \(lean)")
            }
            for speed in [10.0, 25, 90, 700] {
                let line = held(every: beat) { now in CGPoint(x: 40 + now * speed, y: 300) }
                try check(!line, "that's a line, at \(speed)")
            }
            for (wide, often) in [(6.0, 5.0), (6, 8), (11, 5), (20, 7)] {
                let eye = held(every: beat) { now in CGPoint(x: 40 + wide / 2 * sin(now * often * 2 * .pi), y: 300 + now) }
                try check(!eye, "he's filling in an eye, \(wide) across")
            }
        }
        try check(!Sketch().isHeld, "there's nobody there")
    }
}
