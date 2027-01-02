import Foundation

/// The paper: where it lies, how it folds, and how it falls. All with made-up fingers.
enum LeafChecks {
    private typealias Spot = SIMD2<Double>
    /// The page on the smallest phone, a middling one and the biggest.
    private static let sizes = [Spot(355, 587), Spot(382, 740), Spot(420, 822)]

    static func run() throws {
        try table()
        try folds()
        try reaches()
        try taps()
        try flicks()
        try riffles()
        try flashes()
        try rustles()
        try catches()
        try holds()
        try thumbs()
        try fidgets()
        print("The magazine • thirty thousand folds, staples that hold, every way through it without a flash, and four hundred people who can’t sit still")
    }

    /// The same luck every time, so when something goes wrong it goes wrong again.
    private struct Luck: RandomNumberGenerator {
        var state: UInt64
        mutating func next() -> UInt64 {
            state &+= 0x9E37_79B9_7F4A_7C15
            var z = state
            z = (z ^ (z >> 30)) &* 0xBF58_476D_1CE4_E5B9
            z = (z ^ (z >> 27)) &* 0x94D0_49BB_1331_11EB
            return z ^ (z >> 31)
        }
        mutating func from(_ low: Double, _ high: Double) -> Double { Double.random(in: low...high, using: &self) }
    }

    // MARK: Where it lies

    private static func table() throws {
        for (width, height, top, bottom) in [(320.0, 568.0, 20.0, 0.0), (375, 667, 20, 0), (402, 874, 62, 34), (440, 956, 62, 34), (744, 1000, 20, 0)] {
            let table = Tabletop(size: CGSize(width: width, height: height), top: top, bottom: bottom)
            try check(CGRect(origin: .zero, size: table.size).contains(table.page) && table.page.minY >= top + 44, "the page is on the table, under the cross")
            try check(table.page.height > table.page.width * 1.3, "it's the shape of a magazine")
        }
    }

    // MARK: How it folds

    /// Anywhere on the page, to anywhere at all, on the phone or off it.
    private static func folds() throws {
        var luck = Luck(state: 16)
        for i in 0..<30_000 {
            let size = sizes[i % 3], grab = Spot(luck.from(1, size.x), luck.from(0, size.y)), hand = Spot(luck.from(-900, 1300), luck.from(-900, 1700))
            let fold = Fold(grab: grab, hand: hand, size: size), which = "grab \(grab) hand \(hand) on \(size)"
            try check([fold.line, fold.radius, fold.turn, fold.near, fold.eye.x, fold.eye.y, fold.way.x, fold.way.y].allSatisfy(\.isFinite) && fold.radius >= 0 && (0...(.pi)).contains(fold.turn), "a fold's a fold: \(which)")
            for y in [0, 0.5, 1] {
                let at = fold.place(Spot(0, size.y * y))
                try check(Fold.long(Spot(at.x, at.y - size.y * y)) + at.z < 0.000001, "it's come off the staples: \(which)")
            }
            let held = fold.place(grab), goal = Fold.within(hand, of: grab, tall: size.y)
            try check(Fold.long(Spot(held.x, held.y) - goal) < 0.000001, "it isn't where the finger put it: \(which)")
            try check(abs(goal.x - min(grab.x, max(-grab.x, hand.x))) < 0.000001, "it always goes as far across as you do: \(which)")
            // Paper doesn't stretch. Two bits of it that are next to each other stay as far apart as they were, unless there's a tight bend between them.
            let one = Spot(luck.from(0, size.x - 2), luck.from(2, size.y - 2)), two = one + Spot(1, luck.from(-1, 1))
            let apart = solid(fold, one) - solid(fold, two), more = (apart * apart).sum().squareRoot() - Fold.long(one - two)
            try check(more < 0.0001 && (more > -0.02 || fold.radius < 5), "it's stretched by \(more): \(which)")
        }
        // The finger moves by a hair, and so does all of the paper.
        for i in 0..<3000 {
            let size = sizes[i % 3], grab = Spot(luck.from(24, size.x), luck.from(0, size.y)), hand = Spot(luck.from(-600, 700), luck.from(-500, 1300)), way = luck.from(0, 2 * .pi)
            let one = Fold(grab: grab, hand: hand, size: size), two = Fold(grab: grab, hand: hand + Spot(cos(way), sin(way)) * 0.0001, size: size)
            for x in [0.25, 0.5, 0.75, 1] {
                for y in [0, 0.33, 0.67, 1] {
                    let spot = size * Spot(x, y), apart = one.place(spot) - two.place(spot)
                    try check((apart * apart).sum().squareRoot() < 0.1, "it jumped: \(grab) \(hand) on \(size)")
                }
            }
        }
    }

