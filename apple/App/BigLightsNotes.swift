import SwiftUI

extension BigLights {
    /// What somebody's instrument looks like going off. They've each got their own, so you can tell without the colour.
    enum Kind: Int, CaseIterable, Sendable {
        case bell, lead, bass, marimba, drum

        init(voice: Int) { self = Kind(rawValue: voice) ?? .drum }
        init(_ instrument: Instrument) { self = switch instrument { case .marimba: .marimba; case .bass: .bass; case .drums: .drum; case .bell: .bell; case .lead: .lead } }
        /// A bell goes on ringing and a drum doesn't. So do their lights.
        var lasts: TimeInterval { [2.8, 2.3, 2.8, 2.5, 1.7][rawValue] }
        var size: Double { [0.94, 1, 1.1, 1, 0.94][rawValue] }
    }

    /// Something somebody's played, on its way up.
    struct Note: Identifiable {
        let id: UUID, who: UUID
        let kind: Kind, color: UInt32
        let x: CGFloat
        /// From nought, just over their head, to one, as high as it goes.
        let high: Double
        let when: TimeInterval, size: Double
        /// How bright it is on the way up. If they're coming one after another it's less, or it'd be a strobe.
        let bright: Double
        /// When there were too many of theirs, and it had to make room.
        var goes: TimeInterval = .infinity

        func gone(_ now: TimeInterval) -> Bool { now - when > kind.lasts || now - goes > Notes.quick }
    }

    @MainActor @Observable final class Notes {
        /// How much light there is over somebody. It's quick to come and slow to go, so it doesn't flicker however fast they play.
        struct Glow {
            private var from = 0.0, to = 0.0, when = 0.0
            func level(_ now: TimeInterval) -> Double {
                let age = max(0, now - when)
                return max(0, to * exp(-age / 1.3) - (to - from) * exp(-age / 0.09))
            }
            mutating func warm(_ much: Double, at now: TimeInterval) { (from, when) = (level(now), now); to = min(1, from + much) }
        }

        private(set) var up: [Note] = []
        /// When everybody last played, when they last jumped, and how much light they've made.
        private(set) var played: [UUID: TimeInterval] = [:]
        private(set) var jumped: [UUID: TimeInterval] = [:]
        private(set) var glows: [UUID: Glow] = [:]
        private(set) var busy = false
        @ObservationIgnored private var known: Set<UUID> = []
        @ObservationIgnored private var quiet: Task<Void, Never>?
        /// How many of one person's there can be. After that the oldest makes room, and it hasn't long to do it.
        nonisolated static let most = 6, quick = 0.22

        func already(_ notes: [JamNoteEvent]) { known = Set(notes.map(\.id)) }

        func hear(_ notes: [JamNoteEvent], scale: JamScale, at now: TimeInterval, size: Double, from place: (UUID) -> (x: CGFloat, color: UInt32)?) {
            let new = notes.filter { !known.contains($0.id) }
            known = Set(notes.map(\.id))
            guard !new.isEmpty else { return }
            up.removeAll { $0.gone(now) }
            for note in new {
                guard let (x, color) = place(note.playerID) else { continue }
                let theirs = up.indices.filter { up[$0].who == note.playerID && up[$0].goes == .infinity }
                for i in theirs.dropLast(Self.most - 1) { up[i].goes = now }
                let kind = Kind(voice: note.voice), gap = now - (played[note.playerID] ?? 0)
                Burst.ready(kind, color: color, size: size * kind.size)
                up.append(Note(id: note.id, who: note.playerID, kind: kind, color: color, x: x, high: Self.high(note, scale), when: now, size: size * kind.size, bright: min(1, max(0.15, (gap - 0.05) / 0.25))))
                glows[note.playerID, default: Glow()].warm(0.5, at: now)
                nod(note.playerID, at: now)
            }
            busy = true
            quiet?.cancel()
            quiet = Task { [weak self] in
                try? await Task.sleep(for: .seconds(5))
                if !Task.isCancelled { self?.settle() }
            }
        }

        /// They've done something. They jump, if they've come down from the last one.
        func nod(_ who: UUID, at now: TimeInterval) {
            played[who] = now
            if now - (jumped[who] ?? 0) > 0.3 { jumped[who] = now }
        }

