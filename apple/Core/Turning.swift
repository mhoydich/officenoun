import Foundation

/// Every sheet that's off the pile: who's got hold of it, how it falls when they let go, and what happens when somebody wants a page that's a long way off.
/// The ones in the air are always next to each other. Below them on the right is `lying`, and everything before them has already gone over.
struct Turning: Sendable {
    typealias Spot = SIMD2<Double>

    struct Sheet: Equatable, Sendable {
        let page: Int
        /// The bit of the paper that's being held, or was, and where it's got to.
        var grab: Spot, hand: Spot
        /// How far round it's been, from nothing to half a turn, and how fast it's going.
        var turn = 0.0, spin = 0.0
        /// The fastest it's gone since somebody let go of it.
        var fastest = 0.0
        /// How far up or down the hand's gone, and how fast.
        var rise = 0.0, climb = 0.0
        /// Which way it goes if nobody's holding it, and how hard it's pushed.
        var over: Bool, push = Turning.push
        /// The corner's caught a draught.
        var stirred: Draught?
        /// The edge has come up to meet somebody's thumb, and that's all that's happened to it.
        var lifted = false
        /// When it's allowed to go, if that isn't yet. It stays up where the thumb left it until then.
        var leaves: Double?
        /// How far over it is, from 0 to 1.
        var gone: Double { (1 - cos(turn)) / 2 }
    }

    /// Up on a breath of air, and down again slower.
    struct Draught: Equatable, Sendable {
        var age = 0.0
        /// Somebody's put a finger on the page, so that's the end of it.
        var done = false
        /// How far the corner goes when it's right up. Close to the staples there's less paper to lift.
        static func reach(_ grab: Spot) -> Spot { Spot(30, 21) * min(1, grab.x * 0.015) }
        /// How high it's got the corner.
        var up: Double { age < 0.42 ? 1 - pow(1 - age / 0.42, 2.2) : pow(max(0, cos((age - 0.42) / 0.75 * .pi / 2)), 1.7) }
    }

    /// What just happened, for anything that makes a noise.
    struct Landing: Equatable, Sendable { let page: Int, over: Bool, speed: Double, last: Bool }

    /// Sheets that are all in exactly the same place. You only see the front of the first one, and the back of the last.
    struct Handful: Equatable, Sendable {
        let first: Sheet
        fileprivate(set) var last: Int
        var pages: Int { last - first.page + 1 }
    }

    /// A finger on a sheet.
    private struct Hold: Sendable {
        let page: Int, from: Spot
        var finger: Spot
        /// Where the paper was, compared with the finger, when it was taken. It makes that up as the finger goes along.
        let slack: Double, low: Double
        /// Coming back from the left it's the bend that's under the finger, not the edge.
        let bend: Bool
        /// How far the paper comes up to meet a finger that's only just touched it.
        let lift: Double
        var since = 0.0
    }

    static let push = 54.0
    let size: Spot
    /// How many pages there are. The last one's the back cover, and it doesn't turn.
    let count: Int
    private(set) var lying: Int
    private(set) var sheets: [Sheet] = []
    private var hold: Hold?
    private var queue: [(page: Int, at: Double, push: Double, over: Bool, luck: Int)] = []
    private var clock = 0.0
    /// When the last few left, or will, in order.
    private var left: [Double] = []

    init(size: Spot, page: Int, count: Int) {
        (self.size, self.count) = (size, count)
        lying = min(count, max(1, page))
    }

