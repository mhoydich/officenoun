import SwiftUI

/// Everything that's happening on the track. The engine says where they've got to thirty times a second, and somebody's looking sixty times a second,
/// so this keeps them going in between, and remembers where every drum landed.
@MainActor
final class RaceReel {
    struct Light: Equatable { let tint: UInt32, remote: Bool }
    struct Runner {
        let id: Int
        /// Nought's the nearest.
        fileprivate(set) var lane: Int
        var riders: [Int] = [], lights: [Light] = []
        /// How far he's got, out of one, and how far that is along the straight.
        var far = 0.0, x = 0.0
        /// Where he stands in the gate, which isn't quite level with the rest of them, and how far off the ground he is if he's on his way over.
        var stood = 0.0, off = 0.0
        fileprivate var over: (from: Double, to: Double, since: Double)?
        var loud = 0.0, beat = 0.0
        /// Which way whoever's on him is holding their phone, and which way they've decided to.
        var aim = 0.0, want = 0.0
        /// How far he is into his stride when he starts, so they're not all in step.
        let start: Double
        var rings: [Ring] = []
        fileprivate var heard = 0.0, speed = 0.0, energy = 0.0, beats = 0.0

        var square: Double { RaceReel.squares[lane] }
        /// From his nose to the back of the last of them.
        var long: Double { RaceReel.long(riders.count) * square }
        var scale: Double { RaceReel.scale(RaceReel.rows[lane]) }
        /// In his own squares, so his feet keep up with the ground.
        var gone: Double { x * scale / square + start }
    }
    /// One for every time a thumb comes down. The phone does the same.
    struct Ring { let x: Double, born: Double, much: Double }
    nonisolated static let ringing = 0.5

    /// The first lane's along the rail that's nearest you.
    nonisolated static let squares: [Double] = [8, 8, 7, 7, 6, 6]
    /// How far down the sheet each of them runs, and how big things are that far down. It's the same amount smaller for every unit up, so a straight line across the track stays straight.
    nonisolated static let rows: [Double] = [1004, 884, 773, 672, 582, 502]
    nonisolated static func long(_ riders: Int) -> Double { riders < 2 ? 42 : 54 }
    nonisolated static func scale(_ row: Double) -> Double { 6.0 / 7 + (row - 502) / 502 * 2 / 7 }
    /// Where their noses are in the gate, with this many people on each of them, and which way they're holding their phones. The more of you there are on one, the more room he gets, so nobody's face is behind the next horse along.
    static func gate(_ on: [Int]) -> [(nose: Double, aim: Double)] {
        func even(_ lane: Int) -> Double { 960 - scale(rows[lane]) * RaceCamera.gate + RacePainter.apart * (Double(lane) - 2.5) + RacePainter.room(on[0], Double(lane)) }
        guard on.count == 6 else { return on.indices.map { (even($0), 0) } }
        /// However far their phones stick out past his nose.
        func out(_ i: Int) -> Double { squares[i] * (on[i] > 3 ? 9 : on[i] > 1 ? 4 : 0) }
        // From his nose to the back of the last face, and the phones on the one before. If nobody chose him it doesn't matter so much.
        let need: [Double] = (1..<6).map { i in out(i - 1) + squares[i] * (on[i] > 1 ? 51 : on[i] > 0 ? 37 : 24) }
        // They shuffle along until there's room, or until everybody's as short of it as everybody else. The two on the ends stay where they are.
        var at = on.indices.map(even)
        at[5] -= out(5)
        for _ in 0..<120 {
            for i in 1..<6 {
                let push = max(0, need[i - 1] - at[i] + at[i - 1]) * 0.3
                if i > 1 { at[i - 1] -= push }
                if i < 5 { at[i] = min(at[i] + push, even(i) + 150) }
            }
        }
        return on.indices.map { i in (at[i], i < 5 && (on[i + 1] > 1 || at[i + 1] - at[i] < need[i] - 1) ? 0.375 : 0) }
    }

    /// The nearest one first.
    private(set) var runners: [Runner] = []
    /// Where everybody is in the gate, so their names can be over them.
    struct Place: Equatable { let id: Int, nose: Double, aim: Double }
    private(set) var places: [Place] = []
    /// How many were on the nearest one when they lined up.
    private(set) var near = 1
    private(set) var camera = RaceCamera()
    private(set) var clock = 0.0
    private(set) var lamps: [Double] = [], opened: Double?
    private(set) var won: Double?, winner: Int?
    /// Somebody's asked for less moving about, so the camera stays by the post and they come to it.
    private(set) var still = false
    private var told = 0.0, looked = 0.0, race = -1, field: [Int] = [], stood: [Int] = []

