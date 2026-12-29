// Makes the sound of a puck against a hand: a soft mallet on a short wooden bar. The glass sings for two seconds and more,
// which is lovely once and a drone when it's three times a second. This is over in half of one.
// swiftc -parse-as-library Tools/Knock.swift -o /tmp/knock && /tmp/knock /tmp/knock.wav
// afconvert -f m4af -d aac -b 64000 /tmp/knock.wav Resources/Phone/Sounds/knock.m4a
import AVFoundation

private let rate = 48_000.0, count = Int(rate * 0.7)
/// The C in the middle of the piano, which is 60. Anything else is bent from there.
private let pitch = 261.6256

private func bar() -> [Float] {
    var turn = 0.0, felt = 0.0, dice: UInt64 = 60
    return (0..<count).map { i in
        let t = Double(i) / rate
        // It's a hair sharp when it's struck, and settles straight away.
        turn += pitch * (1 + 0.04 * exp(-t / 0.009)) / rate
        dice = dice &* 6364136223846793005 &+ 1442695040888963407
        felt += (Double(dice >> 33) / Double(1 << 30) - 1 - felt) * 0.16
        func part(_ times: Double, _ much: Double, _ lasts: Double) -> Double { sin(turn * 2 * .pi * times) * much * exp(-t / lasts) }
        // A bar of wood has its second note two octaves up, and its third a bit over three.
        let wood = part(1, 1, 0.13) + part(2, 0.14, 0.08) + part(3.98, 0.24, 0.028) + part(9.9, 0.06, 0.009) + felt * 0.5 * exp(-t / 0.005)
        let on = min(1, t / 0.0016), off = min(1, (Double(count - i) / rate) / 0.06)
        return Float(0.42 * wood * on * on * (3 - 2 * on) * off)
    }
}

@main enum Knock {
    static func main() throws {
        let to = URL(fileURLWithPath: CommandLine.arguments[1]), wood = bar()
        let file = try AVAudioFile(forWriting: to, settings: [AVFormatIDKey: kAudioFormatLinearPCM, AVSampleRateKey: rate, AVNumberOfChannelsKey: 1, AVLinearPCMBitDepthKey: 24])
        let page = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(count))!
        page.frameLength = AVAudioFrameCount(count)
        wood.withUnsafeBufferPointer { page.floatChannelData![0].update(from: $0.baseAddress!, count: count) }
        try file.write(from: page)
        print("\(to.lastPathComponent): \(count) samples, as loud as \(wood.map(abs).max()!)")
    }
}
