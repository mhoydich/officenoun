import AVFoundation
import os

/// Every small sound in the house, by the name of its file. There's no other way to ask for one, because a wrong name is only silence, and nobody would ever find out.
/// So a new file goes in here, and it's a sound anybody can play. If its name has a dash in it, `case chairOut = "chair-out"`.
enum Small: String, CaseIterable {
    case on, off, door, behind, paper, fold, knock, stamp, step, ting, clink, stood
    /// What the owl says: hello, I saw that, ow, I scored, and goodnight. He says it at his own speed, so none of these is ever bent.
    case hoot, saw, ow, ha, yawn
    /// The magazine: off the rack and down, a corner lifted, a page landed, and back again. Then whatever's going on in it.
    case slide, pat, leaf, page, away
    case shh, lead, rubber, cross, tick, tock, plate, pen, chair, chairOut = "chair-out", chairBack = "chair-back"
    /// The doors on page twelve. Whoever's going through them has the same feet as everybody else.
    case doorFloor = "door-floor", doorBrush = "door-brush", doorLatch = "door-latch", doorShut = "door-shut", doorSlide = "door-slide"
    case doorMeet = "door-meet", doorSplat = "door-splat", doorSqueak = "door-squeak", doorPop = "door-pop", doorTick = "door-tick"
    case doorRattle = "door-rattle", doorBonk = "door-bonk", doorFlop = "door-flop"

    /// Nobody does a thing the same way twice, so whatever happens a lot has been done a few times over. The even steps are his left foot.
    var takes: Int {
        switch self {
        case .on, .off, .paper, .knock, .clink: 3
        case .step: 8
        default: 1
        }
    }
    var files: [String] { takes == 1 ? [rawValue] : (0..<takes).map { "\(rawValue)-\($0)" } }
}

/// What everything short is played on: the house's glass, lamp, feet and owl, at the exact moment they're wanted, and the glass at any pitch.
@MainActor
final class Band {
    private let folder: URL
    private let mixer = Mixer()
    private let engine = AVAudioEngine()
    private var speaker: AVAudioSourceNode?
    private var samples: [String: Mixer.Sample] = [:]
    /// Which take it was last time, so it isn't the same one again, and which foot he's on. Each foot has a last time of its own.
    private var last: [String: Int] = [:], right = true
    private(set) var playing = false
    /// How the museum's sound was left, and so how a game comes in: with none at all, minding the ring switch, or out loud because somebody asked.
    enum Manners { case silent, polite, asked }
    static var manners = Manners.polite
    private var ears: [any NSObjectProtocol] = []
    /// For tests and films. Set this and nothing comes out of the speaker. Whoever set it gets the band, and pulls the sound out by hand.
    static var byHand: ((Band) -> Void)?
    /// The glass we have, low to high. Anything between two of them is bent to fit.
    static let keys = [72, 73, 74, 75, 76, 77, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91]

    /// The same folder the room's sounds are in.
    init(folder: URL) { self.folder = folder }

    /// The same way the museum was.
    func start() { if !playing { begin(Self.manners) } }

    /// Somebody's pressed start on a game that's all listening, so nothing else gets a say: not the ring switch, and not a room they'd turned down.
    func insist() { begin(.asked) }

    private func begin(_ manners: Manners) {
        guard manners != .silent else { return }
        let first = !playing
        playing = true
        if let byHand = Self.byHand { return first ? byHand(self) : () }
        #if os(iOS)
        try? AVAudioSession.sharedInstance().setCategory(manners == .asked ? .playback : .ambient, options: .mixWithOthers)
        try? AVAudioSession.sharedInstance().setActive(true)
        #endif
        guard first else { return carryOn() }
        if speaker == nil {
            let format = AVAudioFormat(standardFormatWithSampleRate: Mixer.rate, channels: 2)!
            let node = Self.node(mixer, format)
            engine.attach(node)
            engine.connect(node, to: engine.mainMixerNode, format: format)
            speaker = node
        }
        listen()
        engine.prepare()
        try? engine.start()
    }

