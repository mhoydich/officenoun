import Foundation

/// The rules of New Here, played on a forehead that isn't there.
enum NewHereChecks {
    static func run(_ library: StationLibrary) throws {
        let intake = try Intake(reading: library.directory.appendingPathComponent("../Phone/Heads.json"))
        try people(intake, library.roster)
        try nights(intake)
        try rota(intake)
        try foreheads()
        try nods()
        try sweeps()
        try puttingItDown()
        try minute(intake)
        try passedOn(intake)
        try interrupted(intake)
        try byHand(intake)
        try bothAtOnce(intake)
        try lyingBack(intake)
        try wholeGo(intake)
        try verdicts()
        try clicks()
        print("New Here • \(intake.heads.count) people, twelve nights of ten, nods, wobbles, handovers and tables")
    }

    // MARK: A made-up head

    /// Goes from one way of holding it to the next, and shakes however it's told to. Everything's in degrees.
    private struct Head {
        var rate = 60.0
        var tip = 0.0, roll = 0.0
        var wobble: (Double) -> (tip: Double, roll: Double) = { _ in (0, 0) }
        /// How far round to one side of their face it is. Nobody gets it dead straight, so every nod goes off at an angle.
        var slant = 0.0
        /// The sensor's own fuzz, and then the half a degree that anybody alive moves by. Tables don't.
        var fuzz = 0.15, alive = 1.0
        private(set) var time = 100.0
        private(set) var feels: [(time: Double, down: SIMD3<Double>)] = []
        private var dice = Dice(state: 9)

        init(tip: Double = 0, roll: Double = 0, rate: Double = 60) { (self.tip, self.roll, self.rate) = (tip, roll, rate) }

        static func down(_ tip: Double, _ roll: Double) -> SIMD3<Double> {
            let t = tip * .pi / 180, r = roll * .pi / 180
            return SIMD3(sin(r) * cos(t), -cos(r) * cos(t), sin(t))
        }

        private mutating func feel(_ tip: Double, _ roll: Double) {
            let shake = wobble(time), sway = alive * (0.5 * sin(time * 2.9) + 0.25 * sin(time * 11)), round = slant * .pi / 180
            let down = Self.down(tip + shake.tip + sway + dice.roll(-fuzz, fuzz), roll + shake.roll + dice.roll(-fuzz, fuzz))
            feels.append((time, SIMD3(down.x * cos(round) + down.z * sin(round), down.y, down.z * cos(round) - down.x * sin(round))))
            time += 1 / rate
        }
        mutating func hold(_ seconds: Double) { for _ in 0..<Int(seconds * rate) { feel(tip, roll) } }
        /// The way anything with muscles moves: slow, quick, slow.
        mutating func go(_ tip: Double, roll: Double? = nil, in seconds: Double) {
            let from = (self.tip, self.roll), to = (tip, roll ?? self.roll), steps = max(1, Int(seconds * rate))
            for i in 1...steps {
                let k = Double(i) / Double(steps), e = k * k * k * (10 - 15 * k + 6 * k * k)
                feel(from.0 + (to.0 - from.0) * e, from.1 + (to.1 - from.1) * e)
            }
            (self.tip, self.roll) = to
        }
        mutating func nod(_ to: Double, down: Double = 0.3, stay: Double = 0.25, up: Double = 0.35, over: Double = 0, then: Double = 1) {
            let rest = tip
            go(to, in: down)
            hold(stay)
            if over != 0 { go(rest + over, in: up); go(rest, in: 0.22) } else { go(rest, in: up) }
            hold(then)
        }
        mutating func skip(to time: Double) { self.time = time }
        mutating func putDown(_ tip: Double, in seconds: Double = 0.9) {
            wobble = { _ in (0, 0) }
            go(tip, in: seconds)
            (fuzz, alive) = (0.02, 0)
        }
    }

    private struct Dice {
        var state: UInt64
        mutating func roll(_ low: Double, _ high: Double) -> Double {
            state = state &* 6_364_136_223_846_793_005 &+ 1_442_695_040_888_963_407
            return low + (high - low) * Double(state >> 33) / Double(1 << 31)
        }
    }

    private static func signs(_ head: Head, from start: Nod? = nil) -> [Nod.Sign] {
        var nod = start ?? Nod(head.feels[0].down)
        return head.feels.compactMap { nod.feel($0.down, at: $0.time) }
    }
    private static func gone(_ sign: Nod.Sign?) -> Bool? { if case .gone(_, let mistaken)? = sign { mistaken } else { nil } }

    // Ways of being hard to read.
    private static func shaky(_ t: Double) -> (tip: Double, roll: Double) { (4 * sin(t * 46) + 3 * sin(t * 7.1), 3 * sin(t * 39 + 1) + 4 * sin(t * 5.3)) }
    private static func laughing(_ t: Double) -> (tip: Double, roll: Double) {
        let fit = max(0, sin(t * 1.7)) // it comes in waves
        return (fit * 12 * sin(t * 31) + 8 * sin(t * 2.3), fit * 8 * sin(t * 27 + 2) + 9 * sin(t * 1.9))
    }
    private static func walking(_ t: Double) -> (tip: Double, roll: Double) { (6 * sin(t * 12.4) + 4 * sin(t * 0.9), 7 * sin(t * 6.2) + 3 * sin(t * 1.3)) }

    // MARK: Who's starting

