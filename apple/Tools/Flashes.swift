import AVFoundation
import Foundation

// Whether a film's safe to look at. Run it on anything new that moves, before it goes on the wall:
//
//     swiftc -O Tools/Flashes.swift -o Local/flashes && Local/flashes ~/Downloads/*.mp4       (and "Local/flashes test" to see that it can tell)
//
// The rule's WCAG 2.3.1, the one the broadcasters use. A flash is a quarter of the picture getting lighter and then darker, or the other way, by a tenth or more,
// when the darker side of it is below .8. More than three of those in any second can make some people ill. Red's the same, with red.
// It's counted two ways, and the worse one's the answer.
//     together   a quarter of it goes one way within a tenth of a second or so, and clearly more of it than goes the other. That's what the broadcasters count.
//     each       a quarter of the spots changed that often, whether or not they did it at the same time. Two halves taking turns is flashing, and so's a lot of things rushing past.
// It looks at every dot in the film. A few dots in every patch isn't enough: small lettering going past looks like a storm.
// OVER   keep it still: put its name in `Picture.restless`.
// CLOSE  it's all right on the wall, and there's a corner of it that wouldn't be if it was twice as big.
//
// For a film of the app itself, say how many points wide the phone is: "WIDE=402 Local/flashes app.mov". You hold a phone close, so then it's a quarter of whatever's in the middle of your eye,
// which is ten degrees across, or about 317 points when it's 30 centimetres away, wherever on the glass that's worst. And a film of the app doesn't go round again, so the end of it isn't followed by the start.
let grid = 48, window = 0.12
let phone = ProcessInfo.processInfo.environment["WIDE"].flatMap(Double.init)
/// Four flashes, which is four times lighter and four times darker.
let most = 8
let table = (0...255).map { v -> Float in let c = Float(v) / 255; return c <= 0.04045 ? c / 12.92 : powf((c + 0.055) / 1.055, 2.4) }

/// (when, up or down) for one spot.
func turns(_ v: [Float], _ times: [Double], enough: Float, below: Float) -> [(Double, Bool)] {
    guard var low = v.first else { return [] }
    var high = low, way = 0, out: [(Double, Bool)] = []
    for (i, x) in v.enumerated() {
        if way >= 0 { high = max(high, x); if high - x >= enough, x < below { out.append((times[i], false)); (way, low) = (-1, x); continue } }
        if way <= 0 { low = min(low, x); if x - low >= enough, low < below { out.append((times[i], true)); (way, high) = (1, x) } }
    }
    return out
}

/// The most changes of a quarter of the picture in any second, when that is, and the biggest part of it that ever changed at once.
func joint(_ frames: [[Float]], _ times: [Double], _ length: Double, enough: Float, below: Float, part: Double) -> (together: Int, when: Double, widest: Double, each: Int, eachWhen: Double) {
    let n = frames.count, all = phone == nil ? times + times.map { $0 + length } : times, spots = frames[0].count
    var up = [Int](repeating: 0, count: all.count), down = up, mine: [[Int]] = []
    var index: [Double: Int] = [:]; for (i, t) in all.enumerated() { index[t] = i }
    for c in 0..<spots {
        let t = turns(all.indices.map { frames[$0 % n][c] }, all, enough: enough, below: below)
        for (t, rising) in t { if rising { up[index[t]!] += 1 } else { down[index[t]!] += 1 } }
        mine.append(t.map { index[$0.0]! })
    }
    var way = 0, turned: [Double] = [], widest = 0.0
    for i in all.indices {
        var (u, d, j) = (0, 0, i)
        while j >= 0, all[i] - all[j] < window { u += up[j]; d += down[j]; j -= 1 }
        let U = Double(u) / Double(spots), D = Double(d) / Double(spots); widest = max(widest, U, D)
        if U >= part, way != 1, U >= D * 1.5 { turned.append(all[i]); way = 1 } else if D >= part, way != -1, D >= U * 1.5 { turned.append(all[i]); way = -1 }
    }
    var most = 0, when = 0.0
    for t in turned { let k = turned.lazy.filter { $0 >= t && $0 < t + 1 }.count; if k > most { (most, when) = (k, t) } }
    // One by one: for every second there is, how many times a quarter of the spots changed.
    var each = 0, eachWhen = 0.0, first = [Int](repeating: 0, count: spots), past = first, counts = first
    var end = 0
    for i in all.indices {
        while end < all.count, all[end] < all[i] + 1 { end += 1 }
        for c in 0..<spots {
            while first[c] < mine[c].count, mine[c][first[c]] < i { first[c] += 1 }
            while past[c] < mine[c].count, mine[c][past[c]] < end { past[c] += 1 }
            counts[c] = past[c] - first[c]
        }
        let quarter = counts.sorted(by: >)[max(0, Int((Double(spots) * part).rounded(.up)) - 1)]
        if quarter > each { (each, eachWhen) = (quarter, all[i]) }
    }
    return (most, when.truncatingRemainder(dividingBy: length), widest, each, eachWhen.truncatingRemainder(dividingBy: length))
}

