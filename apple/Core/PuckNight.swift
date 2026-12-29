import Foundation

extension Rink {
    struct Ring: Equatable, Sendable {
        let at: Spot
        let size: Double
        /// The note it rings. 72 is the C above the middle one.
        let key: Double
    }

    /// Tonight's rings. There are new ones at midnight in Los Angeles, and they're the same for everybody.
    /// Whatever's on one side is on the other, turned round.
    struct Night: Equatable, Sendable {
        let day: Int
        let rings: [Ring]
        /// The low note all the others are tuned to.
        let home: Double
        /// What the field's painted. You only see it where there's light.
        let paint: Picture.Kind

        init(day: Int, end: Double = Size.long) {
            self.day = day
            home = 48 + [0, 5, -2, 3, -4, 1][day % 6]
            paint = Picture.Kind.allCases[(day * 5 + day / 8) % 8]
            var dice = Dice(seed: UInt64(day))
            // Three along each night, so it's never the same idea twice running.
            let idea = (day * 3) % 8
            var found = Self.half(idea, wander: 0, &dice)
            for _ in 0..<60 {
                let half = Self.half(idea, wander: 1, &dice)
                if Self.fits(Self.whole(half)) { found = half; break }
            }
            let flip = dice.roll() < 0.5 ? -1.0 : 1
            let all = Self.whole(found).map { Mark(at: Spot($0.at.x * flip, $0.at.y), size: $0.size) }
            // Big ones are low, and no two are the same.
            let low = all.indices.sorted { all[$0].size != all[$1].size ? all[$0].size > all[$1].size : all[$0].at.y > all[$1].at.y }
            var keys = [Double](repeating: 0, count: all.count)
            for (i, ring) in low.enumerated() { keys[ring] = home + 24 + Self.note(all.count > 1 ? (i * 7 + (all.count - 1) / 2) / (all.count - 1) : 0) }
            rings = zip(all, keys).map { Ring(at: Spot($0.at.x, $0.at.y * end / Size.long), size: $0.size, key: $1) }
        }

        /// Five notes that get on with each other in any order, and then the same again higher up.
        static func note(_ step: Int) -> Double { [0, 2, 4, 7, 9][step % 5] + 12 * Double(step / 5) }

        // MARK: Eight ideas

        private struct Mark { let at: Spot, size: Double }

        /// Half of them. One in the middle is its own other half.
        private static func half(_ idea: Int, wander: Double, _ dice: inout Dice) -> [Mark] {
            func about(_ middle: Double, _ by: Double) -> Double { middle + (dice.roll() * 2 - 1) * by * wander }
            switch idea {
            case 0: // a moon, and two small ones going round it
                let turn = about(0.75, 0.35), far = about(142, 12)
                return [Mark(at: .zero, size: about(29, 2)), Mark(at: Spot(cos(turn) * far * 0.82, sin(turn) * far), size: about(15, 2))]
            case 1: // a gate on the line
                return [Mark(at: Spot(about(88, 18), 0), size: about(26, 4)), Mark(at: Spot(about(-52, 34), about(128, 22)), size: about(15, 2))]
            case 2: // four corners of a crooked square
                return [Mark(at: Spot(about(92, 18), about(76, 22)), size: about(21, 4)), Mark(at: Spot(about(-104, 20), about(112, 34)), size: about(16, 3))]
            case 3: // four in a slanting row
                let slant = about(0.95, 0.3), near = about(82, 8), far = about(168, 12)
                return [Mark(at: Spot(cos(slant) * near, sin(slant) * near), size: about(20, 3)), Mark(at: Spot(cos(slant) * far, sin(slant) * far), size: about(14, 2))]
            case 4: // the five on a dice
                let wide = about(104, 16), deep = about(112, 24)
                return [Mark(at: .zero, size: about(24, 4)), Mark(at: Spot(wide, deep), size: about(17, 2)), Mark(at: Spot(-wide, deep), size: about(17, 2))]
            case 5: // two big ones
                return [Mark(at: Spot(about(86, 22), about(66, 34)), size: about(34, 3))]
            case 6: // six in a circle
                let first = about(0.26, 0.2), far = about(122, 6), size = about(14, 1.5)
                return (0..<3).map { Mark(at: Spot(cos(first + Double($0) * .pi / 3) * far, sin(first + Double($0) * .pi / 3) * far), size: size) }
            default: // three in a row, straight up the middle or not quite
                let slant = about(1.2, 0.36), far = about(146, 10)
                return [Mark(at: .zero, size: about(20, 3)), Mark(at: Spot(cos(slant) * far, sin(slant) * far), size: about(20, 3))]
            }
        }

        private static func whole(_ half: [Mark]) -> [Mark] {
            half.flatMap { $0.at == .zero ? [$0] : [$0, Mark(at: Spot(-$0.at.x, -$0.at.y), size: $0.size)] }
        }

        /// The puck can get between any two of them, and down the sides, and there's room to serve and to look after a goal. On the short phones too.
        private static func fits(_ all: [Mark]) -> Bool {
            let squash = Size.short / Size.long, gap = Size.puck * 2 + 9
            return all.indices.allSatisfy { i in
                let ring = all[i], at = Spot(ring.at.x, ring.at.y * squash)
                guard abs(at.x) + ring.size + gap <= Size.half, abs(at.y) + ring.size <= Size.short - 118 else { return false }
                guard [62.0, -62].allSatisfy({ (at - Spot(0, $0)).length >= ring.size + Size.puck + 10 }) else { return false }
                return all.indices.allSatisfy { j in j <= i || (at - Spot(all[j].at.x, all[j].at.y * squash)).length >= ring.size + all[j].size + gap }
            }
        }
    }

    /// Luck, but the same luck for everybody.
    struct Dice: Equatable, Sendable {
        private var state: UInt64
        init(seed: UInt64) { state = seed &* 0x9e37_79b9_7f4a_7c15 }
        /// Anywhere from 0 up to 1.
        mutating func roll() -> Double {
            state &+= 0x9e37_79b9_7f4a_7c15
            var mixed = state
            mixed = (mixed ^ (mixed >> 30)) &* 0xbf58_476d_1ce4_e5b9
            mixed = (mixed ^ (mixed >> 27)) &* 0x94d0_49bb_1331_11eb
            return Double((mixed ^ (mixed >> 31)) >> 11) / Double(1 << 53)
        }
    }
}
