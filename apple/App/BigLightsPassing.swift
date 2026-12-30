import SwiftUI

extension BigLights {
    /// How far along the front the light's got. The engine only says which window's sounding, and only when it changes, so this keeps time in between.
    /// It goes by the engine, a little at a time. It never goes backwards, and it won't get far past a window that hasn't sounded yet.
    struct Passing {
        /// Windows it's been past, all night. The sixteenth is the first one again.
        private var from = 0.0, since = 0.0, most = 0.0
        private(set) var pace = 0.0, going = false
        /// Whether it knows when the last window sounded, or only that it has.
        private var sure = true
        /// By the time a screen hears that a window's sounded, it's half a frame ago, more or less.
        private static let late = 1 / 120.0

        func place(at time: TimeInterval) -> Double { min(most, from + max(0, time - since) * pace) }

        /// `bpm` is what it was when the window sounded. The engine doesn't change its mind halfway to the next one, so nor does this.
        /// `already` is for when it was going before anybody looked. That one could have sounded a while ago, so it's the next one that counts.
        mutating func hear(_ step: Int, bpm: Int, at time: TimeInterval, already: Bool = false) {
            defer { sure = !already }
            let here = place(at: time), steps = Double(Plan.steps), speed = Double(bpm) / 15
            let off = (Double(step) + Self.late * speed - here).remainder(dividingBy: steps)
            guard going, abs(off) < 1.5, sure || off < 0 else {
                let next = here + (off < 0 ? off + steps : off)
                (from, since, pace, most, going) = (next, time, speed, next + 1.4, true)
                return
            }
            // It's never told quite on time. So it's nudged when that's all it is, and pushed when it isn't.
            (from, since, pace, most) = (here, time, speed * (1 + off * (abs(off) > 0.3 ? 0.8 : 0.25)), here + off + 1.4)
        }

        mutating func stop(at time: TimeInterval) {
            (from, since, pace, going) = (place(at: time), time, 0, false)
            most = from
        }
    }
}

extension BigLights {
    /// It isn't watched. Whoever wants to know the time asks it, sixty times a second.
    @MainActor final class Clock {
        private var passing = Passing()
        /// Which time along the street this lot started. There's a car the first time, and only now and then after that.
        private var first = 0
        /// Whoever was going by when it stopped. They don't stop, they're on their way home.
        private var last: (which: Int, place: Double, pace: Double)?
        /// Who this lot starts with. It's never the one who's still on their way.
        private var lead = 0
        /// When each window was last got to.
        private var got = Array(repeating: -99.0, count: Plan.steps)
        private(set) var stopped = -99.0

        func hear(_ step: Int, bpm: Int, at now: TimeInterval, already: Bool) {
            let started = !passing.going
            passing.hear(step, bpm: bpm, at: now, already: already)
            got[step] = now
            // Nobody turns up in the middle of the street, so the first one's the next one.
            if started { (first, lead) = (Int((passing.place(at: now) / 16).rounded(.up)), last.map { $0.which + 1 } ?? 0) }
        }
        func stop(at now: TimeInterval) {
            guard passing.going else { return }
            last = cars(at: now).last { $0.place > -1.4 }.map { ($0.which, $0.place, passing.pace) }
            passing.stop(at: now)
            stopped = now
        }

        /// How far along the light is.
        func place(at now: TimeInterval) -> Double { passing.place(at: now).truncatingRemainder(dividingBy: 16) }
        /// With less moving about, it doesn't travel. It goes down at one window as it comes up at the next.
        func level(_ step: Int, at now: TimeInterval) -> Double {
            let age = now - got[step], over = age - 1 / max(1, passing.pace)
            return age < 0 ? 0 : min(1, age / 0.06) * exp(-max(0, over) / 0.06)
        }
        /// Every car there is, and where it's got to.
        func cars(at now: TimeInterval) -> [(which: Int, place: Double)] {
            let here = passing.place(at: now), bar = Int((here / 16).rounded(.down))
            var all = last.map { [($0.which, $0.place + (now - stopped) * $0.pace)] } ?? []
            for bar in bar - 1...bar + 1 where passing.going && bar >= first && (bar - first) % 6 == 0 { all.append((lead + (bar - first) / 6, here - Double(bar) * 16)) }
            return all.filter { $0.1 > -4 && $0.1 < 20.5 }
        }
    }

    /// A light that comes and goes, and how long it takes over it.
    struct Fade {
        private var to: Double, from = 0.0, since = -99.0, over = 1.0
        init(_ to: Double) { self.to = to }
        func level(_ now: TimeInterval) -> Double { to + (from - to) * exp(-max(0, now - since) / over) }
        mutating func go(_ next: Double, over: Double, at now: TimeInterval) { if next != to { (from, since, to, self.over) = (level(now), now, next, over) } }
    }

