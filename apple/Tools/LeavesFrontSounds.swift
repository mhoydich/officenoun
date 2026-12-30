// Makes the small sounds at the front of the magazine: the owl's shh, a brass plate being tapped on, one stroke of a pencil, and a clock.
// They're dry on purpose. It's a magazine, and the room you're in has its own echo.
// swiftc -parse-as-library Tools/LeavesFrontSounds.swift -o /tmp/leaves && /tmp/leaves /tmp
// for name in shh plate cross tick tock; do afconvert -f m4af -d aac -b 64000 /tmp/$name.wav Resources/Phone/Sounds/$name.m4a; done
import AVFoundation

private let rate = 48_000.0

/// Hiss, and the same hiss every time.
private struct Hiss {
    var dice: UInt64
    mutating func next() -> Double {
        dice = dice &* 6364136223846793005 &+ 1442695040888963407
        return Double(dice >> 33) / Double(1 << 30) - 1
    }
}

/// Only lets through what's near one pitch, and goes over it twice. `wide` is how fussy it isn't.
private struct Mouth {
    var a = 0.0, b = 0.0, c = 0.0, d = 0.0
    mutating func hear(_ x: Double, _ pitch: Double, wide: Double) -> Double {
        let f = 2 * sin(.pi * pitch / rate)
        a += f * (x - a * wide - b)
        b += f * a
        c += f * (a * wide - c * wide - d)
        d += f * c
        return c * wide
    }
}

/// Something struck, ringing at a few pitches for not very long.
private func struck(_ t: Double, _ parts: [(pitch: Double, much: Double, lasts: Double)]) -> Double {
    t < 0 ? 0 : parts.reduce(0) { $0 + sin(t * 2 * .pi * $1.pitch) * $1.much * exp(-t / $1.lasts) }
}

private func made(_ seconds: Double, loud: Double, _ sound: (Double) -> Double) -> [Float] {
    let count = Int(rate * seconds), all = (0..<count).map { sound(Double($0) / rate) }, most = all.map(abs).max() ?? 1
    return all.enumerated().map { i, x in Float(x / most * loud * min(1, Double(count - i) / rate / 0.01)) }
}

/// Air through a beak. It opens, it leans on it, and it trails off.
private func shh() -> [Float] {
    var hiss = Hiss(dice: 9), low = Mouth(), high = Mouth()
    return made(0.95, loud: 0.34) { t in
        let open = min(1, t / 0.07), leans = 0.82 + 0.18 * sin(.pi * min(1, t / 0.5)), away = t < 0.42 ? 1 : exp(-(t - 0.42) / 0.13)
        let x = hiss.next(), pitch = 2900 + 500 * min(1, t / 0.12) - 350 * max(0, t - 0.4)
        return (low.hear(x, pitch, wide: 0.55) + 0.5 * high.hear(x, 5200, wide: 0.6)) * open * open * leans * away
    }
}

/// A small hammer, a small brass plate, and the wood behind it.
private func plate() -> [Float] {
    var hiss = Hiss(dice: 4)
    return made(0.3, loud: 0.62) { t in
        struck(t, [(2310, 0.5, 0.034), (3870, 0.34, 0.024), (5480, 0.2, 0.013), (7350, 0.1, 0.008), (262, 0.6, 0.028), (523, 0.4, 0.017)]) + hiss.next() * 0.5 * exp(-t / 0.0011)
    }
}

/// One stroke of a pencil. The paper isn't smooth, and that's all you're hearing.
private func cross() -> [Float] {
    var hiss = Hiss(dice: 21), tooth = Hiss(dice: 5), grain = 0.0, point = Mouth(), wood = Mouth()
    let lasts = 0.17
    return made(0.2, loud: 0.4) { t in
        // It lands, it's quickest in the middle, and it's flicked off the end.
        let quick = max(0, sin(.pi * min(1, (t + 0.02) / (lasts + 0.02))))
        grain += (tooth.next() - grain) * (0.02 + 0.03 * quick)
        let bite = max(0, 0.42 + grain * 4.5), x = hiss.next() * quick * bite
        return point.hear(x, 2200 + 1700 * quick, wide: 0.7) + 0.7 * wood.hear(x, 820, wide: 0.4) + struck(t, [(980, 0.12, 0.006), (310, 0.1, 0.01)])
    }
}

/// Five minutes: one tooth of a small wheel.
private func tick() -> [Float] {
    var hiss = Hiss(dice: 2)
    return made(0.09, loud: 0.42) { t in
        struck(t, [(3150, 0.5, 0.0036), (1480, 0.5, 0.007), (523, 0.42, 0.01)]) + hiss.next() * 0.7 * exp(-t / 0.0007)
    }
}

/// A line's come up: a big wheel, the case it's in, and the catch dropping in after it.
private func tock() -> [Float] {
    var hiss = Hiss(dice: 3)
    return made(0.34, loud: 0.72) { t in
        struck(t, [(1840, 0.32, 0.005), (880, 0.5, 0.015), (392, 0.7, 0.034), (196, 0.62, 0.055)]) + hiss.next() * 0.5 * exp(-t / 0.0009)
            + struck(t - 0.034, [(2450, 0.2, 0.004), (1120, 0.22, 0.008), (330, 0.2, 0.018)])
    }
}

@main enum LeavesFrontSounds {
    static func main() throws {
        let folder = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        for (name, sound) in [("shh", shh()), ("plate", plate()), ("cross", cross()), ("tick", tick()), ("tock", tock())] {
            let file = try AVAudioFile(forWriting: folder.appendingPathComponent(name + ".wav"), settings: [AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: rate, AVNumberOfChannelsKey: 1, AVLinearPCMBitDepthKey: 24])
            let page = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(sound.count))!
            page.frameLength = AVAudioFrameCount(sound.count)
            sound.withUnsafeBufferPointer { page.floatChannelData![0].update(from: $0.baseAddress!, count: sound.count) }
            try file.write(from: page)
            print("\(name): \(sound.count) samples, as loud as \(sound.map(abs).max()!)")
        }
    }
}