    /// Where a bit of paper really is, without it looking bigger for being nearer.
    private static func solid(_ fold: Fold, _ spot: Spot) -> SIMD3<Double> {
        let at = fold.place(spot), flat = Spot(at.x, at.y) * (1 - at.z * fold.near) + fold.eye * (at.z * fold.near)
        return SIMD3(flat.x, flat.y, at.z)
    }

    /// Straight across, it's under your finger all the way to the other side. Up and down it gives way a bit at a time.
    private static func reaches() throws {
        for size in sizes {
            for grab in [Spot(size.x - 6, 40), Spot(size.x - 6, size.y - 40), Spot(size.x / 2, size.y / 2)] {
                for x in stride(from: grab.x, through: -grab.x, by: -7) { try check(Fold.long(Fold.within(Spot(x, grab.y), of: grab, tall: size.y) - Spot(x, grab.y)) < 0.000001, "straight across from \(grab)") }
                var last = 0.0
                for down in stride(from: 0.0, through: 900, by: 3) {
                    let gone = Fold.within(Spot(grab.x - 150, grab.y + down), of: grab, tall: size.y).y - grab.y
                    try check(gone >= last && gone <= down && gone - last <= 3.000001, "it gives way, and never the wrong way")
                    last = gone
                }
            }
        }
    }

    // MARK: How it falls

    private static func paper(_ page: Int, _ size: Spot = sizes[1]) -> Turning { Turning(size: size, page: page, count: 16) }

    /// Lets everything come down, and says how long that took and what landed when.
    private static func fall(_ paper: inout Turning) throws -> (time: Double, landed: [(at: Double, what: Turning.Landing)], most: Int) {
        var time = 0.0, landed: [(at: Double, what: Turning.Landing)] = [], most = 0
        while !paper.isFlat {
            time += 1 / 120.0
            landed += paper.step(1 / 120.0).map { (time, $0) }
            most = max(most, paper.sheets.count)
            try check(time < 3, "it never came down")
        }
        return (time, landed, most)
    }

    private static func taps() throws {
        for page in 1...16 {
            for over in [true, false] {
                var one = paper(page)
                one.tap(at: Spot(over ? 370 : 12, 400), leftward: over)
                let goal = min(16, max(1, page + (over ? 1 : -1))), turned = goal != page
                try check(one.top == goal, "it knows where it's going from page \(page)")
                let came = try fall(&one)
                try check(one.lying == goal && came.landed.count == (turned ? 1 : 0), "a touch at the side of page \(page)")
                if turned { try check((0.4...0.5).contains(came.time), "a bit under half a second, not \(came.time)") }
            }
        }
        var cover = paper(1)
        cover.stir()
        try check(!cover.isFlat && !cover.isTurning && cover.top == 1, "a draught isn't somebody turning it")
        let settled = try fall(&cover)
        try check(cover.lying == 1 && settled.landed.isEmpty && settled.time < 1.3, "and it settles where it was")
        // Touch something on the page and the corner's straight down again, from wherever it had got to, so you can see what you've done.
        for early in 1...110 {
            var one = paper(1)
            one.stir()
            for _ in 0..<early { _ = one.step(0.01) }
            var high = one.sheets.first?.gone ?? 0, time = 0.0
            one.quieten()
            while !one.isFlat, time < 1 {
                try check(one.step(1 / 240.0).isEmpty && !one.isTurning, "nobody hears it, and it still isn't somebody turning it")
                time += 1 / 240.0
                let now = one.sheets.first?.gone ?? 0
                try check(now <= high + 0.0002, "it only comes down")
                high = now
            }
            try check(time < 0.12 && one.lying == 1, "the draught's over in no time, \(early): \(time)")
        }
    }

