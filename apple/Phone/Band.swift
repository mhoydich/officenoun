import AVFoundation
import os

/// What the games play on: the museum's glass, lamp, feet and owl, at any pitch, at the exact moment they're wanted.
/// The television's got one too. It knows a few more tricks, and they're all further down.
@MainActor
final class Band {
    private let folders: [URL]
    private let mixer: Mixer
    /// It never stops to open a file. If something hasn't been opened yet, that's silence.
    private let ahead: Bool
    private let engine = AVAudioEngine()
    private var speaker: AVAudioSourceNode?
    private var samples: [String: Mixer.Sample] = [:]
    private(set) var playing = false
    /// How the museum's sound was left, and so how a game comes in: with none at all, minding the ring switch, or out loud because somebody asked.
    enum Manners { case silent, polite, asked }
    static var manners = Manners.asked
    private var ears: [any NSObjectProtocol] = []
    /// For tests and films. Set this and nothing comes out of the speaker. Whoever set it gets the band, and pulls the sound out by hand.
    static var byHand: ((Band) -> Void)?
    /// The glass we have, low to high. Anything between two of them is bent to fit.
    private static let keys = [72, 73, 74, 75, 76, 77, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91]

    /// The same folder the room's sounds are in.
    init(folder: URL) { (folders, mixer, ahead) = ([folder], Mixer(), false) }

    /// The television's. It looks in the first folder first, it's got room for more at once, and it's all `level` times as loud.
    /// Nothing's opened when it's wanted, so `open` everything before that.
    init(folders: [URL], most: Int, level: Float) { (self.folders, mixer, ahead) = (folders, Mixer(most: most, level: level, crowded: true), true) }

    /// The same way the museum was.
    func start() { if !playing { begin(Self.manners) } }

    /// Somebody's pressed start on a game that's all listening, so nothing else gets a say: not the ring switch, and not a room they'd turned down.
    func insist() { begin(.asked) }