    func stop() {
        guard playing else { return }
        playing = false
        ears.forEach(NotificationCenter.default.removeObserver)
        ears = []
        mixer.clear()
        engine.stop()
    }

    /// The phone stops the music for a call, and so does a speaker that's just been switched on. Nobody starts it again but us.
    func carryOn() {
        guard playing, Self.byHand == nil, !engine.isRunning else { return }
        mixer.clear() // or everything struck while nobody could hear it comes out at once
        #if os(iOS)
        try? AVAudioSession.sharedInstance().setActive(true)
        #endif
        try? engine.start()
    }

    /// The engine says so from a thread of its own.
    private func listen() {
        ears = [NotificationCenter.default.addObserver(forName: .AVAudioEngineConfigurationChange, object: nil, queue: nil) { [weak self] _ in Task { @MainActor in self?.carryOn() } }]
        #if os(iOS)
        ears.append(NotificationCenter.default.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: nil) { [weak self] note in
            guard note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt == AVAudioSession.InterruptionType.ended.rawValue else { return }
            Task { @MainActor in self?.carryOn() }
        })
        #endif
    }

    /// One note on the glass. 72 is the C above the middle one, and half a step is one.
    /// `side` is -1 for the left ear and 1 for the right. `delay` is in seconds, and it's kept to the sample.
    func glass(_ key: Double, _ volume: Float = 0.8, side: Float = 0, after delay: TimeInterval = 0) {
        let near = Self.nearest(key)
        strike("glass-\(near)", volume, bend: pow(2, (key - Double(near)) / 12), side: side, after: delay)
    }
    private static func nearest(_ key: Double) -> Int { keys.min { abs(Double($0) - key) < abs(Double($1) - key) }! }

    /// Anything else in the house. If there are a few of them it's any but the last one, and it says which.
    @discardableResult
    func play(_ small: Small, _ volume: Float = 1, bend: Double = 1, side: Float = 0, after delay: TimeInterval = 0) -> Int {
        guard small == .step else {
            let take = another(small.rawValue, of: Array(0..<small.takes))
            strike(small.files[take], volume, bend: bend, side: side, after: delay)
            return take
        }
        // Left, right, left, right. The right one's always a bit late and a bit soft, and no two are quite as loud or quite as high as each other.
        right.toggle()
        let foot = right ? 1 : 0, take = another("foot \(foot)", of: Array(stride(from: foot, to: small.takes, by: 2)))
        strike(small.files[take], volume * (right ? 0.88 : 1) * .random(in: 0.8...1.2), bend: bend * .random(in: 0.965...1.035), side: side, after: delay + (right ? 0.008 : 0))
        return take
    }

    private func another(_ what: String, of takes: [Int]) -> Int {
        let next = takes.filter { $0 != last[what] }.randomElement() ?? takes[0]
        last[what] = next
        return next
    }

    /// A wet finger going round the rim of a glass, and going to another glass when it's told to. It never slides, because glasses can't: it goes to the nearest one.
    /// `home` is the game's own note. There's a glass for five notes in every octave, counting up from there, and none of the five sounds wrong with any other. Volume 0 is off.
    func hum(_ key: Double, _ volume: Float, side: Float = 0, home: Double = 60) {
        guard playing else { return }
        mixer.hum(key: key, home: home, volume: volume, side: side)
    }

    /// The wire in a lamp that's on. Volume 0 is off.
    func buzz(_ volume: Float) {
        guard playing else { return }
        mixer.buzz(volume)
    }

    /// Paper on the move, as fast as you like. 0 is holding still.
    func rustle(_ speed: Double, side: Float = 0) {
        guard playing || speed == 0 else { return }
        mixer.rustle(Float(speed), side: side)
    }

    /// Everything that hasn't been heard yet, never mind. What's still ringing stops as quickly as a hand would stop it.
    func hush(_ time: Double = 0.012) { mixer.damp(time) }

    /// Have these open already, so the first one isn't late.
    func warm(_ names: [String]) { for name in names { _ = sample(name) } }
    func warm(_ small: [Small], glass keys: [Double] = []) { warm(small.flatMap(\.files) + keys.map { "glass-\(Self.nearest($0))" }) }

    /// The same, but they're opened somewhere else, a few at a time, so nobody waits for a file.
    func open(_ names: [String]) async {
        var rest = names.filter { samples[$0] == nil }[...]
        while !rest.isEmpty {
            let some = Array(rest.prefix(8)), folder = folder
            rest = rest.dropFirst(8)
            let made = await Task.detached { some.compactMap { name in Self.read(name, in: folder).map { (name, $0) } } }.value
            for (name, sample) in made { samples[name] = sample }
        }
    }

    /// The next stretch of sound, for tests and films.
    func pull(_ frames: Int) -> (left: [Float], right: [Float]) {
        var left = [Float](repeating: 0, count: frames), right = left
        left.withUnsafeMutableBufferPointer { l in right.withUnsafeMutableBufferPointer { r in mixer.render(frames, l.baseAddress!, r.baseAddress!) } }
        return (left, right)
    }

    private func strike(_ name: String, _ volume: Float, bend: Double, side: Float, after delay: TimeInterval) {
        guard playing, volume > 0, let sample = sample(name) else { return }
        mixer.strike(sample, volume: volume, bend: bend, side: side, after: delay)
    }

    private func sample(_ name: String) -> Mixer.Sample? {
        if let known = samples[name] { return known }
        let made = Self.read(name, in: folder)
        samples[name] = made
        return made
    }

    private nonisolated static func read(_ name: String, in folder: URL) -> Mixer.Sample? {
        guard let file = try? AVAudioFile(forReading: folder.appendingPathComponent(name + ".m4a")), file.length > 0,
              let page = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(file.length)), (try? file.read(into: page)) != nil,
              let channels = page.floatChannelData else { return nil }
        let count = Int(page.frameLength), left = Array(UnsafeBufferPointer(start: channels[0], count: count))
        let right = file.processingFormat.channelCount > 1 ? Array(UnsafeBufferPointer(start: channels[1], count: count)) : left
        return Mixer.Sample(left: left, right: right, rate: file.processingFormat.sampleRate)
    }

    /// The sound card asks for this on a thread of its own, so it's made where nothing belongs to the main one.
    private nonisolated static func node(_ mixer: Mixer, _ format: AVAudioFormat) -> AVAudioSourceNode {
        AVAudioSourceNode(format: format) { _, _, frames, list in
            guard list.pointee.mNumberBuffers > 1 else { return noErr }
            withUnsafeMutablePointer(to: &list.pointee.mBuffers) { ears in
                guard let left = ears[0].mData?.assumingMemoryBound(to: Float.self), let right = ears[1].mData?.assumingMemoryBound(to: Float.self) else { return }
                mixer.render(Int(frames), left, right)
            }
            return noErr
        }
    }
}

