import Foundation
import Observation
import QuartzCore

/// Everything you can hear and feel, and how it moves the light. The museum says what happened; this decides what it's like.
@MainActor @Observable
final class Senses {
    let tilt = Tilt()
    @ObservationIgnored let breeze = Breeze()
    @ObservationIgnored private let sounds: Sounds
    @ObservationIgnored private let touch = Touch()
    @ObservationIgnored private var lastStep = 0.0
    @ObservationIgnored private var lastFelt = 0.0
    @ObservationIgnored private var hooted = 0.0
    /// The tune that goes with the picture, whether or not anybody can hear it.
    @ObservationIgnored private var playing: String?
    private(set) var sounding = false

    init(folder: URL) {
        sounds = Sounds(folder: folder)
        tilt.breeze = breeze
    }

    /// The lamp comes on, and four tenths of a second later the tune does. With the sound off the light still knows how it goes.
    private static let breath = 0.4

    func sound(_ on: Bool, asked: Bool, _ earshot: Earshot = .all) {
        sounding = on
        sounds.turn(on: on, asked: asked, earshot)
        guard sounds.on else { return }
        sounds.warm()
        if let playing { sounds.play(playing, from: CACurrentMediaTime() - breeze.tune) }
    }

    /// Whether the ring switch is probably keeping us quiet.
    func hushed() async -> Bool { await sounds.hushed() }

    /// We've gone, so whatever was playing before we came in can carry on.
    func handBack() async { await sounds.handBack() }

    func hear(_ cue: Museum.Cue, turn: Int = 0) {
        switch cue {
        case .leave:
            stop(0.5)
        case .lamp(let kind, let mine):
            sounds.play(.on, volume: mine ? 1 : 0.75)
            if mine { touch.feel(Touch.lamp) }
            let tune = sounds.tune(for: kind, turn: turn)
            playing = tune
            breeze.notes = sounds.score?.tunes[tune] ?? []
            breeze.tune = CACurrentMediaTime() + Self.breath
            sounds.play(tune, from: -Self.breath)
        case .out(let mine):
            stop(0.4)
            sounds.play(.off)
            if mine { touch.feel(Touch.off) }
        case .door(let mine):
            stop(0.5)
            sounds.play(.door)
            if mine { touch.feel(Touch.door) }
        case .hop:
            sounds.play(.step, volume: 0.7)
        case .nothing:
            sounds.play(.off, volume: 0.6)
        }
    }

    private func stop(_ time: TimeInterval) {
        playing = nil
        breeze.notes = []
        sounds.hush(time)
    }

    /// A long walk is a lot of steps. Nobody can hear more than ten a second.
    func footfall(mine: Bool) {
        let now = CACurrentMediaTime()
        guard now - lastStep > 0.1 else { return }
        lastStep = now
        sounds.play(.step, volume: mine ? 1 : 0.7)
        // Ten taps a second is a buzz, and nobody walks like that.
        if mine, now - lastFelt > 0.17 {
            lastFelt = now
            touch.feel(Touch.step)
        }
    }

    /// Touch the wall and it rings, in tune.
    func ring(at spot: CGPoint, in size: CGSize) {
        breeze.ring(at: spot)
        touch.feel(Touch.glass)
        guard let playing else { return }
        sounds.glass(playing, height: 1 - spot.y / size.height, side: spot.x / size.width * 2 - 1)
    }

    func closer() {
        touch.feel(Touch.closer)
        sounds.play(.step, volume: 0.8)
        sounds.play(.step, volume: 0.9, after: 0.2)
    }
    func hoot() {
        hooted = CACurrentMediaTime()
        touch.feel(Touch.hoot)
        sounds.play(.hoot)
    }

    func paper(_ open: Bool) {
        guard CACurrentMediaTime() - hooted < 0.4 else { return rustle(open) }
        // He says something, and then he hands it to you.
        Task {
            try? await Task.sleep(for: .seconds(0.18))
            rustle(open)
        }
    }
    private func rustle(_ open: Bool) { touch.feel(open ? Touch.paper : Touch.fold); sounds.play(open ? .paper : .fold) }

    /// The clock coming down on your card, and going up again. It's your card, so you feel it.
    func stamp() { touch.feel(Touch.stamp); sounds.play(.stamp) }
    /// The one on the desk, when you ask to be rung.
    func bell(_ on: Bool) { touch.feel(on ? Touch.glass : Touch.off); sounds.play(on ? .on : .off, volume: 0.5) }
    /// One of the doors at the desk. When you come back out of it, it shuts behind you. If it was still closing from when you went in, it's the same door, so it stops doing that.
    func doorway(back: Bool = false) {
        if back { sounds.damp() }
        touch.feel(back ? Touch.behind : Touch.door)
        sounds.play(back ? .behind : .door)
    }
    /// The dial on the television.
    func dial() { touch.feel(Touch.off); sounds.play(.on, volume: 0.7) }

    /// The switch by the door, for after hours.
    func lights(_ on: Bool) { touch.feel(on ? Touch.lamp : Touch.off); sounds.play(on ? .on : .off) }
}