func read(_ path: String) async throws -> (light: [[Float]], red: [[Float]], times: [Double], length: Double, tall: Double)? {
    let asset = AVURLAsset(url: URL(fileURLWithPath: path))
    guard let track = try await asset.loadTracks(withMediaType: .video).first else { return nil }
    let reader = try AVAssetReader(asset: asset), length = try await asset.load(.duration).seconds
    let output = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA])
    output.alwaysCopiesSampleData = false; reader.add(output); reader.startReading()
    var light: [[Float]] = [], red: [[Float]] = [], times: [Double] = [], tall = 1.0
    while let sample = output.copyNextSampleBuffer() {
        guard let pixels = CMSampleBufferGetImageBuffer(sample) else { continue }
        CVPixelBufferLockBaseAddress(pixels, .readOnly); defer { CVPixelBufferUnlockBaseAddress(pixels, .readOnly) }
        let w = CVPixelBufferGetWidth(pixels), h = CVPixelBufferGetHeight(pixels), row = CVPixelBufferGetBytesPerRow(pixels), base = CVPixelBufferGetBaseAddress(pixels)!.assumingMemoryBound(to: UInt8.self)
        tall = Double(h) / Double(w)
        var l = [Float](repeating: 0, count: grid * grid), r = l
        for gy in 0..<grid { for gx in 0..<grid {
            var y: Float = 0, s: Float = 0
            let x0 = gx * w / grid, x1 = max(x0 + 1, (gx + 1) * w / grid), y0 = gy * h / grid, y1 = max(y0 + 1, (gy + 1) * h / grid)
            for yy in y0..<y1 { var p = base + yy * row + x0 * 4; for _ in x0..<x1 {
                let R = table[Int(p[2])], G = table[Int(p[1])], B = table[Int(p[0])]
                y += 0.2126 * R + 0.7152 * G + 0.0722 * B
                if R + G + B > 0, R / (R + G + B) >= 0.8 { s += max(0, R - G - B) * 320 }
                p += 4
            } }
            let n = Float((x1 - x0) * (y1 - y0))
            l[gy * grid + gx] = y / n; r[gy * grid + gx] = s / n
        } }
        light.append(l); red.append(r); times.append(CMSampleBufferGetPresentationTimeStamp(sample).seconds)
    }
    guard let first = times.first, times.count > 1 else { return nil }
    return (light, red, times.map { $0 - first }, length, tall)
}

if CommandLine.arguments == [CommandLine.arguments[0], "test"] {
    let times = (0..<150).map { Double($0) / 30 }
    func say(_ name: String, _ f: (Double, Int, Int) -> Float) { let frames = times.map { t in (0..<(grid * grid)).map { f(t, $0 % grid, $0 / grid) } }; let j = joint(frames, times, 5, enough: 0.1, below: 0.8, part: 0.25); print(name, "→ together", j.together, "each", j.each, max(j.together, j.each) >= most ? "OVER" : "fine", String(format: "(%.0f%% at once)", j.widest * 100)) }
    func beat(_ t: Double, _ hz: Double) -> Bool { (t * hz + 0.01).truncatingRemainder(dividingBy: 1) < 0.5 }
    say("all of it, 5 times a second", { t, _, _ in beat(t, 5) ? 0 : 1 })
    say("all of it, 3 times a second", { t, _, _ in beat(t, 3) ? 0 : 1 })
    say("a third of it, 5 times a second", { t, x, _ in x < 16 && beat(t, 5) ? 0 : 1 })
    say("a fifth of it, 5 times a second", { t, x, _ in x < 9 && beat(t, 5) ? 0 : 1 })
    say("a chequerboard, 5 times a second", { t, x, y in beat(t, 5) == ((x / 6 + y / 6) % 2 == 0) ? 0 : 1 })
    say("stripes going past, each spot 5 times a second", { t, x, _ in (Double(x) / 12 + t * 5).truncatingRemainder(dividingBy: 1) < 0.5 ? 0 : 1 })
    say("stripes going past, each spot 3 times a second", { t, x, _ in (Double(x) / 12 + t * 3).truncatingRemainder(dividingBy: 1) < 0.5 ? 0 : 1 })
    say("two halves taking turns, 5 times between them", { t, x, _ in let one = x < 24, first = t.truncatingRemainder(dividingBy: 1) < 0.5; return one == first && beat(t, 5) ? 0 : 1 })
    say("5 times a second, too faint", { t, _, _ in beat(t, 5) ? 0.40 : 0.47 })
    exit(0)
}
for path in CommandLine.arguments.dropFirst() {
    guard let it = try? await read(path) else { print(path, "couldn't be read"); continue }
    let l = joint(it.light, it.times, it.length, enough: 0.1, below: 0.8, part: 0.25), r = joint(it.red, it.times, it.length, enough: 20, below: .infinity, part: 0.25)
    // Up close: the busiest bit of it, on its own.
    var near = (0, 0.0), alone = (0, 0.0)
    let side = phone.map { 317 / $0 * Double(grid) } ?? Double(grid / 2), wide = min(grid, Int(side.rounded())), high = phone == nil ? grid / 2 : min(grid, Int((side / it.tall).rounded())), step = phone == nil ? grid / 4 : grid / 8
    for oy in stride(from: 0, through: grid - high, by: step) { for ox in stride(from: 0, through: grid - wide, by: step) {
        func cut(_ f: [Float]) -> [Float] { (0..<high).flatMap { y in (0..<wide).map { x in f[(oy + y) * grid + ox + x] } } }
        let q = joint(it.light.map(cut), it.times, it.length, enough: 0.1, below: 0.8, part: 0.25)
        if q.together > near.0 { near = (q.together, q.when) }
        if q.each > alone.0 { alone = (q.each, q.eachWhen) }
    } }
    let close = max(near.0, alone.0), over = max(l.together, l.each, r.together, r.each, phone == nil ? 0 : close) >= most
    print(over ? "OVER " : close >= most ? "CLOSE" : "ok   ", (path as NSString).lastPathComponent, "| whole: together", l.together, "each", l.each, "red", max(r.together, r.each), String(format: "at %.1f/%.1f s, %.0f%% at once", l.when, l.eachWhen, l.widest * 100), phone == nil ? "| twice as big:" : "| in the hand: together", near.0, "each", alone.0, String(format: "at %.1f/%.1f s", near.1, alone.1))
}
