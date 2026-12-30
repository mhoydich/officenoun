// Makes the sounds of a magazine on a table: sliding up it and stopping, sliding away again and into the rack, a page coming loose, and a page coming down.
// Paper hasn't got a note. It's a lot of small dry clicks, no two alike and never evenly spaced. On wood, most of them are between two and nine thousand a second. A page by itself is bigger and softer than that, so its are lower.
// The rustle in between follows your hand, so that's made as it goes, in Band.
// swiftc -parse-as-library Tools/Paper.swift -o /tmp/paper && /tmp/paper /tmp
// for n in slide away pat leaf page; do afconvert -f m4af -d aac -b 64000 /tmp/$n.wav Resources/Phone/Sounds/$n.m4a; done
import AVFoundation

private let rate = 48_000.0

/// The same luck every time, so it always makes the same sounds.
private struct Dice {
    var seed: UInt64
    /// Anything from -1 to 1.
    mutating func roll() -> Double {
        seed = seed &* 6364136223846793005 &+ 1442695040888963407
        return Double(seed >> 33) / Double(1 << 30) - 1
    }
    /// Anything from 0 to 1.
    mutating func part() -> Double { (roll() + 1) / 2 }
}

/// Lets through what's between two pitches, and less and less of the rest.
private struct Between {
    let low: Double, high: Double
    private var a = 0.0, b = 0.0, c = 0.0, d = 0.0
    init(_ low: Double, _ high: Double) { (self.low, self.high) = (1 - exp(-2 * .pi * low / rate), 1 - exp(-2 * .pi * high / rate)) }
    mutating func pass(_ x: Double) -> Double {
        a += (x - a) * high
        b += (a - b) * high
        c += (b - c) * low
        d += (b - c - d) * low
        return b - c - d
    }
}

private func seconds(_ long: Double, _ sound: (Double) -> Double) -> [Double] { (0..<Int(long * rate)).map { sound(Double($0) / rate) } }

/// Clicks: when each one is, and how loud. Each has its own pitch, and none of them lasts long enough for you to say what it was.
/// A page's own are `low`, and they come up from nothing.
private func clicks(_ long: Double, _ dice: inout Dice, _ all: [(at: Double, loud: Double)], low: Bool = false) -> [Double] {
    var sound = [Double](repeating: 0, count: Int(long * rate))
    for one in all {
        let turn = (low ? 700 + 2600 * pow(dice.part(), 1.3) : 2200 + 6000 * pow(dice.part(), 1.3)) / rate, lasts = 0.00008 + 0.0005 * pow(dice.part(), 2), way = dice.roll() < 0 ? -1.0 : 1.0, from = Int(one.at * rate)
        for i in 0..<400 where from + i < sound.count { sound[from + i] += way * one.loud * (low ? sin : cos)(2 * .pi * turn * Double(i)) * exp(-Double(i) / rate / lasts) }
    }
    return sound
}

/// The edges finding where they go, less and less.
private func settling(_ many: Int, _ long: Double, _ loud: Double, _ dice: inout Dice) -> [(at: Double, loud: Double)] {
    (0..<many).map { _ in
        let at = long * pow(dice.part(), 1.7)
        return (0.003 + at, loud * (0.15 + pow(dice.part(), 3)) * exp(-at / long * 1.6))
    }
}

/// Paper on wood. The wood has a grain, which isn't even, and what you hear is the paper going over it: faster is louder, and higher as well.
/// `speed` is in millimetres a second.
private func table(_ long: Double, seed: UInt64, speed: (Double) -> Double) -> [Double] {
    var dice = Dice(seed: seed), paper = Between(500, 9000), wood = Between(140, 420), at = 0.0, next = 0.0, bump = 0.0, uneven = 1.0
    let sheets = seconds(long) { t in
        let speed = speed(t)
        at += speed / rate
        if at >= next { (next, bump) = (at + 0.05 * pow(dice.part(), 1.5) + 0.006, dice.roll()) }
        uneven += (1 + 0.8 * dice.roll() - uneven) * 0.004
        return (paper.pass(bump) * 0.15 + wood.pass(bump) * 0.09) * speed / 430 * uneven
    }
    var all: [(at: Double, loud: Double)] = []
    for i in 0..<Int(long * 1000) where dice.part() < speed(Double(i) / 1000) / 430 * 0.13 { all.append((Double(i) / 1000, 0.015 + 0.09 * pow(dice.part(), 4))) }
    return zip(sheets, clicks(long, &dice, all)).map(+)
}