/// Does the adding up. Everything goes through one lock that nobody holds for long.
final class Mixer: Sendable {
    static let rate = 48_000.0
    private static let most = 40

    struct Sample: Sendable {
        let left: [Float], right: [Float]
        let rate: Double
    }

    private struct Voice {
        let sample: Sample
        let step: Double
        let left: Float, right: Float
        var at = 0.0
        var waits: Int
        /// How loud it still is, and what's left of that after each sample.
        var still: Float = 1, fades: Float = 1
    }

    /// One glass. It's two notes a hair apart, because no glass is perfectly round, and they beat.
    private struct Glass {
        var key = -1000.0
        /// Where each of the two is, how fast it's going, and how far that gets it in one sample.
        var a: Float = 0, da: Float = 0, b: Float = 0, db: Float = 0
        var stepA: Float = 0, stepB: Float = 0
        /// How quickly it stops when nobody's touching it.
        var dies: Float = 0
        var ringing: Float { abs(a) + abs(da) + abs(b) + abs(db) }

        /// A second and three quarters, near enough, and then it's a thousandth as loud.
        static let rings = 1.8, apart = 0.0014

        init() {}
        init(key: Double, luck: Double) {
            // 438 and not 440, because that's what the glass in the files is tuned to.
            let pitch = 438 * pow(2, (key - 69) / 12) * (1 + 0.0012 * luck)
            self.key = key
            stepA = Float(2 * sin(.pi * pitch * (1 - Self.apart) / rate))
            stepB = Float(2 * sin(.pi * pitch * (1 + Self.apart * (1 + 0.5 * luck)) / rate))
            dies = Float(2 * 6.91 / (Self.rings * 2 * .pi * pitch))
        }
    }

