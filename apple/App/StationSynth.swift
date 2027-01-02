import AVFoundation
import Combine
import SwiftUI

@MainActor
final class StationSynth: ObservableObject {
    static let shared = StationSynth()

    @Published var isMuted = false {
        didSet { if isMuted { stopAll() } }
    }

    private enum Sound: Hashable {
        case drum(Int)
        case note(voice: Int, midi: Int)
        case gate, hoof, fanfare, correct, incorrect

        var duration: Double {
            switch self {
            case .drum(let track): [0.42, 0.24, 0.105, 0.55, 0.19][track]
            case .note(let voice, _): [1.55, 0.88, 0.48, 0.54][voice]
            case .gate: 1.1
            case .hoof: 0.115
            case .fanfare: 1.25
            case .correct: 0.45
            case .incorrect: 0.22
            }
        }
    }

    private static let bellNotes = [72, 74, 76, 79, 81, 84]
    private static let sampleRate = 48_000.0
    private lazy var mono = AVAudioFormat(standardFormatWithSampleRate: Self.sampleRate, channels: 1)
    private var engine: AVAudioEngine?
    private var nodes: [AVAudioPlayerNode] = []
    private var nextNode = 0
    private var cache: [Sound: AVAudioPCMBuffer] = [:]
    private var cacheOrder: [Sound] = []
    private let offline = ProcessInfo.processInfo.environment["OFFICE_OFFLINE_TEST"] == "1"

    func playDrum(_ track: Int, velocity: Double = 0.85) {
        guard (0..<5).contains(track) else { return }
        play(.drum(track), velocity)
    }

    func playNote(voice: Int, midi: Int, velocity: Double = 0.8) {
        guard (0..<4).contains(voice), (0...127).contains(midi) else { return }
        play(.note(voice: voice, midi: midi), velocity)
    }

    func playBell(_ index: Int) {
        guard Self.bellNotes.indices.contains(index) else { return }
        playNote(voice: 0, midi: Self.bellNotes[index])
    }

    func playGateBell() { play(.gate, 0.9) }
    func playHoof(intensity: Double = 0.5) { play(.hoof, intensity) }
    func playFanfare() { play(.fanfare, 0.85) }
    func playQuizTick(correct: Bool) { play(correct ? .correct : .incorrect, 0.8) }

    func stopAll() {
        for node in nodes { node.stop() }
        engine?.stop()
        nextNode = 0
    }

    private func play(_ sound: Sound, _ velocity: Double) {
        #if !STATION_RENDER
        guard !isMuted, !offline, velocity.isFinite, velocity > 0, let format = mono,
              startIfNeeded(format), let buffer = buffer(for: sound, format: format) else { return }
        let node = nodes[nextNode]
        nextNode = (nextNode + 1) % nodes.count
        node.volume = Float(min(velocity, 1))
        node.scheduleBuffer(buffer, at: nil, options: .interrupts)
        if !node.isPlaying { node.play() }
        #endif
    }

    #if !STATION_RENDER
    private func startIfNeeded(_ format: AVAudioFormat) -> Bool {
        if engine?.isRunning == true { return true }
        do {
            #if os(iOS) || os(tvOS)
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
            try session.setActive(true)
            #endif
            let engine = self.engine ?? AVAudioEngine()
            let output = engine.outputNode.outputFormat(forBus: 0)
            guard output.sampleRate > 0, output.channelCount > 0 else { return false }
            if nodes.isEmpty {
                self.engine = engine
                for _ in 0..<12 {
                    let node = AVAudioPlayerNode()
                    engine.attach(node)
                    engine.connect(node, to: engine.mainMixerNode, format: format)
                    nodes.append(node)
                }
                engine.mainMixerNode.outputVolume = 0.55
            }
            engine.prepare()
            try engine.start()
            return engine.isRunning
        } catch {
            stopAll()
            return false
        }
    }

