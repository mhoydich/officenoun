import QuartzCore
import SwiftUI

extension AirField {
    /// Runs the match. The rink says what happened, and this decides what it sounds, feels and looks like.
    @MainActor @Observable
    final class Umpire {
        /// Nobody's touched it for a second, or somebody's won. The way out's there.
        private(set) var alone = true
        /// The score, for anybody who can't see it.
        private(set) var said = ""

        @ObservationIgnored var calm = false // Reduce Motion
        @ObservationIgnored private(set) var rink = Rink(night: Rink.Night(day: 1))
        @ObservationIgnored private(set) var day = 0
        @ObservationIgnored private(set) var ground = Ground(size: .zero)
        /// The two people in the goals, and the owl.
        @ObservationIgnored private(set) var visitors: Rink.Both<Keeper>?
        @ObservationIgnored private(set) var owl: Keeper?

        // What the light goes by: what happened, and when.
        struct Knock { var at = -99.0, hard = 0.0 }
        struct Wave { let from: Rink.Spot, at: Double, hard: Double, tint: SIMD3<Float>, long: Bool }
        /// Somebody in a goal: who, since when, who had it before them, and where they've shuffled to.
        struct Standing { var owl = false, there = false, since = -99.0, wasOwl = false, was = false, shuffle = 0.0, look = 1.0, hit = -99.0, blink = 0.0 }
        @ObservationIgnored private(set) var waves: [Wave] = []
        @ObservationIgnored private(set) var rung: [Knock] = []
        @ObservationIgnored private(set) var struck = Rink.Both(near: Knock(), far: Knock())
        @ObservationIgnored private(set) var grip = Rink.Both(near: 0.0, far: 0.0)
        @ObservationIgnored private(set) var goalies = Rink.Both(near: Standing(), far: Standing())
        /// When each lens lights.
        @ObservationIgnored private(set) var lenses = Rink.Both(near: [Double](), far: [Double]())
        @ObservationIgnored private(set) var lamp = (on: false, since: -99.0)
        @ObservationIgnored private(set) var opened = -99.0
        @ObservationIgnored private(set) var won: (side: Rink.Side, since: Double)?
        @ObservationIgnored private(set) var chord = -99.0
        /// Tonight's rings only come out when somebody wants to play.
        @ObservationIgnored private(set) var glass = 0.0
        /// How much of the middle line is making room for the way out.
        @ObservationIgnored private(set) var gap = 0.0
        /// Where the puck is to the hair, and where it's just been.
        @ObservationIgnored private(set) var puck = Rink.Spot.zero
        @ObservationIgnored private(set) var tail = [Rink.Spot](repeating: .zero, count: 4)

        @ObservationIgnored private let folder: URL
        @ObservationIgnored private let roster: Roster
        @ObservationIgnored private let band: Band
        @ObservationIgnored private let touch = Touch()
        @ObservationIgnored private var awake = false
        /// The time, as of the last frame. There isn't any other.
        @ObservationIgnored private var now = 0.0
        @ObservationIgnored private var fresh = true
        @ObservationIgnored private var owed = 0.0
        @ObservationIgnored private var fingers = Rink.Both(near: false, far: false)
        /// Where somebody's put a finger down for another match before the bow was over. They don't have to do it twice.
        @ObservationIgnored private var waiting = Rink.Both<Rink.Spot?>(near: nil, far: nil)
        @ObservationIgnored private var quiet = 0.0
        /// When the phone was last asked for the sound.
        @ObservationIgnored private var asked = 0.0
        @ObservationIgnored private var foot = 0
        /// Sounds and notes that haven't been got out yet.
        @ObservationIgnored private var packed: [String] = []
        @ObservationIgnored private var notes: [Double] = []
        /// How long a goal takes to get to the other end, and how long a ripple lasts.
        static let crossing = 0.78, ripple = 1.3
        /// How far along the goal their glasses get.
        private static let wide = 52.0
        /// Which night it is. Films can say it's another one.
        static var tonight = { OfficeCalendar.day(at: .now) }

        /// Nothing happens in here until it's opened, because SwiftUI makes a lot of these and keeps one.
        init(folder: URL, roster: Roster) {
            self.folder = folder
            self.roster = roster
            band = Band(folder: folder.appendingPathComponent("Sounds", isDirectory: true))
            waves.reserveCapacity(8)
        }

        // MARK: Coming and going