        private func settle() { (up, busy) = ([], false) }

        /// How far up the glass their thumb was, whatever they've got.
        static func high(_ note: JamNoteEvent, _ scale: JamScale) -> Double {
            for one in Instrument.allCases {
                let bars = one.bars(scale)
                guard bars.first?.voice == note.voice || one == .drums && note.voice >= ArcadeEngine.jamDrumVoiceBase else { continue }
                if let i = bars.firstIndex(where: { $0.voice == note.voice && (one == .drums || $0.note == note.note) }) { return Double(i) / Double(max(1, bars.count - 1)) }
            }
            return min(1, max(0, Double(ArcadeEngine.midi(for: note.note, scale: scale) - 48) / 40))
        }
    }

    /// All the lights over the roof.
    struct Overhead: View {
        let notes: Notes, roll: Roll
        let colors: [UUID: UInt32]
        let still: Bool
        /// Where their heads are, and where their phones are.
        private static let head: CGFloat = Plan.roof - 124, hand: CGFloat = Plan.roof - 24
        /// It goes a bit further than the sheet, for windows that aren't the shape of a television.
        #if os(tvOS)
        private static let out: CGFloat = 0
        #else
        private static let out: CGFloat = 200
        #endif

        var body: some View {
            TimelineView(.animation(minimumInterval: 1 / 60, paused: !notes.busy)) { _ in
                let now = CACurrentMediaTime()
                Canvas { page, size in
                    page.steady(size)
                    page.translateBy(x: Self.out, y: Self.out)
                    for (who, color) in colors { if let x = roll.x(who) { haze(color, over: x, much: notes.glows[who]?.level(now) ?? 0, on: page) } }
                    for note in notes.up where !note.gone(now) { draw(note, now, on: page) }
                }
                .frame(width: Big.size.width + Self.out * 2, height: Plan.roof + Self.out)
            }
            .byItself()
            .position(x: Big.size.width / 2, y: (Plan.roof - Self.out) / 2)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }

        private func haze(_ color: UInt32, over x: CGFloat, much: Double, on page: GraphicsContext) {
            guard much > 0.01, let haze = Halo.haze(color) else { return }
            var page = page
            // Fewer of them, and there's more sky each.
            page.opacity = (colors.count < 3 ? 0.75 : 0.55) * much
            page.draw(Image(decorative: haze, scale: 1), in: CGRect(x: x - 360, y: 0, width: 720, height: 500))
        }

        private func draw(_ note: Note, _ now: TimeInterval, on page: GraphicsContext) {
            var page = page
            let age = now - note.when, leaving = max(0, 1 - max(0, now - note.goes) / Notes.quick) * (still ? min(1, max(0, age) / 0.12) : 1)
            let low = Self.head - 14, top = 50 + note.size * 0.5, goal = low - (low - top) * note.high
            let y = still ? goal : goal + (Self.hand - goal) * exp(-age / 0.05) + 13 * age * age, x = note.x + (still ? 0 : 12 * age)
            // The way it went.
            if !still, age < 0.6, let thread = Halo.thread(note.color) {
                page.opacity = 0.8 * note.bright * exp(-age / 0.15) * leaving
                page.draw(Image(decorative: thread, scale: 1), in: CGRect(x: note.x - 12, y: y, width: 24, height: max(1, Self.hand - y)))
            }
            page.opacity = leaving * (note.bright + (1 - note.bright) * min(1, max(0, age) / 0.2))
            if let burst = Burst.picture(note.kind, at: still ? max(age, 0.5) : age, color: note.color, size: note.size) { Burst.put(burst, at: CGPoint(x: x, y: y), on: page) }
            page.opacity = 0.9 * note.bright * exp(-age / 0.2) * leaving
            if let glow = Halo.glow(note.color) { Glass.put(glow, at: CGPoint(x: x, y: y), on: page) }
        }
    }