    private func begin(_ manners: Manners) {
        guard manners != .silent else { return }
        let first = !playing
        playing = true
        if began == nil { began = .now }
        if let byHand = Self.byHand { return first ? byHand(self) : () }
        #if os(iOS)
        try? AVAudioSession.sharedInstance().setCategory(manners == .asked ? .playback : .ambient, options: .mixWithOthers)
        try? AVAudioSession.sharedInstance().setActive(true)
        #elseif os(tvOS)
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: .mixWithOthers)
        // A little at a time, or a note somebody's just played has to wait for the one before to be finished with.
        try? AVAudioSession.sharedInstance().setPreferredIOBufferDuration(512 / Mixer.rate)
        try? AVAudioSession.sharedInstance().setActive(true)
        #endif
        guard first else { return carryOn() }
        #if !os(iOS)
        // A Mac with nothing to play through says so here. Starting it anyway would be the end of the app.
        guard engine.outputNode.outputFormat(forBus: 0).channelCount > 0 else { playing = false; return }
        #endif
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
        guard playing, Self.byHand == nil, !engine.isRunning || isStuck else { return }
        if isStuck { engine.stop() }
        mixer.clear() // or everything struck while nobody could hear it comes out at once
        #if os(iOS) || os(tvOS)
        try? AVAudioSession.sharedInstance().setActive(true)
        #endif
        try? engine.start()
    }

    /// The engine says so from a thread of its own.
    private func listen() {
        ears = [NotificationCenter.default.addObserver(forName: .AVAudioEngineConfigurationChange, object: nil, queue: nil) { [weak self] _ in Task { @MainActor in self?.carryOn() } }]
        #if os(iOS) || os(tvOS)
        ears.append(NotificationCenter.default.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: nil) { [weak self] note in
            guard note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt == AVAudioSession.InterruptionType.ended.rawValue else { return }
            Task { @MainActor in self?.carryOn() }
        })
        #endif
    }

    /// One note on the glass. 72 is the C above the middle one, and half a step is one.
    /// `side` is -1 for the left ear and 1 for the right. `delay` is in seconds, and it's kept to the sample.
    func glass(_ key: Double, _ volume: Float = 0.8, side: Float = 0, after delay: TimeInterval = 0) {
        let near = Self.keys.min { abs(Double($0) - key) < abs(Double($1) - key) }!
        strike("glass-\(near)", volume, bend: pow(2, (key - Double(near)) / 12), side: side, after: delay)
    }

    /// Any other sound in the folder by its name: "on", "off", "door", "hoot", "paper", "fold", "step-0" to "step-3".
    func play(_ name: String, _ volume: Float = 1, bend: Double = 1, side: Float = 0, after delay: TimeInterval = 0) {
        strike(name, volume, bend: bend, side: side, after: delay)
    }

    /// One soft note that stays on until it's told otherwise, and slides to wherever it's sent. Volume 0 is off.
    func hum(_ key: Double, _ volume: Float, side: Float = 0) {
        guard playing else { return }
        mixer.hum(pitch: 440 * pow(2, (key - 69) / 12), volume: volume, side: side)
    }

    /// Everything that hasn't been heard yet, never mind. What's still ringing stops as quickly as a hand would stop it.
    func hush(_ time: Double = 0.012) { mixer.damp(time) }

    /// Have these open already, so the first one isn't late.
    func warm(_ names: [String]) { for name in names { _ = sample(name) } }

    /// The next stretch of sound, for tests and films.
    func pull(_ frames: Int) -> (left: [Float], right: [Float]) {
        var left = [Float](repeating: 0, count: frames), right = left
        left.withUnsafeMutableBufferPointer { l in right.withUnsafeMutableBufferPointer { r in mixer.render(frames, l.baseAddress!, r.baseAddress!) } }
        return (left, right)
    }

    // MARK: What the television's can do

    /// One thing struck. Everything but its name can be left out.
    struct Stroke {
        let name: String
        var volume: Float = 1, bend = 1.0, side: Float = 0
        /// When, in the band's own seconds. Nothing means now.
        var at: Double?
        /// Whose it is, so theirs can be stopped without stopping anybody else's. 0 is nobody's.
        var whose = 0
        /// How many of theirs can be going at once. If this one's one too many, their oldest lets go when it starts, and this is how quickly.
        var atOnce = Int.max, letsGo = 0.03
        /// It's the beat, so it's never the one that makes room.
        var kept = false
        /// There's a hand on it after this long, whether or not there's another one, and this is how quickly it stops then.
        var hand: (after: Double, quickly: Double)?
        /// While that much of it's being heard, everything else is turned down to this. At 1 nobody is, and nobody turns this one down either.
        var clears: (to: Float, when: ClosedRange<Double>)?
    }

    /// When it first started, by the clock on the wall. By hand, nothing's been pulled out of it before then.
    private(set) var began: ContinuousClock.Instant?

    /// It's been started, and nothing outside has stopped it since.
    var isGoing: Bool { playing && (Self.byHand != nil || engine.isRunning && !isStuck) }

    /// Sometimes the engine thinks it's running, but the sound card hasn't asked for anything in a while.
    private var isStuck: Bool { ahead && mixer.late(now) > 3 }

    /// What time it is for the band. It counts in the sound card's seconds. By hand, it's how much has been pulled out so far.
    var now: Double { Self.byHand == nil ? Self.card(mach_absolute_time()) : mixer.now }

    /// When that is, or was, in the band's own seconds.
    func moment(_ when: ContinuousClock.Instant) -> Double {
        if Self.byHand != nil, let began { return began.duration(to: when) / .seconds(1) }
        // Two clocks, read one straight after the other. If something got in between them that pair's no good, so it's the closest of three.
        let pairs = (0..<3).map { _ in (before: now, wall: ContinuousClock.now, after: now) }, pair = pairs.min { $0.after - $0.before < $1.after - $1.before }!
        return Self.moment(when, wall: pair.wall, card: (pair.before + pair.after) / 2)
    }

    /// One of these clocks goes on while a Mac's asleep and the other one stops, so how far apart they are is no use a minute later. It's never kept.
    nonisolated static func moment(_ when: ContinuousClock.Instant, wall: ContinuousClock.Instant, card: Double) -> Double { card + wall.duration(to: when) / .seconds(1) }

    /// If there's no such sound, nothing happens, and it says so.
    @discardableResult
    func strike(_ stroke: Stroke) -> Bool {
        guard let sample = sample(stroke.name) else { return false }
        guard playing, stroke.volume > 0 else { return true }
        mixer.strike(sample, volume: stroke.volume, bend: stroke.bend, side: stroke.side, at: stroke.at, whose: stroke.whose, atOnce: stroke.atOnce, letsGo: stroke.letsGo, kept: stroke.kept, hand: stroke.hand, clears: stroke.clears)
        return true
    }

    /// Something that goes on underneath. It slides to that volume in about that long, and at nothing it stops. If it isn't a loop it stops by itself.
    @discardableResult
    func bed(_ name: String, _ volume: Float, side: Float = 0, loops: Bool = true, over seconds: Double) -> Bool {
        guard playing, let sample = sample(name) else { return false }
        mixer.bed(name, sample, volume: volume, side: side, loops: loops, over: seconds)
        return true
    }

    /// The same as `hush`, but only theirs.
    func hush(_ time: Double = 0.012, whose: Int) { mixer.damp(time, whose: whose) }

    /// How something's got ready. A loop's joined up with itself, and something next door comes through the wall.
    enum Kind: Sendable { case plain, loop, nextDoor }

    /// Opens all of these somewhere else, a few at a time, so nobody ever waits for a file. One that isn't there is left out.
    func open(_ names: [String], as kind: Kind = .plain) async {
        var rest = names.filter { samples[$0] == nil }[...]
        while !rest.isEmpty {
            let some = Array(rest.prefix(8)), folders = folders
            rest = rest.dropFirst(8)
            let made = await Task.detached { some.compactMap { name in Self.read(name, in: folders).map { (name, $0.ready(kind)) } } }.value
            for (name, sample) in made { samples[name] = sample }
        }
    }
    func has(_ name: String) -> Bool { samples[name] != nil }
    /// How long it is, in seconds.
    func length(_ name: String) -> Double { samples[name].map { Double($0.left.count) / $0.rate } ?? 0 }
    /// It comes off the desk first, so the last of a big sound is let go of here and never by the sound card.
    func forget(_ name: String) { mixer.drop(name); samples[name] = nil }

    /// How far ahead of itself the sound card's asking. Anything wanted sooner than this may already have been handed over without it. By hand it's nothing.
    var reach: Double { mixer.reach }

    /// How many things can be heard, and how many are still to come.
    var busy: (heard: Int, waiting: Int) { mixer.busy }

    /// The sound card counts in ticks of its own.
    private nonisolated static let tick: Double = { var base = mach_timebase_info_data_t(); mach_timebase_info(&base); return Double(base.numer) / Double(base.denom) / 1e9 }()
    private nonisolated static func card(_ ticks: UInt64) -> Double { Double(ticks) * tick }

    private func strike(_ name: String, _ volume: Float, bend: Double, side: Float, after delay: TimeInterval) {
        guard playing, volume > 0, let sample = sample(name) else { return }
        mixer.strike(sample, volume: volume, bend: bend, side: side, after: delay)
    }

    private func sample(_ name: String) -> Mixer.Sample? {
        if let known = samples[name] { return known }
        guard !ahead, let made = Self.read(name, in: folders) else { return nil }
        samples[name] = made
        return made
    }

    private nonisolated static func read(_ name: String, in folders: [URL]) -> Mixer.Sample? {
        // Nearly all of them are m4a. A loop's better off as a wav, because an m4a can have a bit of nothing at either end.
        let places = folders.flatMap { folder in [".m4a", ".wav"].map { folder.appendingPathComponent(name + $0) } }
        guard let place = places.first(where: { FileManager.default.fileExists(atPath: $0.path) }), let file = try? AVAudioFile(forReading: place), file.length > 0,
              let page = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(file.length)), (try? file.read(into: page)) != nil,
              let channels = page.floatChannelData else { return nil }
        let count = Int(page.frameLength), left = Array(UnsafeBufferPointer(start: channels[0], count: count))
        let right = file.processingFormat.channelCount > 1 ? Array(UnsafeBufferPointer(start: channels[1], count: count)) : left
        return Mixer.Sample(left: left, right: right, rate: file.processingFormat.sampleRate)
    }

    /// The sound card asks for this on a thread of its own, so it's made where nothing belongs to the main one.
    private nonisolated static func node(_ mixer: Mixer, _ format: AVAudioFormat) -> AVAudioSourceNode {
        let tick = tick
        return AVAudioSourceNode(format: format) { _, time, frames, list in
            guard list.pointee.mNumberBuffers > 1 else { return noErr }
            // When the first of these will be heard. If the card doesn't say, it's about now.
            let asked = Double(mach_absolute_time()) * tick, says = time.pointee.mFlags.contains(.hostTimeValid) ? Double(time.pointee.mHostTime) * tick : asked
            withUnsafeMutablePointer(to: &list.pointee.mBuffers) { ears in
                guard let left = ears[0].mData?.assumingMemoryBound(to: Float.self), let right = ears[1].mData?.assumingMemoryBound(to: Float.self) else { return }
                mixer.render(Int(frames), at: says, asked: asked, left, right)
            }
            return noErr
        }
    }
}