    private static func people(_ intake: Intake, _ roster: Roster) throws {
        try check(intake.heads.count == 120 && intake.nights == 12, "twelve nights of ten")
        try check(Set(intake.heads.map(\.name)).count == 120, "nobody shares a name")
        for one in intake.heads {
            try check(one.name.allSatisfy { ("a"..."z").contains($0) || $0 == " " } && one.name.split(separator: " ").count <= 2 && one.name.count <= 16, "a plain name: \(one.name)")
            try check(roster.glasses.contains { $0.label == one.glasses + " noggles" }, "\(one.name) has glasses")
            let squares = one.squares
            try check(squares.count == 1024 && squares.count { $0 != 0 } > 30 && Int(squares.max()!) < intake.palette.count, "\(one.name) has a head")
        }
        try check(Set(intake.heads.map { $0.squares }).count == 120, "nobody shares a head")
    }

    private static func nights(_ intake: Intake) throws {
        for day in 1...400 {
            let tens = intake.tens(on: day), ten = tens[0]
            try check(tens.count == 12 && Set(tens.joined().map(\.name)).count == 120, "everybody, once, on night \(day)")
            try check(ten[0].grade == .easy && ten[1].grade == .easy && !ten[0].silly && !ten[1].silly, "two easy ones first")
            try check(ten[4].silly && ten[5].silly && ten.count { $0.silly } == 2, "the silly ones in the middle")
            try check(ten[8].grade == .hard && ten.count { $0.grade == .hard } == 1, "a hard one near the end")
            try check(tens.dropFirst().allSatisfy { $0.map(\.grade)[8] == .hard && $0[4].silly }, "and every other ten goes the same way")
        }
        for time in 0..<30 {
            let twelve = (1...12).flatMap { intake.tens(on: time * 12 + $0)[0].map(\.name) }
            try check(Set(twelve).count == 120, "nobody comes back until everybody's been")
        }
        var seen: [String: Int] = [:]
        for day in 1...400 {
            for one in intake.tens(on: day)[0] {
                if let last = seen.updateValue(day, forKey: one.name) { try check(day - last >= 7, "\(one.name) is back after \(day - last) nights") }
            }
        }
        try check(intake.tens(on: 41)[11] == intake.tens(on: 42)[0] || intake.tens(on: 41)[10] == intake.tens(on: 42)[0], "tomorrow's are the last you'd get to")
        // The same people in every house. If this ever changes, two houses with different versions can't compare.
        try check(intake.tens(on: 127)[0].map(\.name) == ["piano", "tornado", "watermelon", "trash can", "traffic cone", "vending machine", "cheese", "wizard", "black hole", "ghost"], "December 28, 2026")
        try check(OfficeCalendar.day(at: ISO8601DateFormatter().date(from: "2026-12-29T07:59:59Z")!) == 127 && OfficeCalendar.day(at: ISO8601DateFormatter().date(from: "2026-12-29T08:00:00Z")!) == 128, "midnight in Los Angeles")
    }

    private static func rota(_ intake: Intake) throws {
        var rota = Rota(intake, day: 127), seen: [String] = []
        let tens = intake.tens(on: 127)
        try check(Array(rota.line.prefix(10)) == tens[0] && rota.line.count == 120, "the first go is tonight's ten")
        // Six, then thirteen, then a few more, and so on until everybody's been.
        for many in [6, 13, 4, 10, 11, 9, 12, 8, 10, 7, 14, 10, 6] {
            let line = rota.line, before = seen
            try check(line.count == 120 && Set(line.map(\.name)).count == 120, "everybody's in the line somewhere")
            if let ten = tens.first(where: { ten in ten.allSatisfy { !before.contains($0.name) } }) { try check(Array(line.prefix(10)) == ten, "a go starts on a ten nobody's touched") }
            for one in line.prefix(many) {
                try check(!seen.contains(one.name), "nobody's introduced twice")
                rota.meet(one)
                seen.append(one.name)
            }
            rota = Rota(intake, day: 127, saved: rota.saved) // put away and taken out again
            try check(rota.met == seen, "and it remembers")
        }
        try check(seen.count == 120 && rota.line.map(\.name) == seen, "when you've met the lot, the ones from longest ago come first")
        try check(Rota(intake, day: 128, saved: rota.saved).met.isEmpty, "tomorrow's another night")
        for junk in ["", "127", "127:", ":cat", "x:cat", "127:nobody,,", "128:cat"] { try check(Rota(intake, day: 127, saved: junk).met.isEmpty, "nothing worth keeping: \(junk)") }
    }

    // MARK: Is it on a forehead?