    /// Where the remote's pointing. It's a torch, and you're across the street with it.
    @MainActor @Observable final class Torch {
        static let first = Place.window(4, 6)
        private(set) var at: Place?
        private(set) var last = first
        /// The last window it was on, and the one it was on when it went down to the street. That's the way back.
        private(set) var window = first
        private(set) var way = first
        /// Nobody's moved it for a while.
        private(set) var resting = false
        /// It's on its way somewhere.
        private(set) var busy = false
        @ObservationIgnored private var from = (first.middle, first.pool)
        @ObservationIgnored private var since = -99.0
        /// Somebody's pressing. It gives a little, so you can see that you have.
        @ObservationIgnored private var pushed = false
        @ObservationIgnored private var much = Fade(0.45)
        @ObservationIgnored private var away = Fade(0)
        @ObservationIgnored private var waits: Task<Void, Never>?

        func point(_ place: Place) {
            let now = CACurrentMediaTime()
            (from, since) = (spot(at: now, still: false), now)
            change {
                if case .window = place { window = place } else if last == window { way = window }
                (at, last) = (place, place)
            }
            stir()
        }
        func leave(_ place: Place) {
            guard at == place else { return }
            change { at = nil }
            stir()
        }
        func push(_ down: Bool) { pushed = down; stir() }
        private func stir() {
            change { resting = false }
            busy = true
            waits?.cancel()
            waits = Task { [weak self] in
                try? await Task.sleep(for: .seconds(0.7))
                if Task.isCancelled { return }
                self?.busy = false
                try? await Task.sleep(for: .seconds(9))
                if Task.isCancelled { return }
                self?.rest()
            }
        }
        private func rest() {
            change { (resting, busy) = (true, true) }
            waits = Task { [weak self] in
                try? await Task.sleep(for: .seconds(2))
                if !Task.isCancelled { self?.busy = false }
            }
        }
        private func change(_ change: () -> Void) {
            let now = CACurrentMediaTime()
            change()
            if at == nil || resting { much.go(0.45, over: 0.5, at: now) } else { much.go(pushed ? 0.55 : 1, over: pushed ? 0.03 : 0.07, at: now) }
            away.go(last == window ? 0 : 1, over: 0.12, at: now)
        }

        /// It gets there quickly, but you can see it go.
        func spot(at now: TimeInterval, still: Bool) -> (CGPoint, CGSize) {
            let part = still ? 1 : min(1, max(0, (now - since) / 0.17)), done = 1 - pow(1 - part, 3), to = (last.middle, last.pool)
            return (CGPoint(x: from.0.x + (to.0.x - from.0.x) * done, y: from.0.y + (to.0.y - from.0.y) * done),
                    CGSize(width: from.1.width + (to.1.width - from.1.width) * done, height: from.1.height + (to.1.height - from.1.height) * done))
        }
        func level(at now: TimeInterval) -> Double { much.level(now) }
        /// Whether it's down on the street, instead of at the window it was at before.
        func away(at now: TimeInterval) -> Double { away.level(now) }
    }

    /// What a light looks like when it lands. Only how much of it there is matters: the colour's whatever it lands on.
    @MainActor enum Beam {
        static let size = CGSize(width: 480, height: Moving.tall)
        /// Somebody's headlights, going by. There's less of it the higher up you look, and it's widest on the road.
        static let passing: CGImage? = BigSoft.paint(Int(size.width) / 2, Int(size.height) / 2) { x, y in
            let street = Double(Plan.size.height / size.height), up = max(0, 1 - y / street), down = max(0, (y - street) / (1 - street))
            let wide = 0.15 + 0.035 * up + 0.09 * down, dx = (x - 0.5) / wide
            return (.one, max(0, exp(-dx * dx) - 0.012) * (y < street ? 0.95 - 0.45 * up : 0.95 * (1 - down * down)))
        }
        /// The one in your hand. It's the same all over until you get to the edge, the way a good torch is, and then there's a bit that gets away.
        static let torch: CGImage? = BigSoft.paint(330, 310) { x, y in
            let far = 2 * ((x - 0.5) * (x - 0.5) + (y - 0.5) * (y - 0.5)).squareRoot(), edge = min(1, max(0, (0.72 - far) / 0.16))
            return (.one, 0.84 * edge * edge * (3 - 2 * edge) + 0.16 * max(0, 1 - far * far))
        }
        /// The same one, a long way down the road. It lands at an angle, so it hasn't got an edge.
        static let puddle: CGImage? = BigSoft.paint(560, 200) { x, y in
            let far = 2 * ((x - 0.5) * (x - 0.5) + (y - 0.5) * (y - 0.5)).squareRoot()
            return (.one, max(0, exp(-3.2 * pow(far, 1.9)) - 0.041))
        }
        /// It's the only cold light there is out here.
        static let cold: UInt32 = 0xd6e4ff

