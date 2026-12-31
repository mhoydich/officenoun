#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import QuartzCore
import SwiftUI

/// What your hands do, what it feels like, and what everybody else's do to your light.
extension Usher {
    // MARK: Sunset Downs

    func pick(_ horse: Int) {
        // The first one to choose might be what brings the television round.
        if case .stable(_, nil) = part { tell(.selectGame(.derby)) }
        tell(.derbyPickHorse(horse))
        choosing = false
        touch.feel(Touch.key)
        stir(CACurrentMediaTime(), busy: false)
    }

    /// A thumb's come down. It's a hoof. If the phone was a bit slow about saying so, that's no reason to think you can't keep time.
    func drummed(at point: CGPoint, _ when: TimeInterval) {
        let time = CACurrentMediaTime()
        count += 1
        rings = rings.filter { time - $0.when < 0.6 } + [Ring(id: count, at: point, when: time)]
        touch.feel(Touch.hoof)
        stir(time)
        guard case .race = part else { return }
        drum.touch(at: min(time, max(time - 0.2, when)))
        stride += 1
    }

    // MARK: El Segundo Jam

    var instrument: Instrument { swapped ?? Shares.instrument(for: me.id, among: players) }
    var bars: [Instrument.Bar] { instrument.bars(scale) }

    func swap() {
        (swapped, held) = (instrument.next, [])
        touch.feel(Touch.step)
    }

    func strike(_ bar: Int) {
        let time = CACurrentMediaTime(), bars = bars, before = rung.values.max() ?? -.infinity
        guard bars.indices.contains(bar) else { return }
        // If nobody's played anything for a while, the television might be on its front page.
        if time - before > 20 { tell(.selectGame(.jam)) }
        guard strum.lets(bar, at: time) else { return }
        held.insert(bar)
        tell(.jamPlayNote(voice: bars[bar].voice, note: bars[bar].note, velocity: 0.85))
        rung[bar] = time
        // The light behind the glass stays up while you play. If it came and went with every note, all of it would flash.
        shine.flare(.init(much: 0.5, lasts: time - before < 0.6 ? 1.5 : 0.5), at: time)
        touch.feel(Touch.bar)
        stir(time)
    }
    func letGo(_ bar: Int) { held.remove(bar) }

    // MARK: Desk Bell Choir

    func push(_ bell: Int) {
        let time = CACurrentMediaTime()
        held.insert(bell)
        guard case .bells(_, .ring) = part else { return touch.feel(Touch.step) }
        tell(.bellRing(bell))
        rung[bell] = time
        touch.feel(Touch.bell)
        shine.flare(.init(much: 0.85, lasts: 0.6, color: LookUp.tints[bell % 6]), at: time)
        stir(time)
    }

    // MARK: Office Blitz

    func choose(_ plate: Int) {
        guard case .plates(let plates) = part, plates.yours == nil, plates.right == nil, chosen == nil, plates.answers.indices.contains(plate) else { return }
        chosen = (plates.round, plate)
        tell(.quizAnswer(plate))
        touch.feel(Touch.key)
        shine.flare(.init(much: 0.6, lasts: 0.6, color: LookUp.tints[plate]), at: CACurrentMediaTime())
        stir(CACurrentMediaTime(), busy: false)
    }

    // MARK: What's just happened on the television

    func happened(_ spark: Spark, _ time: TimeInterval) {
        var flare = spark.flare
        switch spark {
        case .bell(let bell):
            guard case .bells(let yours, let how) = part else { break }
            // While it's playing the tune, the only phone that lights up is the one that's holding the bell, so you can see it go round the room.
            let mine = yours.contains(bell)
            if mine, how == .listen { rung[bell] = time }
            flare = mine && how == .listen ? .init(much: 0.75, lasts: 0.5, color: LookUp.tints[bell % 6]) : mine || how == .listen ? nil : .init(much: 0.62, lasts: 0.5, color: LookUp.tints[bell % 6])
        case .note(let who, let high):
            guard let color = players.first(where: { $0.id == who })?.colorHex else { break }
            count += 1
            motes = motes.filter { time - $0.when < 1 } + [Mote(id: count, high: high, color: color, when: time)]
        default: break
        }
        guard page == .seat || page == .up else { return }
        if let flare { shine.flare(flare, at: time) }
        if let bumps = spark.bumps { touch.feel(bumps) }
        if spark != .beat { stir(time, busy: false) }
        if let words = spark.words { AccessibilityNotification.Announcement(words).post() }
    }
}

extension Touch {
    static let hoof = [Bump(strength: 0.9, sharpness: 0.25), Bump(at: 0.055, strength: 0.45, sharpness: 0.4)]
    static let key = [Bump(strength: 0.6, sharpness: 0.75), Bump(at: 0.035, strength: 0.3, sharpness: 0.3)]
    static let bar = [Bump(strength: 0.55, sharpness: 0.6)]
    static let bell = [Bump(strength: 0.85, sharpness: 0.9), Bump(at: 0.02, strength: 0.35, sharpness: 0.1, lasts: 0.35)]
    static let gate = [Bump(strength: 1, sharpness: 0.6), Bump(at: 0.03, strength: 0.7, sharpness: 0.1, lasts: 0.35)]
    static let surge = [Bump(strength: 0.6, sharpness: 0.15, lasts: 0.3)]
    static let won = [Bump(strength: 1, sharpness: 0.4), Bump(at: 0.02, strength: 0.8, sharpness: 0.1, lasts: 0.5), Bump(at: 0.7, strength: 0.8, sharpness: 0.1, lasts: 0.4), Bump(at: 1.3, strength: 0.6, sharpness: 0.1, lasts: 0.4)]
    static let no = [Bump(strength: 0.5, sharpness: 0.2), Bump(at: 0.13, strength: 0.6, sharpness: 0.2)]
}

private extension Spark {
    /// Only what's happened to you. If it's somebody else's, you'll see it.
    @MainActor var bumps: [Touch.Bump]? {
        switch self {
        case .knock: Touch.knock
        case .gate: Touch.gate
        case .surge, .front: Touch.surge
        case .home(let place), .podium(let place): place == 1 ? Touch.won : Touch.knock
        case .yours, .question: Touch.key
        case .lovely, .right: Touch.won
        case .oops, .wrong: Touch.no
        case .hurry: Touch.step
        case .game, .bell, .beat, .note: nil
        }
    }

    /// For anybody who can't see the light change.
    var words: String? {
        switch self {
        case .gate: "They’re off"
        case .home(let place), .podium(let place): Remark.place(place)
        case .yours: "Your turn"
        case .lovely: "Lovely"
        case .oops: "Not quite. Listen."
        case .right: "That’s right"
        case .wrong: "Not that one"
        default: nil
        }
    }
}
#endif