    private static func foreheads() throws {
        func ready(_ head: Head) -> Double? {
            var raise = Raise()
            for (time, down) in head.feels where raise.feel(down, at: time) { return time - 100 }
            return nil
        }
        // Reading it, for as long as you like, however you hold it.
        for tip in [-70.0, -45, -30, -12, 0] {
            var head = Head(tip: tip)
            head.wobble = { t in (2.5 * sin(t * 1.1) + sin(t * 5), 2 * sin(t * 0.7)) }
            head.hold(40)
            try check(ready(head) == nil, "just reading, at \(tip)")
        }
        // And then up it goes. Two seconds of reading, one of lifting, one of holding still.
        for (name, wobble) in [("steady", { _ in (0, 0) }), ("shaky", shaky)] as [(String, (Double) -> (tip: Double, roll: Double))] {
            var head = Head(tip: -42, roll: 4)
            head.hold(2); head.go(-20, roll: 40, in: 0.5); head.go(-9, roll: -3, in: 0.5)
            head.wobble = wobble
            head.hold(4)
            let when = ready(head)
            try check(when.map { $0 > 3.2 && $0 < 4.4 } ?? false, "\(name): ready at \(when ?? -1)")
        }
        // With their head on one side.
        var askew = Head(tip: -42, roll: 4)
        askew.hold(2); askew.go(-9, roll: 42, in: 0.8); askew.hold(2)
        try check(ready(askew) != nil, "somebody with their head right over is still ready")
        // Walking to their chair with it, or still laughing about the last one. It waits for them.
        for (name, wobble) in [("walking", walking), ("laughing", { t in (18 * sin(t * 9), 12 * sin(t * 8)) })] as [(String, (Double) -> (tip: Double, roll: Double))] {
            var head = Head(tip: -42, roll: 4)
            head.hold(2); head.go(-20, roll: 40, in: 0.5); head.go(-9, roll: -3, in: 0.5)
            head.wobble = wobble
            head.hold(4)
            try check(ready(head) == nil, "\(name) isn't ready")
            head.wobble = shaky
            head.hold(2)
            try check(ready(head).map { $0 > 7.6 && $0 < 8.7 } ?? false, "\(name), and then ready at \(ready(head) ?? -1)")
        }
        // Passed to somebody else, who reads it as well.
        var head = Head(tip: -40)
        head.hold(3); head.go(-60, roll: 80, in: 0.6); head.go(-30, roll: 150, in: 0.4); head.go(-48, roll: 5, in: 0.7); head.hold(4)
        try check(ready(head) == nil, "handed over isn't started")
        head.go(-15, roll: 30, in: 0.4); head.go(4, roll: 0, in: 0.4); head.hold(2)
        try check(ready(head) != nil, "but it's ready when they are")
        // On a table, and picked up off it.
        head = Head(tip: -90); (head.fuzz, head.alive) = (0.02, 0); head.hold(20)
        try check(ready(head) == nil, "lying on a table")
        (head.fuzz, head.alive) = (0.15, 1); head.go(-10, in: 1); head.hold(2)
        try check(ready(head) != nil, "picked up off a table")
        // However it got there, it doesn't keep them waiting. Four hundred different arms.
        var dice = Dice(state: 41)
        for i in 0..<400 {
            head = Head(tip: dice.roll(-60, -35), roll: dice.roll(-8, 8))
            head.hold(2)
            head.go(dice.roll(-40, 20), roll: (i % 2 == 0 ? 1 : -1) * dice.roll(30, 70), in: dice.roll(0.25, 0.7)); head.go(dice.roll(-20, 10), roll: dice.roll(-15, 15), in: dice.roll(0.25, 0.8))
            let there = head.time - 100, shake = dice.roll(0, 3), quick = dice.roll(18, 45)
            head.wobble = { t in (shake * sin(t * quick), shake * 0.8 * sin(t * quick * 0.8)) }
            head.hold(3)
            let wait = (ready(head) ?? 99) - there
            try check(wait > 0.6 && wait < 1.4, "arm \(i): ready \(wait) after it got there")
        }
        // The wide way up, the way other games like it. It says so, and it doesn't keep changing its mind.
        for _ in 0..<200 {
            head = Head(tip: -40)
            head.hold(2); head.go(dice.roll(-15, 10), roll: dice.roll(75, 105), in: dice.roll(0.3, 1))
            let shake = dice.roll(0, 3), quick = dice.roll(2, 30)
            head.wobble = { t in (shake * sin(t * quick), shake * sin(t * quick * 0.7)) }
            head.hold(4)
            var raise = Raise(), started = false, said: [Bool] = []
            for (time, down) in head.feels {
                started = raise.feel(down, at: time) || started
                if raise.sideways != (said.last ?? false) { said.append(raise.sideways) }
            }
            try check(!started && said == [true], "it says so, once, if it's on its side: \(said)")
        }
    }

    // MARK: Is it an answer?