        func lay(_ ground: Ground) {
            guard ground != self.ground, ground.size.width > 0 else { return }
            self.ground = ground
            // Somebody's won and they're holding it up to show you. Leave it be.
            if rink.phase == .dark { tonight() }
        }

        func open() {
            guard !awake else { return }
            awake = true
            fresh = true
            packed = ["off", "hoot", "step-0", "step-1", "step-2", "step-3", "knock"]
            band.start()
            band.play("on", 0.4, after: 0.35)
            tonight()
        }

        func close() {
            guard awake else { return }
            awake = false
            fingers = Rink.Both(near: false, far: false)
            rink.pause()
            band.stop()
        }

        /// New rings and new people at midnight, but not in the middle of a match. The same if somebody turns the phone on its side.
        private func tonight() {
            let today = Self.tonight(), busy = if case .over = rink.phase { false } else { rink.phase != .dark }
            guard ground.size.width > 0, !busy, rink.end != ground.end || today != day else { return }
            if today != day {
                // Yesterday's, or whoever was last in with glasses you could tell from today's in the dark.
                let near = Keeper.visitor(on: today, roster), lately = (1...9).lazy.map { [roster] in Keeper.visitor(on: today - $0, roster) }
                visitors = Rink.Both(near: near, far: lately.first { !$0.clashes(with: near) } ?? .visitor(on: today - 1, roster))
                owl = owl ?? .owl(folder)
            }
            day = today
            rink = Rink(night: Rink.Night(day: today, end: ground.end), end: ground.end)
            rung = rink.night.rings.map { _ in Knock() }
            notes = rink.night.rings.map(\.key) + [0, 4, 7, 12, 14, 16, 19, 21].map { rink.night.home + 24 + $0 }
            wipe()
            sayScore()
        }

        /// The first of each sound takes a moment to get out, so they come out one a frame, before anybody wants them.
        private func unpack() {
            if let name = packed.popLast() { band.warm([name]) } else if let key = notes.popLast() { band.glass(key, 0.0001) }
        }

        // MARK: Fingers

        func land(_ side: Rink.Side, at spot: Rink.Spot) {
            tonight()
            let before = rink.phase
            fingers[side] = true
            rink.land(side, at: spot)
            if case .serving(_, _, 0) = rink.phase, rink.phase != before { begin(side, at: spot) }
            if alone, !finished { alone = false }
            waiting[side] = finished ? spot : nil
        }

        /// Another of their fingers has got the ring.
        func take(_ side: Rink.Side, at spot: Rink.Spot) { rink.take(side, at: spot) }

        private var finished: Bool { if case .over = rink.phase { true } else { false } }

        func move(_ side: Rink.Side, to spot: Rink.Spot) {
            fingers[side] = true
            if waiting[side] != nil { waiting[side] = spot }
            rink.move(side, to: spot)
        }

        func lift(_ side: Rink.Side) {
            fingers[side] = false
            waiting[side] = nil
            rink.lift(side)
        }

        /// Nobody's got any points and nobody's won.
        private func wipe() {
            lenses = Rink.Both(near: [], far: [])
            won = nil
        }

        private func begin(_ side: Rink.Side, at spot: Rink.Spot) {
            wipe()
            wave(spot, 0.45, color(side))
            knock(rink.night.home + 12, 0.4, spot)
            touch.feel(Touch.step)
            sayScore()
        }

        // MARK: Time

        /// Everything up to now. However often the screen's drawn, the rink gets the same beats.
        func run(to time: CFTimeInterval) {
            guard awake else { return }
            if fresh { (now, opened, fresh) = (time, time + 0.35, false) }
            let gone = min(0.1, max(0, time - now))
            now = time
            guard gone > 0 else { return }
            // The phone stops the sound for a call, or when the headphones come out. Asking for it back can take a moment, so not every frame.
            if now > asked + 1 {
                asked = now
                band.carryOn()
            }
            unpack()
            owed += gone / Rink.beat
            let beats = Int(owed + 0.2)
            owed -= Double(beats)
            let was = rink.phase
            rink.run(beats)
            for news in rink.hearNews() { hear(news) }
            if rink.phase == .dark, was != .dark { goneHome() }
            // That's the bow over. Whoever lost goes first.
            if case .over(let side, Rink.bow...) = rink.phase { for next in [side.other, side] { if let spot = waiting[next] { land(next, at: spot) } } }
            sit()
            shuffle(gone)
            follow(gone)
            hum()
            let touched = fingers.near || fingers.far
            quiet = touched ? 0 : quiet + gone
            // Whoever's won is waving their hands about, and the way out's there anyway.
            let nobody = finished || (!touched && (alone || quiet > 1.2))
            if alone != nobody { alone = nobody }
            glass += ((rink.phase == .dark ? 0 : 1) - glass) * (1 - exp(-gone * 3))
            gap += ((alone ? 1 : 0) - gap) * (1 - exp(-gone * (alone ? 5 : 16)))
            waves.removeAll { now - $0.at > ($0.long ? 1.6 : Self.ripple) }
        }

