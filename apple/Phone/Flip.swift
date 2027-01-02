import Observation
import QuartzCore
import SwiftUI

/// The coin in your hand: which way up it is, where it's got to, and what happens when you let go.
@MainActor @Observable
final class Flip {
    private(set) var headsUp = true
    private(set) var flying = false
    /// How many times running it's come up the same. Nought until you've tossed it.
    private(set) var run = 0
    /// With Reduce Motion on nothing flies about. The lamp goes out, and when it's back it's one or the other.
    private(set) var dark = true

    @ObservationIgnored private let band: Band
    @ObservationIgnored private let touch = Touch()
    @ObservationIgnored private var air = Air()
    @ObservationIgnored private var hand = Hand()
    @ObservationIgnored private var landed = -10.0
    @ObservationIgnored private var lampSince = 0.0
    /// For films and tests, which want to know what's coming.
    @ObservationIgnored static var fixed: [Bool] = []

    /// The last time it went up. How high is in coins.
    private struct Air { var began = 0.0, lasts = 1.3, halves = 0, high = 0.0 }
    /// Turning it over by hand.
    private struct Hand { var angle = 0.0, speed = 0.0, held = false, home = true, last = 0.0 }

    /// Whether it's doing anything worth watching closely.
    var lively: Bool { flying || hand.held || hand.angle != 0 || CACurrentMediaTime() - landed < 1.2 }

    init(band: Band) { self.band = band }

    // MARK: Opening and closing

    func open() async {
        band.start()
        band.warm([.on, .off, .ting, .clink, .stood])
        guard dark else { return }
        try? await Task.sleep(for: .seconds(0.45))
        guard !Task.isCancelled else { return }
        light(true)
    }

    func close() {
        band.stop()
        flying = false
        dark = true
    }

    /// After a phone call.
    func carryOn() { band.carryOn() }

    private func light(_ on: Bool) {
        dark = !on
        lampSince = CACurrentMediaTime()
        if on { band.play(.on, 0.47) } else { band.play(.off, 0.28) }
        touch.feel(on ? Touch.lamp : Touch.off)
    }

    // MARK: Heads or tails

    /// `flick` is how hard: nought is a tap and one is as hard as you can.
    func toss(_ flick: Double, still: Bool) async {
        guard !flying, !dark else { return }
        let next = Self.fixed.isEmpty ? Bool.random() : Self.fixed.removeFirst()
        flying = true
        settle()
        defer { flying = false }
        if still {
            light(false)
            try? await Task.sleep(for: .seconds(0.7))
            guard !Task.isCancelled else { return }
            came(next)
            light(true)
            return
        }
        let hard = min(1, max(0, flick))
        air = Air(began: CACurrentMediaTime(), lasts: 1.05 + 0.45 * hard, halves: 2 * (4 + Int((hard * 3).rounded())) + (next == headsUp ? 0 : 1), high: 1.1 + 2.6 * hard) // a tap stays on the screen, and as hard as you can doesn't
        band.play(.ting, 2.1)
        touch.feel(Touch.flick)
        try? await Task.sleep(for: .seconds(air.lasts))
        guard !Task.isCancelled else { return }
        came(next)
        landed = air.began + air.lasts
        band.hush(0.05) // it stops ringing because it's landed
        touch.feel(Touch.landings[band.play(.clink, 1.8)])
    }

    private func came(_ up: Bool) {
        run = up == headsUp && run > 0 ? run + 1 : 1
        headsUp = up
    }

    // MARK: Turning it over to have a look

    func drag(_ by: Double) {
        guard !flying else { return }
        hand.held = true
        hand.angle += by
    }

    func letGo(_ speed: Double) {
        (hand.held, hand.home) = (false, false)
        hand.speed = speed
    }

    private func settle() {
        if Int((hand.angle / .pi).rounded()) % 2 != 0 { headsUp.toggle(); run = 0 }
        hand = Hand(last: hand.last)
    }

    // MARK: Where it is

    /// Everything there is to paint, between now and when the shutter closes.
    func scene(_ spot: Spot, at now: CFTimeInterval, shutter: Double, tilt: SIMD2<Double>, still: Bool) -> CoinScene {
        turnOn(now)
        var scene = CoinScene(size: spot.stage, middle: spot.coin, radius: spot.radius, counter: spot.counter, headsUp: headsUp)
        let since = now - lampSince
        scene.lamp = dark ? (lampSince == 0 ? 0 : Strike.off(since)) : still ? min(1, since / 0.3) : Strike.level(since)
        scene.tilt = tilt
        // It leans back on its stand, and it's never quite still.
        let sway = still ? 0 : 1.0
        scene.lean = SIMD3(0.17 + tilt.y * 0.12 + 0.040 * sin(now * 0.9) * sway, tilt.x * 0.20 + 0.075 * sin(now * 0.63) * sway, 0)
        let part = (now - air.began) / air.lasts
        if flying, !still, part >= 0, part < 1 {
            func at(_ part: Double) -> (Double, Double) { let s = min(1, max(0, part)); return (.pi * Double(air.halves) * s, air.high * spot.radius * 4 * s * (1 - s)) }
            let one = at(part), two = at(part + shutter / air.lasts), arch = sin(.pi * part)
            scene.tossed = true
            // It goes over eight or nine times a second, and gold, brown, gold, brown at that speed isn't safe for everybody to look at. It isn't what a coin looks like either: that's a soft gold ball, until it comes down.
            // So the shutter's open for exactly half a turn, which has the whole of the light and the dark in it, and it only closes as it lands.
            scene.turn = SIMD2(one.0, max(two.0, one.0 + .pi * Self.blur(part)))
            scene.rise = SIMD2(one.1, two.1)
            scene.radius *= 1 + 0.2 * arch // up means nearer you, too
            scene.lean += SIMD3(0, 0.10 * sin(part * 7), 0.07 * sin(part * 9)) * arch
        } else {
            scene.turn = SIMD2(repeating: hand.angle)
            let rung = now - landed
            if rung >= 0, rung < 1.2, !still {
                scene.lean.x += 0.24 * exp(-6.5 * rung) * cos(rung * 27)
                scene.rise = SIMD2(repeating: 13 * exp(-9 * rung) * abs(sin(rung * 24)))
            }
        }
        return scene
    }