    private static func nods() throws {
        // Apple says a phone on its back reads 0, 0, -1. On a forehead that's the ceiling, so it's the one for no idea.
        try check(Lean(SIMD3(0, 0, -1)).tip == -90 && Lean(SIMD3(0, 0, 1)).tip == 90 && Lean(SIMD3(0, -1, 0)).tip == 0, "which way is down")
        let wobbles = [("steady", { _ in (0.0, 0.0) }), ("shaky", shaky), ("laughing", laughing), ("walking", walking)] as [(String, (Double) -> (tip: Double, roll: Double))]
        let turns = (0..<20).flatMap { i -> [Nod.Sign] in [i.isMultiple(of: 2) ? .floor : .ceiling, .back] }
        for (name, wobble) in wobbles {
            var head = Head(tip: -8, roll: 3)
            head.wobble = wobble
            head.hold(120)
            try check(signs(head).isEmpty, "\(name) for two minutes is not an answer")
            // And nobody's nod is missed or counted twice because of it, however crooked they've got it.
            for slant in [0.0, 26, -26] {
                head = Head(tip: -8, roll: 3)
                head.wobble = wobble
                head.slant = slant
                head.hold(1)
                for i in 0..<20 { head.nod(i % 2 == 0 ? 58 : -68, then: 1.6) }
                let heard = signs(head)
                try check(heard == turns, "\(name), \(slant) off straight, and twenty nods: \(heard)")
            }
            // Started by a touch, by somebody who can't keep still. It still notices when it's up.
            head = Head(tip: -50, roll: 20)
            head.wobble = wobble
            head.hold(0.6); head.go(-9, roll: 0, in: 0.7); head.hold(3); head.nod(60)
            try check(signs(head, from: Nod()) == [.floor, .back], "\(name), and started by a touch: \(signs(head, from: Nod()))")
        }
        func once(_ sign: Nod.Sign, _ what: String, _ move: (inout Head) -> Void) throws {
            var head = Head(tip: -6)
            head.hold(0.6)
            move(&head)
            head.hold(1.5)
            try check(signs(head) == [sign, .back], "\(what): \(signs(head))")
        }
        try once(.floor, "slowly") { $0.nod(55, down: 3, stay: 0.4, up: 2.4) }
        try once(.ceiling, "slowly, the other way") { $0.nod(-62, down: 3.4, stay: 0.2, up: 2) }
        try once(.floor, "very slowly") { $0.nod(60, down: 4.5, stay: 0.1, up: 2.5) }
        try once(.floor, "a little one, held") { $0.nod(32, down: 0.4, stay: 0.4) }
        try once(.ceiling, "somebody whose neck doesn't go far") { $0.nod(-44, down: 0.7, stay: 0.4, up: 0.7) }
        try once(.floor, "a flick that swings back too far") { $0.nod(62, down: 0.12, stay: 0, up: 0.2, over: -38) }
        try once(.ceiling, "a flick the other way") { $0.nod(-66, down: 0.12, stay: 0, up: 0.2, over: 40) }
        try once(.floor, "a flick and a wobble") { $0.nod(60, down: 0.1, stay: 0, up: 0.16, over: -30); $0.go(12, in: 0.12); $0.go(-6, in: 0.15) }
        for quick in [0.12, 0.16, 0.2, 0.25] {
            try once(.floor, "a flick in \(quick) that doesn't go far") { $0.nod(41, down: quick, stay: 0, up: 0.2) }
            try once(.ceiling, "and the other way in \(quick)") { $0.nod(-53, down: quick, stay: 0, up: 0.2) }
        }
        try once(.floor, "stopping on the way back") { $0.go(64, in: 0.3); $0.go(22, in: 0.4); $0.hold(0.6); $0.go(-6, in: 0.4) }
        try once(.floor, "coming back to somewhere else") { $0.go(64, in: 0.3); $0.go(24, in: 0.4); $0.hold(4); $0.go(18, in: 0.5) }
        try once(.floor, "holding it while everybody cheers") { $0.nod(70, stay: 2.4) }
        // They've got it, and they can't stop nodding. That's one.
        var head = Head()
        for times in 2...6 {
            for (stroke, stop) in [(0.18, 0.0), (0.25, 0), (0.35, 0), (0.45, 0), (0.6, 0), (0.25, 0.2), (0.4, 0.2), (0.3, 0.4)] {
                for (way, sign) in [(62.0, Nod.Sign.floor), (-62, .ceiling)] {
                    head = Head(tip: -8); head.hold(0.6)
                    for _ in 1...times { head.go(way, in: stroke); head.go(-8, in: stroke); head.hold(stop) }
                    head.hold(2)
                    try check(signs(head) == [sign, .back], "yes, \(times) times, \(stroke) down and up and \(stop) between: \(signs(head))")
                }
            }
        }
        // Three real ones, as quick as anybody could act them out, are three.
        head = Head()
        head.hold(0.5); for way in [60.0, 60, -60] { head.nod(way, down: 0.2, stay: 0.1, up: 0.25, then: 1.1) }
        try check(signs(head) == [.floor, .back, .floor, .back, .ceiling, .back], "three quick ones: \(signs(head))")
        // Not answers: looking at somebody on the floor, slouching, a head on one side.
        for (name, tip, roll) in [("looking down a bit", 24.0, 0.0), ("looking up a bit", -28.0, 0.0), ("head on one side", 5.0, 32.0)] {
            head = Head(); head.hold(0.5); head.go(tip, roll: roll, in: 0.6); head.hold(5); head.go(0, roll: 0, in: 0.6); head.hold(5)
            try check(signs(head).isEmpty, "\(name) isn't an answer: \(signs(head))")
        }
        // A nod with your head on one side still is.
        for roll in [28.0, 45, -45] {
            head = Head(roll: roll); head.hold(0.5); head.nod(60)
            try check(signs(head, from: Nod()) == [.floor, .back], "nodding with your head \(roll) to one side")
        }
        // Started by a touch, so it isn't up yet. Getting it there isn't an answer.
        head = Head(tip: -50); head.hold(0.6); head.go(-20, roll: 35, in: 0.5); head.go(4, roll: 0, in: 0.4); head.hold(1); head.nod(60)
        try check(signs(head, from: Nod()) == [.floor, .back], "lifted after it started: \(signs(head, from: Nod()))")
        head = Head(tip: -88); (head.fuzz, head.alive) = (0.02, 0); head.hold(60)
        try check(signs(head, from: Nod()).isEmpty, "played on a table by hand")
    }

    /// Thousands of different necks.
    private static func sweeps() throws {
        var dice = Dice(state: 127)
        for i in 0..<700 {
            let rest = dice.roll(-24, 20), rate = [30.0, 50, 60, 100][i % 4], shake = dice.roll(0, 5), quick = dice.roll(8, 48), late = dice.roll(0, 6)
            var head = Head(tip: rest, roll: dice.roll(-22, 22), rate: rate), wanted: [Nod.Sign] = []
            head.fuzz = dice.roll(0.02, 0.6)
            head.slant = dice.roll(-25, 25)
            head.wobble = { t in (shake * sin(t * quick + late), shake * 0.8 * sin(t * quick * 0.83)) }
            head.hold(0.8)
            for _ in 0..<4 {
                let floor = dice.roll(0, 1) > 0.5, far = dice.roll(50, 74) * (floor ? 1 : -1)
                head.nod(max(-88, min(88, rest + far)), down: dice.roll(0.14, 0.9), stay: dice.roll(0, 0.9), up: dice.roll(0.2, 0.8), over: dice.roll(0, 26) * (floor ? -1 : 1), then: dice.roll(1.2, 2))
                wanted += [floor ? .floor : .ceiling, .back]
            }
            try check(signs(head) == wanted, "neck \(i): wanted \(wanted), heard \(signs(head))")
        }
        // Anything at all. Whatever it makes of it, there's never a second answer without coming back in between.
        for i in 0..<300 {
            var head = Head(tip: dice.roll(-30, 30), rate: [30.0, 60, 100][i % 3])
            head.hold(0.3)
            for _ in 0..<12 { head.go(dice.roll(-90, 90), roll: dice.roll(-180, 180), in: dice.roll(0.05, 0.9)); head.hold(dice.roll(0, 0.5)) }
            var open = false
            var nod = Nod(head.feels[0].down), last = 0.0
            for (time, down) in head.feels {
                switch nod.feel(down, at: time) {
                case nil: break
                case .floor, .ceiling: try check(!open && time - last > 1, "counted twice, \(i)"); (open, last) = (true, time)
                case .back: try check(open, "back from nowhere, \(i)"); open = false
                case .gone: open = false
                }
            }
        }
    }

