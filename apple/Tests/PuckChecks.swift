import Foundation

/// Air hockey's rules, with made-up fingers and made-up people.
enum PuckChecks {
    private typealias Somebody = Rink.Somebody

    static func run() async throws {
        try await nights()
        try await walls()
        try await fingers()
        try await stuck()
        try await turned()
        try await screens()
        try manners()
        try await matches()
        print("Air field • four hundred nights, walls, fast fingers, both ends the same, waiting, and the owl losing politely")
    }

    private static let sizes = [Rink.Size.long, Rink.Size.short]
    private static func rink(_ day: Int = 127, _ end: Double = Rink.Size.long) -> Rink { Rink(night: Rink.Night(day: day, end: end), end: end) }

    /// Lots of the same thing at once, because there's a lot of it.
    private static func each(_ count: Int, _ body: @escaping @Sendable (Int) throws -> Void) async throws {
        try await withThrowingTaskGroup(of: Void.self) { group in
            for i in 0..<count { group.addTask { try body(i) } }
            try await group.waitForAll()
        }
    }

    /// How far into something the puck is, worked out from scratch. Nought is touching.
    private static func into(_ rink: Rink) -> Double {
        let x = abs(rink.puck.at.x), y = abs(rink.puck.at.y), size = Rink.Size.self, round = size.bend - size.puck
        var most = x - size.half + size.puck
        if x > size.half - size.bend, y > rink.end - size.bend { most = max(most, hypot(x - size.half + size.bend, y - rink.end + size.bend) - round) }
        most = max(most, x >= size.goal ? y - rink.end + size.puck : size.puck - hypot(x - size.goal, y - rink.end))
        for ring in rink.night.rings { most = max(most, ring.size + size.puck - (rink.puck.at - ring.at).length) }
        guard rink.phase == .playing else { return most }
        for side in Rink.Side.allCases { if let hand = rink.hands[side] { most = max(most, hand.room - (rink.puck.at - hand.at).length) } }
        return most
    }

    // MARK: Four hundred nights

    private static func nights() async throws {
        let first = OfficeCalendar.day(at: ISO8601DateFormatter().date(from: "2026-12-28T20:00:00Z")!)
        try await each(400) { i in
            for end in sizes {
                let day = first + i, night = Rink.Night(day: day, end: end), before = Rink.Night(day: day - 1, end: end), rings = night.rings
                try check(night == Rink.Night(day: day, end: end), "the same all night, on night \(day)")
                // Turn it round and it's the same field.
                try check(rings.allSatisfy { ring in rings.contains { $0.at.x == -ring.at.x && $0.at.y == -ring.at.y && $0.size == ring.size } }, "both ends the same on night \(day)")
                try check((2...7).contains(rings.count) && rings.allSatisfy { (12...38).contains($0.size) }, "a few rings on night \(day)")
                try check(rings.count != before.rings.count || zip(rings, before.rings).contains { ($0.at - $1.at).length > 8 }, "night \(day) isn't the one before")
                for (i, ring) in rings.enumerated() {
                    try check(abs(ring.at.x) + ring.size + 30 < 200 && abs(ring.at.y) + ring.size < end - 100, "round the sides of ring \(i) on night \(day)")
                    try check(rings.dropFirst(i + 1).allSatisfy { ($0.at - ring.at).length > $0.size + ring.size + 30 }, "between the rings on night \(day)")
                }
                // They're all out of the same five notes, and no two are the same.
                try check(rings.allSatisfy { [0, 2, 4, 7, 9].contains(Int($0.key - night.home) % 12) && (60...96).contains($0.key) }, "in tune on night \(day)")
                try check(Set(rings.map(\.key)).count == rings.count, "a note each on night \(day)")
                try check(everywhere(night, end), "the puck can get everywhere on night \(day)")
            }
        }
    }

