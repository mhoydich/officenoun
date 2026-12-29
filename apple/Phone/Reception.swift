import QuartzCore
import SwiftUI

/// Runs a go. The rules say what's happened, and this decides what it sounds like, what it feels like and what it does to the light.
@MainActor @Observable
final class Reception {
    private(set) var phase = Minute.Phase.waiting
    /// Tonight's line, and which of them is in front of you.
    private(set) var line: [Starter] = []
    private(set) var turn = 0
    private(set) var walking = false
    private(set) var lit = false
    /// How many steps they've taken towards you in the dark. After the fourth they're here.
    private(set) var steps = 0
    private(set) var flares = 0
    /// Ten, nine, eight. Nothing before that.
    private(set) var last: Int?
    /// From nothing to red, and what colour that makes everything it lands on.
    var warmth: Double { last.map { Double(11 - $0) / 10 } ?? 0 }
    var light: Color { Look.color(SIMD3(1, 1, 1) - SIMD3(0, 0.24, 0.38) * warmth) }
    /// How far over it's tipped. One is nearly got it, and minus one is nearly no idea.
    private(set) var lean = 0.0
    private(set) var sideways = false
    private(set) var met: [Minute.Met] = []
    /// How many of them have been seen to at the end, one at a time.
    private(set) var shown = 0
    /// Whoever he's asking about, while their lamp's on.
    private(set) var asked: Int?
    /// It's somebody else's turn.
    private(set) var done = false
    /// What the owl's got to say, and how much of it he's said.
    private(set) var says: [String] = []
    private(set) var said = 0

    @ObservationIgnored let breeze = Breeze()
    @ObservationIgnored private var minute = Minute([])
    @ObservationIgnored private var rota: Rota?
    @ObservationIgnored private var intake: Intake?
    @ObservationIgnored private var drawn: [String: Newcomer] = [:]
    @ObservationIgnored private let roster: Roster
    @ObservationIgnored private let folder: URL
    @ObservationIgnored private let memory: UserDefaults
    @ObservationIgnored private lazy var band = Band(folder: folder.appendingPathComponent("Sounds", isDirectory: true))
    @ObservationIgnored private lazy var touch = Touch()
    @ObservationIgnored private lazy var plumb = Plumb()
    @ObservationIgnored private let lights = Lights()
    @ObservationIgnored private var talk: Task<Void, Never>?
    @ObservationIgnored private var goes = 0
    /// Somebody's looking at something else.
    @ObservationIgnored private var away = false
    /// Nobody here's met anybody yet tonight, so it's the ten that every other house is getting.
    @ObservationIgnored private var first = false
    @ObservationIgnored private var changed = 0.0
    @ObservationIgnored private var clicks = Clicks()
    /// Who's in front of them, since when, and how long everybody's stood there.
    @ObservationIgnored private var front: (name: String, since: TimeInterval)?
    @ObservationIgnored private var stood: [String: TimeInterval] = [:]
    private static let key = "newhere"

    init(folder: URL, roster: Roster, memory: UserDefaults = .standard) {
        (self.folder, self.roster, self.memory) = (folder, roster, memory)
    }

    // MARK: Coming and going

    /// Stays until it's told to stop. Everything that happens, happens in here.
    func open() async {
        if intake == nil { intake = try? Intake(reading: folder.appendingPathComponent("Heads.json")) }
        guard intake != nil else { return }
        away = false
        band.start()
        band.carryOn()
        band.warm(["step-0", "step-1", "step-2", "step-3", "on", "off", "hoot"] + [72, 74, 76, 79, 81, 84, 86, 88, 91].map { "glass-\($0)" })
        plumb.start()
        if line.isEmpty { again() }
        while !Task.isCancelled {
            let now = CACurrentMediaTime()
            hear(minute.pass(to: now, down: plumb.down(at: now)))
            if sideways != minute.sideways { sideways = minute.sideways }
            tip()
            lights.keep(on: phase == .counting || phase == .playing, awake: now - changed < 180)
            try? await Task.sleep(for: .milliseconds(16))
        }
    }