    // MARK: The table, and other people

    private static func puttingItDown() throws {
        for (name, to, seconds) in [("face up", -90.0, 0.7), ("face up, gently", -90, 1.6), ("face down", 90, 0.8), ("leaning on a cushion", -72, 0.9), ("on its face on a sofa", 78, 1)] {
            var head = Head(tip: -7)
            head.hold(1)
            head.putDown(to, in: seconds)
            head.hold(30)
            let heard = signs(head)
            try check(heard.count == 2 && gone(heard.last) == true, "put down \(name): \(heard)")
        }
        // They got it, they came back up, and they put it down before it was listening again. That one counts, and nobody's kept waiting.
        for stay in [0.05, 0.3, 0.6] {
            var head = Head(tip: -7), nod = Nod(), last: (time: Double, sign: Nod.Sign)?, count = 0
            head.hold(1); head.nod(60, then: stay); head.putDown(-89, in: 0.6)
            let there = head.time
            head.hold(10)
            for (time, down) in head.feels { if let sign = nod.feel(down, at: time) { (last, count) = ((time, sign), count + 1) } }
            try check(count == 3 && gone(last?.sign) == false && last!.time - there < 1.4, "got it, and then down: \(count), \(last!.time - there) later")
        }
        // Down on your lap to have a look at it. It isn't still, and it isn't an answer either.
        var head = Head(); head.hold(1); head.wobble = shaky; head.go(-55, roll: 8, in: 0.6); head.hold(6)
        try check(signs(head).first == .ceiling && gone(signs(head).last) == true && signs(head).count == 2, "having a look at it: \(signs(head))")
        // They got it, and they're so pleased they've forgotten the phone. That one counts.
        head = Head(); head.hold(1); head.wobble = laughing; head.go(70, in: 0.3); head.hold(6)
        try check(signs(head).first == .floor && gone(signs(head).last) == false && signs(head).count == 2, "very pleased: \(signs(head))")
        // Handed to somebody else in the middle: at most one, never two, and then it waits.
        for (first, second, third) in [(-40.0, 70.0, -35.0), (30, 95, -50), (-20, 60, -70), (55, 40, 10), (-80, 120, -30)] {
            head = Head(tip: -5); head.hold(1); head.wobble = shaky
            head.go(first, roll: second, in: 0.4); head.go(third, roll: 160, in: 0.5); head.go(-45, roll: 100, in: 0.5); head.go(-50, roll: 10, in: 0.4); head.hold(4)
            let heard = signs(head)
            try check(heard.count { $0 == .floor || $0 == .ceiling } <= 1 && gone(heard.last) != nil, "handed over: \(heard)")
        }
        // Turned on its side while it's still on their head.
        head = Head(); head.hold(1); head.go(0, roll: 90, in: 0.4); head.hold(3)
        try check(signs(head).count == 1 && gone(signs(head).last) == false, "turned on its side: \(signs(head))")
    }

    // MARK: Sixty seconds

    /// Plays a head into a go, and writes down what happened and when.
    private static func play(_ head: Head, _ minute: inout Minute) -> [(time: Double, news: Minute.News)] {
        head.feels.flatMap { time, down in minute.pass(to: time, down: down).map { (time - 100, $0) } }
    }
    private static func onto(_ head: inout Head) { head.hold(1.4); head.go(-20, roll: 40, in: 0.4); head.go(-4, roll: 0, in: 0.4) }

    private static func minute(_ intake: Intake) throws {
        let line = Rota(intake, day: 127).line
        var minute = Minute(line), head = Head(tip: -45)
        onto(&head)
        head.hold(3.2)
        var news = play(head, &minute)
        try check(news.map(\.news) == [.tap(1), .tap(2), .tap(3), .begin], "counted in: \(news)")
        try check(news[0].time > 2.6 && news[0].time < 3.6, "after about a second of keeping still, at \(news[0].time)")
        try check(zip(news, news.dropFirst()).allSatisfy { abs($1.time - $0.time - 0.62) < 0.03 }, "three soft taps, evenly")
        try check(minute.phase == .playing && minute.now == line[0] && minute.met.isEmpty, "and there's the first of them")

        // Taken off again before the third tap.
        minute = Minute(line)
        head = Head(tip: -45); onto(&head); head.hold(1.4); head.go(-70, in: 0.4); head.hold(3)
        news = play(head, &minute)
        try check(news.first?.news == .tap(1) && news.last?.news == .neverMind && !news.map(\.news).contains(.begin) && minute.phase == .waiting, "never mind: \(news)")
        try check(minute.left == Minute.length, "and the clock never started")

        // Nobody does anything at all for a minute.
        minute = Minute(line)
        head = Head(tip: -45); onto(&head); head.hold(3.2); head.wobble = laughing; head.hold(66)
        news = play(head, &minute)
        let begun = news.first { $0.news == .begin }!.time, over = news.last!
        try check(over.news == .over && abs(over.time - begun - 60) < 0.05, "sixty seconds, from \(begun) to \(over.time)")
        let last = news.filter { if case .last = $0.news { true } else { false } }
        try check(last.map(\.news) == (1...10).reversed().map { .last($0) }, "the last ten")
        try check(zip(last, last.dropFirst()).allSatisfy { abs($1.time - $0.time - 1) < 0.03 } && abs(over.time - last.last!.time - 1) < 0.03, "one a second")
        try check(minute.met == [Minute.Met(who: line[0], got: false)], "and they've met one person, who's none the wiser")
    }