        /// Between two beats it's a bit further on, and its tail is a bit further back.
        private func follow(_ gone: Double) {
            puck = rink.puck.at
            if rink.phase == .playing { puck += rink.puck.speed * (owed * Rink.beat * rink.pace) }
            var ahead = puck
            for i in tail.indices {
                tail[i] += (ahead - tail[i]) * (1 - exp(-gone * 70))
                ahead = tail[i]
            }
            for side in Rink.Side.allCases {
                // With nobody there, there's one waiting for them.
                let held = rink.hands[side] == nil ? 0.45 : fingers[side] || rink.seats[side] == .owl ? 1 : 0.4
                grip[side] += (held - grip[side]) * (1 - exp(-gone * 9))
            }
        }

        // MARK: People

        func color(_ side: Rink.Side) -> SIMD3<Float> {
            let keeper = rink.seats[side] == .owl ? owl : visitors?[side]
            return keeper.map { ($0.left + $0.right) / 2 } ?? SIMD3(1, 0.9, 0.7)
        }

        /// There's a visitor stood in each goal, unless the owl's playing at that end. They come once the light's on.
        private func sit() {
            guard now > opened + 0.3 else { return }
            for side in Rink.Side.allCases {
                let before = goalies[side], owl = rink.seats[side] == .owl
                guard !before.there || owl != before.owl else { continue }
                goalies[side].wasOwl = before.owl
                goalies[side].was = before.there
                goalies[side].owl = owl
                goalies[side].there = true
                goalies[side].since = now
                goalies[side].blink = now + 1.4
            }
        }

        /// They get their glasses in front of it, and never once stop it.
        private func shuffle(_ gone: Double) {
            for side in Rink.Side.allCases {
                let way = side.way, at = rink.puck.at * way, speed = rink.puck.speed * way
                var want = at.x * 0.22, quick = 90.0
                if rink.phase == .playing, speed.y > 90, at.y > -40 {
                    let time = max(0, (rink.end - at.y) / speed.y)
                    want = at.x + speed.x * min(time, 0.7)
                    quick = time < 0.3 ? 900 : 200
                } else if rink.phase != .playing { want = 0 }
                let step = min(Self.wide, max(-Self.wide, want)) - goalies[side].shuffle
                if !calm { goalies[side].shuffle += min(quick * gone, max(-quick * gone, step)) }
                if abs(at.x - goalies[side].shuffle) > 12 { goalies[side].look = at.x > goalies[side].shuffle ? 1 : -1 }
                if now > goalies[side].blink + 0.12 { goalies[side].blink = now + .random(in: 2.2...5.6) }
            }
        }

        // MARK: What it sounds, feels and looks like

        private func ear(_ spot: Rink.Spot) -> Float { Float(max(-0.85, min(0.85, spot.x / 200))) }

        private func wave(_ spot: Rink.Spot, _ hard: Double, _ tint: SIMD3<Float>, long: Bool = false) {
            if waves.count >= 8 { waves.removeFirst() }
            waves.append(Wave(from: spot, at: now, hard: hard, tint: tint, long: long))
        }

        private func step(_ volume: Double, _ spot: Rink.Spot, bend: Double = 1) {
            foot = (foot + 1) % 4
            band.play("step-\(foot)", Float(volume), bend: bend, side: ear(spot))
        }

        /// Something soft on something hard. The glass goes on for seconds and this doesn't, so it's what gets hit the most.
        private func knock(_ key: Double, _ volume: Double, _ spot: Rink.Spot) {
            band.play("knock", Float(volume), bend: pow(2, (key - 60) / 12), side: ear(spot))
        }

