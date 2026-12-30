import SwiftUI

extension BigLights {
    /// What the street knows about a window.
    struct Window: Equatable {
        var on = false
        /// Whose light it is, if somebody with a phone put it on.
        var light: UInt32?
        /// When it last sounded, when it came on, and when it went off.
        var rang = -99.0, came = -99.0, went = -99.0
        /// Somebody pressed the switch, so it flickers first.
        var struck = false
    }

    /// Which windows have a light on, as far as anybody in the street can tell.
    @MainActor @Observable final class House {
        private(set) var windows = Array(repeating: Window(), count: Plan.floors * Plan.steps)
        /// The ones that have been on for a while. They're one still picture, and nobody has to draw them again.
        private(set) var settled: [Int: UInt32?] = [:]
        /// Something's coming on or going out.
        private(set) var busy = false
        @ObservationIgnored private var truth: [Window] = []
        /// A new tune's played by the light in the street, so each window waits until it gets there.
        @ObservationIgnored private var waiting: Set<Int> = []
        @ObservationIgnored private var last = 0
        @ObservationIgnored private var rest: Task<Void, Never>?

        /// Whether every light's out, and it's been long enough to notice.
        func dusk(_ now: TimeInterval) -> Double {
            var last = -99.0
            for window in windows { if window.on { return 0 }; last = max(last, window.went) }
            return min(1, max(0, (now - last - 0.3) / 0.5))
        }

        func look(_ jam: JamSnapshot, at now: TimeInterval, once: Bool, light: (UUID?) -> UInt32?) {
            let new = (0..<Plan.floors * Plan.steps).map { place in
                let floor = place / Plan.steps, step = place % Plan.steps
                return Window(on: jam.steps[floor][step], light: light(jam.stepAuthors[floor][step]))
            }
            let old = truth.isEmpty ? Array(repeating: Window(), count: new.count) : truth, changed = new.indices.filter { new[$0] != old[$0] }, any = new.contains(where: \.on)
            truth = new
            if changed.count > 3, any, !once {
                waiting.formUnion(changed.map { $0 % Plan.steps })
                return
            }
            if !any || once { waiting = [] }
            // When they're all going out, they don't all go at once.
            for place in once ? Array(new.indices) : changed { show(place, at: now + (any ? 0 : Double((place * 37) % 23) / 60), rang: new[place].on && !once, struck: changed.count < 4) }
        }

        /// The light's got to a window, and whoever's in there is up.
        func hear(_ step: Int, at now: TimeInterval) {
            // Now and then two of them come at once.
            let missed = (step - last + Plan.steps) % Plan.steps
            for back in stride(from: missed < 4 ? max(0, missed - 1) : 0, through: 0, by: -1) {
                let step = (step - back + Plan.steps) % Plan.steps
                waiting.remove(step)
                for floor in 0..<Plan.floors where !truth.isEmpty { show(floor * Plan.steps + step, at: now, rang: truth[floor * Plan.steps + step].on, struck: false) }
            }
            last = step
        }

        /// It's stopped, so there's no light coming.
        func stop(at now: TimeInterval) {
            waiting = []
            for place in truth.indices { show(place, at: now, rang: false, struck: false) }
        }

        /// The one you're at always tells the truth.
        func open(_ place: Int, at now: TimeInterval) { if waiting.contains(place % Plan.steps), !truth.isEmpty { show(place, at: now, rang: false, struck: true) } }

        private func show(_ place: Int, at now: TimeInterval, rang: Bool, struck: Bool) {
            var window = windows[place]
            if rang { window.rang = now }
            if window.on != truth[place].on || window.light != truth[place].light {
                if truth[place].on { (window.came, window.struck) = (now, struck) } else { window.went = now }
                (window.on, window.light) = (truth[place].on, truth[place].light ?? (truth[place].on ? nil : window.light))
                settled[place] = nil
                settle()
            }
            if windows[place] != window { windows[place] = window }
        }

        private func settle() {
            busy = true
            rest?.cancel()
            rest = Task { [weak self] in
                try? await Task.sleep(for: .seconds(1.3))
                guard !Task.isCancelled, let self else { return }
                var all: [Int: UInt32?] = [:]
                for (place, window) in windows.enumerated() where window.on { all[place] = .some(window.light) }
                (settled, busy) = (all, false)
            }
        }
    }

    /// The windows with a light on, when nothing's happening in them.
    struct Rooms: View, Equatable {
        let lit: [Int: UInt32?]

        var body: some View {
            Canvas { page, size in
                page.steady(size)
                page.translateBy(x: 0, y: -Moving.top)
                for (place, light) in lit { Glass.halo(place, light, on: page, much: Glass.resting) }
                for (place, light) in lit { Glass.room(place, light, on: page) }
            }
            .frame(width: Big.size.width, height: Moving.tall)
            .position(x: Big.size.width / 2, y: Moving.top + Moving.tall / 2)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
    }

    /// Everything that's lit from inside.
    @MainActor enum Glass {
        private struct Key: Hashable { let light: UInt32?, hot: Bool }
        private struct Spot: Hashable { let place: Int, light: UInt32? }
        private static var rooms: [Key: CGImage] = [:], halos: [Spot: CGImage] = [:]
        /// How far the light gets, in squares.
        private static let reach = (x: 19, y: 18)
        nonisolated static let resting = 0.42

        // MARK: One window

        static func halo(_ place: Int, _ light: UInt32?, on page: GraphicsContext, much: Double) {
            guard much > 0.01, let image = halo(place, light) else { return }
            var page = page
            page.opacity = min(1, much)
            put(image, at: Plan.window(place / Plan.steps, place % Plan.steps), on: page)
        }