    /// Fireworks. Each one's a little film. It's drawn as soon as somebody comes in who might need it, and after that it's only shown.
    @MainActor enum Burst {
        private struct Key: Hashable, Sendable { let kind: Kind, color: UInt32, size: Double }
        private struct Reel { var pictures: [CGImage?] = Array(repeating: nil, count: Burst.frames), shown = 0.0 }
        private struct Spark: Sendable { let turn: Double, speed: Double, bright: Double, seed: Double, pale: Bool }
        /// How it goes: how soon they slow down, how long the light hangs where they've been, how much they drop, and whether they go round.
        private struct Way { let drag: Double, hangs: Double, drops: Double, spin: Double, thick: Double }
        private static var reels: [Key: Reel] = [:]
        private static var coming: Set<Key> = []
        /// It's drawn at half the size. They're only lights.
        private nonisolated static let half = 2.0
        /// How far the picture goes past where they stop.
        private nonisolated static let room = 1.35
        /// Sixty a second while it's opening, thirty while it slows down, and after that there's only the lights going out.
        private nonisolated static let times: [Double] = (0..<20).map { (Double($0) + 1) / 60 } + (0..<16).map { 1 / 3.0 + Double($0) / 30 }
        private nonisolated static let late = 14
        nonisolated static let frames = times.count + late

        static func picture(_ kind: Kind, at age: TimeInterval, color: UInt32, size: Double) -> CGImage? {
            guard age >= 0, age < kind.lasts else { return nil }
            let known = times[times.count - 1], key = Key(kind: kind, color: color, size: size.rounded())
            let frame = age < 1 / 3.0 ? min(19, Int(age * 60)) : age < known ? 20 + min(15, Int((age - 1 / 3.0) * 30)) : times.count + min(late - 1, Int((age - known) / (kind.lasts - known) * Double(late)))
            reels[key]?.shown = CACurrentMediaTime()
            if let picture = reels[key]?.pictures[frame] { return picture }
            keep(paint(key, frame), frame, key)
            return reels[key]?.pictures[frame]
        }
        /// So nobody has to wait for their first one.
        static func ready(_ kind: Kind, color: UInt32, size: Double) {
            let key = Key(kind: kind, color: color, size: size.rounded())
            guard reels[key]?.pictures.contains(where: { $0 == nil }) ?? true, coming.insert(key).inserted else { return }
            Task.detached(priority: .utility) {
                for frame in 0..<frames { await keep(paint(key, frame), frame, key) }
                await arrived(key)
            }
        }
        private static func arrived(_ key: Key) { coming.remove(key) }
        /// Eight people with one each, and two over for when they swap.
        private static func keep(_ dots: (page: [UInt32], side: Int), _ frame: Int, _ key: Key) {
            if reels[key] == nil {
                if reels.count >= 10, let old = reels.min(by: { $0.value.shown < $1.value.shown })?.key { reels[old] = nil }
                reels[key] = Reel(shown: CACurrentMediaTime())
            }
            if reels[key]?.pictures[frame] == nil { reels[key]?.pictures[frame] = BigDots.image(dots.page, dots.side, dots.side) }
        }
        static func put(_ picture: CGImage, at middle: CGPoint, on page: GraphicsContext) {
            let wide = CGFloat(picture.width) * half
            page.draw(Image(decorative: picture, scale: 1), in: CGRect(x: middle.x - wide / 2, y: middle.y - wide / 2, width: wide, height: wide))
        }