    /// Somebody presses "your turn". It might be in a hand, on the next forehead already, or still on the last one.
    private static func passedOn(_ intake: Intake) throws {
        let line = Rota(intake, day: 127).line
        func press(_ what: String, _ move: (inout Head) -> Void) throws -> [(time: Double, news: Minute.News)] {
            var minute = Minute(line), head = Head(tip: -45)
            onto(&head); head.hold(3.2); head.hold(61)
            _ = play(head, &minute)
            try check(minute.phase == .over, "that's their minute")
            head = later(Head(tip: -4), head.time)
            head.hold(1)
            move(&head)
            _ = play(head, &minute)
            minute = Minute(line, after: minute)
            try check(minute.phase == .waiting && minute.left == Minute.length && minute.met.isEmpty, "\(what): a new minute")
            var next = later(Head(tip: head.tip, roll: head.roll), head.time)
            next.hold(4)
            return play(next, &minute).map { ($0.time + 100 - head.time, $0.news) }
        }
        let on = try press("on the next one") { $0.go(-50, roll: 30, in: 0.6); $0.hold(2); $0.go(-6, roll: 0, in: 0.6); $0.hold(3) }
        try check(on.map(\.news) == [.tap(1), .tap(2), .tap(3), .begin] && on[0].time < 0.1, "on the next forehead already, so it counts them in: \(on)")
        let read = try press("being read") { $0.go(-50, roll: 10, in: 0.6); $0.hold(4) }
        try check(read.isEmpty, "somebody's still reading it: \(read)")
        let same = try press("never came off") { $0.hold(7) }
        try check(same.isEmpty, "it never came off the last one: \(same)")
    }

    private static func interrupted(_ intake: Intake) throws {
        let line = Rota(intake, day: 127).line
        for (name, tip) in [("up", -90.0), ("down", 90.0)] {
            var minute = Minute(line), head = Head(tip: -45)
            onto(&head); head.hold(3.8)
            head.nod(60); head.nod(-60); head.nod(60)
            _ = play(head, &minute)
            try check(minute.met.map(\.got) == [true, false, true], "two and a miss")
            let before = minute.left, met = minute.met
            // Down on the table for half a minute.
            head = later(Head(tip: -4), 200)
            head.hold(0.5); head.putDown(tip); head.hold(30)
            var news = play(head, &minute)
            try check(news.last?.news == .paused && minute.phase == .paused, "put down face \(name): paused")
            try check(minute.met == met && minute.now == line[3], "and it didn't count")
            try check(before - minute.left > 0.3 && before - minute.left < 1.1, "and the clock went back to when it left: \(before - minute.left)")
            // Picked up again. Same person, and what was left of the minute.
            let left = minute.left
            head = later(Head(tip: tip), 300)
            head.go(-20, roll: 40, in: 0.6); head.go(-4, roll: 0, in: 0.4); head.hold(3.8); head.nod(62)
            news = play(head, &minute)
            try check(news.prefix(4).map(\.news) == [.tap(1), .tap(2), .tap(3), .begin] && minute.met.count == 4 && minute.met[3] == Minute.Met(who: line[3], got: true), "carried on: \(news)")
            try check(left - minute.left < 3.2, "nobody lost any time")
        }
        // A phone call.
        var minute = Minute(line)
        _ = minute.touch(top: false, at: 0)
        for i in 1...300 { _ = minute.pass(to: Double(i) / 60) }
        let left = minute.left
        try check(minute.pause() == [.paused] && minute.pass(to: 400) == [] && minute.pause() == [] && minute.left == left, "the clock waits for a phone call")
        try check(minute.touch(top: true, at: 401) == [.tap(1)] && minute.met.isEmpty, "and a touch carries on, and isn't an answer")
        try check(minute.pause() == [.neverMind] && minute.phase == .paused && minute.left == left, "another one, while it's counting them back in")
        // One before anything's started. There's no clock to stop.
        minute = Minute(line)
        _ = minute.touch(top: false, at: 500)
        try check(minute.pause() == [.neverMind] && minute.phase == .waiting && minute.left == Minute.length, "back to the beginning")
    }

    /// The same clock, a bit later.
    private static func later(_ head: Head, _ time: Double) -> Head {
        var head = head
        head.skip(to: time)
        return head
    }