/// Does the adding up. Everything goes through one lock that nobody holds for long.
final class Mixer: Sendable {
    static let rate = 48_000.0
    /// How many things there's room for at once, and how loud it all is together.
    private let most: Int, level: Float
    /// Eight people at once, so room's made when somebody starts and not when they're asked to, and whoever makes it lets go instead of stopping dead.
    private let crowded: Bool
    /// More than this waiting and something's wrong, so that's that.
    private static let line = 400

    init(most: Int = 40, level: Float = 1, crowded: Bool = false) {
        (self.most, self.level, self.crowded) = (most, level, crowded)
        // So nobody's looking for somewhere to put them while the sound card's waiting.
        if crowded { desk.withLockUnchecked { $0.voices.reserveCapacity(Self.line) } }
    }

    struct Sample: Sendable {
        let left: [Float], right: [Float]
        let rate: Double

        func ready(_ kind: Band.Kind) -> Self {
            switch kind {
            case .plain: self
            case .loop: joinedUp()
            case .nextDoor: throughTheWall()
            }
        }

        /// The end's laid over the beginning, so it goes round and round and nobody can say where.
        private func joinedUp(_ seconds: Double = 0.03) -> Self {
            let lap = min(left.count / 4, Int(seconds * rate)), end = left.count - lap
            guard lap > 1 else { return self }
            func join(_ x: [Float]) -> [Float] {
                var y = Array(x[..<end])
                for i in 0..<lap {
                    let turn = Float(i) / Float(lap) * .pi / 2
                    y[i] = x[i] * sin(turn) + x[end + i] * cos(turn)
                }
                return y + [y[0]]
            }
            return Self(left: join(left), right: join(right), rate: rate)
        }

