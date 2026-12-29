import AVFoundation
import os

/// What the games play on: the museum's glass, lamp, feet and owl, at any pitch, at the exact moment they're wanted.
@MainActor
final class Band {
    private let folder: URL
    private let mixer = Mixer()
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

    private func strike(_ name: String, _ volume: Float, bend: Double, side: Float, after delay: TimeInterval) {
        guard playing, volume > 0, let sample = sample(name) else { return }
        mixer.strike(sample, volume: volume, bend: bend, side: side, after: delay)
    }

    private func sample(_ name: String) -> Mixer.Sample? {
        if let known = samples[name] { return known }
        guard let file = try? AVAudioFile(forReading: folder.appendingPathComponent(name + ".m4a")), file.length > 0,
              let page = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(file.length)), (try? file.read(into: page)) != nil,
              let channels = page.floatChannelData else { return nil }
        let count = Int(page.frameLength), left = Array(UnsafeBufferPointer(start: channels[0], count: count))
        let right = file.processingFormat.channelCount > 1 ? Array(UnsafeBufferPointer(start: channels[1], count: count)) : left
        let made = Mixer.Sample(left: left, right: right, rate: file.processingFormat.sampleRate)
        samples[name] = made
        return made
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

    private struct Hum {
        var pitch = 220.0, volume: Float = 0, side: Float = 0
        var wantPitch = 220.0, wantVolume: Float = 0, wantSide: Float = 0
        var turn = 0.0
    }

    private struct Desk {
        var voices: [Voice] = []
        var hum = Hum()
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

    func hum(pitch: Double, volume: Float, side: Float) {
        desk.withLockUnchecked { desk in
            if desk.hum.volume < 0.0005 { desk.hum.pitch = pitch } // starting from quiet, start in tune
            desk.hum.wantPitch = pitch
            desk.hum.wantVolume = volume
            desk.hum.wantSide = max(-1, min(1, side))
        }
    }

    func damp(_ time: Double) {
        let fades = Float(exp(-1 / (time * Self.rate)))
        desk.withLockUnchecked { desk in
            desk.voices.removeAll { $0.waits > 0 }
            for i in desk.voices.indices { desk.voices[i].fades = fades }
            desk.hum.wantVolume = 0
        }
    }

    func clear() {
        desk.withLockUnchecked { desk in
            desk.voices.removeAll(keepingCapacity: true)
            desk.hum.wantVolume = 0
        }
    }

    func render(_ frames: Int, _ left: UnsafeMutablePointer<Float>, _ right: UnsafeMutablePointer<Float>) {
        left.update(repeating: 0, count: frames)
        right.update(repeating: 0, count: frames)
        desk.withLockUnchecked { desk in
            for i in desk.voices.indices { Self.add(&desk.voices[i], frames, left, right) }
            desk.voices.removeAll { $0.waits <= 0 && (Int($0.at) >= $0.sample.left.count - 1 || $0.still < 0.001) }
            Self.add(&desk.hum, frames, left, right)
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
