// Makes the sounds of the things to play with at the back of the magazine: a chair, a pencil and its rubber, and six doors.
// They're all small and dry. Wood is a few short notes that don't agree with each other, and everything that rubs is noise with most of it taken away.
// swiftc -O -parse-as-library Tools/LeavesBackSounds.swift -o /tmp/leavesback && mkdir -p /tmp/leavesback-wav && /tmp/leavesback /tmp/leavesback-wav
// for f in /tmp/leavesback-wav/*.wav; do afconvert -f m4af -d aac -b 64000 $f Resources/Phone/Sounds/$(basename $f .wav).m4a; done
import AVFoundation

private let rate = 48_000.0

/// Noise that's the same every time.
private struct Hiss {
    var dice: UInt64
    init(_ seed: UInt64) { dice = seed }
    mutating func next() -> Double {
        dice = dice &* 6364136223846793005 &+ 1442695040888963407
        return Double(dice >> 33) / Double(1 << 30) - 1
    }
}

/// Lets through what's near one pitch, and the smaller `wide` is the less it lets through either side. It's as loud whatever the pitch.
private struct Gap {
    private var a = 0.0, b = 0.0
    mutating func pass(_ x: Double, _ hz: Double, _ wide: Double) -> Double {
        let f = 2 * sin(.pi * min(0.16, hz / rate)), high = x - a - wide * b
        b += f * high
        a += f * b
        return b * wide
    }
}

/// Takes the edge off. Nothing much above `hz` gets by.
private struct Felt {
    private var a = 0.0, b = 0.0
    mutating func pass(_ x: Double, _ hz: Double) -> Double {
        let k = 1 - exp(-2 * .pi * hz / rate)
        a += (x - a) * k
        b += (a - b) * k
        return b
    }
}

/// Something hard being hit: notes in pairs of how high and how loud, each over in `lasts`. High ones are over sooner.
private func struck(_ t: Double, _ notes: [(hz: Double, much: Double)], _ lasts: Double) -> Double {
    guard t >= 0 else { return 0 }
    let on = min(1, t / 0.0012), first = notes[0].hz
    return on * notes.reduce(0) { $0 + sin(t * 2 * .pi * $1.hz) * $1.much * exp(-t / (lasts * pow(first / $1.hz, 0.62))) }
}
/// Up in so long, down in so long, with a bit in the middle.
private func swell(_ t: Double, _ up: Double, _ stay: Double, _ down: Double) -> Double {
    func ease(_ x: Double) -> Double { let x = max(0, min(1, x)); return x * x * (3 - 2 * x) }
    return t < 0 ? 0 : ease(t / up) * (1 - ease((t - up - stay) / down))
}

private struct Sound {
    let name: String, long: Double
    /// How loud the loudest moment is.
    let loud: Double
    let make: () -> (Double) -> Double
}

// A phone's speaker has next to nothing below about two hundred, so the wood's all a bit smaller than it looks.
private let chair: [(hz: Double, much: Double)] = [(247, 1), (389, 0.7), (641, 0.5), (1180, 0.28), (2140, 0.12)]
private let board: [(hz: Double, much: Double)] = [(158, 0.9), (251, 1), (437, 0.6), (905, 0.26)]
private let metal: [(hz: Double, much: Double)] = [(820, 0.5), (1530, 0.6), (2710, 0.5), (4180, 0.24)]