    /// The page on top once everything's come down.
    var top: Int {
        if let last = queue.last { return last.over ? last.page + 1 : last.page }
        return sheets.first { !goes($0) }?.page ?? lying
    }
    var isFlat: Bool { sheets.isEmpty && queue.isEmpty }
    /// Somebody's turning it. A corner caught in a draught doesn't count, and neither does an edge that's only being held.
    var isTurning: Bool { !queue.isEmpty || sheets.contains { $0.stirred == nil && !$0.lifted } }
    /// What there is in the air, as far as anybody can see.
    var handfuls: [Handful] {
        sheets.reduce(into: []) { all, sheet in
            if let one = all.last, one.first.grab == sheet.grab, one.first.hand == sheet.hand { all[all.count - 1].last = sheet.page } else { all.append(Handful(first: sheet, last: sheet.page)) }
        }
    }
    /// Every page there's something to see of before it's all come down: what's underneath, then the ones still to go, and last the ones that are already on their way.
    /// Of a handful that's only the front of the first and the back of the last.
    var seen: [Int] {
        let waiting = queue.indices.filter { i in [i - 1, i + 1].contains { !queue.indices.contains($0) || queue[$0].at != queue[i].at } }.map { queue[$0].page }
        return ([lying] + waiting + [top] + handfuls.flatMap { [$0.first.page, $0.last] }).filter { $0 <= count }
    }
    /// How much there is to hear. It's the quickest of them, and the more there are the less air there is between them.
    var bustle: Double {
        let all = handfuls, each = all.map { min(26, abs($0.first.spin)) * sin(min(.pi, max(0, $0.first.turn)) * 0.9 + 0.15) }
        return (each.max() ?? 0) / pow(Double(max(1, all.count)), 0.33)
    }

    /// The back cover never does. There's only a table under it.
    private func goes(_ sheet: Sheet) -> Bool { sheet.page < count && (hold?.page == sheet.page ? sheet.hand.x < sheet.grab.x / 2 : sheet.over) }

    // MARK: Hands

    /// Takes hold of whichever sheet somebody pulling that way would get. A sheet that's falling the other way gets caught. Otherwise it's the next one off the pile.
    mutating func take(at finger: Spot, leftward: Bool, lift: Double = 0) -> Bool {
        letGo(speed: .zero)
        callOff()
        if leftward {
            if let i = sheets.firstIndex(where: { !$0.over || $0.stirred != nil }) { catchIt(i, finger, bend: false, lift); return true }
            guard lying <= count else { return false }
            let grab = Spot(min(size.x, max(24, finger.x)), min(size.y, max(0, finger.y)))
            sheets.append(Sheet(page: lying, grab: grab, hand: grab, over: false, lifted: lift > 0))
            lying += 1
            catchIt(sheets.count - 1, finger, bend: false, lift)
        } else {
            if let i = sheets.lastIndex(where: { $0.over && $0.stirred == nil }) { catchIt(i, finger, bend: true, lift); return true }
            let page = (sheets.first?.page ?? lying) - 1
            guard page >= 1 else { return false }
            let grab = Spot(size.x - 12, min(size.y, max(0, finger.y)))
            sheets.insert(Sheet(page: page, grab: grab, hand: Spot(-grab.x, grab.y), turn: .pi, over: true, lifted: lift > 0), at: 0)
            catchIt(0, finger, bend: true, lift)
        }
        return true
    }

    private mutating func catchIt(_ i: Int, _ finger: Spot, bend: Bool, _ lift: Double) {
        (sheets[i].stirred, sheets[i].leaves) = (nil, nil)
        sheets[i].push = Self.push
        let sheet = sheets[i]
        var at = sheet.hand
        if bend { at.x = Self.bend(of: at.x, grab: sheet.grab.x, wide: size.x) } else if sheet.page == count { at = Self.loosened(at, sheet.grab) }
        hold = Hold(page: sheet.page, from: finger, finger: finger, slack: at.x - finger.x, low: at.y - finger.y, bend: bend, lift: lift)
    }

    mutating func pull(to finger: Spot) {
        hold?.finger = finger
        if let held = hold, abs(finger.x - held.from.x) > 8, let i = sheets.firstIndex(where: { $0.page == held.page }) { sheets[i].lifted = false }
    }

    /// It falls whichever way it was going. If it was hardly going at all, it's whether it would have got past halfway.
    /// Somebody who only tapped it wants it turned.
    mutating func letGo(speed: Spot, tapped: Bool = false) {
        guard let held = hold else { return }
        hold = nil
        guard let i = sheets.firstIndex(where: { $0.page == held.page }) else { return }
        if tapped { return turnOver(i, leftward: !held.bend) }
        // The back cover's gone as far as it's going, however hard that was.
        let sheet = sheets[i], speed = sheet.page < count ? speed : .zero, quick = abs(speed.x) > 280
        // It's where the finger got to that counts, and a bit further if it was still on its way there. The paper might be a frame behind.
        let on = speed.x * 0.3
        let past = held.bend ? held.finger.x + on - held.from.x < (size.x - held.from.x) / 2 : Self.place(held, sheet.grab, size, last: false).x + on < sheet.grab.x / 2
        sheets[i].over = sheet.page < count && (quick ? speed.x < 0 : past)
        went(clock)
        let far = sheet.grab.x * max(0.35, sin(sheet.turn)), most = 21.0
        sheets[i].spin = min(most, max(-most, -speed.x * (held.bend ? 2 : 1) / far))
        sheets[i].climb = min(1500, max(-1500, speed.y))
    }