        /// The building and the street, but only as much of them as there's a light on. It doesn't matter how the light moves: the building stays where it is.
        static func shine(_ shape: CGImage?, at middle: CGPoint, _ size: CGSize, much: Double, cold: Double = 0, words: [Word: String], on page: GraphicsContext) {
            guard much > 0.01, let shape, let front = Front.lamplight, let road = Road.lamplight else { return }
            let box = CGRect(x: (middle.x - size.width / 2).rounded(), y: (middle.y - size.height / 2).rounded(), width: size.width.rounded(), height: size.height.rounded())
            var page = page
            page.clip(to: Path(box))
            page.opacity = min(1, much)
            page.drawLayer { layer in
                var inside = layer
                // The edge of it's never where the edge of a dot is, and what's left over would show.
                inside.clip(to: Path(box.insetBy(dx: 3, dy: box.height < Moving.tall ? 3 : 0)))
                if box.minY < Plan.foot { Glass.put(front, at: Plan.middle, on: inside) }
                if box.maxY > Plan.foot {
                    Glass.put(road, at: Road.middle, on: inside)
                    for word in Word.allCases {
                        guard let paint = Lettering.picture(words[word] ?? ""), case let spot = Lettering.box(paint, at: word.middle), spot.intersects(box) else { continue }
                        inside.draw(Image(decorative: paint, scale: 2), in: spot)
                    }
                }
                if cold > 0 { inside.fill(Path(box), with: .color(Color(rgb: Self.cold).opacity(cold))) }
                layer.blendMode = .destinationIn
                layer.draw(Image(decorative: shape, scale: 1), in: box)
            }
        }
    }

    /// Whatever's moving in front of the building: the light going along it, the torch, whoever's jumping, and the odd car. All of it's worked out from what time it is.
    struct Moving: View {
        let clock: Clock, house: House, torch: Torch, notes: Notes, roll: Roll
        let colors: [UUID: UInt32]
        let playing: Bool, still: Bool
        let words: [Word: String]
        let shut: Int?
        nonisolated static let top = Plan.roof, tall = Big.size.height - Plan.roof
        /// It goes a bit further than the sheet, for windows that are wider than a television.
        #if os(tvOS)
        private static let out: CGFloat = 0
        #else
        private static let out: CGFloat = 240
        #endif
        @State private var fading = false