    /// Walk the puck about in steps of ten, and see that every place it fits joins up with every other.
    private static func everywhere(_ night: Rink.Night, _ end: Double) -> Bool {
        let wide = 18, deep = Int(end / 10) - 1, row = 2 * wide + 1, size = Rink.Size.self
        var open = [Bool](repeating: false, count: row * (2 * deep + 1)), rings = night.rings.map { ($0.at, $0.size + size.puck) }
        rings.reserveCapacity(8)
        for j in -deep...deep {
            for i in -wide...wide {
                let spot = Rink.Spot(Double(i) * 10, Double(j) * 10), x = abs(spot.x) - size.half + size.bend, y = abs(spot.y) - end + size.bend
                let corner = x > 0 && y > 0 && hypot(x, y) > size.bend - size.puck
                open[(j + deep) * row + i + wide] = !corner && abs(spot.y) <= end - size.puck && !rings.contains { (spot - $0.0).length < $0.1 }
            }
        }
        guard let start = open.firstIndex(of: true) else { return false }
        var next = [start]
        open[start] = false
        while let at = next.popLast() {
            let i = at % row
            for (to, fits) in [(at - 1, i > 0), (at + 1, i < row - 1), (at - row, at >= row), (at + row, at + row < open.count)] where fits && open[to] {
                open[to] = false
                next.append(to)
            }
        }
        return !open.contains(true)
    }

    // MARK: Things that don't move

    /// Two people waving their fingers about like mad. The puck's never inside anything, and it only leaves by a goal.
    private static func walls() async throws {
        try await each(80) { seed in
            var goals = 0, looks = 0
            let end = sizes[seed % 2]
            var dice = Rink.Dice(seed: UInt64(seed + 1)), rink = rink(127 + seed, end)
            func anywhere() -> Rink.Spot { Rink.Spot((dice.roll() * 2 - 1) * 240, (dice.roll() * 2 - 1) * (end + 60)) }
            for side in Rink.Side.allCases { rink.land(side, at: anywhere()) }
            for _ in 0..<700 {
                for side in Rink.Side.allCases {
                    switch dice.roll() {
                    case ..<0.02: rink.lift(side)
                    case ..<0.06: rink.land(side, at: anywhere())
                    case ..<0.16: rink.move(side, to: anywhere())
                    case ..<0.5: rink.move(side, to: rink.puck.at + Rink.Spot(dice.roll() * 60 - 30, dice.roll() * 60 - 30))
                    default: break
                    }
                }
                rink.run([3, 4, 5, 8, 16][Int(dice.roll() * 5)])
                for case .goal(_, let at) in rink.hearNews() {
                    try check(abs(at.x) < Rink.Size.goal && abs(abs(at.y) - end) < 2.1, "seed \(seed): it left by a goal")
                    goals += 1
                }
                guard rink.phase == .playing else { rink.run(40); if case .over = rink.phase { rink.run(Rink.bow); rink.land(.near, at: anywhere()) }; continue }
                try check(into(rink) < 1e-6, "seed \(seed): the puck is \(into(rink)) inside something at \(rink.puck.at)")
                try check(rink.puck.speed.length < Rink.quick + 0.01, "seed \(seed): too fast")
                looks += 1
            }
            try check(goals > 0 && looks > 150, "seed \(seed): a proper go at it, with \(goals) goals and \(looks) looks")
        }

        // On its own, as fast as it goes, every way there is.
        for turn in 0..<360 {
            let end = sizes[turn % 2], way = Double(turn) * .pi / 180
            var rink = Rink(night: Rink.Night(day: 127 + turn, end: end), end: end, puck: Rink.Puck(at: Rink.Spot(0, 62), speed: Rink.Spot(cos(way), sin(way)) * Rink.quick))
            for _ in 0..<240 where rink.phase == .playing {
                rink.run(4)
                if rink.phase == .playing { try check(into(rink) < 1e-6, "the puck went through something, \(turn) degrees") }
                for case .goal(_, let at) in rink.hearNews() { try check(abs(at.x) < Rink.Size.goal && abs(abs(at.y) - end) < 2.1, "it left by a goal, \(turn) degrees") }
            }
        }
    }

    // MARK: Fingers