    private struct Hum {
        /// Which notes there's a glass for, counting up from the game's own.
        static let glasses: [Double] = [0, 2, 4, 7, 9]
        /// Four, so the ones the finger's just left can ring on.
        var row = [Glass](repeating: Glass(), count: 4), on = 0
        var volume: Float = 0, side: Float = 0
        var key = 60.0, home = 60.0, wantVolume: Float = 0, wantSide: Float = 0
        /// How long the finger's been on this one, how much it's still more skin than glass, and how far round it's got.
        var since = 9.0, fresh: Float = 1, round: Float = 0
        var dull: Float = 0, dice: UInt32 = 7

        /// The nearest glass to where the game would like it to be.
        var nearest: Double {
            let octave = ((key - home) / 12).rounded(.down)
            var best = home, off = Double.infinity
            for up in stride(from: octave - 1, through: octave + 1, by: 1) {
                for glass in Self.glasses where abs(home + 12 * up + glass - key) < off { best = home + 12 * up + glass; off = abs(best - key) }
            }
            return best
        }

        /// The cheapest noise there is, from -1 to 1.
        mutating func roll() -> Float {
            dice = dice &* 1_664_525 &+ 1_013_904_223
            return Float(Int32(bitPattern: dice)) / 2_147_483_648
        }

        /// The finger goes to the nearest glass, if it's plainly nearer than the one it's on and it's been there a moment.
        mutating func move() {
            guard wantVolume > 0, since > 0.085 || volume < 0.0005 else { return }
            let next = nearest, now = row[on].key
            guard next != now, now < -999 || volume < 0.0005 || abs(key - next) + 0.35 < abs(key - now) else { return }
            (since, fresh) = (0, 1)
            if let same = row.firstIndex(where: { $0.key == next }) { return on = same }
            on = row.indices.min { row[$0].ringing < row[$1].ringing }!
            row[on] = Glass(key: next, luck: Double(roll()))
        }
    }

    /// The wire in a bulb, which shakes twice for every turn of the mains.
    private struct Buzz {
        var volume: Float = 0, want: Float = 0, turn: Float = 0, shake: Float = 1, dice: UInt32 = 5
    }

    /// A page of a magazine is big and soft. Slowly, it's a crinkle here and there, no two alike. Quickly, it's mostly the air it pushes about. It hasn't got a note.
    private struct Rustle {
        /// One crinkle dying away: how far round it goes each sample, how much is left, and where it's got to.
        struct Click { var turn: Float = 0, fades: Float = 0, now: Float = 0, before: Float = 0, side: Float = 0 }
        var clicks = [Click](repeating: Click(), count: 8)
        var speed: Float = 0, want: Float = 0, side: Float = 0
        var next = 0, low: Float = 0, lower: Float = 0, soft: Float = 0, uneven: Float = 0.5
        var dice: UInt64 = 2027
        /// Anything from 0 up to 1.
        mutating func roll() -> Float {
            dice = dice &* 6_364_136_223_846_793_005 &+ 1_442_695_040_888_963_407
            return Float(dice >> 40) / Float(1 << 24)
        }
    }

