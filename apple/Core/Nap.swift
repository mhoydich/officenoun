import Foundation

/// One night on the shelf, for Don't Wake the Owl: when he's asleep, when the lamp comes on, and where he looks.
/// All of it comes out of one number, in whole thousandths of a second, so any two machines with the number have the same night.
struct Night: Equatable, Sendable {
    struct Nap: Equatable, Sendable {
        /// The lamp goes off, the lamp comes on, and he's seen enough.
        let from: Int, lamp: Int, until: Int
        /// How long the music box takes to run down before he wakes. Now and then it doesn't run down at all.
        let slows: Int
        /// He opens one eye, and thinks better of it.
        let stir: Int?
        let glances: [Glance]
        /// The lamp goes off, and straight back on again.
        var isDoubleTake: Bool { lamp - from < 1000 }
    }

    /// Which way his head's turned, -1 or 1, and where his eyes are in his glasses: 0 left, 1 middle, 2 right.
    struct Glance: Equatable, Sendable { let at: Int, head: Int, eyes: Int }

    enum Lid: Sendable { case shut, half, open }
    struct Face: Equatable, Sendable {
        var lamp = false
        var left = Lid.shut, right = Lid.shut
        var head = 1, eyes = 2
    }

    let number: UInt32
    let naps: [Nap]
    /// Nobody got him. It's morning.
    let dawn: Int
    /// The dark before the music starts again.
    static let hush = 350
    /// One open eye, and shut again.
    static let peep = 900
    /// A finger that lands as the lamp comes on was already on its way.
    static let grace = 250

    init(_ number: UInt32) {
        self.number = number
        var dice = Dice(number), now = 0, naps: [Nap] = []
        while now < 150_000 {
            let n = naps.count, from = now
            let twice = n > 1 && !naps[n - 1].isDoubleTake && dice.one(in: 7)
            // The first two are there to teach you how it goes. After that he sleeps lighter and lighter.
            let sleep = twice ? dice.between(550, 750) : n == 0 ? dice.between(3600, 4600) : n == 1 ? dice.between(2600, 4200) : dice.between(1700, max(3600, 5800 - n * 160))
            let slows = twice || (n > 1 && dice.one(in: 4)) ? 0 : n < 2 ? 1300 : dice.between(550, 1300)
            let stirs = !twice && n > 0 && sleep > 2800 && dice.one(in: 3)
            let stir = stirs ? from + sleep * dice.between(25, 40) / 100 : nil
            let lamp = from + sleep
            now = lamp + (n > 2 && dice.one(in: 8) ? dice.between(5800, 7200) : dice.between(2200, 4200))
            var glances = [Glance(at: lamp, head: 1, eyes: 1)], at = lamp + 450
            while at < now - 600 {
                let last = glances[glances.count - 1]
                let head = dice.one(in: 3) ? last.head : -last.head
                let eyes = head == last.head ? (last.eyes + dice.between(1, 2)) % 3 : dice.between(0, 2)
                glances.append(Glance(at: at, head: head, eyes: eyes))
                at += dice.between(420, 1000)
            }
            naps.append(Nap(from: from, lamp: lamp, until: now, slows: slows, stir: stir, glances: glances))
        }
        self.naps = naps
        dawn = now
    }

    func nap(at time: Int) -> Nap? { naps.last { $0.from <= max(0, time) } }

    /// What he looks like at any moment of it.
    func face(at time: Int) -> Face {
        guard time < dawn, let nap = nap(at: time) else { return Face(lamp: true, left: .open, right: .open, head: 1, eyes: 1) }
        let before = naps.last { $0.until <= nap.from }?.glances.last
        var face = Face(head: before?.head ?? 1, eyes: before?.eyes ?? 2)
        if time >= nap.lamp {
            let glance = nap.glances.last { $0.at <= time }!, tired = time > nap.until - 420
            return Face(lamp: true, left: tired ? .half : .open, right: tired ? .half : .open, head: glance.head, eyes: glance.eyes)
        }
        if let stir = nap.stir, (stir..<stir + Self.peep).contains(time) {
            let part = time - stir, lid = part < 90 || part > Self.peep - 120 ? Lid.half : .open
            if nap.from % 2 == 0 { face.left = lid } else { face.right = lid }
            face.eyes = part < Self.peep / 2 ? 0 : 2
        }
        return face
    }

    /// Whether a finger on him just now gets him, or gets caught.
    func gets(at time: Int) -> Bool {
        guard time < dawn, let nap = nap(at: time) else { return false }
        return time < nap.lamp + Self.grace
    }

    /// How many times he's looked by now.
    func looks(by time: Int) -> Int { naps.count { $0.lamp <= time } }
}