    /// A finger that goes from one side of the puck to the other between two frames still hits it.
    private static func fingers() async throws {
        let night = Rink.Night(day: 127), start = Rink.Spot(0, 190)
        try check(night.rings.allSatisfy { ($0.at - start).length > $0.size + 60 }, "a clear bit of field")
        try await each(3) { i in
            let frame = 4 << i
            for turn in stride(from: 0.0, to: 360, by: 7.5) {
                for aside in stride(from: -80.0, through: 80, by: 10) {
                    let way = Rink.Spot(cos(turn * .pi / 180), sin(turn * .pi / 180)), from = start - way * 95 + way.across * aside, to = start + way * 95 + way.across * aside
                    var rink = Rink(night: night, puck: Rink.Puck(at: start))
                    guard rink.reach(.near, from) == from.near, rink.reach(.near, to) == to.near else { continue }
                    rink.land(.near, at: from)
                    rink.run(Int(Rink.Hand.opening) + 2)
                    let before = rink.puck.at
                    rink.move(.near, to: to)
                    rink.run(frame)
                    let hit = rink.hearNews().contains { if case .hand = $0 { true } else { false } }
                    // The puck leans a hair while the ring opens, so leave the closest calls out of it.
                    let close = abs((before - from).dot(way.across)) - Rink.Size.hand - Rink.Size.puck
                    if abs(close) > 1 { try check(hit == (close < 0), "\(turn) degrees, \(aside) to one side, in \(frame) beats: hit \(hit)") }
                    try check(rink.hands.near.map { ($0.at - to.near).length < 1e-6 } == true, "the ring is where the finger is")
                    try check(into(rink) < 1e-6, "clear of the hand afterwards")
                }
            }
        }
        // Your own half is all you get.
        let rink = rink()
        for spot in [Rink.Spot(0, -300), Rink.Spot(900, 900), Rink.Spot(-900, 10), Rink.Spot(.nan, 0), Rink.Spot(.infinity, 3)] {
            for side in Rink.Side.allCases {
                let at = rink.reach(side, spot)
                try check(at.y * side.way >= Rink.Size.hand && at.y * side.way <= rink.end - Rink.Size.hand && abs(at.x) <= Rink.Size.half - Rink.Size.hand, "\(spot) is too far for \(side)")
            }
        }
    }

    // MARK: Nowhere to get stuck

    /// Leave it anywhere at all. Before long it's lying still, where somebody can get behind it and hit it forwards.
    private static func stuck() async throws {
        try await each(16) { i in
            let day = 127 + i, end = sizes[day % 2], night = Rink.Night(day: day, end: end)
            for x in stride(from: -185.0, through: 185, by: 37) {
                for y in stride(from: -end + 15, through: end - 15, by: 31) {
                    var rink = Rink(night: night, end: end, puck: Rink.Puck(at: Rink.Spot(x, y)))
                    guard into(rink) < 0 else { continue }
                    var seconds = 0
                    repeat { rink.run(480); seconds += 1 } while rink.puck.speed != .zero && seconds < 20
                    let puck = rink.puck.at, side = puck.y > 0 ? Rink.Side.near : .far
                    guard rink.phase == .playing else { continue }
                    try check(rink.puck.speed == .zero, "still rolling from \(x), \(y) on night \(day)")
                    // Somewhere behind it there's room for their hand, and room to swing.
                    let behind = stride(from: -60.0, through: 60, by: 10).contains { turn in
                        let way = Rink.Spot(sin(turn * .pi / 180), side.way * cos(turn * .pi / 180))
                        return [Rink.Size.hand + Rink.Size.puck + 1, Rink.Size.hand].allSatisfy { (rink.reach(side, puck + way * $0) - puck - way * $0).length < 0.01 }
                    }
                    try check(behind, "nobody can hit it forwards from \(puck) on night \(day)")
                }
            }
        }
        // Dead on the line, dead still, it goes to somebody.
        var rink = Rink(night: Rink.Night(day: 127), puck: Rink.Puck(at: Rink.Spot(150, 0)))
        rink.run(480 * 6)
        try check(abs(rink.puck.at.y) > 60, "it rolls off the line")
    }

    // MARK: Fair

    /// Turn the whole thing round, people and all, and you get the same match turned round. Exactly, to the last bit.
    private static func turned() async throws {
        try await each(16) { seed in
            let end = sizes[seed % 2]
            var one = rink(127 + seed, end), two = one
            var a = Somebody.usual(.near, seed), b = Somebody.good(.far, seed + 50), c = Somebody.usual(.far, seed), d = Somebody.good(.near, seed + 50)
            one.land(.near, at: a.finger); one.land(.far, at: b.finger)
            two.land(.far, at: c.finger); two.land(.near, at: d.finger)
            var noise = 0
            for _ in 0..<1800 {
                a.play(one); b.play(one); c.play(two); d.play(two)
                one.move(.near, to: a.finger); one.move(.far, to: b.finger)
                two.move(.far, to: c.finger); two.move(.near, to: d.finger)
                one.run(8); two.run(8)
                noise += one.hearNews().count
                try check(one.puck.at.x == -two.puck.at.x && one.puck.at.y == -two.puck.at.y && one.puck.speed.x == -two.puck.speed.x && one.puck.speed.y == -two.puck.speed.y, "match \(seed) is different turned round")
                try check(one.score.near == two.score.far && one.score.far == two.score.near, "match \(seed) scores differently turned round")
            }
            try check(noise > 20, "nothing happened in match \(seed)")
        }
        // The owl's no better at one end than the other.
        try await each(8) { seed in
            var one = rink(140 + seed), two = one, a = Somebody.slow(.near, seed), b = Somebody.slow(.far, seed)
            one.land(.near, at: a.finger); two.land(.far, at: b.finger)
            for _ in 0..<1200 {
                a.play(one); b.play(two)
                one.move(.near, to: a.finger); two.move(.far, to: b.finger)
                one.run(8); two.run(8)
                try check(one.puck.at.x == -two.puck.at.x && one.puck.at.y == -two.puck.at.y, "the owl plays differently at the other end")
            }
        }
    }