    private struct Desk {
        var voices: [Voice] = []
        var hum = Hum()
        var rustle = Rustle()
        var buzz = Buzz()
    }

    private let desk = OSAllocatedUnfairLock(uncheckedState: Desk())

    func strike(_ sample: Sample, volume: Float, bend: Double, side: Float, after delay: TimeInterval) {
        let turn = (max(-1, min(1, side)) + 1) * .pi / 4, waits = max(0, Int(delay * Self.rate))
        // 1.414, so something in the middle is as loud as it was on its own.
        let loud: Float = volume * 1.414
        let voice = Voice(sample: sample, step: bend * sample.rate / Self.rate, left: loud * cos(turn), right: loud * sin(turn), waits: waits)
        desk.withLockUnchecked { desk in
            // Forty at once is plenty. The one that's been going longest makes room.
            if desk.voices.count >= Self.most, let old = desk.voices.indices.max(by: { desk.voices[$0].at < desk.voices[$1].at }) { desk.voices.remove(at: old) }
            desk.voices.append(voice)
        }
    }

    func hum(key: Double, home: Double, volume: Float, side: Float) {
        desk.withLockUnchecked { desk in
            desk.hum.key = key
            desk.hum.home = home
            desk.hum.wantVolume = volume
            desk.hum.wantSide = max(-1, min(1, side))
        }
    }

    func rustle(_ speed: Float, side: Float) {
        desk.withLockUnchecked { desk in (desk.rustle.want, desk.rustle.side) = (max(0, min(16, speed)), side) }
    }
    func buzz(_ volume: Float) { desk.withLockUnchecked { $0.buzz.want = volume } }

    func damp(_ time: Double) {
        let fades = Float(exp(-1 / (time * Self.rate)))
        desk.withLockUnchecked { desk in
            desk.voices.removeAll { $0.waits > 0 }
            for i in desk.voices.indices { desk.voices[i].fades = fades }
            desk.hum.wantVolume = 0
            desk.buzz.want = 0
        }
    }

    /// All of it, at once. Nobody's listening by now, and anything left ringing would still be ringing when they came back.
    func clear() {
        desk.withLockUnchecked { desk in
            desk.voices.removeAll(keepingCapacity: true)
            (desk.hum, desk.rustle, desk.buzz) = (Hum(), Rustle(), Buzz())
        }
    }

    func render(_ frames: Int, _ left: UnsafeMutablePointer<Float>, _ right: UnsafeMutablePointer<Float>) {
        left.update(repeating: 0, count: frames)
        right.update(repeating: 0, count: frames)
        desk.withLockUnchecked { desk in
            for i in desk.voices.indices { Self.add(&desk.voices[i], frames, left, right) }
            desk.voices.removeAll { $0.waits <= 0 && (Int($0.at) >= $0.sample.left.count - 1 || $0.still < 0.001) }
            Self.add(&desk.hum, frames, left, right)
            Self.add(&desk.rustle, frames, left, right)
            Self.add(&desk.buzz, frames, left, right)
        }
        // Loud on loud bends over instead of breaking.
        for i in 0..<frames {
            left[i] = Self.soft(left[i])
            right[i] = Self.soft(right[i])
        }
    }

    private static func soft(_ x: Float) -> Float { abs(x) < 0.7 ? x : (x < 0 ? -1 : 1) * (0.7 + 0.3 * tanh((abs(x) - 0.7) / 0.3)) }