        /// Nothing much gets through over 900, and there's only one place for it to come from.
        private func throughTheWall(_ hz: Double = 900) -> Self {
            let turn = 2 * .pi * hz / rate, wide = sin(turn) / 2.squareRoot(), all = 1 + wide
            let b = Float((1 - cos(turn)) / all / 2), a = Float(-2 * cos(turn) / all), c = Float((1 - wide) / all)
            var (x1, x2, y1, y2): (Float, Float, Float, Float) = (0, 0, 0, 0)
            let wall = zip(left, right).map { l, r in
                let x = (l + r) / 2, y = b * (x + 2 * x1 + x2) - a * y1 - c * y2
                (x1, x2, y1, y2) = (x, x1, y, y1)
                return y
            }
            return Self(left: wall, right: wall, rate: rate)
        }
    }

    private struct Voice {
        let sample: Sample
        let step: Double
        let left: Float, right: Float
        var at = 0.0
        var waits: Int
        /// How loud it still is, and what's left of that after each sample.
        var still: Float = 1, fades: Float = 1
        /// The moment it's for, if there is one. It isn't known how many samples away that is until the sound card says what time it is.
        var due: Double?
        var whose = 0, atOnce = Int.max, letsGo: Float = 1, kept = false
        /// How much of the sample's been heard when the hand comes down, and what's left after each sample from then on.
        var hand = Double.infinity, dies: Float = 1
        /// The same, for who's making way for it.
        var clears: (to: Float, when: ClosedRange<Double>)?
        /// Nobody's heard any of it yet.
        var waiting: Bool { waits > 0 || due != nil }
    }

    /// Something that goes on underneath.
    private struct Bed {
        let name: String, sample: Sample
        let step: Double, left: Float, right: Float
        let loops: Bool
        var at = 0.0, volume: Float = 0, want: Float
        /// How much of the way there it goes with every sample.
        var slides: Float
        var done = false
    }