private let all: [Sound] = [
    // Two legs, and then the other two.
    Sound(name: "chair", long: 0.26, loud: 0.42) {
        var hiss = Hiss(9), gap = Gap()
        return { t in struck(t, chair, 0.034) + 0.42 * struck(t - 0.062, chair.map { ($0.hz * 1.13, $0.much) }, 0.026) + 0.5 * gap.pass(hiss.next(), 900, 0.9) * exp(-t / 0.006) }
    },
    // It judders, because the floor holds on to it and lets go.
    Sound(name: "chair-out", long: 0.24, loud: 0.26) { scrape(9.1, from: 640, to: 780, long: 0.24, end: false) },
    Sound(name: "chair-back", long: 0.34, loud: 0.3) { scrape(4.7, from: 820, to: 590, long: 0.3, end: true) },
    // He's ready to take notes.
    Sound(name: "pen", long: 0.2, loud: 0.3) {
        let click: [(hz: Double, much: Double)] = [(2380, 1), (3910, 0.7), (5620, 0.4)]
        return { t in struck(t, click, 0.004) + 0.8 * struck(t - 0.092, click.map { ($0.hz * 0.84, $0.much) }, 0.005) + 0.3 * struck(t, [(540, 1)], 0.008) }
    },
    // One grain of it. A line's a lot of these.
    Sound(name: "lead", long: 0.07, loud: 0.2) {
        var hiss = Hiss(13), low = Gap(), high = Gap(), grit = Gap(), felt = Felt()
        return { t in
            let noise = felt.pass(hiss.next(), 4200), rough = 0.55 + 3.6 * abs(grit.pass(hiss.next(), 260, 0.5))
            return (low.pass(noise, 2100, 0.7) + 0.7 * high.pass(noise, 4300, 0.6)) * rough * swell(t, 0.006, 0.012, 0.05)
        }
    },
    Sound(name: "rubber", long: 0.2, loud: 0.24) {
        var hiss = Hiss(31), low = Gap(), high = Gap(), felt = Felt()
        return { t in let noise = felt.pass(hiss.next(), 2000); return (low.pass(noise, 620 + 900 * t, 0.6) + 0.3 * high.pass(noise, 1900, 0.5)) * swell(t, 0.05, 0.03, 0.1) }
    },
    // It's come up through the floor, and it's stopped.
    Sound(name: "door-floor", long: 0.26, loud: 0.34) {
        var hiss = Hiss(2), gap = Gap()
        return { t in struck(t, [(131, 0.9), (208, 1), (371, 0.5)], 0.05) + 0.5 * gap.pass(hiss.next(), 480, 0.8) * exp(-t / 0.018) }
    },
    // The bristles down the edge of the revolving one.
    Sound(name: "door-brush", long: 0.24, loud: 0.26) {
        var hiss = Hiss(7), low = Gap(), high = Gap(), felt = Felt()
        return { t in let noise = felt.pass(hiss.next(), 2600); return (low.pass(noise, 780, 0.8) + 0.45 * high.pass(noise, 2300, 0.8)) * swell(t, 0.06, 0.01, 0.15) }
    },
    // Down goes the handle.
    Sound(name: "door-latch", long: 0.2, loud: 0.3) { { t in 0.7 * struck(t, metal, 0.011) + 0.5 * struck(t - 0.078, metal.map { ($0.hz * 0.9, $0.much) }, 0.012) + 0.4 * struck(t, [(310, 1), (520, 0.5)], 0.014) } },
    Sound(name: "door-shut", long: 0.34, loud: 0.42) {
        var hiss = Hiss(5), gap = Gap()
        return { t in struck(t, board, 0.055) + 0.6 * gap.pass(hiss.next(), 520, 0.9) * exp(-t / 0.014) + 0.13 * struck(t - 0.022, metal, 0.009) }
    },
    // Two sheets of glass on rollers.
    Sound(name: "door-slide", long: 0.34, loud: 0.24) {
        var hiss = Hiss(11), low = Gap(), high = Gap(), felt = Felt()
        return { t in
            let noise = felt.pass(hiss.next(), 2200), part = t / 0.3
            return (low.pass(noise, 420 + 760 * sin(min(1, part) * .pi), 0.7) + 0.16 * high.pass(noise, 3100, 0.7) + 0.02 * sin(t * 2 * .pi * 236) + 0.012 * sin(t * 2 * .pi * 354)) * swell(t, 0.05, 0.12, 0.15)
        }
    },
    // Rubber on rubber.
    Sound(name: "door-meet", long: 0.16, loud: 0.38) {
        var hiss = Hiss(17), gap = Gap()
        return { t in struck(t, [(186, 0.9), (301, 1), (548, 0.4)], 0.022) + 0.7 * gap.pass(hiss.next(), 520, 0.9) * exp(-t / 0.014) }
    },
    // His face, and a big pane of glass that takes a moment to settle down.
    Sound(name: "door-splat", long: 0.36, loud: 0.44) {
        var hiss = Hiss(23), gap = Gap(), wet = Gap()
        return { t in
            let noise = hiss.next()
            return struck(t, [(203, 1), (331, 0.8)], 0.026) + 0.3 * struck(t, [(412, 0.8), (897, 0.6), (1491, 0.3)], 0.075) + 1.1 * gap.pass(noise, 760, 0.9) * exp(-t / 0.013) + 0.4 * wet.pass(noise, 1500, 0.5) * swell(t - 0.03, 0.012, 0.01, 0.05)
        }
    },
    // Skin on glass. It lets go ninety times a second and doesn't want to.
    Sound(name: "door-squeak", long: 0.13, loud: 0.15) {
        var turn = 0.0, hiss = Hiss(29), wander = Gap()
        return { t in
            turn += (1080 - 900 * t + 240 * wander.pass(hiss.next(), 60, 0.6)) / rate
            let note = sin(turn * 2 * .pi) + 0.5 * sin(turn * 4 * .pi) + 0.32 * sin(turn * 6 * .pi) + 0.15 * sin(turn * 8 * .pi)
            return note * (0.55 + 0.45 * sin(t * 2 * .pi * 92)) * swell(t, 0.018, 0.03, 0.075)
        }
    },
    // And off it comes.
    Sound(name: "door-pop", long: 0.1, loud: 0.2) {
        var turn = 0.0
        return { t in turn += (260 + 900 * min(1, t / 0.03)) / rate; return sin(turn * 2 * .pi) * swell(t, 0.004, 0.012, 0.034) }
    },
    Sound(name: "door-tick", long: 0.07, loud: 0.16) { { t in struck(t, [(1460, 1), (2290, 0.6), (3870, 0.35)], 0.005) + 0.35 * struck(t, [(610, 1)], 0.009) } },
    // The handle goes down and the bolt doesn't go anywhere.
    Sound(name: "door-rattle", long: 0.2, loud: 0.34) {
        { t in
            [(0, 1.0), (0.043, 0.6), (0.094, 0.8)].reduce(0.0) { $0 + $1.1 * (0.6 * struck(t - $1.0, metal.map { ($0.hz * (1 - 1.1 * 0.09), $0.much) }, 0.012) + 0.6 * struck(t - $1.0, [(262, 1), (431, 0.6)], 0.016)) }
        }
    },
    // A good solid door, and a head.
    Sound(name: "door-bonk", long: 0.34, loud: 0.46) { { t in struck(t, [(192, 1), (311, 0.8), (523, 0.5), (840, 0.24)], 0.056) + 0.24 * struck(t - 0.02, metal, 0.007) } },
    Sound(name: "door-flop", long: 0.3, loud: 0.4) {
        var hiss = Hiss(37), gap = Gap()
        return { t in
            let floor: [(hz: Double, much: Double)] = [(142, 0.9), (223, 1), (409, 0.4)]
            return struck(t, floor, 0.04) + 0.5 * struck(t - 0.075, floor.map { ($0.hz * 1.2, $0.much) }, 0.03) + 0.8 * gap.pass(hiss.next(), 460, 0.9) * exp(-t / 0.024)
        }
    }
]