        private func hear(_ news: Rink.News) {
            let home = rink.night.home, warm = SIMD3<Float>(1, 0.72, 0.36)
            switch news {
            case .lamp(let at):
                lamp = (true, now)
                wave(at, 0.3, warm)
                band.play("on", 0.55, side: ear(at))
                touch.feel(Feel.lamp())
            case .hand(let side, let at, let hard):
                struck[side] = Knock(at: now, hard: hard)
                wave(at, 0.18 + 0.6 * hard, color(side))
                knock(home + (side == .near ? 12 : 7), 0.2 + 0.6 * hard, at)
                step(0.2 + 0.4 * hard, at, bend: 1.25)
                touch.feel(Feel.knock(rink.seats[side] == .owl ? hard * 0.6 : hard))
            case .ring(let i, let at, let hard):
                rung[i] = Knock(at: now, hard: hard)
                wave(at, 0.2 + 0.6 * hard, warm)
                band.glass(rink.night.rings[i].key, Float(0.4 + 0.8 * hard), side: ear(at))
                knock(rink.night.rings[i].key, 0.05 + 0.15 * hard, at)
                touch.feel(Feel.ringing(hard))
            case .wall(let at, let hard):
                wave(at, 0.08 + 0.45 * hard, warm)
                step(0.2 + 0.7 * hard, at, bend: 0.9)
                touch.feel(Feel.cushion(hard))
            case .goal(let by, let at):
                goal(by, at)
            case .won(let by):
                win(by)
            case .owlCame, .owlWent:
                step(0.5, .zero)
                step(0.4, .zero, bend: 1.2)
                if case .owlWent = news { touch.feel(Feel.hopOff) }
                sayScore()
            }
        }

        private func goal(_ by: Rink.Side, _ at: Rink.Spot) {
            let home = rink.night.home, score = rink.score[by], owl = rink.seats[by] == .owl
            lamp = (false, now)
            chord = now
            goalies[by.other].hit = now
            if !calm { goalies[by.other].shuffle = min(Self.wide, max(-Self.wide, at.x * by.other.way)) }
            wave(at, 1, color(by), long: true)
            for (i, step) in [24.0, 28, 31, 36].enumerated() { band.glass(home + step, 0.75, side: ear(at), after: Double(i) * 0.045) }
            if owl { band.play("hoot", 0.9, after: 0.3) }
            // It goes the whole way up the field, and lights a lens when it gets there.
            lenses[by].append(now + Self.crossing)
            band.glass(home + 36 + Rink.Night.note(score - 1), 0.6, after: Self.crossing)
            touch.feel(Feel.goal(after: Self.crossing))
            sayScore(spoken: true)
        }

        private func win(_ by: Rink.Side) {
            let start = Self.crossing + 0.5
            won = (by, now + start)
            band.play("on", 0.9, after: start)
            touch.feel(Feel.lamp(after: start))
            // Tonight's rings, from the lowest to the highest, all on their own.
            for (i, ring) in rink.night.rings.indices.sorted(by: { rink.night.rings[$0].key < rink.night.rings[$1].key }).enumerated() {
                let after = start + 0.35 + Double(i) * 0.13
                rung[ring] = Knock(at: now + after, hard: 0.9)
                band.glass(rink.night.rings[ring].key, 0.8, side: ear(rink.night.rings[ring].at), after: after)
            }
        }

        /// They've left it on the table and gone home.
        private func goneHome() {
            lamp = (false, now)
            wipe()
            band.play("off", 0.5)
            sayScore()
        }

        /// It hums while it's moving, higher the faster it goes, from the side it's on. Still is silent.
        private func hum() {
            let speed = rink.phase == .playing ? rink.puck.speed.length * rink.pace : 0
            let volume = speed < 6 ? 0 : 0.014 + 0.05 * pow(speed / Rink.quick, 0.8)
            band.hum(rink.night.home + 12 + 8 * log2(1 + speed / 250), Float(volume), side: ear(puck))
        }

        private func sayScore(spoken: Bool = false) {
            let far = rink.seats.far == .owl ? "the owl" : "the far side", near = rink.seats.near == .owl ? "the owl" : "the near side"
            switch rink.phase {
            case .dark: said = "Waiting for somebody"
            case .over(let side, _): said = "\(side == .near ? near : far) won, \(rink.score[side]) to \(rink.score[side.other])"
            default: said = "\(near) \(rink.score.near), \(far) \(rink.score.far)"
            }
            if spoken { AccessibilityNotification.Announcement(said).post() }
        }
    }
}