    private static func flicks() throws {
        /// Take it here, get it there, and let go of it this fast.
        func turn(_ page: Int, from: Double, to: Double, speed: Double) throws -> Int {
            var one = paper(page)
            guard one.take(at: Spot(from, 500), leftward: to < from) else { return page }
            for i in 1...20 { one.pull(to: Spot(from + (to - from) * Double(i) / 20, 500)); _ = one.step(1 / 60.0) }
            one.letGo(speed: Spot(speed, 0))
            _ = try fall(&one)
            return one.lying
        }
        try check(try turn(5, from: 370, to: 350, speed: -900) == 6, "a flick turns it however little you've moved")
        try check(try turn(5, from: 370, to: 230, speed: 0) == 5, "let go early and it falls back")
        try check(try turn(5, from: 370, to: 120, speed: 0) == 6, "let go late and it goes over")
        try check(try turn(5, from: 370, to: 120, speed: 900) == 5, "unless it was on its way back")
        try check(try turn(5, from: 370, to: 215, speed: -240) == 6, "a slow thumb that's still going gets there")
        try check(try turn(5, from: 370, to: 150, speed: 200) == 5, "and one that's changed its mind doesn't")
        try check(try turn(5, from: 370, to: 300, speed: -200) == 5, "a look's only a look")
        try check(try turn(5, from: 12, to: 160, speed: 240) == 4 && turn(5, from: 12, to: 230, speed: -200) == 5, "slowly from the left, both ways")
        try check(try turn(5, from: 12, to: 40, speed: 900) == 4, "and the same from the left")
        try check(try turn(5, from: 12, to: 90, speed: 0) == 5, "where early's early")
        try check(try turn(5, from: 12, to: 300, speed: 0) == 4, "and late's late")
        try check(try turn(16, from: 370, to: -200, speed: -3000) == 16, "there's nothing under the back cover")
        try check(try turn(1, from: 12, to: 300, speed: 3000) == 1, "or before the front one")
        // The phone's busy, and hasn't drawn anything since the finger got past the middle. It still got there.
        for (to, page) in [(190.0, 5), (180, 6)] {
            var one = paper(5)
            _ = one.take(at: Spot(370, 500), leftward: true)
            one.pull(to: Spot(220, 500))
            _ = one.step(1 / 60.0)
            one.pull(to: Spot(to, 500))
            one.letGo(speed: .zero)
            _ = try fall(&one)
            try check(one.lying == page, "let go of at \(to), it's on \(one.lying)")
        }
    }

    /// From any page to any other in under a second: a handful, and then the last one by itself.
    private static func riffles() throws {
        for from in 1...16 {
            for to in 1...16 where to != from {
                var one = paper(from)
                one.riffle(to: to)
                try check(one.top == to, "it knows where it's going")
                // Somebody has to print them, so it says which ones they'll be before it goes.
                let said = Set(one.seen)
                var shown: Set<Int> = [], ahead = one, most = 0
                while !ahead.isFlat {
                    _ = ahead.step(1 / 60.0)
                    shown.formUnion([ahead.lying] + ahead.handfuls.flatMap { [$0.first.page, $0.last] })
                    most = max(most, ahead.handfuls.count)
                }
                let came = try fall(&one), pages = came.landed.map(\.what.page), many = abs(to - from)
                try check(shown.isSubset(of: said), "\(shown.subtracting(said)) turned up on the way from \(from) to \(to)")
                try check(said.count <= 5, "nobody prints a page that nobody sees: \(said) from \(from) to \(to)")
                try check(one.lying == to && came.time < 1, "\(from) to \(to) took \(came.time)")
                try check(pages.sorted() == Array(min(from, to)..<max(from, to)), "every page between \(from) and \(to), once")
                try check(came.landed.allSatisfy { $0.what.over == (to > from) } && came.landed.map(\.what.last) == (1...many).map { $0 == many }, "and only one of them's the last")
                try check(most == min(2, many), "\(most) things in the air from \(from) to \(to)")
                if many > 1 {
                    try check(pages.last == (to > from ? to - 1 : to), "the last one's the one next to it")
                    try check(Set(came.landed.dropLast().map(\.at)).count == 1 && came.landed[many - 1].at - came.landed[0].at > 0.15, "a handful comes down together, and then there's the last one")
                }
            }
        }
    }

