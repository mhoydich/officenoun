import AVFoundation
import Observation
import QuartzCore
import UIKit

/// How a go of Don't Wake the Owl goes. He tells you how, he drops off, he sleeps, and somebody gets him or it's morning.
@MainActor @Observable
final class Shift {
    enum Part: Equatable { case hello, goodnight, asleep, got, morning }

    /// Everything there is to draw just now.
    struct Sight {
        var light = 1.0
        /// How far the lamp's been turned down.
        var dim = 1.0
        var face = Night.Face(lamp: true, left: .open, right: .open, head: 1, eyes: 1)
        /// How much the music is lighting him in the dark.
        var glow = 0.0
        /// His head goes down a square when he breathes out, and he goes up a square or two when he's startled.
        var sink = 0, hop = 0
    }

    static let rules = ["stand me on a shelf. everybody to the far wall.", "creep while the music plays.", "freeze when my lamp’s on.", "touch me while i’m asleep and you win."]
    /// How long he keeps an eye on you after you've tried it with the lamp on.
    private static let cross = 1.6
    /// Long enough to get to the other side of the room.
    private static let dropping = 8.0

    private(set) var part = Part.hello
    private(set) var line: String?
    /// There's nothing going on and you can go home, or have another go.
    private(set) var idle = false
    /// It's all done with a music box, and they won't hear it from over there.
    private(set) var faint = false
    /// For anybody who's listening instead of looking.
    private(set) var awake = true
    @ObservationIgnored private let band: Band
    @ObservationIgnored private let touch = Touch()
    @ObservationIgnored private var began = CACurrentMediaTime()
    @ObservationIgnored private var night = Night(0)
    @ObservationIgnored private var notes: [MusicBox.Note] = []
    /// How far through the night the sound's been handed over.
    @ObservationIgnored private var played = -1
    @ObservationIgnored private var saw = -100.0
    @ObservationIgnored private var lines: [String] = []
    @ObservationIgnored private var brightness: CGFloat?
    /// For films, which want the same night twice.
    @ObservationIgnored static var number: UInt32?

    init(band: Band) { self.band = band }

    private var age: Double { CACurrentMediaTime() - began }
    private var clock: Int { Int(age * 1000) }

    // MARK: One part after another

    func begin() {
        guard part == .hello, lines.isEmpty else {
            if part == .goodnight || part == .asleep { shine(true) }
            return band.carryOn()
        }
        band.start() // however they left the room, until somebody says goodnight
        band.warm([.on, .off, .yawn, .saw, .ow], glass: [65, 67, 69, 70, 72, 74, 76, 77, 79, 81, 82, 84, 86, 88, 89])
        go(.hello, [Self.rules.joined(separator: "\n")])
        band.play(.on, 0.47, after: 0.25)
        idle = true
    }

    func goodnight() {
        guard idle else { return }
        (idle, faint) = (false, false)
        band.insist()
        go(.goodnight, ["goodnight."])
        touch.feel(Touch.lamp)
        band.play(.yawn, 0.44, after: 2.2)
        shine(true)
    }

    /// Somebody's finger, at any moment at all.
    func touched() {
        guard part == .asleep, CACurrentMediaTime() - saw > Self.cross else { return }
        let time = clock
        if night.gets(at: time) {
            let looks = night.looks(by: time - Night.grace)
            band.hush()
            go(.got, ["ow. you win.", "that took you \(time / 1000) seconds. i\u{a0}looked \(looks == 1 ? "once" : looks == 2 ? "twice" : "\(looks) times").", "stand by me this time, and shout if anybody moves."])
            touch.feel(Touch.lamp + Touch.ow.after(0.18))
            band.play(.on, 0.47)
            band.play(.ow, 0.55, after: 0.18)
            for (i, key) in [77.0, 81, 84, 89].enumerated() { band.glass(key, 0.7, after: 0.9 + Double(i) * 0.11) }
        } else if time < night.dawn {
            saw = CACurrentMediaTime()
            line = "i saw that. back to the wall."
            touch.feel(Touch.saw)
            band.play(.saw, 0.55)
        }
    }

    /// Thirty times a second, for as long as he's on the screen.
    func run() async {
        begin()
        while !Task.isCancelled {
            tick()
            try? await Task.sleep(for: .milliseconds(33))
        }
    }

    /// Give the phone its own brightness back before it shows anybody anything else. Once we're in the background it won't take it.
    func lookAway() { shine(false) }

    func leave() {
        band.stop()
        shine(false)
        (idle, faint) = (false, false)
        lines = []
        line = nil
        part = .hello
    }

    private func go(_ next: Part, _ says: [String]) {
        part = next
        began = CACurrentMediaTime()
        saw = -100
        lines = says
        line = says.first
        band.buzz(0)
    }