    private static func byHand(_ intake: Intake) throws {
        let line = Rota(intake, day: 127).line
        var minute = Minute(line), now = 10.0, all: [Minute.News] = []
        func wait(_ seconds: Double) { let until = now + seconds; while now < until { now += 1 / 60; all += minute.pass(to: now) } }
        all += minute.touch(top: true, at: now)
        wait(3)
        try check(all == [.tap(1), .tap(2), .tap(3), .begin], "a touch starts it, wherever it was: \(all)")
        all = []
        try check(minute.touch(top: false, at: now) == [.got], "the bottom half is got it")
        // Everybody at once, and both halves.
        for _ in 0..<15 { all += minute.touch(top: false, at: now); all += minute.touch(top: true, at: now); wait(0.02) }
        try check(minute.met.count == 1 && all == [.next], "one touch, one answer: \(all)")
        wait(0.4)
        try check(all == [.next, .here] && minute.now == line[1], "the next one walks in")
        try check(minute.touch(top: false, at: now) == [], "and that's a late touch for the last one")
        wait(0.35)
        try check(minute.touch(top: true, at: now) == [.missed] && minute.met.map(\.got) == [true, false], "the top half is no idea")
        // As fast as anybody can go, for the whole minute.
        while minute.phase == .playing { wait(0.05); _ = minute.touch(top: false, at: now) }
        try check(minute.got > 50 && minute.got < 65 && Set(minute.met.map(\.who.name)).count == minute.met.count, "\(minute.got) different people is the most there could be")
        try check(minute.touch(top: false, at: now) == [] && minute.left == 0, "when it's over it's over")
        // Everybody in the building, in case somebody finds a way.
        minute = Minute(Array(line.prefix(3)))
        _ = minute.touch(top: false, at: now)
        wait(3)
        for _ in 0..<9 { _ = minute.touch(top: false, at: now); wait(0.8) }
        try check(minute.now == line[2], "it runs out of people without falling over")
    }

    /// They nod, and a friend touches it for them. Whoever's first, and however slow the other one is, that's one answer.
    private static func bothAtOnce(_ intake: Intake) throws {
        let line = Rota(intake, day: 127).line
        func answers(down: Double, stay: Double, late: Double) -> Int {
            var minute = Minute(line), head = Head(tip: -8), touched = false
            _ = minute.touch(top: false, at: head.time)
            head.hold(6)
            let touch = head.time + late
            head.nod(60, down: down, stay: stay, then: 3)
            for (time, lean) in head.feels {
                if time >= touch, !touched { touched = true; _ = minute.touch(top: false, at: time) }
                _ = minute.pass(to: time, down: lean)
            }
            return minute.met.count
        }
        for down in [0.15, 0.3, 0.6, 1] {
            for late in stride(from: -0.8, through: 0.9, by: 0.1) { try check(answers(down: down, stay: 0.25, late: late) == 1, "a nod in \(down), and a touch \(late) after it set off") }
        }
        for late in stride(from: 0.5, through: 2.1, by: 0.1) { try check(answers(down: 0.3, stay: 1.4, late: late) == 1, "a long nod, and a touch \(late) after it set off") }
        // Another touch as the light goes on isn't an answer either.
        var minute = Minute(line), now = 0.0
        _ = minute.touch(top: false, at: now)
        while minute.phase == .counting { now += 1 / 60; _ = minute.pass(to: now) }
        try check(minute.touch(top: false, at: now + 0.2) == [] && minute.touch(top: false, at: now + 0.4) == [.got], "nobody's got it before they've looked")
        // Everybody gets comfortable. They come back lower than they went, and the next one still counts.
        minute = Minute(line)
        var head = Head(tip: -14)
        _ = minute.touch(top: false, at: head.time)
        head.hold(5)
        for rest in [4.0, -14, 4, -14] { head.go(60, in: 0.35); head.hold(0.1); head.go(rest, in: 0.4); head.hold(1.4) }
        _ = play(head, &minute)
        try check(minute.got == 4, "a different way up every time: \(minute.met.count)")
    }

    /// Right back in a chair, or on the floor looking up at everybody. It can't start by itself from there, so somebody touches it.
    private static func lyingBack(_ intake: Intake) throws {
        let line = Rota(intake, day: 127).line
        for back in [-38.0, -44, -50] {
            var minute = Minute(line), head = Head(tip: -15)
            _ = minute.touch(top: false, at: head.time)
            head.hold(0.6); head.go(10, roll: 40, in: 0.5); head.go(back, roll: 0, in: 0.5); head.hold(4.5)
            // The ceiling's three quarters of the way to straight up.
            for way in [62.0, 62, -0.75 * (90 + back), 62] { head.nod(back + way, stay: 0.4, then: 2) }
            head.wobble = laughing; head.hold(20)
            _ = play(head, &minute)
            try check(minute.met.map(\.got) == [true, true, false, true] && minute.phase == .playing, "lying back at \(back): \(minute.met.map(\.got)), \(minute.phase)")
        }
        // They started off sitting up. It's that sort of sofa.
        var sunk = Head(tip: -20)
        sunk.hold(1); sunk.go(-52, in: 9); sunk.wobble = laughing; sunk.hold(10)
        for _ in 0..<3 { sunk.nod(-2, stay: 0.1, then: 1.8) }
        try check(signs(sunk) == [.floor, .back, .floor, .back, .floor, .back], "sunk into the sofa: \(signs(sunk))")
        // Or they touched it and they're only reading it. Lifting it isn't an answer, and it never stops the clock on them.
        for long in [0.0, 2, 4, 9] {
            var minute = Minute(line), head = Head(tip: -45)
            _ = minute.touch(top: false, at: head.time)
            head.hold(2.7 + long); head.go(-20, roll: 30, in: 0.5); head.go(-8, roll: 0, in: 0.4); head.hold(8)
            _ = play(head, &minute)
            try check(minute.phase == .playing && minute.met.count <= (long < 5 ? 0 : 1), "read it for \(long) and then put it up: \(minute.met.count), \(minute.phase)")
            let met = minute.met.count
            head = later(Head(tip: -8), head.time)
            head.nod(60)
            _ = play(head, &minute)
            try check(minute.met.count == met + 1, "and then it's listening")
        }
    }

