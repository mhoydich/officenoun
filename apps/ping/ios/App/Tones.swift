import AVFoundation
import UIKit

/// Every sound is made here from a sine wave. Nothing is recorded, and there's no echo on a signal.
/// It minds the ring switch: with the phone on silent, a ping is something you see and feel.
final class Tones {
    private struct Voice {
        let hz: Double
        let start: Int
        let length: Int
        let loud: Double
    }

    /// What the sound thread and the rest of the app both touch.
    private final class Bank {
        let lock = NSLock()
        var voices: [Voice] = []
        var clock = 0
    }

    private static let rate = 44_100.0
    private let engine = AVAudioEngine()
    private let bank = Bank()
    private var wired = false

    private func wire() {
        guard !wired else { return }
        wired = true
        guard let format = AVAudioFormat(standardFormatWithSampleRate: Tones.rate, channels: 1) else { return }
        let bank = self.bank
        let rate = Tones.rate
        let node = AVAudioSourceNode(format: format) { _, _, frameCount, list -> OSStatus in
            let frames = Int(frameCount)
            bank.lock.lock()
            let clock = bank.clock
            bank.clock = clock + frames
            bank.voices.removeAll { $0.start + $0.length <= clock }
            let voices = bank.voices
            bank.lock.unlock()

            let buffers = UnsafeMutableAudioBufferListPointer(list)
            for frame in 0..<frames {
                let now = clock + frame
                var sample = 0.0
                for voice in voices where now >= voice.start && now < voice.start + voice.length {
                    let t = Double(now - voice.start) / rate
                    let length = Double(voice.length) / rate
                    let gain = t < 0.008
                        ? 0.0001 * pow(voice.loud / 0.0001, t / 0.008)
                        : voice.loud * pow(0.0001 / voice.loud, (t - 0.008) / max(0.001, length - 0.008))
                    sample += sin(2 * Double.pi * voice.hz * t) * gain
                }
                for buffer in buffers {
                    let out = UnsafeMutableBufferPointer<Float>(buffer)
                    if frame < out.count { out[frame] = Float(sample) }
                }
            }
            return noErr
        }
        engine.attach(node)
        engine.connect(node, to: engine.mainMixerNode, format: format)
    }

    private func play(_ notes: [(hz: Double, at: Double, length: Double, loud: Double)]) {
        wire()
        if !engine.isRunning {
            let session = AVAudioSession.sharedInstance()
            try? session.setCategory(.ambient, mode: .default, options: [.mixWithOthers])
            try? session.setActive(true)
            try? engine.start()
        }
        bank.lock.lock()
        let now = bank.clock
        for note in notes {
            bank.voices.append(Voice(hz: note.hz, start: now + Int(note.at * Tones.rate), length: Int(note.length * Tones.rate), loud: note.loud))
        }
        bank.lock.unlock()
    }

    func ping(at: Double = 0) {
        play([(880, at, 0.34, 0.22), (1320, at, 0.2, 0.07)])
    }

    func long() {
        play([(660, 0, 0.3, 0.2), (880, 0.22, 0.6, 0.22), (1320, 0.22, 0.3, 0.06)])
    }

    func beep(_ length: Double) {
        play([(700, 0, max(0.06, length), 0.18)])
    }
}

/// What a ping feels like in the hand.
@MainActor
enum Touch {
    static func tap() {
        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
    }

    static func long() {
        UINotificationFeedbackGenerator().notificationOccurred(.success)
    }

    static func mark(long: Bool) {
        UIImpactFeedbackGenerator(style: long ? .heavy : .light).impactOccurred()
    }
}