    /// How far round the camera's come since the gate. In the gate it's looking at them all in a row.
    var swing: Double { still ? (opened == nil ? 0 : 1) : round(0, 1.25) }
    /// And how much of that row's left. It goes slowly, so they've had time to get away from each other, and some of it never goes, so when they're level you can still see who's who.
    var row: Double { 1 - (1 - lean * 2) * swing - lean * settled }
    private var settled: Double { still ? swing : round(0.6, 4.5) }
    /// By the time they're home the camera's square with the post. The line goes straight up and down, so a nose that's on it looks as if it is.
    private(set) var lean = 0.24
    private func round(_ from: Double, _ to: Double) -> Double { opened.map { Self.ease((clock - $0 - from) / (to - from)) } ?? 0 }
    nonisolated static func ease(_ time: Double) -> Double { let t = min(1, max(0, time)); return t * t * t * (t * (t * 6 - 15) + 10) }

    var front: Double { runners.lazy.map(\.x).max() ?? 0 }
    var evening: Double { min(1, max(0, runners.lazy.map(\.far).max() ?? 0)) }

    // MARK: What the engine says

    func hear(_ derby: DerbySnapshot, _ people: [PlayerIdentity], still: Bool = false, at now: Double) {
        self.still = still
        if derby.raceNumber != race || derby.runners.map(\.id) != field || (derby.phase == .paddock && opened != nil) {
            (race, field, stood, places) = (derby.raceNumber, derby.runners.map(\.id), [], [])
            runners = derby.runners.enumerated().map { i, one in Runner(id: one.id, lane: min(i, 5), start: Double((one.id * 29 + i * 11) % 64)) }
            (camera, lamps, opened, won, winner, clock) = (RaceCamera(), [], nil, nil, nil, now)
            // If the last one was close the camera finished right in on them, and it mustn't start the next one there.
            (closer, toward) = (1, 700)
        }
        for one in derby.runners {
            guard let i = runners.firstIndex(where: { $0.id == one.id }) else { continue }
            let backing = one.supporterIDs.compactMap { id in people.first { $0.id == id } }
            // Somebody who's gone home is still up there, but their light's out.
            if !backing.isEmpty { runners[i].riders = backing.prefix(4).map(\.nounDay) } else if runners[i].riders.isEmpty || derby.phase == .paddock { runners[i].riders = [one.jockeyDay] }
            let lights = backing.map { Light(tint: $0.isHost ? Big.remote : $0.colorHex, remote: $0.isHost) }
            if lights != runners[i].lights { runners[i].lights = lights }
            if one.cheerEnergy > runners[i].energy + 0.004 { runners[i].beats += one.cheerEnergy - runners[i].energy }
            (runners[i].heard, runners[i].speed, runners[i].energy) = (one.progress, one.speed, one.cheerEnergy)
        }
        if derby.phase == .countdown || (derby.phase == .racing && opened == nil) {
            if lamps.isEmpty { lineUp() }
            stand()
            while lamps.count < min(3, 4 - derby.countdown) {
                // They sit up when their light comes on.
                for i in runners.indices where i / 2 == lamps.count { runners[i].beat = 1 }
                lamps.append(now)
            }
        }
        if derby.phase == .racing, opened == nil {
            opened = now - derby.elapsed
            // Somebody's come back to it in the middle.
            if derby.elapsed > 0.2 { for i in runners.indices { runners[i].far = runners[i].heard }; place(); camera.cut(noses) }
            if still { camera = .post }
        }
        told = now
        if winner == nil, let first = derby.winnerHorseID, let i = runners.firstIndex(where: { $0.id == first }) {
            (winner, won) = (first, now)
            // Back to the moment his nose got there.
            let over = max(0, runners[i].heard - 1) / max(runners[i].speed, 0.001)
            // Two can get there between one word and the next. Whoever it says won, his nose is in front.
            for j in runners.indices { runners[j].far = min(runners[j].heard - runners[j].speed * over, j == i ? 1 : 0.9995) }
            place()
            if still { camera = .post } else if camera.off(noses, row: 1 - swing) > 200 { camera.cut(noses, row: 1 - swing) }
        }
    }
    var noses: [RaceCamera.Nose] { runners.map { .init(x: $0.x - $0.stood * (1 - swing), scale: $0.scale, over: over($0), long: $0.long) } }
    private func over(_ one: Runner) -> Double { RacePainter.apart * lean * (1 + (1 - settled) * swing) * (Double(one.lane) - 2.5) }