    private struct Hum {
        var pitch = 220.0, volume: Float = 0, side: Float = 0
        var wantPitch = 220.0, wantVolume: Float = 0, wantSide: Float = 0
        var turn = 0.0
    }

    private struct Desk {
        var voices: [Voice] = []
        var hum = Hum()
        var beds: [Bed] = []
        /// The moment the next sample's for, and whether the sound card's ever said.
        var now = 0.0, told = false
        /// How many times running the card's said something else.
        var doubts = 0
        /// How long after it asks the last of what it's given is heard. It goes up at once and comes down slowly.
        var reach = 0.0
        /// How far everybody's turned down, for whatever they're making way for.
        var down: Float = 1

        /// Somebody's about to start. If they've got too many going already, their oldest lets go. If there are too many altogether it's the oldest there is, but never the beat.
        /// Whatever they've only just started is the rest of a chord, and that stays. If the last thing was a chord, all of it goes.
        mutating func makeRoom(for new: Int, _ most: Int) {
            let (whose, atOnce) = (voices[new].whose, voices[new].atOnce)
            var theirs = 0
            repeat {
                var all = 0, oldest: Int?, their: Int?
                theirs = 0
                for i in voices.indices where voices[i].at > 0 && voices[i].fades == 1 {
                    all += 1
                    if !voices[i].kept, oldest.map({ voices[i].at > voices[$0].at }) ?? true { oldest = i }
                    guard voices[i].whose == whose, voices[i].at > Mixer.chord * voices[i].step else { continue }
                    theirs += 1
                    if their.map({ voices[i].at > voices[$0].at }) ?? true { their = i }
                }
                if theirs >= atOnce, let their { voices[their].fades = voices[new].letsGo } else if all >= most, let oldest { voices[oldest].fades = Mixer.letGo }
            } while theirs > atOnce
        }

        /// What the card says wobbles a bit, so it's followed slowly, or two notes would land a hair further apart than they should.
        /// If it's really somewhere else it's been stopped and started, and then it's right and we're wrong.
        mutating func pass(_ frames: Int, _ says: Double?) -> Double {
            if let says {
                let off = says - now
                doubts = abs(off) > 0.005 ? doubts + 1 : 0
                if !told || abs(off) > 0.1 || doubts > 8 { (now, told, doubts) = (says, true, 0) } else if doubts == 0 { now += off * 0.02 }
            }
            defer { now += Double(frames) / Mixer.rate }
            return now
        }
    }

    private let desk = OSAllocatedUnfairLock(uncheckedState: Desk())

    /// The moment the next sample's for.
    var now: Double { desk.withLockUnchecked { $0.now } }
    /// How long ago the sound card ought to have asked for that. If it's never asked for anything, it isn't late.
    func late(_ now: Double) -> Double { desk.withLockUnchecked { $0.told ? now - $0.now : 0 } }
    var reach: Double { desk.withLockUnchecked { $0.reach } }
    var busy: (heard: Int, waiting: Int) {
        desk.withLockUnchecked { desk in
            let waiting = desk.voices.count { $0.waiting }
            return (desk.voices.count - waiting + desk.beds.count, waiting)
        }
    }

    /// After so long, or else at a moment on the sound card's own clock.
    func strike(_ sample: Sample, volume: Float, bend: Double, side: Float, after delay: TimeInterval = 0, at due: Double? = nil, whose: Int = 0, atOnce: Int = .max, letsGo: Double = 0.03, kept: Bool = false,
                hand: (after: Double, quickly: Double)? = nil, clears: (to: Float, when: ClosedRange<Double>)? = nil) {
        let turn = (max(-1, min(1, side)) + 1) * .pi / 4, waits = max(0, Int(delay * Self.rate))
        // 1.414, so something in the middle is as loud as it was on its own.
        let loud: Float = volume * 1.414
        let step = bend * sample.rate / Self.rate, second = Self.rate * step
        var voice = Voice(sample: sample, step: step, left: loud * cos(turn), right: loud * sin(turn), waits: waits, due: due, whose: whose, atOnce: atOnce, letsGo: Self.fades(letsGo), kept: kept)
        if let hand { (voice.hand, voice.dies) = (hand.after * second, Self.fades(hand.quickly)) }
        if let clears { voice.clears = (clears.to, clears.when.lowerBound * second...clears.when.upperBound * second) }
        desk.withLockUnchecked { desk in
            if crowded {
                guard desk.voices.count < Self.line else { return }
            } else if desk.voices.count >= most, let old = desk.voices.indices.max(by: { desk.voices[$0].at < desk.voices[$1].at }) {
                // Forty at once is plenty. The one that's been going longest makes room.
                desk.voices.remove(at: old)
            }
            desk.voices.append(voice)
        }
    }
    /// Six thousandths of a second. It's quick, and it doesn't click.
    private static let letGo = fades(0.006)
    /// Nobody can hear which of two notes came first when they're closer than this.
    private static let chord = 0.03 * rate
    /// What's left after each sample of something that's down to a third in that long. It's always a bit less than all of it, or nothing would ever make room.
    private static func fades(_ seconds: Double) -> Float { Float(exp(-1 / (max(0.0001, min(60, seconds)) * rate))) }