    private static func wholeGo(_ intake: Intake) throws {
        let line = Rota(intake, day: 127).line
        for (name, wobble) in [("steady", { _ in (0, 0) }), ("shaky", shaky), ("walking", walking), ("laughing", laughing)] as [(String, (Double) -> (tip: Double, roll: Double))] {
            var minute = Minute(line), head = Head(tip: -45), wanted: [Bool] = []
            onto(&head); head.hold(3.4)
            head.wobble = wobble
            for i in 0..<9 {
                head.hold([4.2, 3.1, 5.6, 2.2, 6.1, 4.8, 3.3, 5.2, 4.4][i])
                wanted.append(![2, 5].contains(i))
                head.nod(wanted[i] ? 60 : -64, over: wanted[i] ? -12 : 10, then: 0.2)
            }
            head.hold(20)
            let news = play(head, &minute)
            try check(minute.phase == .over && minute.met.map(\.got) == wanted + [false], "\(name), a whole go: \(minute.met.map(\.got))")
            try check(minute.met.map(\.who) == Array(line.prefix(10)), "in the right order")
            try check(news.count { $0.news == .here } == 9 && news.count { $0.news == .next } == 9, "nine more walked in")
        }
        // Somebody who nods three times for everybody they get.
        var minute = Minute(line), head = Head(tip: -45)
        onto(&head); head.hold(3.2)
        for _ in 0..<8 { head.hold(3); for _ in 0..<3 { head.go(58, in: 0.28); head.go(-4, in: 0.3) } }
        head.hold(3)
        _ = play(head, &minute)
        try check(minute.phase == .playing && minute.met.count == 8 && minute.got == 8, "eight people, not twenty-four: \(minute.met.count)")
        // A nod that's on its way when the time runs out.
        minute = Minute(line)
        head = Head(tip: -45)
        onto(&head); head.hold(3.2)
        let begun = play(head, &minute).last!.time + 100
        let since = head.time
        head = later(Head(tip: -4), since)
        head.hold(begun + 59.8 - since)
        head.nod(60)
        _ = play(head, &minute)
        try check(minute.phase == .over && minute.met == [Minute.Met(who: line[0], got: true)], "just in time: \(minute.met.map(\.got)), \(minute.phase)")
        // Got it with no time left for anybody else. Nobody sets off, and nobody's name comes up as it's ending.
        for (before, others) in [(0.3, 0), (0.6, 0), (0.8, 1)] {
            minute = Minute(line)
            _ = minute.touch(top: false, at: 0)
            var now = 0.0, news: [Minute.News] = []
            while minute.phase != .playing || minute.left > before { now += 1 / 60; news += minute.pass(to: now) }
            news += minute.touch(top: false, at: now)
            while minute.phase == .playing { now += 1 / 60; news += minute.pass(to: now) }
            try check(minute.got == 1 && news.count { $0 == .next } == others && news.count { $0 == .here } == others, "got one with \(before) to go: \(news.suffix(5))")
        }
    }

    private static func verdicts() throws {
        for got in 0...90 {
            for go in 0..<4 {
                let line = Verdict.line(got: got, go: go)
                try check(line == line.lowercased() && !line.contains("!") && !line.contains("—") && !line.contains("'") && line.count < 64, "how he talks: \(line)")
            }
        }
        for got in 0...12 { try check(Verdict.line(got: got, go: 0) != Verdict.line(got: got, go: 1), "he doesn't say the same thing twice running: \(got)") }
        try check(Verdict.line(got: 14, go: 0).hasPrefix("fourteen. "), "he can count")
        for go in 0..<6 {
            for name in ["tornado", "thumbs up", "bigfoot"] {
                let line = Verdict.ask(name, go: go)
                try check(line.contains(name) && line == line.lowercased() && !line.contains("'") && line.count < 48, "what he asks: \(line)")
            }
        }
        try check(Verdict.ask("bigfoot", go: 0) == "who was bigfoot?" && Verdict.ask("cow", go: 0) == "who was the cow?", "there's only one bigfoot")
        try check(Set((0..<3).map { Verdict.ask("cow", go: $0) }).count == 3, "he asks three ways")
    }

    /// What it feels like on the way over.
    private static func clicks() throws {
        var dial = Clicks()
        func turn(_ degrees: [Double]) -> [Double] { degrees.compactMap { dial.turn(to: $0) } }
        let over = turn(stride(from: 0.0, through: 45, by: 0.5).map { $0 })
        try check(over.count == 5 && over == over.sorted() && Set(over).count == 5 && over.last == 1, "five on the way over, each harder than the last: \(over)")
        try check(turn(stride(from: 45.0, through: 0, by: -0.5).map { $0 }).isEmpty, "none on the way back")
        try check(turn(stride(from: 0.0, through: -45, by: -0.5).map { $0 }) == over, "and the same for the ceiling")
        _ = turn([0])
        try check(turn((0..<600).map { 16 + 2 * sin(Double($0) / 3) }) == [0.2], "a trembling hand on the edge of one doesn't rattle")
        // Nobody feels it just for laughing, or shaking, or walking about.
        for (name, wobble) in [("shaky", shaky), ("walking", walking), ("laughing", laughing)] as [(String, (Double) -> (tip: Double, roll: Double))] {
            var head = Head(tip: -8, roll: 3)
            head.wobble = wobble
            head.hold(60)
            var nod = Nod(head.feels[0].down), felt = 0
            for (time, down) in head.feels { _ = nod.feel(down, at: time); if dial.turn(to: nod.tipped) != nil { felt += 1 } }
            try check(felt < 10, "\(name) for a minute: \(felt) clicks")
        }
        _ = turn([0])
        try check(turn([4, 42]) == [1], "a quick nod is one good one")
    }
}