    // MARK: What there is to see

    func step(to now: Double) {
        // If something's held it up it goes to wherever they've got to, and carries on from there.
        let gone = max(0, now - clock), time = min(0.1, gone), late = gone > 0.25
        clock = max(clock, now)
        guard won == nil, time > 0 else { return }
        for i in runners.indices {
            var one = runners[i]
            one.beat *= exp(-time / 0.13)
            if !one.lights.isEmpty { one.aim += min(4 * time, max(-4 * time, (one.want - one.aim) * (1 - exp(-time / 0.1)))) }
            if let way = one.over {
                let much = min(1, (clock - way.since) / 0.34)
                one.stood = way.from + (way.to - way.from) * Self.ease(much)
                one.off = abs(way.to - way.from) > 5 ? (2 * sin(.pi * much)).rounded() : 0
                if much == 1 { one.over = nil }
                if opened == nil { one.x = one.stood }
            }
            if opened != nil {
                one.far += one.speed * time
                one.far += (one.heard + one.speed * min(0.1, now - told) - one.far) * (late ? 1 : 1 - exp(-time / 0.09))
                one.loud += (one.energy - one.loud) * (1 - exp(-time / (one.energy > one.loud ? 0.05 : 0.3)))
                one.rings.removeAll { clock - $0.born > Self.ringing }
                if one.beats > 0, clock - (one.rings.last?.born ?? 0) > 0.08 {
                    one.beat = 1
                    one.rings.append(Ring(x: one.x - 17 * one.square / one.scale, born: clock, much: min(1, 0.6 + one.beats * 4)))
                    one.beats = 0
                }
            }
            runners[i] = one
        }
        guard opened != nil else { return }
        place()
        if !still { if late { camera.cut(noses, row: 1 - swing) } else { camera.follow(noses, row: 1 - swing, for: time) } }
        reach()
        come(closer: time)
    }

    private func place() {
        let lead = evening
        lean = still ? 0.113 : 0.24 - 0.127 * lead * lead * lead
        // If the camera's staying where it is, they're slow to begin with and quicker towards the post, and the gaps only open as fast as that. Otherwise whoever's losing would be running backwards.
        let near = exp(2 * lead - 2), first = still ? RaceCamera.course - 971 * (1 - near) : lead * RaceCamera.course, room = still ? 0.555 * near : 1
        for i in runners.indices {
            // And the further away they are the further along they start, the way runners do on a bend, so they're not all on top of each other.
            let more = still ? 50 * Double(i) * (1 - near) : runners[i].stood * (1 - swing)
            runners[i].x = first - room * RaceCamera.behind((lead - runners[i].far) * RaceCamera.course, late: still ? 1 : lead) + more
        }
    }

    /// The way you'd line up for a photograph. Anybody who's riding on their own is at the front, then the ones with a few of you on, and the ones nobody chose are at the back, where they're not in front of anybody.
    private func lineUp() {
        func row(_ one: Runner) -> (Int, Int) { one.lights.isEmpty ? (9, -one.lane) : (one.lights.count, one.lane) }
        runners.sort { row($0) < row($1) }
        for i in runners.indices { runners[i].lane = min(i, 5) }
        near = runners.first?.riders.count ?? 1
    }

    /// They're all in their places, with their phones up, before the first lamp comes on. If somebody gets on after that, they hop over to make room.
    private func stand() {
        let on = runners.map(\.lights.count)
        guard on != stood else { return }
        let paint = RacePainter(reel: self, spill: 0), late = !places.isEmpty && !still
        (stood, places) = (on, zip(runners, Self.gate(on)).map { Place(id: $0.id, nose: $1.nose, aim: $1.aim) })
        for (i, his) in places.enumerated() {
            let to = (his.nose - paint.across(0, Double(i))) / runners[i].scale
            runners[i].want = his.aim
            if late { runners[i].over = (runners[i].stood, to, clock) } else { (runners[i].stood, runners[i].x, runners[i].aim) = (to, to, his.aim) }
        }
    }