/// Something wooden with a magazine put down on it: a few low notes, all over at once.
private func wood(_ t: Double, _ notes: [(pitch: Double, loud: Double, lasts: Double)]) -> Double { notes.reduce(0) { $0 + sin(2 * .pi * $1.pitch * t + $1.pitch) * $1.loud * exp(-t / $1.lasts) } }

/// The magazine stopping, as if somebody'd put a hand on it. Mostly the table, a bit of paper, and the air coming out from between the pages.
private func pat() -> [Double] {
    var dice = Dice(seed: 16), paper = Between(700, 5200), air = Between(260, 1100)
    let thud = seconds(0.34) { t in
        let soft = min(1, t / 0.003), wood = wood(t, [(171, 0.8, 0.021), (263, 0.8, 0.018), (431, 0.8, 0.013), (702, 0.6, 0.009)])
        return soft * soft * (3 - 2 * soft) * (0.13 * wood + paper.pass(dice.roll()) * 0.9 * exp(-t / 0.009) + air.pass(dice.roll()) * 0.75 * exp(-t / 0.040))
    }
    return zip(thud, clicks(0.34, &dice, settling(9, 0.10, 0.09, &dice))).map(+)
}

/// The other way round: off the edge of the table, and then a tap of paper on wood, because it's back in the rack.
private func away() -> [Double] {
    var dice = Dice(seed: 23), paper = Between(420, 2200)
    let slide = table(0.65, seed: 2) { 600 * min(1, $0 / 0.4) * min(1, max(0, 0.43 - $0) / 0.04) }
    let tap = seconds(0.65) { t in
        guard t > 0.475 else { return 0 }
        let t = t - 0.475, soft = min(1, t / 0.003)
        return soft * soft * (3 - 2 * soft) * (0.26 * wood(t, [(223, 0.8, 0.024), (372, 0.8, 0.017), (590, 0.6, 0.011)]) + paper.pass(dice.roll()) * 1.4 * exp(-t / 0.010))
    }
    return zip(slide, tap).map(+)
}

/// A corner coming away from the page under it: slowly, and then all at once.
private func leaf() -> [Double] {
    var dice = Dice(seed: 7), air = Between(700, 2700), at = 0.003, all: [(at: Double, loud: Double)] = []
    while at < 0.075 {
        all.append((at, 0.05 + 0.3 * pow(dice.part(), 2) * (at / 0.075)))
        at += (0.010 - 0.0075 * at / 0.075) * (0.3 + 1.4 * dice.part())
    }
    let off = seconds(0.18) { t in air.pass(dice.roll()) * 0.45 * exp(-pow((t - 0.07) / (t < 0.07 ? 0.028 : 0.016), 2)) }
    return zip(off, clicks(0.18, &dice, all, low: true)).map(+)
}

/// A page coming down on the ones before it. It lands flat, the air goes out from under it, and the edges settle.
private func page() -> [Double] {
    var dice = Dice(seed: 9), slap = Between(650, 2700), air = Between(180, 760)
    let down = seconds(0.26) { t in
        let soft = min(1, t / 0.002)
        return soft * (slap.pass(dice.roll()) * 0.72 * exp(-t / 0.010) + air.pass(dice.roll()) * 0.8 * min(1, t / 0.005) * exp(-t / 0.036))
    }
    return zip(down, clicks(0.26, &dice, settling(12, 0.14, 0.2, &dice), low: true)).map(+)
}

@main enum Paper {
    static func main() throws {
        let to = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        // A hand's length up the table, slowing all the way.
        let slide = table(0.62, seed: 1) { 430 * max(0, 1 - $0 / 0.62) }
        for (name, sound) in [("slide", slide), ("away", away()), ("pat", pat()), ("leaf", leaf()), ("page", page())] {
            let file = try AVAudioFile(forWriting: to.appendingPathComponent(name + ".wav"), settings: [AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: rate, AVNumberOfChannelsKey: 1, AVLinearPCMBitDepthKey: 24])
            let page = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(sound.count))!
            page.frameLength = AVAudioFrameCount(sound.count)
            // Nothing starts or stops with a bump of its own.
            for (i, one) in sound.enumerated() { page.floatChannelData![0][i] = Float(one * min(1, Double(i) / 24, Double(sound.count - i) / 2400)) }
            try file.write(from: page)
            print("\(name): \(sound.count) samples, as loud as \(sound.map(abs).max()!)")
        }
    }
}
