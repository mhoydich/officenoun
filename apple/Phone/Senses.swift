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
    @ObservationIgnored private var playing: Picture.Kind?
    private(set) var sounding = false

    init(folder: URL) {
        sounds = Sounds(folder: folder)
        tilt.breeze = breeze
    }

    /// The lamp comes on, and four tenths of a second later the tune does. With the sound off the light still knows how it goes.
    private static let breath = 0.4

    func sound(_ on: Bool, asked: Bool) {
        sounding = on
        sounds.turn(on: on, asked: asked)
        guard on else { return }
        sounds.warm()
        if let playing { sounds.play(playing, from: CACurrentMediaTime() - breeze.tune) }
    }

    /// Whether the ring switch is probably keeping us quiet.
    func hushed() async -> Bool { await sounds.hushed() }

    func hear(_ cue: Museum.Cue) {
        switch cue {
        case .leave:
            stop(0.5)
        case .lamp(let kind, let mine):
            sounds.play(.on, volume: mine ? 1 : 0.75)
            if mine { touch.feel(Touch.lamp) }
            playing = kind
            breeze.notes = sounds.score?.tunes[kind.rawValue] ?? []
            breeze.tune = CACurrentMediaTime() + Self.breath
            sounds.play(kind, from: -Self.breath)
        case .out(let mine):
            stop(0.4)
            sounds.play(.off)
            if mine { touch.feel(Touch.off) }
        case .door(let mine):
            stop(0.5)
            sounds.play(.door)
            if mine { touch.feel(Touch.door) }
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
        sounds.step(mine ? 1 : 0.7)
        if mine { touch.feel(Touch.step) }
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
        sounds.step(0.8)
        Task {
            try? await Task.sleep(for: .seconds(0.2))
            sounds.step(0.9)
        }
    }
    func hoot() { touch.feel(Touch.hoot); sounds.play(.hoot) }
    func paper(_ open: Bool) { touch.feel(Touch.paper); sounds.play(open ? .paper : .fold) }
}
