import Foundation

/// Air hockey's rules, with made-up fingers and made-up people.
enum PuckChecks {
    private typealias Somebody = Rink.Somebody

    static func run() async throws {
        try await nights()
        try await walls()
        try await fingers()
        try await jumps()
        try await squeezed()
        try await stuck()
        try await behind()
        try owl()
        try await whose()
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
        if x > size.goal { most = max(most, y - rink.end + size.puck) }
        most = max(most, size.post + size.puck - hypot(x - size.goal - size.post, y - rink.end))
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
        try await each(48) { seed in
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
                    try check(into(rink) < 1e-6, "clear of the hand afterwards")
                    // Now and then the puck's caught against the glass, and the ring gives it a moment to get out.
                    rink.run(10)
                    try check(rink.hands.near.map { ($0.at - to.near).length < 1e-6 } == true, "the ring is where the finger is")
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

    // MARK: Caught between things

    /// Two people playing hard, one beat at a time. The puck never goes through a hand, and never turns up somewhere it wasn't going.
    private static func jumps() async throws {
        try await each(12) { seed in
            var rink = rink(127 + seed, sizes[seed % 2]), near = Somebody.good(.near, seed * 2 + 1), far = Somebody.good(.far, seed * 2 + 2), waited = 0
            rink.land(.near, at: near.finger)
            rink.land(.far, at: far.finger)
            for _ in 0..<60 * 50 {
                let from = Rink.Both(near: near.finger, far: far.finger)
                near.play(rink)
                far.play(rink)
                let to = Rink.Both(near: near.finger, far: far.finger)
                for beat in 1...8 {
                    for side in Rink.Side.allCases { rink.move(side, to: from[side] + (to[side] - from[side]) * (Double(beat) / 8)) }
                    let was = rink
                    rink.run(1)
                    guard rink.phase == .playing, was.phase == .playing else { continue }
                    var pushed = 0.0
                    for side in Rink.Side.allCases {
                        guard let hand = rink.hands[side], let old = was.hands[side] else { continue }
                        pushed = max(pushed, (hand.at - old.at).length)
                        // Where the puck went, as the hand sees it.
                        let start = was.puck.at - old.at, way = rink.puck.at - hand.at - start, part = max(0, min(1, -start.dot(way) / max(way.dot(way), 1e-9)))
                        try check(old.open < 1 || (start + way * part).length > hand.room - 10, "match \(seed): it went through a hand, from \(was.puck.at) to \(rink.puck.at)")
                    }
                    let far = (rink.puck.at - was.puck.at).length - max(was.puck.speed.length, rink.puck.speed.length) * Rink.beat - pushed
                    try check(far < 5, "match \(seed): it jumped from \(was.puck.at) to \(rink.puck.at)")
                }
                let left = Rink.Side.allCases.map { rink.hands[$0].map { ($0.at - $0.want).length } ?? 0 }.max()!
                waited = left > 3 ? waited + 1 : 0
                try check(waited < 24, "match \(seed): a ring's been left behind for \(waited) frames")
                _ = rink.hearNews()
            }
        }
    }

    /// Push it into a corner, or the nook beside a goal post, and lean on it. It squirts out, and the ring catches up with the finger.
    private static func squeezed() async throws {
        try await each(8) { day in
            func way(_ turn: Double) -> Rink.Spot { Rink.Spot(cos(turn * .pi / 180), sin(turn * .pi / 180)) }
            let size = Rink.Size.self, end = sizes[day % 2], night = Rink.Night(day: 127 + day, end: end)
            let corners = stride(from: 3.0, to: 90, by: 6).map { (Rink.Spot(size.half - size.bend, end - size.bend) + way($0) * (size.bend - size.puck), way($0)) }
            let nooks = stride(from: 50.0, through: 130, by: 10).map { (Rink.Spot(size.goal + size.post + 14.8, end - size.puck), way($0)) }
            for (puck, way) in corners + nooks {
                for lean in stride(from: -40.0, through: 40, by: 8) {
                    var rink = Rink(night: night, end: end, puck: Rink.Puck(at: puck))
                    rink.land(.near, at: puck - way * 62 + way.across * lean)
                    rink.run(60)
                    for step in 1...6 { rink.move(.near, to: puck + way * (Double(step) * 14 - 62) + way.across * lean); rink.run(8) }
                    rink.run(180)
                    try check(rink.hands.near.map { ($0.at - $0.want).length < 1e-6 } == true, "it's stuck at \(rink.puck.at) on night \(127 + day)")
                }
            }
        }
    }

    // MARK: Nowhere to get stuck

    /// Leave it anywhere at all. Before long it's lying still, where somebody can get behind it and hit it forwards.
    private static func stuck() async throws {
        try await each(8) { i in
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

    // MARK: Worth playing

    /// Send it down the side and round the corner. If they're back on their line it hardly ever slides in behind them.
    private static func behind() async throws {
        var goals = 0, shots = 0
        for night in 0..<16 {
            for (across, speed) in [(150.0, 300.0), (150, 700), (170, 300), (170, 450), (170, 700), (184, 300), (184, 450), (184, 600), (184, 900)] {
                for aside in [-0.06, 0, 0.06] {
                    let end = sizes[night % 2]
                    var rink = Rink(night: Rink.Night(day: 127 + night, end: end), end: end, puck: Rink.Puck(at: Rink.Spot(across, 60), speed: Rink.Spot(aside * speed, speed)))
                    rink.land(.near, at: Rink.Spot(0, end - Rink.Size.hand))
                    rink.run(480 * 2)
                    goals += rink.score.far
                    shots += 1
                }
            }
        }
        try check(goals * 12 < shots, "\(goals) of \(shots) slid in behind somebody who was standing in goal")
    }

    /// The owl's no good at quick ones, but a slow one doesn't roll past him.
    private static func owl() throws {
        for night in 0..<40 {
            for across in stride(from: -70.0, through: 70, by: 20) {
                var owl = Rink.Owl(seed: UInt64(night)), hand = Rink.Spot(0, 273), puck = Rink.Puck(at: Rink.Spot(across * 0.5, -60), speed: Rink.Spot(0, 230)), beat = 0
                while (puck.at - hand).length > Rink.Size.hand + Rink.Size.puck {
                    // It starts up the other end, where he makes his mind up how far out he'll be.
                    if puck.at.y > 0 { puck.at.x = across }
                    owl.look(at: puck, from: hand, live: true, lead: 0, end: Rink.Size.long, beat: beat)
                    let left = owl.to - hand
                    hand += left * min(1, owl.speed * Rink.beat / max(left.length, 1e-9))
                    puck.at += puck.speed * Rink.beat
                    beat += 1
                    try check(puck.at.y < Rink.Size.long, "a slow one rolled past the owl on night \(night), \(across) across")
                }
            }
        }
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

    // MARK: Whose finger's whose

    /// Any number of fingers, coming down and going anywhere. The newest always gets a ring, and it's only the other person's if they'd let go of it and it's just over the line.
    private static func whose() async throws {
        try await each(400) { seed in
            var dice = Rink.Dice(seed: UInt64(seed)), hold = Rink.Hold<Int>(), rink = rink(), on: [Int: (side: Rink.Side, at: Rink.Spot)] = [:], resting = Set<Int>(), next = 0
            for side in Rink.Side.allCases { rink.land(side, at: Rink.Spot(0, side.way * 200)); rink.lift(side) }
            for _ in 0..<400 {
                rink.run(1)
                func free(_ side: Rink.Side) -> Bool { hold.holding(side).map(resting.contains) ?? true }
                if on.count < 5, dice.roll() > 0.4 {
                    let half = dice.roll() < 0.5 ? Rink.Side.near : .far, deep = dice.roll() * 380, at = Rink.Spot(0, half.way * deep), had = hold.holding(half)
                    let over = deep < Rink.Hold<Int>.over && deep < abs(rink.hands[half]!.at.y) && !free(half) && free(half.other), was = hold.holding(over ? half.other : half)
                    next += 1
                    let got = hold.land(next, at: at, in: rink)
                    if deep > 351, had != nil { try check(got == nil && hold.holding(half) == had, "the heel of a hand"); continue }
                    try check(got == (over ? half.other : half), "\(seed): somebody reaching over gets their own ring")
                    try check(hold.holding(got!) == next, "\(seed): the newest finger's got it")
                    on[next] = (got!, at)
                    if let was { resting.insert(was) }
                    if deep > 351 { resting.insert(next) }
                    rink.land(got!, at: at)
                } else if !on.isEmpty {
                    let gone = on.keys.sorted()[min(on.count - 1, Int(dice.roll() * Double(on.count)))], held = Rink.Side.allCases.contains { hold.holding($0) == gone }
                    let side = on.removeValue(forKey: gone)!.side, said = hold.lift([gone])
                    try check(said.count == (held ? 1 : 0) && said.allSatisfy { $0.side == side && $0.now == hold.holding(side) }, "\(seed): it says who's let go")
                    for (side, now) in said { if let now { rink.take(side, at: on[now]!.at) } else { rink.lift(side) } }
                }
                for side in Rink.Side.allCases {
                    let theirs = on.filter { $0.value.side == side }
                    try check(hold.holding(side).map { theirs[$0] != nil } ?? theirs.isEmpty, "\(seed): somebody's pushing at nothing")
                }
            }
            _ = hold.lift(Set(on.keys))
            try check(Rink.Side.allCases.allSatisfy { hold.holding($0) == nil }, "everybody's let go")
        }
        // The first one in goes for the lamp. They're at the near end, whichever side of the line they touched, unless they went all the way over to the other ring.
        for (at, side) in [(Rink.Spot(3, -6), Rink.Side.near), (Rink.Spot(0, -80), .near), (Rink.Spot(3, 6), .near), (Rink.Spot(0, -200), .far)] {
            var hold = Rink.Hold<Int>()
            try check(hold.land(1, at: at, in: rink()) == side && hold.holding(side) == 1, "somebody on their own, at \(at.y)")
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
        rink.run(Rink.chair)
        try check(rink.seats.far == .empty && rink.phase != .playing, "the other chair's kept for somebody")
        rink.run(Rink.sitting + 40)
        var news = rink.hearNews()
        try check(news.first == .owlCame(.far) && news.contains(.lamp(rink.serve(.near))) && rink.phase == .playing, "the owl sits down and the lamp's lit")

        // Somebody touches the far half and he hops off. If they go away it waits for them, and he stays out of it.
        rink.land(.far, at: Rink.Spot(20, -250))
        try check(hears(&rink, .owlWent(.far)) && rink.seats.far == .person, "he hops off")
        rink.lift(.far)
        rink.run(480 * 5 / 2)
        try check(rink.pace == 1 && !rink.missing(.far), "two and a half seconds is nothing")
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

        // A finger that's moving is there, even if it went without saying hello.
        rink = self.rink()
        rink.land(.near, at: Rink.Spot(0, 250))
        rink.run(960)
        rink.lift(.near)
        rink.run(480 * 5)
        for step in 0..<120 { rink.move(.near, to: Rink.Spot(Double(step % 9), 250)); rink.run(8) }
        try check(rink.pace == 1 && !rink.missing(.near), "a finger that's moving is there")

        // Rest a finger right on the puck and it still starts.
        for side in Rink.Side.allCases {
            rink = self.rink()
            rink.land(side, at: rink.serve(side))
            rink.run(960)
            try check(rink.phase == .playing && into(rink) < 1e-6, "a finger on the puck doesn't stop it starting")
        }

        // Somebody rings up in the middle of a rally. It all stays put until everybody's back, and then it's fair.
        rink = Rink(night: Rink.Night(day: 127), puck: Rink.Puck(at: Rink.Spot(0, 150), speed: Rink.Spot(250, 0)))
        for side in Rink.Side.allCases { rink.land(side, at: Rink.Spot(150, side.way * 200)) }
        rink.run(24)
        rink.pause()
        let held = rink.puck
        rink.run(480 * 30)
        rink.land(.near, at: held.at)
        rink.run(480 * 5)
        try check(rink.puck == held, "it waits for both of them")
        rink.land(.far, at: Rink.Spot(0, -200))
        rink.run(260)
        try check(rink.pace == 1 && into(rink) < 1e-6 && rink.puck != held, "and then it's off again")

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
            let lying = rink.puck.at
            rink.land(side.other, at: Rink.Spot(0, side.other.way * 200))
            try check(rink.score == Rink.Both(near: 0, far: 0) && rink.phase == .serving(side.other, from: lying, beats: 0), "a touch starts another, out of the goal it's in")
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
            let even = await many(24) { match(100 + $0, who(.near, $0 * 2 + 1), who(.far, $0 * 2 + 2), first: $0 % 4 < 2 ? .near : .far) }
            try check(even.unfinished == 0 && (60...240).contains(even.times[12]), "two \(name) people take \(Int(even.times[12])) seconds, and \(even.unfinished) never finished")
            near += even.near
        }
        try check((24...48).contains(near), "the near one won \(near) of 72")
        let owl = await many(40) { match(100 + $0, .slow(.near, $0 + 5), nil) }
        try check(owl.unfinished == 0 && (22...37).contains(owl.near), "somebody slow beat the owl \(owl.near) times in 40")
        try check((60...240).contains(owl.times[20]), "it takes \(Int(owl.times[20])) seconds to beat the owl")
    }
}

private extension Rink.Spot {
    /// To the nearest thousandth, like the field does it.
    var near: Rink.Spot { Rink.Spot((x * 1024).rounded() / 1024, (y * 1024).rounded() / 1024) }
}