    /// Nobody holds their phone up in front of somebody else if they can help it, or where somebody nearer's in front of it.
    private func reach() {
        // Fifteen times a second's often enough to look for a gap.
        guard clock - looked > 0.06 else { return }
        looked = clock
        /// `deep` is how far back it is, and it's only worth keeping clear of if it's somebody's who's here.
        struct Thing { let deep: Double, box: CGRect, dear: Bool; var worth = 1.0 }
        let paint = RacePainter(reel: self, spill: 0)
        func nose(_ one: Runner) -> Double { paint.across(one.x, Double(one.lane)) }
        func foot(_ one: Runner) -> Double { paint.down(Double(one.lane)) }
        func phone(_ i: Int, _ one: Runner, _ aim: Double) -> CGRect {
            let q = one.square, it = RacePainter.held(i, of: min(8, one.lights.count), aim: aim)
            return CGRect(x: nose(one) - (42 - it.x) * q, y: foot(one) - (47 + it.up) * q, width: 6 * q, height: 10 * q)
        }
        /// From their shoulder to the corner of it, in three pieces.
        func arm(_ i: Int, _ one: Runner, _ aim: Double) -> [CGRect] {
            let q = one.square, many = min(8, one.lights.count), from = RacePainter.held(i, of: many), to = phone(i, one, aim)
            let x = nose(one) - (53 - from.x) * q, y = foot(one) - (27 + from.up) * q, along = (to.minX - x) / 3, high = (y - to.maxY) / 3
            return (0..<3).map { k in CGRect(x: x + along * Double(k), y: y - high * Double(k + 1), width: max(3 * q, along), height: high) }
        }
        var things: [Thing] = []
        for one in runners {
            let q = one.square, deep = Double(one.lane)
            for i in one.riders.indices {
                // Whoever's behind somebody has only got this side of their face showing, so it's worth more.
                let at = RacePainter.sits(i, of: one.riders.count), side = i % 2 == 1
                things.append(Thing(deep: deep, box: CGRect(x: nose(one) - (37 + at.back) * q, y: foot(one) - (38 + at.up) * q, width: (side ? 12 : 18) * q, height: 18 * q), dear: !one.lights.isEmpty, worth: side ? 2 : 1))
            }
            for i in one.lights.indices.prefix(8) { things.append(Thing(deep: deep - 0.1, box: phone(i, one, one.aim), dear: true)) }
        }
        for (k, one) in runners.enumerated() where !one.lights.isEmpty {
            let mine = Double(one.lane), some = things.filter { $0.deep >= mine ? $0.dear : $0.deep < mine - 0.5 }
            var best = (aim: 0.0, bother: Double.infinity)
            for aim in stride(from: -0.75, through: 1, by: 0.125) {
                // They'd sooner keep still, and they'd sooner have it halfway.
                var bother = 0.05 * abs(aim) + 0.1 * abs(aim - one.want)
                for i in one.lights.indices.prefix(8) {
                    let phone = phone(i, one, aim), whole = phone.width * phone.height
                    for thing in some where thing.box.intersects(phone) {
                        let both = thing.box.intersection(phone)
                        bother += thing.worth * both.width * both.height / whole
                    }
                    // And their arm's in the way as well.
                    for piece in arm(i, one, aim) { for thing in some where thing.deep >= mine && thing.box.intersects(piece) {
                        let both = thing.box.intersection(piece)
                        bother += 0.7 * thing.worth * both.width * both.height / whole
                    } }
                }
                if bother < best.bother { best = (aim, bother) }
            }
            runners[k].want = best.aim
        }
    }

    /// When there's nothing in it at the end, it goes in closer, as long as nobody with a light goes out of the picture.
    private(set) var closer = 1.0, toward = 700.0
    private func come(closer time: Double) {
        guard !still, evening > 0.8, runners.count > 1 else { closer = 1; return }
        let order = runners.sorted { $0.x > $1.x }, gap = order[0].x - order[1].x
        var want = 1 + 0.15 * Self.ease(1.35 - gap / 260) * Self.ease((evening - 0.82) / 0.14)
        for one in runners where !one.lights.isEmpty {
            let tail = 960 + one.scale * (one.x - camera.at) + over(one) - one.long - 8 * one.square
            want = min(want, max(1, (Self.post - 24) / max(1, Self.post - tail)))
        }
        closer += (want - closer) * (1 - exp(-time / 0.4))
        toward += (min(780, max(650, (Self.rows[order[0].lane] + Self.rows[order[1].lane]) / 2 - 120)) - toward) * (1 - exp(-time / 0.5))
    }
    nonisolated static let post = 1500.0
}

extension Evening {
    /// Everybody who's behind this one and hasn't gone home.
    func behind(_ horse: Int?) -> [PlayerIdentity] {
        guard let one = world.derby.runners.first(where: { $0.id == horse }) else { return [] }
        return one.supporterIDs.compactMap(who)
    }
    func lights(_ some: [PlayerIdentity]) -> [RaceReel.Light] { some.map { .init(tint: light($0), remote: $0.id == me.id) } }
}