    func bed(_ name: String, _ sample: Sample, volume: Float, side: Float, loops: Bool, over seconds: Double) {
        let slides = Float(1 - exp(-5 / (max(0.001, seconds) * Self.rate))), turn = (max(-1, min(1, side)) + 1) * .pi / 4
        desk.withLockUnchecked { desk in
            if let i = desk.beds.firstIndex(where: { $0.name == name }) {
                (desk.beds[i].want, desk.beds[i].slides) = (volume, slides)
            } else if volume > 0 {
                desk.beds.append(Bed(name: name, sample: sample, step: sample.rate / Self.rate, left: 1.414 * cos(turn), right: 1.414 * sin(turn), loops: loops, want: volume, slides: slides))
            }
        }
    }

    func drop(_ name: String) { desk.withLockUnchecked { $0.beds.removeAll { $0.name == name } } }

    func hum(pitch: Double, volume: Float, side: Float) {
        desk.withLockUnchecked { desk in
            if desk.hum.volume < 0.0005 { desk.hum.pitch = pitch } // starting from quiet, start in tune
            desk.hum.wantPitch = pitch
            desk.hum.wantVolume = volume
            desk.hum.wantSide = max(-1, min(1, side))
        }
    }

    /// Everybody's, or only one person's.
    func damp(_ time: Double, whose: Int? = nil) {
        // The sum the phone's always done, so a hand that comes down in no time at all still stops it dead.
        let fades = Float(exp(-1 / (time * Self.rate)))
        desk.withLockUnchecked { desk in
            desk.voices.removeAll { $0.waiting && (whose == nil || $0.whose == whose) }
            for i in desk.voices.indices where whose == nil || desk.voices[i].whose == whose { desk.voices[i].fades = fades }
            guard whose == nil else { return }
            desk.hum.wantVolume = 0
            for i in desk.beds.indices { (desk.beds[i].want, desk.beds[i].slides) = (0, 1 - fades) }
        }
    }

    func clear() {
        desk.withLockUnchecked { desk in
            desk.voices.removeAll(keepingCapacity: true)
            desk.beds.removeAll()
            desk.hum.wantVolume = 0
            (desk.told, desk.down) = (false, 1)
        }
    }