    /// Nothing's allowed to flash more than three times a second, and a page going past is a flash. So never more than two that go by themselves leave in the same second, whatever anybody does.
    /// The last one of a riffle and the first of the next count as well.
    private static func flashes() throws {
        /// When everything that went by itself set off, a frame at a time. The back cover only ever lifts a bit, so that doesn't count.
        func went(_ one: inout Turning, for long: Double, _ act: (inout Turning, Int) -> Void) -> [Double] {
            var all: [Double] = [], up: Set<Int> = [], time = 0.0
            for frame in 0... {
                act(&one, frame)
                if one.isFlat { one.rest(1 / 120.0) } else { _ = one.step(1 / 120.0) }
                time += 1 / 120.0
                let now = Set(one.sheets.filter { $0.spin != 0 && $0.page < 16 }.map(\.page))
                if !now.subtracting(up).isEmpty { all.append(time) }
                up = now
                if time > long, one.isFlat { return all }
            }
            return all
        }
        var luck = Luck(state: 61)
        for person in 0..<240 {
            var one = paper(person % 2 == 0 ? 1 : 16)
            let quick = luck.from(0.02, 0.35), size = sizes[1]
            var next = 0.05, taps = 0
            let all = went(&one, for: 3) { one, frame in
                guard Double(frame) / 120 >= next, next < 3 else { return }
                next += quick * luck.from(0.6, 1.4)
                switch person % 3 {
                case 0: one.tap(at: Spot(person % 2 == 0 ? size.x - 8 : 8, luck.from(100, 700)), leftward: person % 2 == 0)
                // On the very edge it comes up to meet the thumb first.
                case 1: _ = one.take(at: Spot(person % 2 == 0 ? size.x - 4 : 4, luck.from(100, 700)), leftward: person % 2 == 0, lift: 8); one.letGo(speed: .zero, tapped: true)
                default: one.riffle(to: Int(luck.from(1, 16.99)))
                }
                taps += 1
            }
            for i in all.indices.dropFirst(2) { try check(all[i] - all[i - 2] > 0.95, "person \(person) had three go past in \(all[i] - all[i - 2]) of a second, tapping every \(quick)") }
            try check(taps > 5, "somebody's tapping")
        }
        // Everybody who taps gets there, however quick they are.
        for quick in [1, 5, 12, 40] {
            var one = paper(1), taps = 0
            _ = went(&one, for: 2) { one, frame in if frame % quick == 0, taps < 9 { taps += 1; one.tap(at: Spot(370, 400), leftward: true) } }
            try check(one.lying == 10, "nine taps, one every \(quick) frames, and it's on \(one.lying)")
        }
        // Somebody who's been reading for a bit doesn't have to wait.
        var one = paper(3)
        one.riffle(to: 9)
        _ = try fall(&one)
        for _ in 0..<60 { one.rest(1 / 60.0) }
        one.tap(at: Spot(370, 400), leftward: true)
        _ = one.step(1 / 60.0)
        try check((one.sheets.first?.spin ?? 0) > 0, "it goes when it's touched")
        // And somebody who changes their mind while it's waiting gets it back.
        var two = paper(3)
        for _ in 0..<3 { two.tap(at: Spot(370, 400), leftward: true); _ = two.step(1 / 30.0) }
        try check(two.top == 6 && two.sheets.last?.leaves != nil, "the third one waits")
        two.tap(at: Spot(8, 400), leftward: false)
        try check(two.top == 5, "and doesn't go")
        _ = try fall(&two)
        try check(two.lying == 5, "so that's two")
    }