    /// How much of half a turn goes by while the shutter's open. All of it, but for the very start and the very end.
    static func blur(_ part: Double) -> Double { min(1, max(0, min(part / 0.05, (1 - part) / 0.09))) }

    /// Let go of it and it swings round to whichever side's nearer.
    private func turnOn(_ now: CFTimeInterval) {
        let step = min(1 / 20, max(0, now - hand.last))
        hand.last = now
        guard !hand.held, !flying, hand.angle != 0 || hand.speed != 0 else { return }
        let home = ((hand.angle + hand.speed * 0.16) / .pi).rounded() * .pi
        hand.speed += ((home - hand.angle) * 70 - hand.speed * 13) * step
        hand.angle += hand.speed * step
        if !hand.home, abs(home - hand.angle) < 0.1 {
            hand.home = true
            band.play(.stood, 0.36 + 0.48 * Float(min(1, abs(hand.speed) / 9)))
            touch.feel(Touch.stood)
        }
        if abs(home - hand.angle) < 0.004, abs(hand.speed) < 0.05 { settle() }
    }

    /// Where the coin stands, for any phone.
    struct Spot: Equatable {
        let size: CGSize, top: CGFloat, bottom: CGFloat
        /// The part of the glass there's nothing over. The shop goes on past this, and that's all that does.
        let clear: CGRect

        init(size: CGSize, top: CGFloat, bottom: CGFloat, clear: CGRect? = nil) {
            (self.size, self.top, self.bottom) = (size, top, bottom)
            self.clear = clear ?? CGRect(origin: .zero, size: size)
        }

        /// A bit smaller on a small phone, so there's room for the whole of the card.
        var radius: CGFloat { min(clear.width * 0.33, size.height * (size.height > 700 ? 0.155 : 0.142)).rounded() }
        var bulb: CGPoint { CGPoint(x: clear.midX, y: (top + (size.height - top) * 0.165).rounded()) }
        var coin: CGPoint { CGPoint(x: clear.midX, y: (bulb.y + 26 + radius).rounded()) }
        /// The top of the counter.
        var counter: CGFloat { (coin.y + radius + 5).rounded() }
        /// How deep the counter is, seen from here.
        static let ledge: CGFloat = 20
        /// As far down as the coin can go, or its shadow.
        var stage: CGSize { CGSize(width: size.width, height: counter + Self.ledge) }
        var margin: CGFloat { clear.width > 400 ? 26 : 22 }
        /// With a margin down each side.
        var inner: CGRect { clear.insetBy(dx: margin, dy: 0) }
        /// The middle of the way out.
        var cross: CGPoint { CGPoint(x: clear.maxX - 34, y: words.minY + 14) }
        var words: CGRect { CGRect(x: inner.minX, y: top + 8, width: inner.width - 44, height: bulb.y - top - (clear.width < 350 && size.height > 600 ? 44 : 34)) } // or a narrow phone hangs the lamp off the end of what he says
    }
}

extension Touch {
    static let flick = [Bump(strength: 0.75, sharpness: 1)]
    static let stood = [Bump(strength: 0.4, sharpness: 0.8), Bump(at: 0.035, strength: 0.16, sharpness: 0.9)]
    /// It comes down flat, or on its edge, or on the rim and in. One for each of the clinks.
    static let landings = [
        [Bump(strength: 0.95, sharpness: 0.45), Bump(at: 0.13, strength: 0.48, sharpness: 0.8), Bump(at: 0.21, strength: 0.32, sharpness: 0.9), Bump(at: 0.26, strength: 0.15, sharpness: 0.9)],
        [Bump(strength: 0.95, sharpness: 0.45), Bump(at: 0.152, strength: 0.52, sharpness: 0.8), Bump(at: 0.238, strength: 0.27, sharpness: 0.9), Bump(at: 0.294, strength: 0.2, sharpness: 0.9)],
        [Bump(strength: 0.8, sharpness: 0.6), Bump(at: 0.106, strength: 0.95, sharpness: 0.45), Bump(at: 0.17, strength: 0.32, sharpness: 0.9), Bump(at: 0.234, strength: 0.21, sharpness: 0.9)]
    ]
}