    /// A touch on the edge. The page turns by itself.
    mutating func tap(at finger: Spot, leftward: Bool) {
        if take(at: finger, leftward: leftward) { letGo(speed: .zero, tapped: true) }
    }

    private mutating func turnOver(_ i: Int, leftward: Bool) {
        sheets[i].lifted = false
        guard sheets[i].page == count else {
            sheets[i].over = leftward
            // Anybody who taps quicker than that gets a handful. They all go where they were going, and they go together. One that's in the air already doesn't stop.
            let at = (leftward ? sheets[i].turn : .pi - sheets[i].turn) < 0.35 ? soonest : clock
            went(at)
            guard at > clock else { return }
            sheets[i].leaves = at
            let next = leftward ? i - 1 : i + 1
            if sheets.indices.contains(next), sheets[next].leaves == at, sheets[next].over == leftward {
                (sheets[i].grab, sheets[i].hand, sheets[i].turn, sheets[i].rise) = (sheets[next].grab, sheets[next].hand, sheets[next].turn, sheets[next].rise)
            }
            return
        }
        // There's only a table under the back cover, so it lifts to show you, from wherever it's got to, and that's all.
        let up = max(0, sheets[i].grab.x - sheets[i].hand.x) / Draught.reach(sheets[i].grab).x
        (sheets[i].over, sheets[i].stirred) = (false, up < 1 ? Draught(age: 0.42 * (1 - pow(1 - up, 1 / 2.2))) : nil)
    }

    /// The bottom corner lifts a little by itself, once, as if somebody'd walked past.
    mutating func stir() {
        guard isFlat, lying <= count else { return }
        let grab = Spot(size.x - 5, size.y - 9)
        sheets = [Sheet(page: lying, grab: grab, hand: grab, over: false, stirred: Draught())]
        lying += 1
    }

    /// Straight back down with it. Somebody's touched something on the page, and they'd like to see it.
    mutating func quieten() {
        for i in sheets.indices {
            guard let one = sheets[i].stirred, !one.done else { continue }
            // If it was still on its way up, this is when it's as high as that on the way down.
            sheets[i].stirred = Draught(age: one.age < 0.42 ? 0.42 + 0.75 * acos(pow(one.up, 1 / 1.7)) * 2 / .pi : one.age, done: true)
        }
    }

    // MARK: A long way at once

    /// Nobody who knows where they're going turns every page. They take hold of a handful, and then it's only the last one that goes by itself.
    mutating func riffle(to page: Int) {
        letGo(speed: .zero)
        callOff()
        for i in sheets.indices where sheets[i].stirred != nil { (sheets[i].stirred, sheets[i].spin, sheets[i].over) = (nil, 0, false) }
        let page = min(count, max(1, page)), from = top
        guard page != from else { return }
        let over = page > from, pages = over ? Array(from..<page) : Array((page..<from).reversed()), first = soonest
        went(first)
        let last = max(first + Self.gap, free)
        if pages.count > 1 { went(last) }
        for one in pages {
            let alone = one == pages.last && pages.count > 1
            queue.append((one, alone ? last : first, Self.push * (pages.count > 1 && !alone ? 1.25 : 1), over, alone ? one : pages[0]))
        }
        // Anything that's still up goes the same way as the rest.
        for i in sheets.indices where queue.contains(where: { $0.page == sheets[i].page }) {
            (sheets[i].over, sheets[i].lifted, sheets[i].leaves) = (over, false, sheets[i].leaves.map { _ in first })
            queue.removeAll { $0.page == sheets[i].page }
        }
    }
    /// How long after a handful the last one goes.
    static let gap = 0.26