    /// It only makes a noise while it's moving, and more of one the faster it goes. Fifteen of them going past make no more noise than one good flick.
    private static func rustles() throws {
        var one = paper(5), x = 370.0
        _ = one.take(at: Spot(x, 500), leftward: true)
        func pull(_ fast: Double) -> Double {
            for _ in 0..<20 { x -= fast / 60; one.pull(to: Spot(x, 500)); _ = one.step(1 / 60.0) }
            return one.bustle
        }
        let slow = pull(100), quick = pull(400)
        try check(slow > 0.1 && quick > slow * 2, "faster is louder: \(slow) and \(quick)")
        try check(pull(0) < 0.01, "held still, it's quiet")
        func loudest(_ go: (inout Turning) -> Void) -> Double {
            var one = paper(1), most = 0.0
            go(&one)
            while !one.isFlat { _ = one.step(1 / 120.0); most = max(most, one.bustle) }
            return most
        }
        let flick = loudest { _ = $0.take(at: Spot(370, 500), leftward: true); $0.letGo(speed: Spot(-3000, 0)) }, riffle = loudest { $0.riffle(to: 16) }
        try check(riffle < flick && riffle > 3, "a riffle's \(riffle) and a flick's \(flick)")
    }

    /// Somebody changes their mind while it's falling, or can't wait for it.
    private static func catches() throws {
        var one = paper(5)
        one.tap(at: Spot(370, 400), leftward: true)
        _ = one.step(0.15)
        try check(one.take(at: Spot(200, 400), leftward: false) && one.sheets.map(\.page) == [5], "it's the same one, caught on the way over")
        one.pull(to: Spot(360, 400))
        _ = one.step(0.3)
        one.letGo(speed: Spot(700, 0))
        _ = try fall(&one)
        try check(one.lying == 5, "and put back")
        one.tap(at: Spot(370, 400), leftward: true)
        _ = one.step(0.12)
        one.tap(at: Spot(370, 400), leftward: true)
        try check(one.sheets.map(\.page) == [5, 6] && one.top == 7, "the next one doesn't wait for the last one")
        _ = try fall(&one)
        try check(one.lying == 7, "and they both get there")
        one.riffle(to: 16)
        _ = one.step(0.5)
        one.settle()
        try check(one.isFlat && one.lying == 16, "the phone rings, and it's flat on the page it was going to")
    }

    /// Wherever it's got to when somebody catches it, that's where it is, until their finger goes somewhere.
    private static func holds() throws {
        var luck = Luck(state: 160)
        for person in 0..<3000 {
            let size = sizes[person % 3], back = person % 2 == 0
            var one = paper(back ? 16 : 5, size)
            func spot(_ luck: inout Luck) -> Spot { Spot(luck.from(100, size.x), luck.from(0, size.y)) }
            // Thrown as hard as you like, and caught, and thrown again.
            for go in 0..<4 {
                let from = spot(&luck), fast = luck.from(300, 6000), on = back || go % 2 == 0, was = one.sheets.first
                guard one.take(at: from, leftward: on) else { continue }
                _ = one.step(1 / 240.0)
                if let was, let now = one.sheets.first(where: { $0.page == was.page }) { try check(Fold.long(now.hand - was.hand) < 3, "person \(person) caught page \(was.page) at \(was.hand), and it's at \(now.hand)") }
                for i in 1...8 { one.pull(to: from + Spot(on ? -fast : fast, 0) * Double(i) / 120); _ = one.step(1 / 120.0) }
                one.letGo(speed: Spot(on ? -fast : fast, luck.from(-900, 900)))
                for _ in 0..<Int(luck.from(1, 30)) {
                    _ = one.step(1 / 120.0)
                    // There's nothing after the back cover. It lifts to show you the table, and it's never gone.
                    if back, let up = one.sheets.first { try check(up.hand.x > up.grab.x * 0.54, "somebody's got \(up.hand.x) out of the back cover from \(up.grab.x)") }
                }
            }
            // And touched at the edge, again and again, it only ever goes up or down from where it is.
            guard back else { continue }
            for _ in 0..<4 {
                let was = one.sheets.first?.hand.x ?? size.x - 6
                one.tap(at: Spot(size.x - 6, luck.from(0, size.y)), leftward: true)
                _ = one.step(1 / 240.0)
                try check(abs((one.sheets.first?.hand.x ?? was) - was) < 3, "it was at \(was), and then it wasn't")
                for _ in 0..<Int(luck.from(1, 60)) { _ = one.step(1 / 120.0) }
            }
            _ = try fall(&one)
            try check(one.lying == 16, "and it's still the back cover")
        }
    }