    /// The same fingers give the same match at 60 frames a second and at 120.
    private static func screens() async throws {
        try await each(12) { seed in
            var one = rink(127 + seed), two = one, dice = Rink.Dice(seed: UInt64(seed + 900)), at = Rink.Both(near: Rink.Spot(0, 240), far: Rink.Spot(0, -240))
            for side in Rink.Side.allCases { one.land(side, at: at[side]); two.land(side, at: at[side]) }
            for _ in 0..<900 {
                var half = at, all = at
                for side in Rink.Side.allCases {
                    // To the puck or somewhere near it, in steps that halve exactly.
                    let want = one.puck.at + Rink.Spot(dice.roll() * 160 - 80, side.way * dice.roll() * 90), step = (want - at[side]) * 0.2
                    let to = at[side] + Rink.Spot((step.x * 256).rounded() / 256, (step.y * 256).rounded() / 256)
                    if one.reach(side, to) == to { all[side] = to }
                    half[side] = (at[side] + all[side]) * 0.5
                    one.move(side, to: all[side])
                }
                one.run(8)
                for side in Rink.Side.allCases { two.move(side, to: half[side]) }
                two.run(4)
                for side in Rink.Side.allCases { two.move(side, to: all[side]) }
                two.run(4)
                at = all
                try check(one.puck == two.puck && one.score == two.score, "60 and 120 frames a second are different matches, seed \(seed)")
            }
        }
    }

    // MARK: Manners

    private static func manners() throws {
        func hears(_ rink: inout Rink, _ news: Rink.News) -> Bool { rink.hearNews().contains(news) }
        // Nothing until it's touched. Then the owl sits down, and then the lamp's lit.
        var rink = rink()
        rink.run(4800)
        try check(rink.phase == .dark && rink.hearNews().isEmpty && rink.seats.near == .empty && rink.puck.speed == .zero, "dark until it's touched")
        rink.land(.near, at: Rink.Spot(0, 250))
        rink.run(480)
        var news = rink.hearNews()
        try check(news.first == .owlCame(.far) && news.contains(.lamp(rink.serve(.near))) && rink.phase == .playing, "the owl sits down and the lamp's lit")

        // Somebody touches the far half and he hops off. If they go away it waits for them, and he stays out of it.
        rink.land(.far, at: Rink.Spot(20, -250))
        try check(hears(&rink, .owlWent(.far)) && rink.seats.far == .person, "he hops off")
        rink.lift(.far)
        rink.run(480 * 2)
        try check(rink.pace == 1 && !rink.missing(.far), "two seconds is nothing")
        rink.run(480 * 3)
        let still = rink.puck.at
        rink.run(480 * 20)
        try check(rink.pace == 0 && rink.missing(.far) && rink.puck.at == still && rink.seats.far == .person && rink.phase == .playing, "it waits, and he doesn't take over")
        rink.land(.far, at: Rink.Spot(20, -250))
        rink.run(480)
        try check(rink.pace == 1, "off it goes again")
        rink.lift(.far)
        rink.run(480 * 95)
        try check(rink.phase == .dark && rink.seats.far == .empty, "they've gone home")

        // Both at once, and the owl never comes.
        rink = self.rink()
        rink.land(.far, at: Rink.Spot(0, -250))
        rink.land(.near, at: Rink.Spot(0, 250))
        rink.run(960)
        news = rink.hearNews()
        try check(news == [.lamp(rink.serve(.far))], "two people, no owl, and whoever touched it first serves")

        // First to five. A touch starts another, but not while you're still waving about from the last one.
        for side in Rink.Side.allCases {
            var rink = self.rink(), strong = Somebody.good(side, 3), weak = Somebody.slow(side.other, 4), goals: [Rink.Side] = [], won: [Rink.Side] = []
            rink.land(side, at: strong.finger)
            rink.land(side.other, at: weak.finger)
            for _ in 0..<60 * 600 where won.isEmpty {
                strong.play(rink)
                weak.play(rink)
                rink.move(side, to: strong.finger)
                rink.move(side.other, to: weak.finger)
                rink.run(8)
                for news in rink.hearNews() {
                    if case .goal(let by, _) = news { goals.append(by) }
                    if case .won(let by) = news { won.append(by) }
                }
                try check(Rink.Side.allCases.allSatisfy { side in rink.score[side] == goals.filter { $0 == side }.count }, "a goal is one point")
            }
            guard let winner = won.first, case .over(winner, _) = rink.phase else { throw Failure("somebody wins") }
            try check(won.count == 1 && goals.last == winner && rink.score[winner] == 5 && rink.score[winner.other] < 5, "first to five")
            rink.run(480)
            rink.land(side, at: Rink.Spot(0, side.way * 200))
            guard case .over(winner, _) = rink.phase else { throw Failure("a hand that's still going doesn't start another") }
            var later = rink
            later.lift(side)
            later.lift(side.other)
            later.run(480 * 121)
            try check(later.phase == .dark, "nobody touched it, so the light goes off")
            rink.run(Rink.bow)
            rink.land(side.other, at: Rink.Spot(0, side.other.way * 200))
            try check(rink.score == Rink.Both(near: 0, far: 0) && rink.phase == .serving(side.other, from: rink.serve(side.other), beats: 0), "a touch starts another")
        }

        // The puck comes to a stop, and stays stopped.
        rink = Rink(night: Rink.Night(day: 127), puck: Rink.Puck(at: Rink.Spot(0, 150), speed: Rink.Spot(90, 20)))
        rink.run(480 * 8)
        try check(rink.puck.speed == .zero, "it stops")
    }