        var body: some View {
            TimelineView(.animation(minimumInterval: 1 / 60, paused: !playing && !fading && !house.busy && !torch.busy && !notes.busy)) { _ in
                let now = CACurrentMediaTime()
                Canvas { page, size in
                    page.steady(size)
                    page.translateBy(x: Self.out, y: -Self.top)
                    draw(now, on: page)
                }
                .frame(width: Big.size.width + Self.out * 2, height: Self.tall)
            }
            .byItself()
            .position(x: Big.size.width / 2, y: Self.top + Self.tall / 2)
            .task(id: playing) {
                fading = true
                repeat { try? await Task.sleep(for: .seconds(0.6)) } while !playing && !Task.isCancelled && !clock.cars(at: CACurrentMediaTime()).isEmpty
                if !Task.isCancelled { fading = false }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }

        private func draw(_ now: TimeInterval, on page: GraphicsContext) {
            let place = clock.place(at: now), going = playing ? 1 : exp(-max(0, now - clock.stopped) / 0.12)
            // Which windows there's a light going past, one bit each.
            var under = 0
            // One's still going off the end when the next one comes.
            func pass(_ at: Double, _ much: Double) {
                guard at > -2.6, at < 18.6, much > 0.05 else { return }
                Beam.shine(Beam.passing, at: CGPoint(x: Plan.along(at), y: Self.top + Self.tall / 2), Beam.size, much: much, words: words, on: page)
                for step in 0..<Plan.steps where abs(Double(step) - at) < 2.8 { under |= 1 << step }
            }
            if still { for step in 0..<Plan.steps { pass(Double(step), going * clock.level(step, at: now)) } } else { for i in -1...1 { pass(place - Double(i) * 16, going) } }

            for (who, color) in colors {
                guard let much = notes.glows[who]?.level(now), much > 0.02, let x = roll.x(who), let edge = Halo.edge(color) else { continue }
                var page = page
                page.opacity = much
                Glass.put(edge, at: CGPoint(x: x, y: Self.top + 22), on: page)
            }

            let (spot, size) = torch.spot(at: now, still: still), level = torch.level(at: now)
            Beam.shine(spot.y < Plan.foot ? Beam.torch : Beam.puddle, at: spot, size, much: level, cold: spot.y < Plan.foot ? 0.17 : 0.1, words: words, on: page)
            // With every light out there's one window waiting for you, wherever you've got to.
            let waits = 0.45 * house.dusk(now) * torch.away(at: now)
            Beam.shine(Beam.torch, at: torch.window.middle, torch.window.pool, much: waits, cold: 0.17, words: words, on: page)

            let settled = house.settled, yours = torch.window.number
            for (i, window) in house.windows.enumerated() {
                let age = now - window.rang, middle = Plan.window(i / Plan.steps, i % Plan.steps), off = max(abs(spot.x - middle.x), abs(spot.y - middle.y))
                let here = max(level * max(0, 1 - off / 72), yours == i ? waits : 0)
                if window.on {
                    let known = settled[i] != nil, touched = under >> (i % Plan.steps) & 1 == 1 || off < 200
                    guard !known || touched || age < 1 || shut == i else { continue }
                    let on = window.struck && !still ? Strike.level(now - window.came) : min(1, max(0, (now - window.came) / 0.05)), hot = max(0.4 * here, age < 0 || age > 1 ? 0 : exp(-age / 0.19))
                    Glass.halo(i, window.light, on: page, much: known ? 0.6 * hot : on * (Glass.resting + 0.5 * hot))
                    Glass.room(i, window.light, on: page, much: on, hot: hot, up: still ? 0 : Self.hop(age), shut: shut == i)
                } else {
                    let left = min(1, exp(-(now - window.went) / 0.07))
                    if left > 0.02 {
                        Glass.halo(i, window.light, on: page, much: left * Glass.resting)
                        Glass.room(i, window.light, on: page, much: left)
                    }
                    // You can make out whoever's in there, and they can see you.
                    if here > 0.01, let who = Staff.picture(i / Plan.steps, i % Plan.steps, shut: shut == i, light: Beam.cold) {
                        var page = page
                        page.opacity = 0.94 * here * (1 - left)
                        Glass.put(who, at: middle, on: page)
                    }
                }
            }
            if !still { for car in clock.cars(at: now) { Car.draw(car.which, at: car.place, on: page) } }
        }

        /// Three squares, up and down, in three tenths of a second.
        private static func hop(_ age: TimeInterval) -> Int { age > 0 && age < 0.3 ? Int((3 * sin(age / 0.3 * .pi)).rounded()) : 0 }
    }

    /// Whoever's going home. It's a convertible, because it's always warm enough here, and it's their light that plays the building.
    @MainActor enum Car {
        private static let behind: CGFloat = 104, middle: CGFloat = 1006
        private static var drawn: [Int: CGImage] = [:]

        static func draw(_ which: Int, at place: Double, on page: GraphicsContext) {
            guard let car = picture(which) else { return }
            let x = (Plan.along(place) - behind).rounded()
            if let lamp = Halo.haze(0xffe9b8) { page.draw(Image(decorative: lamp, scale: 1), in: CGRect(x: x + 6, y: middle - 36, width: 200, height: 100)) }
            Glass.put(car, at: CGPoint(x: x, y: middle), on: page)
        }

        private static func picture(_ which: Int) -> CGImage? {
            let which = which % 3
            if let known = drawn[which] { return known }
            var page = BigDots(54, 28)
            let body: UInt32 = [0x15131f, 0x1b1118, 0x101a1f][which], top: UInt32 = [0x3a3650, 0x4d2a38, 0x26444c][which], black: UInt32 = 0x07070c
            // Whoever's driving. In the dark they're only glasses.
            let who = Staff.person([4, 2, 1][which], [15, 13, 9][which])
            for (i, color) in who.enumerated() where color != nil && i / 32 < 25 { page[i % 32 + 6, i / 32 - 3] = 0x0b0a12 }
            for (i, color) in Staff.glasses(who).enumerated() where color != nil { page[i % 32 + 6, i / 32 - 3] = Horse.mix(0x0b0a12, color ?? 0, 0.85) }
            page.fill(1, 15, 52, 8, body)
            page.fill(3, 14, 12, 1, top)
            page.fill(31, 14, 20, 1, top)
            page.fill(15, 14, 16, 1, black)
            for i in 0..<6 { page.fill(33 - i, 13 - i, 1, 1, 0x4c5270) }
            page.fill(1, 19, 52, 1, Horse.mix(body, 0xffffff, 0.12))
            for wheel in [7, 38] {
                page.fill(wheel, 20, 9, 7, black)
                page.fill(wheel + 1, 19, 7, 9, black)
                page.fill(wheel + 3, 22, 3, 3, 0x3b3a4c)
            }
            page.fill(1, 16, 2, 2, 0xff5a3c)
            page.fill(51, 16, 2, 3, 0xfff6dc)
            drawn[which] = page.image(4)
            return drawn[which]
        }
    }
}