        /// The lamp, and whoever's under it. `hot` is how much brighter than usual it is, and `up` is how far off the floor they are.
        static func room(_ place: Int, _ light: UInt32?, on page: GraphicsContext, much: Double = 1, hot: Double = 0, up: Int = 0, shut: Bool = false) {
            guard much > 0.01, let room = room(light) else { return }
            var page = page
            let middle = Plan.window(place / Plan.steps, place % Plan.steps)
            page.opacity = min(1, much)
            put(room, at: middle, on: page)
            if hot > 0.01, let glare = self.room(light, hot: true) {
                page.opacity = min(1, much * hot)
                put(glare, at: middle, on: page)
            }
            page.opacity = min(1, much)
            if let who = Staff.picture(place / Plan.steps, place % Plan.steps, up: up, shut: shut, light: light) { put(who, at: middle, on: page) }
            if hot > 0.01, let who = Staff.picture(place / Plan.steps, place % Plan.steps, up: up, shut: shut, light: light, hot: true) {
                page.opacity = min(1, much * hot)
                put(who, at: middle, on: page)
            }
        }

        static func put(_ image: CGImage, at middle: CGPoint, on page: GraphicsContext) {
            let wide = CGFloat(image.width), tall = CGFloat(image.height)
            page.draw(Image(decorative: image, scale: 1).interpolation(.none), in: CGRect(x: (middle.x - wide / 2).rounded(), y: (middle.y - tall / 2).rounded(), width: wide, height: tall))
        }

        // MARK: What they're made of

        /// A room with its lamp on: bright by the bulb, and going off into the corners.
        private static func room(_ light: UInt32?, hot: Bool = false) -> CGImage? {
            let key = Key(light: light, hot: hot)
            if let known = rooms[key] { return known }
            let bulb: UInt32, wall: UInt32, corner: UInt32
            if let light { (bulb, wall, corner) = (hot ? Horse.mix(light, 0xfffaf0, 0.9) : Horse.mix(light, 0xfffaf0, 0.3), hot ? Horse.mix(light, 0xfffaf0, 0.5) : Horse.mix(light, 0, 0.12), Horse.mix(light, 0, hot ? 0.05 : 0.52)) } else {
                (bulb, wall, corner) = hot ? (0xfffbee, 0xffe9ae, 0xffc768) : (0xf6c677, 0xd98d3e, 0x8a4322)
            }
            let (a, b, c) = (BigSoft.parts(bulb), BigSoft.parts(wall), BigSoft.parts(corner))
            rooms[key] = BigSoft.paint(Int(Plan.pane.width), Int(Plan.pane.height)) { x, y in
                let dx = (x - 0.5) * 1.25, dy = y * 1.02 + 0.03, far = (dx * dx + dy * dy).squareRoot()
                let first = min(1, max(0, far / 0.5)), second = min(1, max(0, (far - 0.42) / 0.72))
                return ((a * (1 - first) + b * first) * (1 - second) + c * second, 1)
            }
            return rooms[key]
        }

        /// How much of it gets to each dot of the wall. It's the same for every window.
        private static let falls: [Double] = {
            let side = Double(Plan.square), wide = (Plan.glass.wide + reach.x * 2) * Int(side), tall = (Plan.glass.tall + reach.y * 2) * Int(side)
            func past(_ at: Int, _ reach: Int, _ glass: Int) -> Double { let at = (Double(at) + 0.5) / side; return max(0, Double(reach) - at, at - Double(reach + glass)) / Double(reach) }
            return (0..<wide * tall).map { i in
                let dx = past(i % wide, reach.x, Plan.glass.wide), dy = past(i / wide, reach.y, Plan.glass.tall), far = (dx * dx + dy * dy).squareRoot()
                return far < 1 ? 0.95 * exp(-2.1 * far) * (1 - far * far) : 0
            }
        }()

        /// What gets out of the window. It isn't a glow, it's the wall with a light on it, and it doesn't get into next door's.
        private static func halo(_ place: Int, _ light: UInt32?) -> CGImage? {
            let spot = Spot(place: place, light: light), floor = place / Plan.steps, step = place % Plan.steps
            if let known = halos[spot] { return known }
            if halos.count > 160 { halos = [:] }
            let glass = Plan.glass, side = Int(Plan.square), wide = glass.wide + reach.x * 2, tall = glass.tall + reach.y * 2, line = wide * side
            let x0 = Plan.end + step * Plan.bay + glass.x - reach.x, y0 = Plan.coping + (Plan.floors - 1 - floor) * Plan.storey + glass.y - reach.y
            let lamp = light.map { BigSoft.parts(Horse.mix($0, 0xffffff, 0.2)) * 1.15 } ?? SIMD3(1.2, 0.86, 0.52)
            var page = [UInt32](repeating: 0, count: line * tall * side), dice = ArcadeRandom(seed: 9)
            for y in 0..<tall {
                for x in 0..<wide where !Front.isGlass(x0 + x, y0 + y) {
                    guard let wall = y0 + y < Plan.tall ? Front.bright[x0 + x, y0 + y] : Road.bright[x0 + x + Road.out, y0 + y - Plan.tall] else { continue }
                    let color = (BigSoft.parts(wall) * lamp).clamped(lowerBound: .zero, upperBound: .one)
                    for dot in 0..<side * side {
                        let i = (y * side + dot / side) * line + x * side + dot % side
                        if falls[i] > 0 { page[i] = BigSoft.dot(color, falls[i], dice.unit()) }
                    }
                }
            }
            halos[spot] = BigDots.image(page, line, tall * side)
            return halos[spot]
        }
    }
}
