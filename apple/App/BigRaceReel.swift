import SwiftUI

/// Everything that's happening on the track. The engine says where they've got to thirty times a second, and somebody's looking sixty times a second,
/// so this keeps them going in between, and remembers where every drum landed.
@MainActor
final class RaceReel {
    struct Light: Equatable { let tint: UInt32, remote: Bool }
    struct Runner {
        let id: Int, lane: Int
        var riders: [Int] = [], lights: [Light] = []
        /// How far he's got, out of one, and how far that is along the straight.
        var far = 0.0, x = 0.0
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

    private(set) var runners: [Runner] = []
    private(set) var camera = RaceCamera()
    private(set) var clock = 0.0
    private(set) var lamps: [Double] = [], opened: Double?
    private(set) var won: Double?, winner: Int?
    /// Somebody's asked for less moving about, so the camera stays by the post and they come to it.
    private(set) var still = false
    private var told = 0.0, race = -1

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
        if derby.raceNumber != race || derby.runners.map(\.id) != runners.map(\.id) || (derby.phase == .paddock && opened != nil) {
            race = derby.raceNumber
            runners = derby.runners.enumerated().map { i, one in Runner(id: one.id, lane: min(i, 5), start: Double((one.id * 29 + i * 11) % 64)) }
            (camera, lamps, opened, won, winner, clock) = (RaceCamera(), [], nil, nil, nil, now)
        }
        for (i, one) in derby.runners.enumerated() where i < runners.count {
            let backing = one.supporterIDs.compactMap { id in people.first { $0.id == id } }
            // Somebody who's gone home is still up there, but their light's out.
            if !backing.isEmpty { runners[i].riders = backing.prefix(4).map(\.nounDay) } else if runners[i].riders.isEmpty || derby.phase == .paddock { runners[i].riders = [one.jockeyDay] }
            let lights = backing.map { Light(tint: $0.colorHex, remote: $0.isHost) }
            if lights != runners[i].lights { runners[i].lights = lights }
            if one.cheerEnergy > runners[i].energy + 0.004 { runners[i].beats += one.cheerEnergy - runners[i].energy }
            (runners[i].heard, runners[i].speed, runners[i].energy) = (one.progress, one.speed, one.cheerEnergy)
        }
        if derby.phase == .countdown || (derby.phase == .racing && opened == nil) {
            while lamps.count < min(3, 4 - derby.countdown) {
                // They sit up when their light comes on.
                for i in runners.indices where i / 2 == lamps.count { runners[i].beat = 1 }
                lamps.append(now)
            }
        }
        if derby.phase == .racing, opened == nil {
            opened = now - derby.elapsed
            // Somebody's come back to it in the middle.
            if derby.elapsed > 0.2 { for i in runners.indices { runners[i].far = derby.runners[i].progress }; place(); camera.cut(noses) }
            if still { camera = .post }
        }
        told = now
        if winner == nil, let first = derby.winnerHorseID, let i = runners.firstIndex(where: { $0.id == first }) {
            (winner, won) = (first, now)
            // Back to the moment his nose got there.
            let one = derby.runners[i], over = max(0, one.progress - 1) / max(one.speed, 0.001)
            // Two can get there between one word and the next. Whoever it says won, his nose is in front.
            for j in runners.indices { runners[j].far = min(derby.runners[j].progress - derby.runners[j].speed * over, j == i ? 1 : 0.9995) }
            place()
            if still { camera = .post } else if camera.off(noses, row: 1 - swing) > 200 { camera.cut(noses, row: 1 - swing) }
        }
    }
    var noses: [RaceCamera.Nose] { runners.map { .init(x: $0.x, scale: $0.scale, over: over($0), long: $0.long) } }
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
        reach(for: time)
        come(closer: time)
    }

    private func place() {
        let lead = evening
        lean = 0.24 - 0.127 * lead * lead * lead
        // If the camera's staying where it is, there's less room behind them until they've come some of the way.
        let first = still ? RaceCamera.course - 640 * (1 - lead) : lead * RaceCamera.course, room = still ? min(1, 0.22 + 0.78 * lead) : 1
        for i in runners.indices { runners[i].x = first - room * RaceCamera.behind((lead - runners[i].far) * RaceCamera.course, late: lead) }
    }

    /// Nobody holds their phone up in front of somebody else if they can help it, or where somebody nearer's in front of it.
    private func reach(for time: Double) {
        /// `deep` is how far back it is, and it's only worth keeping clear of if it's somebody's who's here.
        struct Thing { let deep: Double, box: CGRect, dear: Bool }
        func nose(_ one: Runner) -> Double { one.scale * (one.x - camera.at) + over(one) }
        func phone(_ i: Int, _ one: Runner, _ aim: Double) -> CGRect {
            let q = one.square, it = RacePainter.held(i, of: min(8, one.lights.count), aim: aim)
            return CGRect(x: nose(one) - (42 - it.x) * q, y: Self.rows[one.lane] - (47 + it.up) * q, width: 6 * q, height: 10 * q)
        }
        var things: [Thing] = []
        for one in runners {
            let q = one.square, deep = Double(one.lane)
            for i in one.riders.indices {
                let at = RacePainter.sits(i, of: one.riders.count)
                things.append(Thing(deep: deep, box: CGRect(x: nose(one) - (37 + at.back) * q, y: Self.rows[one.lane] - (38 + at.up) * q, width: 18 * q, height: 18 * q), dear: !one.lights.isEmpty))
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
                    let phone = phone(i, one, aim)
                    for thing in some where thing.box.intersects(phone) {
                        let both = thing.box.intersection(phone)
                        bother += both.width * both.height / (phone.width * phone.height)
                    }
                }
                if bother < best.bother { best = (aim, bother) }
            }
            runners[k].want = best.aim
            runners[k].aim += min(4 * time, max(-4 * time, (best.aim - one.aim) * (1 - exp(-time / 0.1))))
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
    func lights(_ some: [PlayerIdentity]) -> [RaceReel.Light] { some.map { .init(tint: $0.colorHex, remote: $0.id == me.id) } }
}