    /// Somebody's ringing.
    func wait() {
        hear(minute.pause())
        band.hum(60, 0)
    }

    /// Somebody's looking at something else. If they've put the app away as well, it makes no sound at all.
    func hold(gone: Bool) {
        away = true
        wait()
        plumb.stop()
        lights.back()
        if gone { band.stop() }
    }

    /// Stopping in the middle gives him something to say, so he's hushed last.
    func close() {
        hold(gone: true)
        talk?.cancel()
    }

    func carryOn() { band.carryOn() }

    /// Somebody else's turn.
    private func again() {
        guard let intake else { return }
        let day = OfficeCalendar.day(at: .now)
        if rota?.day != day { rota = Rota(intake, day: day, saved: memory.string(forKey: Self.key) ?? "") }
        line = rota?.line ?? intake.heads
        first = rota?.met.isEmpty ?? false
        minute = Minute(line, after: minute)
        (phase, turn, steps, lit, last, met, shown, asked, done) = (.waiting, 0, 0, false, nil, [], 0, nil, false)
        (front, stood) = (nil, [:])
        changed = CACurrentMediaTime()
        say(Self.starts)
        drawn = [:]
        ready(2)
    }

    /// Whoever's next gets their face on before they're wanted.
    private func ready(_ many: Int) { for one in line.dropFirst(turn).prefix(many) { _ = newcomer(one) } }

    func newcomer(_ starter: Starter) -> Newcomer? {
        if let known = drawn[starter.name] { return known }
        guard let intake else { return nil }
        drawn[starter.name] = Newcomer(starter, intake, roster)
        return drawn[starter.name]
    }

    /// Sixty of these, whatever's happening. The lamp burns down by it.
    var left: Double { minute.left / Minute.length }

    // MARK: Fingers

    func touched(top: Bool) {
        // Somebody who's pressed the button twice hasn't started the next go.
        guard !line.isEmpty, phase != .waiting || CACurrentMediaTime() - changed > 0.8 else { return }
        hear(minute.touch(top: top, at: CACurrentMediaTime()))
    }

    /// Passed on.
    func pass() {
        guard done else { return }
        withAnimation(.easeOut(duration: 0.3)) { again() }
        // And there's somebody else in the dark.
        step(0, 0.8)
        feel(Touch.step)
        ripple(1.5)
    }

    // MARK: What it's like

    private func hear(_ news: [Minute.News]) {
        for one in news { hear(one) }
        if !news.isEmpty { changed = CACurrentMediaTime() }
    }

    private func hear(_ news: Minute.News) {
        switch news {
        case .tap(let count):
            // Somebody's coming. Three steps, and a bit more of them each time.
            talk?.cancel()
            says = []
            withAnimation(.spring(response: 0.3, dampingFraction: 0.75)) { (phase, steps) = (.counting, count) }
            step(count, 1)
            band.glass(67, 0.8)
            feel(Touch.knock)
            ripple(2)
        case .neverMind:
            withAnimation(.easeOut(duration: 0.4)) { (phase, steps) = (minute.phase, 0) }
            say(minute.phase == .paused ? Self.waits : Self.starts)
        case .begin:
            withAnimation(.spring(response: 0.3, dampingFraction: 0.8)) { (phase, steps) = (.playing, 4) }
            strike()
            introduce()
        case .got:
            leaves()
            flares += 1
            let key = Self.rung(minute.got - 1)
            band.glass(key, 2.2)
            band.glass(key + 12, 0.8, after: 0.075)
            note(1, key)
            feel(Touch.got)
        case .missed:
            leaves()
            lit = false
            band.glass(64, 1.7)
            band.play("off", 2)
            note(0.5, 64)
            feel(Touch.missed)
        case .next:
            walk(to: minute.met.count)
        case .here:
            if !lit { strike() } else { feel(Touch.here) }
            introduce()
        case .last(let count):
            // He's on his way down the corridor to tell you.
            last = count
            let near = Float(11 - count) / 10
            step(count, 0.5 + near)
            band.glass(count > 3 ? 72 : 79, 0.4 + 0.9 * near)
            note(0.35, 72)
            feel(Touch.last(near))
        case .paused:
            // The lights go, so nobody sees who it is, and whoever it was steps back and waits.
            leaves()
            (phase, lit, last) = (.paused, false, nil)
            var quietly = Transaction()
            quietly.disablesAnimations = true
            withTransaction(quietly) { (turn, walking) = (minute.met.count, false) }
            withAnimation(.easeOut(duration: 0.4)) { steps = 0 }
            band.play("off", 1.5)
            feel(Touch.off)
            say(Self.waits)
        case .over: over()
        }
    }