        private nonisolated static func way(_ kind: Kind) -> Way {
            switch kind {
            case .bell: Way(drag: 5, hangs: 0.26, drops: 0.09, spin: 0, thick: 1)
            case .lead: Way(drag: 4.4, hangs: 0.34, drops: 0.07, spin: 1.5, thick: 1)
            case .bass: Way(drag: 3.4, hangs: 0.75, drops: 0.3, spin: 0, thick: 1.25)
            case .marimba: Way(drag: 4.6, hangs: 0.38, drops: 0.1, spin: 0, thick: 1.05)
            case .drum: Way(drag: 8, hangs: 0.12, drops: 0.06, spin: 0, thick: 1)
            }
        }
        private nonisolated static let sparks: [Kind: [Spark]] = {
            var dice = ArcadeRandom(seed: 62), all: [Kind: [Spark]] = [:]
            func ring(_ count: Int, _ speed: Double, _ off: Double = 0, rough: Double = 0.04, pale: Bool = false) -> [Spark] {
                (0..<count).map { i in Spark(turn: (Double(i) + off + dice.range(-rough, rough) * 3) / Double(count) * 2 * .pi, speed: speed * (1 + dice.range(-rough, rough)), bright: dice.range(0.7, 1), seed: dice.unit(), pale: pale) }
            }
            all[.bell] = ring(24, 1, rough: 0.05) + ring(10, 0.4, rough: 0.2, pale: true)
            all[.lead] = ring(16, 1, rough: 0.06) + ring(8, 0.5, 0.5)
            all[.bass] = ring(14, 1, rough: 0.09)
            all[.marimba] = ring(20, 1, rough: 0.06) + ring(11, 0.5, 0.5, rough: 0.08, pale: true)
            all[.drum] = (0..<44).map { _ in Spark(turn: dice.unit() * 2 * .pi, speed: 0.2 + 0.8 * dice.unit().squareRoot(), bright: dice.range(0.5, 1), seed: dice.unit(), pale: dice.unit() < 0.3) }
            return all
        }()
        /// A spot of light, from the middle of it out, and a little round it.
        private nonisolated static let spot: [Float] = (0..<128).map { i in let far = Double(i) / 8; return Float(exp(-far * 0.9) + 0.09 * exp(-far * 0.17) - 0.006) }

        private nonisolated static func paint(_ key: Key, _ frame: Int) -> (page: [UInt32], side: Int) {
            let kind = key.kind, known = times[times.count - 1], when = frame < times.count ? times[frame] : known + (Double(frame - times.count) + 0.5) * (kind.lasts - known) / Double(late)
            let way = way(kind), size = key.size / half, dots = Int(size * room) * 2, middle = Double(dots) / 2, part = when / kind.lasts
            var light = [Float](repeating: 0, count: dots * dots), pale = light
            for spark in sparks[kind] ?? [] {
                // They go out one at a time, and they gutter a bit first.
                let out = 0.5 + 0.5 * spark.seed
                guard part < out else { continue }
                let gutter = part > out - 0.25 ? 0.3 + 0.7 * abs(sin(when * 41 + spark.seed * 40)) : 1, much = spark.bright * pow(1 - part / out, 0.7) * gutter
                let head = 1 - exp(-way.drag * when), steps = max(4, Int(head * spark.speed * size / 1.1))
                for i in 0...steps {
                    // Where it was, how long ago that was, and how much of the light's still hanging there. It's thinnest where it was going fastest.
                    let far = head * (1 - Double(i) / Double(steps)), then = -log(max(1e-6, 1 - far)) / way.drag, since = max(0, when - then), thin = 0.2 + 0.9 * far * far, left = i == 0 ? 2.2 : 0.72 * thin * exp(-since / way.hangs)
                    guard left * much > 0.008 else { break }
                    let turn = spark.turn + way.spin * far, drop = way.drops * (then * then / (1 + 0.5 * then) + 0.35 * since * since)
                    let x = middle + cos(turn) * far * spark.speed * size, y = middle - sin(turn) * far * spark.speed * size + drop * size
                    if spark.pale { dab(&pale, dots, x, y, way.thick * 0.85, left * much) } else { dab(&light, dots, x, y, way.thick, left * much) }
                }
            }
            // It lights up its own smoke.
            let smoke = 0.3 * exp(-when / 0.6) * (1 - exp(-when / 0.05)), wide = size * (0.35 + 0.65 * (1 - exp(-way.drag * when)))
            var page = [UInt32](repeating: 0, count: dots * dots), dice = ArcadeRandom(seed: 3)
            let tint = BigSoft.parts(key.color), hot = BigSoft.parts(Horse.mix(key.color, 0xfffaf0, 0.85)), soft = BigSoft.parts(Horse.mix(key.color, 0xfff4dc, 0.6))
            for y in 0..<dots {
                for x in 0..<dots {
                    let i = y * dots + x, dx = Double(x) + 0.5 - middle, dy = Double(y) + 0.5 - middle, far = (dx * dx + dy * dy) / (wide * wide)
                    let haze = far < 1.8 ? smoke * max(0, exp(-2.3 * far) - 0.016) : 0, a = Double(light[i]), b = Double(pale[i]), much = a + b + haze
                    guard much > 0.004 else { continue }
                    let alpha = 1 - exp(-1.7 * much), white = min(1, max(0, (a + b - 0.6) / 1.5)), base = (tint * (a + haze) + soft * b) / much
                    let c = (base * (1 - white) + hot * white) * alpha * 255 + dice.unit(), whole = UInt32(min(255, alpha * 255 + dice.unit()))
                    func byte(_ value: Double) -> UInt32 { min(whole, UInt32(max(0, value))) }
                    page[i] = whole << 24 | byte(c.x) << 16 | byte(c.y) << 8 | byte(c.z)
                }
            }
            return (page, dots)
        }