/// The same numbers on every machine. (mulberry32, which JavaScript can do as well.)
struct Dice: Sendable {
    private var state: UInt32
    init(_ number: UInt32) { state = number }

    mutating func roll() -> UInt32 {
        state &+= 0x6d2b79f5
        var t = state
        t = (t ^ (t >> 15)) &* (t | 1)
        t ^= t &+ ((t ^ (t >> 7)) &* (t | 61))
        return t ^ (t >> 14)
    }
    mutating func between(_ low: Int, _ high: Int) -> Int { low + Int(roll() % UInt32(high - low + 1)) }
    mutating func one(in many: Int) -> Bool { roll() % UInt32(many) == 0 }
}

/// What's playing while he sleeps: Brahms's lullaby, from 1868, on the museum's glass. It runs down like any music box.
enum MusicBox {
    struct Note: Equatable, Sendable {
        let at: Int
        let key: Int
        let strength: Double
        /// The tune, and not the plinking under it.
        let sings: Bool
    }

    /// Beat and key, three beats to a bar, from the two notes before the first bar.
    private static let tune: [(Double, Int)] = [
        (-1, 81), (-0.5, 81), (0, 84), (1.5, 81), (2, 81), (3, 84), (5, 81), (5.5, 84), (6, 89), (7, 88), (8.5, 86), (9, 86), (10, 84), (11, 79), (11.5, 81),
        (12, 82), (13.5, 79), (14, 79), (14.5, 81), (15, 82), (17, 79), (17.5, 82), (18, 88), (18.5, 86), (19, 84), (20, 88), (21, 89), (23, 77), (23.5, 77),
        (24, 89), (26, 86), (26.5, 82), (27, 84), (29, 81), (29.5, 77), (30, 82), (31, 84), (32, 86), (33, 84), (35, 77), (35.5, 77),
        (36, 89), (38, 86), (38.5, 82), (39, 84), (41, 81), (41.5, 77), (42, 82), (43, 81), (44, 79), (45, 77)
    ]
    /// One chord a bar: the low note, and the two that answer it.
    private static let chords = "ffffcccfbfcfbfcf".map { $0 == "f" ? [65, 69, 72] : $0 == "c" ? [67, 70, 76] : [65, 70, 74] }

    private struct Beat { let beat: Double, key: Int, strength: Double, sings: Bool }
    private static let beats: [Beat] = {
        var all = tune.map { beat, key in
            // The two notes before the first bar come round again at the end of the last.
            Beat(beat: beat < 0 ? beat + 48 : beat, key: key, strength: beat.truncatingRemainder(dividingBy: 3) == 0 ? 0.95 : 0.78, sings: true)
        }
        for (bar, chord) in chords.enumerated() {
            for (step, key, strength) in [(0, chord[0], 0.34), (1, chord[1], 0.17), (1, chord[2], 0.15), (2, chord[1], 0.13), (2, chord[2], 0.12)] {
                all.append(Beat(beat: Double(bar * 3 + step), key: key, strength: strength, sings: false))
            }
        }
        return all.sorted { $0.beat < $1.beat }
    }()

    /// Every note of the night, at the moment it sounds. It stops when he wakes and carries on from there.
    static func play(_ night: Night) -> [Note] {
        var notes: [Note] = [], beat = 47.0, next = beats.firstIndex { $0.beat >= 47 }!
        for (n, nap) in night.naps.enumerated() where !nap.isDoubleTake {
            let end = nap.lamp - (nap.slows > 0 ? 240 : 0), length = 500 * max(0.72, 1 - 0.022 * Double(n))
            var time = nap.from + Night.hush
            while time < end {
                while beats[next].beat <= beat {
                    notes.append(Note(at: time, key: beats[next].key, strength: beats[next].strength, sings: beats[next].sings))
                    next += 1
                    if next == beats.count { next = 0; beat -= 48 }
                }
                beat += pace(nap, time, end) * 5 / length
                time += 5
            }
        }
        return notes
    }

    /// How fast it's going, where 1 is wound right up.
    static func pace(_ nap: Night.Nap, _ time: Int, _ end: Int) -> Double {
        var pace = 1.0
        if nap.slows > 0, time > end - nap.slows { pace = 0.2 + 0.8 * pow(Double(end - time) / Double(nap.slows), 0.9) }
        if let stir = nap.stir, time > stir - 200, time < stir + Night.peep { pace = min(pace, 0.22 + 0.78 * pow(abs(2 * Double(time - stir + 200) / Double(Night.peep + 200) - 1), 1.4)) }
        return pace
    }
}