    private static func add(_ voice: inout Voice, _ frames: Int, _ left: UnsafeMutablePointer<Float>, _ right: UnsafeMutablePointer<Float>) {
        guard voice.waits < frames else { return voice.waits -= frames }
        let from = max(0, voice.waits), step = voice.step, last = voice.sample.left.count - 1
        voice.waits = 0
        var at = voice.at, still = voice.still
        let fades = voice.fades
        voice.sample.left.withUnsafeBufferPointer { l in
            voice.sample.right.withUnsafeBufferPointer { r in
                for i in from..<frames {
                    let k = Int(at)
                    guard k < last else { break }
                    let part = Float(at - Double(k))
                    left[i] += (l[k] + (l[k + 1] - l[k]) * part) * voice.left * still
                    right[i] += (r[k] + (r[k + 1] - r[k]) * part) * voice.right * still
                    still *= fades
                    at += step
                }
            }
        }
        voice.at = max(at, voice.at + 0.0001)
        voice.still = still
    }

    private static func add(_ rustle: inout Rustle, _ frames: Int, _ left: UnsafeMutablePointer<Float>, _ right: UnsafeMutablePointer<Float>) {
        guard rustle.speed > 0.01 || rustle.want > 0 else { return }
        let pan = max(-1, min(1, rustle.side))
        for i in 0..<frames {
            // It starts and stops as quickly as a hand does.
            rustle.speed += (rustle.want - rustle.speed) * (rustle.want > rustle.speed ? 0.0012 : 0.0007)
            let speed = rustle.speed, chance = speed * 16 / Float(rate)
            if rustle.roll() < chance {
                // Most of them are tiny, and now and then there's a big one, if it's going fast enough to make one.
                let size = 0.027 * min(6, 3 + speed / 2, pow(rustle.roll() + 0.004, -0.62)), pitch = 500 + 2300 * pow(rustle.roll(), 1.6)
                var click = Rustle.Click(turn: 2 * .pi * pitch / Float(rate), fades: exp(-1 / (Float(rate) * (0.0003 + 0.0009 * rustle.roll() * rustle.roll()))), side: rustle.roll() * 1.2 - 0.6)
                // It comes up from nothing, or it's a tick.
                click.now = size * sin(click.turn) * (rustle.roll() < 0.5 ? -1 : 1)
                rustle.clicks[rustle.next] = click
                rustle.next = (rustle.next + 1) % rustle.clicks.count
            }
            // And the air it pushes about, which is only a breath. The faster it goes, the higher that is.
            if i & 63 == 0 { rustle.uneven += (rustle.roll() - rustle.uneven) * 0.22 }
            let air = rustle.roll() - 0.5, high = 0.1 + 0.014 * speed
            rustle.low += (air - rustle.low) * high
            rustle.lower += (rustle.low - rustle.lower) * 0.05
            rustle.soft += (rustle.low - rustle.lower - rustle.soft) * high
            let breath = rustle.soft * speed / (speed + 6) * 0.5 * (0.1 + 3.6 * rustle.uneven * rustle.uneven)
            var l = breath * (1 - max(0, pan)), r = breath * (1 + min(0, pan))
            for k in rustle.clicks.indices where abs(rustle.clicks[k].now) + abs(rustle.clicks[k].before) > 0.00001 {
                let click = rustle.clicks[k], next = 2 * click.fades * cos(click.turn) * click.now - click.fades * click.fades * click.before
                (rustle.clicks[k].before, rustle.clicks[k].now) = (click.now, next)
                let side = max(-1, min(1, pan + click.side))
                l += click.now * (1 - max(0, side))
                r += click.now * (1 + min(0, side))
            }
            left[i] += l
            right[i] += r
        }
    }