        private nonisolated static func dab(_ light: inout [Float], _ dots: Int, _ x: Double, _ y: Double, _ thick: Double, _ much: Double) {
            let reach = Int(thick * 3.6) + 1, left = max(0, Int(x) - reach), right = min(dots - 1, Int(x) + reach), top = max(0, Int(y) - reach), foot = min(dots - 1, Int(y) + reach)
            guard left <= right, top <= foot else { return }
            let scale = 8 / (thick * thick)
            for row in top...foot {
                let dy = Double(row) + 0.5 - y
                for column in left...right {
                    let dx = Double(column) + 0.5 - x, far = Int((dx * dx + dy * dy) * scale)
                    if far < 128 { light[row * dots + column] += Float(much) * spot[far] }
                }
            }
        }
    }

    /// Light, in somebody's colour. There are eight colours, and these are made once for each.
    @MainActor enum Halo {
        static func ready(_ color: UInt32) { _ = (glow(color), haze(color), edge(color), thread(color)) }

        private static var glows: [UInt32: CGImage] = [:], hazes: [UInt32: CGImage] = [:], edges: [UInt32: CGImage] = [:], threads: [UInt32: CGImage] = [:]

        static func glow(_ color: UInt32) -> CGImage? {
            if let known = glows[color] { return known }
            let tint = BigSoft.parts(color), pale = BigSoft.parts(Horse.mix(color, 0xffffff, 0.85))
            glows[color] = BigSoft.paint(128, 128) { x, y in
                let far = 2 * ((x - 0.5) * (x - 0.5) + (y - 0.5) * (y - 0.5)).squareRoot(), core = exp(-60 * far * far)
                return (tint * (1 - core) + pale * core, max(0, exp(-4.4 * far * far) - 0.0123) * 0.7 + 0.3 * core)
            }
            return glows[color]
        }
        /// The same light, a long way up, on whatever there is up there for it to be on. There's nothing sharp in it, so it's drawn small.
        static func haze(_ color: UInt32) -> CGImage? {
            if let known = hazes[color] { return known }
            let tint = BigSoft.parts(color)
            hazes[color] = BigSoft.paint(180, 125) { x, y in
                let far = 2 * ((x - 0.5) * (x - 0.5) + (y - 0.5) * (y - 0.5)).squareRoot()
                return (tint, max(0, exp(-3.9 * far * far) - 0.0203) * 0.8)
            }
            return hazes[color]
        }
        /// And the same light again, along the edge of the roof.
        static func edge(_ color: UInt32) -> CGImage? {
            if let known = edges[color] { return known }
            let tint = BigSoft.parts(Horse.mix(color, 0xffffff, 0.15))
            edges[color] = BigSoft.paint(560, 44) { x, y in
                let off = (x - 0.5) * 2, row = Int(y * 11)
                // The top of the roof gets most of it, and there's a ledge a bit further down.
                return (tint, max(0, exp(-4 * off * off) - 0.0183) * (row == 0 ? 0.95 : row < 5 ? 0.34 : row == 8 ? 0.6 : row > 8 ? 0.2 : 0.1))
            }
            return edges[color]
        }
        static func thread(_ color: UInt32) -> CGImage? {
            if let known = threads[color] { return known }
            let tint = BigSoft.parts(Horse.mix(color, 0xffffff, 0.35))
            threads[color] = BigSoft.paint(24, 128) { x, y in
                let off = (x - 0.5) * 2
                return (tint, (0.9 * exp(-off * off / 0.03) + 0.22 * exp(-off * off / 0.2)) * (1 - 0.85 * y))
            }
            return threads[color]
        }
    }
}