/// Four wooden feet on a wooden floor.
private func scrape(_ seed: Double, from: Double, to: Double, long: Double, end: Bool) -> (Double) -> Double {
    var hiss = Hiss(UInt64(seed * 10)), low = Gap(), high = Gap(), wander = Gap(), turn = 0.0
    return { t in
        let noise = hiss.next(), part = min(1, t / long), hz = from + (to - from) * part
        turn += (58 + 10 * part + 300 * wander.pass(hiss.next(), 24, 0.7)) / rate
        let catching = pow(0.5 + 0.5 * sin(turn * 2 * .pi), 3), rub = low.pass(noise, hz, 0.22) + 0.5 * high.pass(noise, hz * 2.17, 0.2)
        return rub * (0.25 + catching) * swell(t, 0.02, long - 0.12, 0.1) + (end ? 0.16 * struck(t - long + 0.05, chair, 0.02) : 0.05 * struck(t, chair, 0.02))
    }
}

@main enum LeavesBackSounds {
    static func main() throws {
        let folder = URL(fileURLWithPath: CommandLine.arguments[1])
        for sound in all {
            let make = sound.make(), count = Int(sound.long * rate)
            var made = (0..<count).map { make(Double($0) / rate) }
            // It ends at nothing, so there's no click, and it's exactly as loud as it says.
            let top = made.map(abs).max() ?? 1
            for i in made.indices { made[i] *= sound.loud / top * min(1, Double(count - i) / rate / 0.02) }
            let file = try AVAudioFile(forWriting: folder.appendingPathComponent(sound.name + ".wav"), settings: [AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: rate, AVNumberOfChannelsKey: 1, AVLinearPCMBitDepthKey: 24])
            let page = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(count))!
            page.frameLength = AVAudioFrameCount(count)
            for i in made.indices { page.floatChannelData![0][i] = Float(made[i]) }
            try file.write(from: page)
        }
        print("\(all.count) sounds, \(String(format: "%.1f", all.map(\.long).reduce(0, +))) seconds of them")
    }
}