    /// `says` is when the first of them will be heard, by the sound card's own clock, if it knows. `asked` is what that clock says now.
    func render(_ frames: Int, at says: Double? = nil, asked: Double? = nil, _ left: UnsafeMutablePointer<Float>, _ right: UnsafeMutablePointer<Float>) {
        left.update(repeating: 0, count: frames)
        right.update(repeating: 0, count: frames)
        desk.withLockUnchecked { desk in
            let was = desk.told ? desk.now : nil, now = desk.pass(frames, says)
            // The card stopped asking for a bit, and now it's carrying on. Whatever was struck while nobody could hear it is left out, or it all comes out at once.
            if crowded, let was, now - was > 0.1 { desk.voices.removeAll { $0.at == 0 && ($0.due.map { $0 < now - 0.05 } ?? ($0.waits == 0)) } }
            if let says, let asked {
                let far = says + Double(frames) / Self.rate - asked
                desk.reach = far > desk.reach ? far : desk.reach + (far - desk.reach) * 0.01
            }
            var down: Float = 1
            for i in desk.voices.indices {
                if let due = desk.voices[i].due {
                    let waits = max(0, Int(((due - now) * Self.rate).rounded()))
                    desk.voices[i].waits = waits
                    if waits < frames { desk.voices[i].due = nil }
                }
                if crowded, desk.voices[i].at == 0, desk.voices[i].waits < frames { desk.makeRoom(for: i, most) }
                if desk.voices[i].at > desk.voices[i].hand, desk.voices[i].fades == 1 { desk.voices[i].fades = desk.voices[i].dies }
                if let clears = desk.voices[i].clears {
                    if desk.voices[i].waits < frames, clears.when.contains(desk.voices[i].at) { down = min(down, clears.to) }
                } else {
                    Self.add(&desk.voices[i], frames, left, right)
                }
            }
            desk.voices.removeAll { !$0.waiting && (Int($0.at) >= $0.sample.left.count - 1 || $0.still < 0.001) }
            for i in desk.beds.indices { Self.add(&desk.beds[i], frames, left, right) }
            desk.beds.removeAll(where: \.done)
            Self.add(&desk.hum, frames, left, right)
            // That was everybody. They make way, and then it's whoever they're making way for.
            Self.turn(&desk.down, to: down, frames, left, right)
            for i in desk.voices.indices where desk.voices[i].clears != nil { Self.add(&desk.voices[i], frames, left, right) }
        }
        // Loud on loud bends over instead of breaking.
        for i in 0..<frames {
            left[i] = Self.soft(left[i] * level)
            right[i] = Self.soft(right[i] * level)
        }
    }

    private static func soft(_ x: Float) -> Float { abs(x) < 0.7 ? x : (x < 0 ? -1 : 1) * (0.7 + 0.3 * tanh((abs(x) - 0.7) / 0.3)) }

    /// Everything that's been added so far goes down, which is quick, or comes back up, which isn't.
    private static func turn(_ down: inout Float, to want: Float, _ frames: Int, _ left: UnsafeMutablePointer<Float>, _ right: UnsafeMutablePointer<Float>) {
        guard down != 1 || want != 1 else { return }
        let slides = want < down ? makesWay : comesBack
        for i in 0..<frames {
            down += (want - down) * slides
            left[i] *= down
            right[i] *= down
        }
        if want == 1, down > 0.999 { down = 1 }
    }
    private static let makesWay = 1 - fades(0.004), comesBack = 1 - fades(0.15)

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

    private static func add(_ bed: inout Bed, _ frames: Int, _ left: UnsafeMutablePointer<Float>, _ right: UnsafeMutablePointer<Float>) {
        let last = bed.sample.left.count - 1, step = bed.step, want = bed.want, slides = bed.slides
        var at = bed.at, volume = bed.volume
        bed.sample.left.withUnsafeBufferPointer { l in
            bed.sample.right.withUnsafeBufferPointer { r in
                for i in 0..<frames {
                    if at >= Double(last) {
                        guard bed.loops, last > 0 else { bed.done = true; break }
                        // However small it is. A loop of two samples can be gone round twice in one step.
                        at = at.truncatingRemainder(dividingBy: Double(last))
                    }
                    let k = Int(at), part = Float(at - Double(k))
                    volume += (want - volume) * slides
                    left[i] += (l[k] + (l[k + 1] - l[k]) * part) * bed.left * volume
                    right[i] += (r[k] + (r[k + 1] - r[k]) * part) * bed.right * volume
                    at += step
                }
            }
        }
        (bed.at, bed.volume) = (at, volume)
        if want == 0, volume < 0.0002 { bed.done = true }
    }

    private static func add(_ hum: inout Hum, _ frames: Int, _ left: UnsafeMutablePointer<Float>, _ right: UnsafeMutablePointer<Float>) {
        guard hum.volume > 0.0002 || hum.wantVolume > 0 else { return }
        for i in 0..<frames {
            hum.pitch += (hum.wantPitch - hum.pitch) * 0.0009
            hum.volume += (hum.wantVolume - hum.volume) * 0.0006
            hum.side += (hum.wantSide - hum.side) * 0.0008
            hum.turn += hum.pitch / rate
            if hum.turn > 1 { hum.turn -= 1 }
            let a = Float(hum.turn) * 2 * .pi
            let tone = (sin(a) + 0.32 * sin(a * 2) + 0.12 * sin(a * 3)) * hum.volume
            left[i] += tone * (1 - max(0, hum.side))
            right[i] += tone * (1 + min(0, hum.side))
        }
    }
}