    // Synthesis and cache mutation stay on the main actor. The audio callback only plays PCM.
    private func buffer(for sound: Sound, format: AVAudioFormat) -> AVAudioPCMBuffer? {
        if let buffer = cache[sound] { return buffer }
        let frames = Int(sound.duration * Self.sampleRate)
        guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(frames)),
              let samples = buffer.floatChannelData?[0] else { return nil }
        buffer.frameLength = buffer.frameCapacity
        var oscillator = Oscillator(sound)
        for frame in 0..<frames {
            let t = Double(frame) / Self.sampleRate
            let fade = min(1, Double(frame) / 48, Double(frames - 1 - frame) / 480)
            samples[frame] = Float(0.65 * fade * oscillator.sample(at: t))
        }
        // Bound the cache even if a controller plays every possible MIDI note.
        if cacheOrder.count == 48 { cache.removeValue(forKey: cacheOrder.removeFirst()) }
        cacheOrder.append(sound)
        cache[sound] = buffer
        return buffer
    }

    private struct Oscillator {
        let sound: Sound
        let frequency: Double
        private var seed: UInt32 = 0xb711_0ace
        private var low = 0.0
        private var high = 0.0
        private let tau = 2 * Double.pi

        init(_ sound: Sound) {
            self.sound = sound
            if case .note(_, let midi) = sound {
                frequency = 440 * pow(2, (Double(midi) - 69) / 12)
            } else {
                frequency = 0
            }
        }

        mutating func sample(at t: Double) -> Double {
            let phase = tau * t
            switch sound {
            case .drum(0):
                // Integrated pitch sweep down to the shell's resonant frequency.
                let kick = sin(phase * 49 + 19 * (1 - exp(-44 * t)))
                return 0.94 * kick * exp(-11 * t) + 0.17 * noise() * exp(-280 * t)
            case .drum(1):
                let body = sin(phase * 184) + 0.45 * sin(phase * 327)
                let hiss = noise() - low
                return 0.37 * body * exp(-30 * t) + 0.61 * hiss * exp(-18 * t)
            case .drum(2):
                let sizzle = noise() - high
                let metal = sin(phase * 6143) * sin(phase * 8971)
                return (0.52 * sizzle + 0.21 * metal) * exp(-46 * t)
            case .drum(3):
                let p = phase * 86 + 8 * (1 - exp(-35 * t))
                return 0.8 * sin(p) * exp(-8 * t) + 0.28 * sin(1.57 * p) * exp(-21 * t)
            case .drum:
                let echo = t.truncatingRemainder(dividingBy: 0.012)
                let clap = (noise() - low) * exp(-180 * echo) * exp(-32 * t)
                return 0.7 * clap + 0.42 * sin(phase * 831) * exp(-35 * t)
            case .note(let voice, _):
                let p = phase * frequency
                switch voice {
                case 0:
                    let strike = 0.23 * sin(2.014 * p) * exp(-6 * t) + 0.13 * sin(3.97 * p) * exp(-15 * t)
                    return 0.62 * sin(p) * exp(-3.4 * t) + strike
                case 1:
                    let tine = 1.35 * exp(-9 * t) * sin(2 * p)
                    return 0.72 * sin(p + tine) * exp(-5 * t)
                case 2:
                    let bass = sin(p) + 0.22 * sin(2 * p) + 0.08 * sin(3 * p)
                    return 0.84 * bass * (1 - exp(-220 * t)) * exp(-7 * t)
                default:
                    let mallet = 0.32 * sin(4.01 * p) * exp(-32 * t)
                    return 0.72 * sin(p) * exp(-10 * t) + mallet
                }
            case .gate:
                let rim = 0.35 * sin(phase * 845) + 0.27 * sin(phase * 852)
                let bar = 0.28 * sin(phase * 2171) + 0.14 * sin(phase * 3787)
                return rim * exp(-4 * t) + bar * exp(-9 * t) + 0.4 * noise() * exp(-65 * t)
            case .hoof:
                _ = noise()
                let thud = sin(phase * 111 + 3 * (1 - exp(-51 * t)))
                return (0.52 * thud + 0.9 * low) * exp(-41 * t)
            case .fanfare:
                return horn(523.25, t) + horn(659.26, t - 0.095)
                    + horn(783.99, t - 0.19) + horn(1046.50, t - 0.31)
            case .correct:
                return (0.6 * sin(phase * 1318.51) + 0.25 * sin(phase * 1975.53)) * exp(-13 * t)
            case .incorrect:
                return (0.55 * sin(phase * 196) + 0.27 * sin(phase * 479)) * exp(-25 * t)
            }
        }

        private func horn(_ hz: Double, _ t: Double) -> Double {
            guard t > 0 else { return 0 }
            let p = tau * hz * t
            return (0.32 * sin(p) + 0.1 * sin(2 * p)) * (1 - exp(-130 * t)) * exp(-4.6 * t)
        }

        private mutating func noise() -> Double {
            seed = seed &* 1_664_525 &+ 1_013_904_223
            let white = Double(seed) / Double(UInt32.max) * 2 - 1
            low += 0.09 * (white - low)
            high += 0.58 * (white - high)
            return white
        }
    }
    #endif
}
