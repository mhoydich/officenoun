import Foundation

extension Rink {
    /// How the owl plays: slowly, politely and a bit late. He never hits it as hard as he could.
    /// He thinks his goal is always the near one, so he's no better at one end than the other.
    struct Owl: Equatable, Sendable {
        /// Where he's going, and how fast.
        private(set) var to = Spot.zero
        private(set) var speed = 0.0
        /// What he's seen lately. He goes by a while ago.
        private var seen: [Puck] = []
        /// How far out he is this time.
        private var off = 0.0
        private var dice: Dice
        private var swinging = 0

        init(seed: UInt64) { dice = Dice(seed: seed &+ 77) }

        mutating func settle(_ spot: Spot) {
            to = spot
            seen.removeAll(keepingCapacity: true)
        }

        /// He looks sixty times a second.
        mutating func look(at puck: Puck, from hand: Spot, live: Bool, lead: Int, end: Double, beat: Int) {
            guard beat % 8 == 0 else { return }
            if seen.count >= 24 { seen.removeFirst() }
            seen.append(puck)
            // When he's winning he looks out of the window.
            let late = lead >= 2 ? 20 : lead >= 0 ? 13 : 10
            let puck = seen[max(0, seen.count - 1 - late)], pep = lead >= 2 ? 0.78 : lead <= -3 ? 1.12 : 1
            swinging = max(0, swinging - 1)
            let guarding = Spot(min(58, max(-58, puck.at.x * 0.5)), end - 72)
            guard live else { return go(guarding, 200) }

            if puck.at.y < -8 || puck.speed.y < -140 {
                // It's up the other end. He goes and stands in front of his goal.
                off = (dice.roll() * 2 - 1) * 105
                return go(guarding, 230 * pep)
            }
            if puck.speed.y > 150 {
                // It's coming. He works out where, and he's nearly right.
                let time = max(0, (end - 84 - puck.at.y) / puck.speed.y)
                var x = puck.at.x + puck.speed.x * time
                let side = Size.half - Size.puck
                if x > side { x = 2 * side - x } else if x < -side { x = -2 * side - x }
                return go(Spot(min(110, max(-110, x + off * 0.68)), end - 82), 245 * pep)
            }
            // It's his. He gets behind it, and knocks it back the way it came.
            let goal = Spot(off * 1.7, -end), line = puck.at - goal, way = line * (1 / max(1, line.length))
            let wide = Size.half - Size.hand, spot = puck.at + way * 80, behind = Spot(min(wide, max(-wide, spot.x)), min(end - Size.hand, spot.y))
            if (hand - behind).length < 16 { swinging = 14 }
            if swinging > 0 { return go(puck.at - way * 40, 330 * pep) }
            if hand.y < puck.at.y + 20, abs(hand.x - puck.at.x) < 70 {
                // Round it, so he doesn't knock it in himself.
                return go(Spot(puck.at.x + (hand.x < puck.at.x ? -86 : 86), puck.at.y + 52), 290 * pep)
            }
            go(behind, 270 * pep)
        }

        private mutating func go(_ spot: Spot, _ fast: Double) {
            to = spot
            // He speeds up and slows down like anybody else.
            speed += (fast - speed) * 0.22
        }
    }
}