    /// You hold it by the edge. That isn't the same as turning it.
    private static func thumbs() throws {
        for over in [true, false] {
            var one = paper(5)
            let edge = Spot(over ? 375 : 7, 500)
            try check(one.take(at: edge, leftward: over, lift: 8), "there's an edge to hold")
            one.pull(to: edge + Spot(3, -4))
            _ = one.step(0.4)
            try check(!one.isFlat && !one.isTurning && one.top == 5, "it's come up a bit, and nobody's turning it")
            one.letGo(speed: .zero)
            try check(!one.isTurning, "nor when they let go of it")
            _ = try fall(&one)
            try check(one.lying == 5, "and it's where it was")
            _ = one.take(at: edge, leftward: over, lift: 8)
            one.letGo(speed: .zero, tapped: true)
            try check(one.isTurning, "a tap's a turn")
            _ = try fall(&one)
            let there = one.lying
            _ = one.take(at: edge, leftward: !over, lift: 8)
            one.pull(to: edge + Spot(over ? -20 : 20, 0))
            try check(there == (over ? 6 : 4) && one.isTurning, "and so's a pull")
        }
    }

    /// Four hundred people doing anything they like with it, on phones that stutter.
    private static func fidgets() throws {
        var luck = Luck(state: 2027)
        for person in 0..<400 {
            let size = sizes[person % 3]
            var one = paper(Int(luck.from(1, 16.99)), size)
            func spot(_ luck: inout Luck) -> Spot { Spot(luck.from(-60, size.x + 60), luck.from(-100, size.y + 100)) }
            for _ in 0..<60 {
                switch Int(luck.from(0, 9.99)) {
                case 0, 1: _ = one.take(at: spot(&luck), leftward: luck.from(0, 1) < 0.6, lift: luck.from(0, 1) < 0.5 ? 8 : 0)
                case 2, 3, 4: one.pull(to: spot(&luck))
                case 5: one.letGo(speed: Spot(luck.from(-6000, 6000), luck.from(-6000, 6000)), tapped: luck.from(0, 1) < 0.2)
                case 6: one.tap(at: spot(&luck), leftward: luck.from(0, 1) < 0.6)
                case 7: one.riffle(to: Int(luck.from(-2, 20)))
                case 8: one.stir()
                default: break
                }
                _ = one.step([0, 0.004, 1 / 60.0, 1 / 60.0, 0.09, 2][Int(luck.from(0, 5.99))])
                let pages = one.sheets.map(\.page)
                try check(pages.allSatisfy { (1...16).contains($0) } && (1...16).contains(one.top) && (1...17).contains(one.lying), "person \(person) lost a page")
                try check(zip(pages.dropFirst(), pages).allSatisfy { $0 == $1 + 1 } && (pages.last.map { $0 + 1 == one.lying } ?? true), "person \(person) has them out of order: \(pages) on \(one.lying)")
                try check(one.sheets.allSatisfy { ($0.hand.x + $0.hand.y + $0.spin + $0.climb).isFinite && (0...(.pi)).contains($0.turn) }, "person \(person) has paper that isn't anywhere")
                try check(zip(one.sheets.dropFirst(), one.sheets).allSatisfy { $0.turn <= $1.turn + 0.000001 }, "person \(person) has paper going through paper")
            }
            one.letGo(speed: .zero)
            let goal = one.top
            _ = try fall(&one)
            try check(one.lying == goal, "person \(person) ended up on \(one.lying) and not \(goal)")
        }
    }
}