    private static let starts = ["hold me to your forehead.\nthey’ll do the rest.", "nod at the floor when you’ve got it.\nlook at the ceiling if you haven’t.", "or touch me.\nlow for yes, high for no."]
    /// He's telling you about nodding.
    var nods: Bool { phase == .waiting && said > 1 && says == Self.starts }
    private static let waits = ["take your time.\ni’ve stopped the clock.", "hold me up again when you’re ready."]
    /// Up the glass, a step for everybody you get. If you get to the top, the last five go round again.
    private static let scale: [Double] = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96]
    private static func rung(_ i: Int) -> Double { scale[i < scale.count ? i : scale.count - 5 + (i - scale.count) % 5] }

    private func strike() {
        lit = true
        band.play("on", 2.4)
        if phase == .playing, minute.left == Minute.length { band.glass(72, 1.2) }
        note(0.8, 72)
        feel(Touch.lamp)
    }

    /// The museum's floor is too low for a phone to say out loud, so there's a knock on top of it.
    private func step(_ which: Int, _ volume: Float) {
        band.play("step-\(which % 4)", volume)
        band.play("step-\(which % 4)", volume * 1.6, bend: 3.2)
    }

    /// They're on show, so they've been met.
    private func introduce() {
        front = (minute.now.name, CACurrentMediaTime())
        rota?.meet(minute.now)
        memory.set(rota?.saved, forKey: Self.key)
        Task { ready(3) }
    }

    private func leaves() {
        if let front { stood[front.name, default: 0] += CACurrentMediaTime() - front.since }
        front = nil
    }

    private func walk(to place: Int) {
        walking = true
        withAnimation(.easeOut(duration: 0.42)) { turn = place } completion: { [weak self] in self?.walking = false }
        for (i, delay) in [0.03, 0.21].enumerated() { band.play("step-\((place + i) % 4)", 0.8, bend: 2.6, side: 0.4 - 0.4 * Float(i), after: delay) }
    }

    private func over() {
        leaves()
        band.hum(60, 0)
        for (i, key) in [84.0, 79, 76, 72].enumerated() { band.glass(key, 1, after: Double(i) * 0.1) }
        band.play("hoot", 2.6, bend: 1.26, after: 0.34)
        feel(Touch.hoot)
        withAnimation(.easeOut(duration: 0.45)) { (phase, lit, last, met, shown) = (.over, false, nil, minute.met, 0) }
        goes += 1
        talk?.cancel()
        says = []
        talk = Task {
            // It's dark for a moment. Then his lamps, one at a time. The ones you got still know their notes,
            // and however many there are, it's one run up the glass.
            guard await after(1.3) else { return }
            let all = met.count { $0.got }, pace = min(0.17, 2.6 / Double(max(1, met.count)))
            var got = 0, rung = -1
            for one in met {
                shown += 1
                let next = one.got ? got * Self.scale.count / max(all, Self.scale.count) : rung
                if one.got { got += 1 }
                if next != rung {
                    rung = next
                    band.play("on", 0.7)
                    band.glass(Self.scale[rung], 1.1)
                    note(0.7, 76)
                    feel(Touch.glass)
                }
                guard await after(pace) else { return }
            }
            changed = CACurrentMediaTime()
            // Whoever they all tried hardest at and still didn't get. If nobody stood there long enough to be anybody's fault, he lets it go.
            let same = "same ten in every house tonight."
            let worst = met.indices.filter { !met[$0].got && stood[met[$0].who.name, default: 0] > 2.5 }.max { stood[met[$0].who.name]! < stood[met[$1].who.name]! }
            says = [Verdict.line(got: got, go: goes)] + (worst.map { [Verdict.ask(met[$0].who.name, go: goes - 1)] } ?? (first ? [same] : []))
            said = 1
            guard await after(2.4) else { return }
            (said, done) = (says.count, true)
            guard let worst else { return }
            // And their lamp tries to come on.
            guard await after(0.75) else { return }
            if !breeze.calm {
                shine(on: worst)
                guard await after(0.14) else { return }
                asked = nil
                guard await after(0.4) else { return }
            }
            shine(on: worst)
            guard await after(2.2) else { return }
            asked = nil
            band.play("off", 0.9)
            guard first, await after(3.5) else { return }
            says[1] = same
        }
    }

    private func shine(on one: Int) {
        asked = one
        band.play("on", 0.8)
        note(0.5, 72)
    }

    /// False if somebody's moved on in the meantime. If nobody's looking he waits until they are.
    private func after(_ seconds: Double) async -> Bool {
        repeat { try? await Task.sleep(for: .seconds(seconds)) } while away && !Task.isCancelled
        return !Task.isCancelled
    }

    /// One line, and then another one under it, for as long as they're still listening.
    /// If it's how to play he gets on with it, or somebody quick would have it on their forehead already.
    private func say(_ lines: [String]) {
        talk?.cancel()
        (says, said) = (lines, 1)
        talk = Task {
            for pause in lines == Self.starts ? [1.4, 8] : [2.4] {
                guard await after(pause) else { return }
                said += 1
            }
        }
    }

    /// The further it's tipped, the more you hear it, feel it and see it. Up and brighter for the floor, down and darker for the ceiling,
    /// and a click every few degrees, so you know it's listening.
    private func tip() {
        let far = max(0, min(1, (abs(minute.tipped) - 8) / 30)), much = far * far
        band.hum(64 + minute.tipped / 45 * 8, Float(much) * 0.12)
        let lean = minute.tipped < 0 ? -much : much
        if abs(lean - self.lean) > 0.02 || (lean == 0 && self.lean != 0) { self.lean = lean }
        if let hard = clicks.turn(to: minute.tipped) { feel(Touch.click(Float(hard))) }
    }

    private func feel(_ bumps: [Touch.Bump]) { touch.feel(bumps) }

    /// Every sound moves the light.
    private func note(_ strength: Double, _ key: Double) {
        let now = CACurrentMediaTime()
        breeze.notes = breeze.notes.filter { now - $0.at < 3 } + [Score.Note(at: now, strength: strength, key: Int(key))]
    }
    private func ripple(_ strength: Double) { if let feet { breeze.ring(at: feet, strength) } }
    /// Where they're standing. The screen says so once it knows how big it is.
    @ObservationIgnored var feet: CGPoint?
}

extension Score.Note {
    init(at: Double, strength: Double, key: Int) { (self.at, self.strength, self.key) = (at, strength, key) }
}

/// These have to come through a forehead.
extension Touch {
    static let knock = [Bump(strength: 0.75, sharpness: 0.15), Bump(at: 0.012, strength: 0.4, sharpness: 0.05, lasts: 0.07)]
    static let got = [Bump(strength: 1, sharpness: 0.85), Bump(at: 0.075, strength: 0.65, sharpness: 1), Bump(at: 0.15, strength: 0.35, sharpness: 1)]
    static let missed = [Bump(strength: 0.6, sharpness: 0.05, lasts: 0.26), Bump(at: 0.24, strength: 0.35, sharpness: 0.3)]
    static let here = [Bump(strength: 0.4, sharpness: 0.55)]
    static func click(_ hard: Float) -> [Bump] { [Bump(strength: 0.28 + 0.42 * hard, sharpness: 0.35 + 0.35 * hard)] }
    static func last(_ near: Float) -> [Bump] { [Bump(strength: 0.45 + 0.55 * near, sharpness: 0.2 + 0.3 * near)] }
}