    /// When the next one that goes by itself can go. Two can be close together, and then nothing goes until a second after the first of them.
    /// Every page that goes past is dark and then light, or the other way, and more than three of those in a second can make some people ill.
    /// What somebody does with their own finger is up to them, but it counts.
    private var soonest: Double {
        // There's something waiting, so it goes with that.
        if let last = left.last, last > clock { return last }
        return free
    }
    private var free: Double { max(clock, left.count > 1 ? left[left.count - 2] + 1 : 0) }
    private mutating func went(_ at: Double) {
        guard !left.contains(at) else { return }
        left = (left + [at]).sorted().suffix(4)
    }
    /// Whatever hasn't gone yet isn't going.
    private mutating func callOff() {
        queue = []
        left.removeAll { at in at > clock && !sheets.contains { $0.leaves == at } }
    }

    // MARK: Time

    /// Nothing's in the air, but it's still later than it was.
    mutating func rest(_ time: Double) { clock += max(0, time) }

    /// Everything that's in the air a moment later, and whatever came down.
    mutating func step(_ time: Double) -> [Landing] {
        var down: [Landing] = [], left = min(0.1, max(0, time))
        while left > 0 {
            let bit = min(left, 1.0 / 240)
            left -= bit
            clock += bit
            launch()
            for i in sheets.indices { move(i, bit) }
            keepOrder()
            down += land()
        }
        return down
    }

    private mutating func launch() {
        while let next = queue.first, next.at <= clock {
            queue.removeFirst()
            // No two go quite the same way, unless they're in the same hand.
            let odd = Double((next.luck * 7919) % 97) / 97, grab = Spot(size.x - 8, size.y * (0.58 + 0.34 * odd))
            if next.over, next.page == lying {
                sheets.append(Sheet(page: next.page, grab: grab, hand: grab, over: true, push: next.push))
                lying += 1
            } else if !next.over, next.page == (sheets.first?.page ?? lying) - 1 {
                sheets.insert(Sheet(page: next.page, grab: grab, hand: Spot(-grab.x, grab.y), turn: .pi, over: false, push: next.push), at: 0)
            }
        }
    }

    private mutating func move(_ i: Int, _ time: Double) {
        var sheet = sheets[i]
        if let held = hold, held.page == sheet.page {
            hold?.since += time
            let was = sheet.turn
            sheet.hand = Self.place(held, sheet.grab, size, last: sheet.page == count)
            sheet.turn = acos(min(1, max(-1, sheet.hand.x / sheet.grab.x)))
            sheet.spin += ((sheet.turn - was) / time - sheet.spin) * min(1, time * 40)
            sheet.rise = sheet.hand.y - sheet.grab.y
        } else if var draught = sheet.stirred {
            draught.age += draught.done ? time * 7 : time
            sheet.stirred = draught
            sheet.hand = sheet.grab - Draught.reach(sheet.grab) * draught.up
            let was = sheet.turn
            sheet.turn = acos(min(1, max(-1, sheet.hand.x / sheet.grab.x)))
            sheet.spin = (sheet.turn - was) / time
        } else if let leaves = sheet.leaves, clock < leaves {
            (sheet.spin, sheet.climb) = (0, 0)
        } else {
            sheet.leaves = nil
            let way = sheet.over ? 1.0 : -1.0, left = sheet.over ? .pi - sheet.turn : sheet.turn
            // It's light. It gets a push, the air holds it back, and there's a cushion of air under it when it comes down.
            sheet.spin += (way * sheet.push - sheet.spin * 3.4) * time
            sheet.spin = way * min(way * sheet.spin, 1.6 + left * 15)
            sheet.turn = min(.pi, max(0, sheet.turn + sheet.spin * time))
            sheet.fastest = max(sheet.fastest, abs(sheet.spin))
            // The corner that was pulled comes round in a bit of a curve.
            let curve = -(sheet.grab.y - size.y * 0.42) * 0.16 * sin(sheet.turn)
            sheet.climb += ((curve - sheet.rise) * 260 - sheet.climb * 26) * time
            sheet.rise += sheet.climb * time
            sheet.hand = Spot(sheet.grab.x * cos(sheet.turn), sheet.grab.y + sheet.rise)
        }
        sheets[i] = sheet
    }