    private func tick() {
        switch part {
        case .hello, .got, .morning:
            // One line at a time, round and round, until somebody does something. The rules stay up, all of them.
            if !lines.isEmpty { line = lines[Int(age / 4) % lines.count] }
            let quiet = idle && AVAudioSession.sharedInstance().outputVolume < 0.35
            if faint != quiet { faint = quiet }
            if part != .hello, !idle, age > 1.4 { idle = true; shine(false) } // the hand that got him is still there
        case .goodnight:
            if age > 2.4 { line = nil }
            if age >= Self.dropping {
                night = Night(Self.number ?? .random(in: 0 ... .max))
                notes = MusicBox.play(night)
                played = -1
                go(.asleep, [])
                band.play(.off, 0.28)
            }
        case .asleep:
            if CACurrentMediaTime() - saw > 3 { line = nil }
            let up = night.face(at: clock).lamp
            if awake != up { awake = up }
            // Everything in the next tenth of a second or so, each at its own moment.
            let now = clock, soon = now + 130
            func due(_ at: Int) -> Bool { at > played && at <= soon }
            for note in notes where due(note.at) {
                let wait = Double(note.at - now) / 1000
                band.glass(Double(note.key), Float(note.strength) * 1.5, side: Float(note.key - 80) / 40, after: wait)
            }
            for nap in night.naps {
                if due(nap.lamp) { band.play(.on, 0.47, after: Double(nap.lamp - now) / 1000) }
                if due(nap.until), nap.until < night.dawn { band.play(.off, 0.25, after: Double(nap.until - now) / 1000) }
            }
            played = soon
            // A lamp that's on is the only thing in the room making a noise.
            band.buzz(night.face(at: now).lamp ? 0.035 : 0)
            if now >= night.dawn {
                go(.morning, ["good morning. nobody got me.", "you can go a bit faster than that."])
                for (i, key) in [65.0, 72, 77, 81].enumerated() { band.glass(key, 0.6, after: Double(i) * 0.09) }
            }
        }
    }

    /// The lamp has to reach the far wall, so it borrows the whole screen, and gives it back.
    private func shine(_ on: Bool) {
        guard let screen = UIApplication.shared.connectedScenes.compactMap({ ($0 as? UIWindowScene)?.screen }).first else { return }
        if on {
            if brightness == nil { brightness = screen.brightness }
            screen.brightness = 1
        } else if let was = brightness {
            screen.brightness = was
            brightness = nil
        }
    }

    // MARK: What it looks like

    func sight(at now: CFTimeInterval, still: Bool) -> Sight {
        let age = now - began
        var sight = Sight()
        func strike(_ age: Double) -> Double { still ? min(1, max(0, age) / 0.3) : Strike.level(age) }
        func hop(_ age: Double, _ squares: Double) -> Int { still || age < 0 || age > 0.3 ? 0 : Int((squares * sin(age / 0.3 * .pi)).rounded()) }
        switch part {
        case .hello:
            sight.light = strike(age)
            blink(&sight, age)
        case .goodnight:
            let part = min(1, age / Self.dropping), drop = part * part * (3 - 2 * part)
            sight.light = 1 - 0.8 * drop
            sight.dim = sight.light
            let lid = age < 2.4 ? Night.Lid.open : age < 5.6 ? .half : .shut
            (sight.face.left, sight.face.right) = (lid, lid)
            sight.sink = age > 5.6 ? breath(age) : 0
        case .asleep:
            let time = Int(age * 1000), nap = night.nap(at: time)!
            sight.face = night.face(at: time)
            if sight.face.lamp {
                let since = Double(time - nap.lamp) / 1000
                sight.light = nap.isDoubleTake ? min(1, since / 0.06) : strike(since)
                sight.hop = hop(since, 1)
                if now - saw < 1.6 { (sight.face.eyes, sight.face.left, sight.face.right) = (1, .open, .open) }
            } else {
                sight.light = (nap.from == 0 ? 0.2 : 1) * Strike.off(Double(time - nap.from) / 1000)
                sight.glow = glow(time)
                sight.sink = breath(age)
            }
        case .got:
            sight.light = strike(age)
            sight.hop = hop(age, 2) + hop(age - 0.42, 2)
            blink(&sight, age)
        case .morning:
            blink(&sight, age)
        }
        return sight
    }

    private func blink(_ sight: inout Sight, _ age: Double) {
        if age > 1, age.truncatingRemainder(dividingBy: 3.7) < 0.13 { (sight.face.left, sight.face.right) = (.shut, .shut) }
        sight.face.eyes = Int(age / 2.9) % 4 == 3 ? 2 : 1
    }

    private func breath(_ age: Double) -> Int { sin(age * 2 * .pi / 3.4) > 0.1 ? 1 : 0 }

    /// Every note of the tune lights him up a little, and then he fades.
    private func glow(_ time: Int) -> Double {
        var glow = 0.0
        for note in notes.reversed() where note.sings && note.at <= time && note.at > time - 1600 {
            glow += note.strength * exp(-Double(time - note.at) / 340)
        }
        return min(1, glow)
    }
}

extension Touch {
    static let ow = [Bump(at: 0.01, strength: 0.25, sharpness: 0.1, lasts: 0.05), Bump(at: 0.095, strength: 0.42, sharpness: 0.1, lasts: 0.2)]
    static let saw = [Bump(at: 0.005, strength: 0.42, sharpness: 0.3, lasts: 0.15)]
}