    private static func add(_ hum: inout Hum, _ frames: Int, _ left: UnsafeMutablePointer<Float>, _ right: UnsafeMutablePointer<Float>) {
        let block = 32, second = Float(rate)
        for from in stride(from: 0, to: frames, by: block) {
            guard hum.volume > 0.0002 || hum.wantVolume > 0 else { return }
            let count = min(block, frames - from), part = Float(count) / second
            hum.since += Double(count) / rate
            hum.move()
            // The slow things, once for every 32 samples: louder in 0.12 s, quieter in 0.14, from ear to ear in 0.03.
            let louder = (hum.wantVolume - hum.volume) * part / (hum.wantVolume > hum.volume ? 0.12 : 0.14) / Float(count)
            hum.side += (hum.wantSide - hum.side) * part / 0.03
            hum.fresh *= 1 - part / 0.05
            hum.round += 0.85 * part
            if hum.round > 1 { hum.round -= 1 }
            let l = 1 - max(0, hum.side), r = 1 + min(0, hum.side)
            // The finger drags the glass's pattern round with it, so it swells four times on the way round.
            let sway = 1 + 0.16 * sin(8 * .pi * hum.round), skin = 0.045 * (1 + 6 * hum.fresh) * (1 + 0.4 * sin(2 * .pi * hum.round))
            let shove = 4.4 * hum.row[hum.on].dies * sway * (1 - 0.6 * hum.fresh) / hum.row[hum.on].stepA
            let on = hum.on
            hum.row.withUnsafeMutableBufferPointer { row in
                var volume = hum.volume, dull = hum.dull, dice = hum.dice
                for i in from..<(from + count) {
                    volume += louder
                    dice = dice &* 1_664_525 &+ 1_013_904_223
                    let noise = Float(Int32(bitPattern: dice)) / 2_147_483_648
                    dull += (noise - dull) * 0.35
                    var x: Float = 0, y: Float = 0
                    for g in 0..<row.count where g == on || row[g].ringing > 0.0004 {
                        var glass = row[g], pushA: Float = 0, pushB: Float = 0
                        if g == on {
                            // Wet skin, all the time. And once every time the glass comes round, it sticks for a moment, and that's a shove.
                            pushA = noise * 0.09
                            pushB = pushA
                            if glass.a <= 0, glass.a + glass.stepA * glass.da > 0 { pushA = shove * (1 + 0.3 * noise) }
                            if glass.b <= 0, glass.b + glass.stepB * glass.db > 0 { pushB = shove * (1 + 0.3 * noise) * 0.62 }
                        }
                        glass.da += glass.stepA * (pushA - glass.a - glass.dies * glass.da)
                        glass.a += glass.stepA * glass.da
                        glass.db += glass.stepB * (pushB - glass.b - glass.dies * glass.db)
                        glass.b += glass.stepB * glass.db
                        x += glass.a
                        y += glass.b
                        row[g] = glass
                    }
                    let rub = (noise - dull) * skin + 0.05 * row[on].a * row[on].da
                    left[i] += (0.80 * x + 0.55 * y + rub) * volume * l
                    right[i] += (0.62 * x + 0.85 * y + rub) * volume * r
                }
                (hum.volume, hum.dull, hum.dice) = (volume, dull, dice)
            }
        }
    }

    private static func add(_ buzz: inout Buzz, _ frames: Int, _ left: UnsafeMutablePointer<Float>, _ right: UnsafeMutablePointer<Float>) {
        guard buzz.volume > 0.0001 || buzz.want > 0 else { return }
        for i in 0..<frames {
            if i % 32 == 0 {
                buzz.dice = buzz.dice &* 1_664_525 &+ 1_013_904_223
                buzz.shake += (1 + 0.5 * Float(Int32(bitPattern: buzz.dice)) / 2_147_483_648 - buzz.shake) * 0.02
            }
            buzz.volume += (buzz.want - buzz.volume) * 0.0004
            buzz.turn += Float(120 / rate)
            if buzz.turn > 1 { buzz.turn -= 1 }
            // Its second, third, fourth and fifth notes, all from one sine and one cosine.
            let s = sin(2 * .pi * buzz.turn), c = cos(2 * .pi * buzz.turn), s2 = 2 * s * c, c2 = 1 - 2 * s * s, s3 = s2 * c + c2 * s, c3 = c2 * c - s2 * s
            let wire = (0.30 * s2 + s3 + 1.30 * s2 * c2 + 0.40 * (s3 * c2 + c3 * s2)) * buzz.shake * buzz.volume * 0.7
            left[i] += wire
            right[i] += wire
        }
    }
}