    /// Where a finger puts the paper it's holding.
    private static func place(_ held: Hold, _ grab: Spot, _ size: Spot, last: Bool) -> Spot {
        let gone = abs(held.finger.x - held.from.x), quick = exp(-held.since / 0.045), lift = held.lift * (1 - quick) * (1 - smooth(gone / 40))
        if held.bend {
            let left = held.slack * (1 - smooth(gone / 130))
            let bend = held.finger.x + left + lift, low = held.low * (1 - smooth(gone / 130))
            return Spot(edge(from: bend, grab: grab.x, wide: size.x), held.finger.y + low)
        }
        // Taking hold isn't quite instant, and what's caught in the air comes to your finger as you go.
        let small = Fold.long(Spot(held.slack, held.low)) < 30, fade = small ? quick : 1 - smooth(gone / 130)
        var to = Spot(held.finger.x + held.slack * fade - lift, held.finger.y + held.low * fade)
        if last {
            let pull = grab - to, far = Fold.long(pull)
            if far > 0 { to = grab - pull / far * tether(grab) * (1 - exp(-far / 90)) }
        }
        return to
    }

    /// The back cover's the end of it. It lifts, and it won't go any further than this.
    private static func tether(_ grab: Spot) -> Double { min(54, grab.x * 0.45) }
    /// Where a finger would have to be for the back cover to have got here.
    private static func loosened(_ hand: Spot, _ grab: Spot) -> Spot {
        let pull = grab - hand, far = Fold.long(pull)
        return far > 0 ? grab + pull / far * 90 * log(1 - min(0.98, far / tether(grab))) : hand
    }

    /// Where the furthest bit of the bend is when the edge is somewhere, and the other way round.
    static func bend(of edge: Double, grab: Double, wide: Double) -> Double {
        let past = max(0, edge + grab), round = min(wide * 0.115, past / .pi)
        return max(edge, past / 2 - round * (.pi / 2 - 1))
    }
    static func edge(from bend: Double, grab: Double, wide: Double) -> Double {
        let bend = max(0, bend), soft = wide * 0.115
        let past = bend < soft ? bend * .pi : 2 * (bend + soft * (.pi / 2 - 1)), edge = past - grab
        // Near the end it isn't on its back any more, and then it's the edge that's under your finger.
        return min(edge, bend)
    }

    private static func smooth(_ part: Double) -> Double { let p = min(1, max(0, part)); return p * p * (3 - 2 * p) }

    /// Paper doesn't go through paper. A sheet that catches up with the next one pushes it along.
    private mutating func keepOrder() {
        let held = sheets.firstIndex { $0.page == hold?.page }
        /// The one you're holding stays where you've got it. Otherwise it's the one coming back that gives way.
        func givesWay(_ i: Int) -> Bool { held.map { i > $0 } ?? !sheets[i].over }
        for _ in sheets where zip(sheets.dropFirst(), sheets).contains(where: { $0.turn > $1.turn }) {
            for i in sheets.indices.dropFirst().reversed() where sheets[i].turn > sheets[i - 1].turn && !givesWay(i) { push(i - 1, with: sheets[i], over: true) }
            for i in sheets.indices.dropFirst() where sheets[i].turn > sheets[i - 1].turn && givesWay(i) { push(i, with: sheets[i - 1], over: false) }
        }
    }

    private mutating func push(_ i: Int, with other: Sheet, over: Bool) {
        sheets[i].turn = other.turn
        sheets[i].spin = over ? max(sheets[i].spin, other.spin) : min(sheets[i].spin, other.spin)
        sheets[i].hand.x = sheets[i].grab.x * cos(other.turn)
        (sheets[i].over, sheets[i].leaves) = (over, nil)
    }

    private mutating func land() -> [Landing] {
        var down: [Landing] = []
        while let first = sheets.first, hold?.page != first.page, first.over, first.stirred == nil, first.turn >= .pi - 0.004 {
            sheets.removeFirst()
            down.append(Landing(page: first.page, over: true, speed: first.fastest, last: isFlat))
        }
        while let last = sheets.last, hold?.page != last.page, !last.over, last.stirred.map({ $0.age > 1.17 }) ?? (last.turn <= 0.004) {
            sheets.removeLast()
            lying -= 1
            if last.stirred == nil { down.append(Landing(page: last.page, over: false, speed: last.fastest, last: isFlat)) }
        }
        return down
    }

    /// Whatever's in the air, put it down on the side it was going to. Nobody's left holding half a page.
    mutating func settle() {
        letGo(speed: .zero)
        lying = top
        (sheets, queue) = ([], [])
    }
}