    // MARK: Matches

    private static func match(_ day: Int, _ near: Somebody?, _ far: Somebody?, first: Rink.Side = .near) -> (won: Rink.Side?, seconds: Double) {
        var rink = rink(day, sizes[day % 2]), near = near, far = far
        for side in [first, first.other] { if let who = side == .near ? near : far { rink.land(side, at: who.finger) } }
        for frame in 0..<60 * 600 {
            if case .over(let side, _) = rink.phase { return (side, Double(frame) / 60) }
            near?.play(rink)
            far?.play(rink)
            if let near { rink.move(.near, to: near.finger) }
            if let far { rink.move(.far, to: far.finger) }
            rink.run(8)
            _ = rink.hearNews()
        }
        return (nil, 600)
    }

    private static func many(_ count: Int, _ play: @escaping @Sendable (Int) -> (won: Rink.Side?, seconds: Double)) async -> (near: Int, unfinished: Int, times: [Double]) {
        await withTaskGroup(of: (won: Rink.Side?, seconds: Double).self) { group in
            for i in 0..<count { group.addTask { play(i) } }
            var near = 0, unfinished = 0, times: [Double] = []
            for await match in group {
                near += match.won == .near ? 1 : 0
                unfinished += match.won == nil ? 1 : 0
                times.append(match.seconds)
            }
            return (near, unfinished, times.sorted())
        }
    }

    private static func matches() async throws {
        var near = 0
        for (name, who) in [("slow", Somebody.slow), ("usual", Somebody.usual), ("good", Somebody.good)] as [(String, @Sendable (Rink.Side, Int) -> Somebody)] {
            let even = await many(40) { match(100 + $0, who(.near, $0 * 2 + 1), who(.far, $0 * 2 + 2), first: $0 % 4 < 2 ? .near : .far) }
            try check(even.unfinished == 0 && (60...240).contains(even.times[20]), "two \(name) people take \(Int(even.times[20])) seconds, and \(even.unfinished) never finished")
            near += even.near
        }
        try check((46...74).contains(near), "the near one won \(near) of 120")
        let owl = await many(60) { match(100 + $0, .slow(.near, $0 + 5), nil) }
        try check(owl.unfinished == 0 && (36...56).contains(owl.near), "somebody slow beat the owl \(owl.near) times in 60")
        try check((60...240).contains(owl.times[30]), "it takes \(Int(owl.times[30])) seconds to beat the owl")
    }
}

private extension Rink.Spot {
    /// To the nearest thousandth, like the field does it.
    var near: Rink.Spot { Rink.Spot((x * 1024).rounded() / 1024, (y * 1024).rounded() / 1024) }
}
