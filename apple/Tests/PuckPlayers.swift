import Foundation

extension Rink {
    /// Somebody made up, to play a match. They see things late, their finger takes a moment to get going, and they don't aim very well.
    struct Somebody {
        let side: Side
        /// Where their finger is.
        private(set) var finger: Spot
        /// How fast they get about, how fast they swing, how many frames late they are, and how far out they aim.
        private let speed: Double, swing: Double, late: Int, wobble: Double
        private var dice: Dice
        private var seen: [Puck] = []
        private var going = Spot.zero, off = 0.0, swinging = 0, waiting = 0

        init(_ side: Side, speed: Double, swing: Double, late: Int, wobble: Double, seed: Int) {
            (self.side, self.speed, self.swing, self.late, self.wobble) = (side, speed, swing, late, wobble)
            finger = Spot(0, side.way * 240)
            dice = Dice(seed: UInt64(seed))
        }
        static func slow(_ side: Side, _ seed: Int) -> Somebody { Somebody(side, speed: 360, swing: 700, late: 20, wobble: 130, seed: seed) }
        static func usual(_ side: Side, _ seed: Int) -> Somebody { Somebody(side, speed: 800, swing: 1300, late: 13, wobble: 100, seed: seed) }
        static func good(_ side: Side, _ seed: Int) -> Somebody { Somebody(side, speed: 1300, swing: 1900, late: 10, wobble: 60, seed: seed) }

        /// A sixtieth of a second. They think their goal's always the near one.
        mutating func play(_ rink: Rink) {
            let way = side.way, end = rink.end, me = finger * way
            if seen.count > late { seen.removeFirst() }
            seen.append(Puck(at: rink.puck.at * way, speed: rink.puck.speed * way))
            let puck = seen[0], ahead = Double(late) / 60 * 0.8, now = puck.at + puck.speed * ahead
            swinging = max(0, swinging - 1)
            waiting = max(0, waiting - 1)
            var to = Spot(max(-60, min(60, puck.at.x * 0.45)), end - 95), fast = speed * 0.7
            if puck.speed.y > 170, puck.at.y < end - 60 {
                // It's coming. They get in the way.
                var x = puck.at.x + puck.speed.x * max(0, (end - 105 - puck.at.y) / puck.speed.y)
                for _ in 0..<3 { x = x > 185 ? 370 - x : x < -185 ? -370 - x : x }
                to = Spot(max(-120, min(120, x)) + off * 0.35 * max(1, puck.speed.length / 450), end - 95 + off * 0.2)
                (fast, waiting) = (speed, 10)
            } else if puck.at.y > -12, waiting == 0 {
                // It's theirs. They get behind it and hit it.
                let line = now - Spot(off, -end), out = line * (1 / max(1, line.length)), behind = rink.reach(.near, now + out * 86)
                fast = speed
                if (me - behind).length < 26 { swinging = 9 }
                if swinging > 0 { (to, fast) = (now - out * 70, swing) }
                else if me.y < now.y + 16, abs(me.x - now.x) < 70 { to = Spot(now.x + (me.x < now.x ? -92 : 92), now.y + 68) }
                else { to = behind }
            } else if puck.at.y <= -12 {
                off = (dice.roll() * 2 - 1) * wobble
            }
            let left = to - me, far = left.length
            going += ((far < 1 ? .zero : left * (min(fast, far * 16) / far)) - going) * 0.4
            finger = rink.reach(side, (me + going * (1.0 / 60)) * way)
        }
    }
}
