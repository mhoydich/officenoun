import SwiftUI

private typealias P = SIMD2<Double>

/// What's in the four frames. Each is a little scene, painted a frame at a time as it's wanted, and then kept.
/// They're drawn for this wall. In the dark there's one big shape that says what it is, and when the lamp's on it gets on with it.
@MainActor
enum BigRoomScene: Int, CaseIterable {
    case race, lights, bells, owl

    static let square = 6, tall = 63, pace = 16.0
    var wide: Int { [54, 35, 36, 34][rawValue] }
    /// How it wakes up, and then what it does for as long as you stay.
    private var wakes: Int { [6, 22, 26, 14][rawValue] }
    private var goes: Int { [16, 32, 48, 88][rawValue] }

    private static var kept: [Int: CGImage] = [:]

    /// Asleep's before the first one.
    func image(_ frame: Int?) -> CGImage? {
        let which = frame.map { $0 < wakes ? $0 : wakes + ($0 - wakes) % goes } ?? -1, key = rawValue * 1000 + (self == .owl && which > 0 ? held(which) : which) + 1
        if let known = Self.kept[key] { return known }
        // It only has to remember what it's doing, and what the others look like in the dark.
        if Self.kept.count > 90 { Self.kept = Self.kept.filter { $0.key / 1000 == rawValue || $0.key % 1000 == 0 } }
        Self.kept[key] = (which < 0 ? paint(nil).changed(Self.dark) : paint(which)).image(Self.square)
        return Self.kept[key]
    }

    /// The owl spends most of his time holding still, so most of his frames are one he's done already.
    private func held(_ frame: Int) -> Int { frame > 0 && pose(frame) == pose(frame - 1) ? held(frame - 1) : frame }

    private func paint(_ frame: Int?) -> BigDots {
        let on = (frame ?? 0) - wakes
        switch self {
        case .race: return race(frame, on)
        case .lights: return lights(frame, on)
        case .bells: return bells(frame, on)
        case .owl: return owl(frame)
        }
    }

    /// Enough to make out what it is, and no more. Anything that was a light has a little of it left.
    private static func dark(_ color: UInt32) -> UInt32 {
        if color == 0xffd05e { return 0x6a4d26 }
        let r = Double(color >> 16 & 255) / 255, g = Double(color >> 8 & 255) / 255, b = Double(color & 255) / 255
        let light = 0.3 * r + 0.55 * g + 0.15 * b, dye = 0.1
        func part(_ value: Double, _ shift: UInt32) -> UInt32 { UInt32(max(0, min(255, value * 255))) << shift }
        return part(0.03 + light * 0.235 + (r - light) * dye, 16) | part(0.028 + light * 0.222 + (g - light) * dye, 8) | part(0.055 + light * 0.28 + (b - light) * dye, 0)
    }

    // MARK: Six horses and the sun going down

    private struct Coat { let near: UInt32, far: UInt32, mane: UInt32, glasses: UInt32, rim: UInt32 }

    private func race(_ frame: Int?, _ on: Int) -> BigDots {
        let run = max(0, on), asleep = (frame ?? 0) < 4
        var page = BigDots(wide, Self.tall)
        let level = 45, sky: [UInt32] = [0x33184f, 0x4c1d5b, 0x6e2560, 0x943060, 0xbd4258, 0xde5b48, 0xf47a3c, 0xfd9a42]
        for y in 0..<level { page.fill(0, y, wide, 1, sky[y * sky.count / level]) }
        page.limb(P(24, 31), P(24, 31), 21.5, 21.5, 0xffe7a3)
        // The refinery's too far off to go by.
        for (x, w, h) in [(0, 7, 3), (3, 2, 8), (9, 4, 5), (15, 2, 11), (18, 6, 3), (27, 3, 6)] {
            for again in 0..<2 { page.fill(x + again * 34, level - h, w, h, 0x8a3551) }
        }
        for y in level..<Self.tall { page.fill(0, y, wide, 1, Horse.mix(0xd9643a, 0x6a2436, Double(y - level) / 17)) }
        page.fill(0, level + 1, wide, 1, 0xffe7c0)
        for x in 0..<5 { page.fill(x * 16 - (run * 4) % 16, level + 1, 1, 4, 0xffe7c0) }
        for (i, x) in [0, 13, 31, 47, 60, 78].enumerated() { page.fill((x - run * 6 % 96 + 192) % 96 - 6, 51 + (i * 5) % 12, 5, 1, 0xe98a55) }

        // They're asleep with their legs out, so that in the dark they're still horses.
        let stride = Double(run % 8) / 8 + 0.485
        for (x, y, size, off, coat) in [
            (31.5, 24.0, 0.80, 0.55, Coat(near: 0xa4445a, far: 0x853653, mane: 0x7a2c4f, glasses: 0xff9fb0, rim: 0xffbd70)),
            (23.5, 32.5, 0.92, 0.25, Coat(near: 0x6f2b48, far: 0x57213e, mane: 0x451934, glasses: 0x81ddc7, rim: 0xffb75e)),
            (15.0, 43.0, 1.06, 0.0, Coat(near: 0x431a31, far: 0x301124, mane: 0x210b1a, glasses: 0xffc446, rim: 0xffc065))
        ] {
            let before = page
            gallop(&page, P(x, y), size, stride + off, coat, asleep: asleep)
            page.rim(coat.rim, since: before, above: Int(y - 1 * size))
            wear(&page, P(x, y), size, stride + off, coat, asleep: asleep)
        }
        return page
    }

    /// Where his head is, at any point in his stride.
    private func poll(_ at: P, _ k: Double, _ stride: Double) -> P {
        let bob = (sin(2 * .pi * (stride + 0.05)) * 1.1 * k).rounded(), pitch = sin(2 * .pi * (stride + 0.3)) * 0.9 * k, nod = sin(2 * .pi * (stride + 0.55)) * 0.9 * k
        return at + P(17.0 * k, bob - 8.0 * k - pitch * 0.5 + nod)
    }

    private func gallop(_ page: inout BigDots, _ at: P, _ k: Double, _ stride: Double, _ coat: Coat, asleep: Bool) {
        let bob = (sin(2 * .pi * (stride + 0.05)) * 1.1 * k).rounded(), pitch = sin(2 * .pi * (stride + 0.3)) * 0.9 * k
        let here = at + P(0, bob), hip = here + P(-8.6 * k, 0.4 * k + pitch * 0.5), chest = here + P(7.4 * k, 0.2 * k - pitch * 0.5), ground = at.y + 14 * k
        func leg(_ joint: P, _ turn: Double, _ ahead: Double, _ behind: Double, _ upper: Double, _ lower: Double, _ bend: Double, _ thick: Double, _ color: UInt32) {
            let hoof = joint + Self.step(turn, ahead * k, behind * k, ground - joint.y, 6.4 * k), (knee, foot) = Self.bend(joint, hoof, upper * k, lower * k, bend)
            page.limb(joint, knee, thick * k, 1.3 * k, color)
            page.limb(knee, foot, 1.2 * k, 0.85 * k, color)
            page.limb(foot, foot + P(0.9, 0.4) * k, 1.0 * k, 0.8 * k, coat.mane)
        }
        leg(hip + P(1, 1) * k, stride + 0.14, 10, -10, 7, 7.6, 1, 2.6, coat.far)
        leg(chest + P(-1, 2) * k, stride + 0.62, 12, -8, 6.6, 7.2, -1, 2.1, coat.far)
        var root = hip + P(-3.4, -2.6) * k
        for i in 0..<9 {
            let t = Double(i) / 8, next = root + P(-1.7, 0.1 + sin(2 * .pi * (stride - t * 0.5)) * 0.8 * t) * k, fat = (0.9 + 1.2 * sin(.pi * min(1, t * 1.1))) * k
            page.limb(root, next, fat, fat, coat.mane)
            root = next
        }
        page.limb(hip, hip + P(6, -0.8) * k, 4.9 * k, 3.7 * k, coat.near)
        page.limb(hip + P(5, -0.9) * k, chest, 3.7 * k, 5.5 * k, coat.near)
        let head = poll(at, k, stride), muzzle = head + P(10.2, 6.6) * k
        page.limb(chest + P(0.4, -1.4) * k, head, 4.7 * k, 2.6 * k, coat.near)
        page.limb(chest + P(2.4, 0.2) * k, head + P(0.8, 1.6) * k, 3.5 * k, 2.2 * k, coat.near)
        // A good deep jaw. Without it he's a greyhound.
        page.limb(head, muzzle, 3.2 * k, 2.3 * k, coat.near)
        page.limb(head + P(1.4, 2.6) * k, head + P(4.6, 4.6) * k, 3.4 * k, 2.6 * k, coat.near)
        for i in 0..<7 {
            let t = Double(i) / 6, from = head + (chest + P(-2.8, -5) * k - head) * t + P(-1.2, -1.4) * k, wave = sin(2 * .pi * (stride - Double(i) * 0.16)) * 0.9
            page.limb(from, from + P(-3.6 - 1.2 * sin(.pi * t), 0.2 + wave) * k, 1.5 * k, 0.6 * k, coat.mane)
        }
        leg(hip, stride, 10, -10, 7, 7.6, 1, 3.1, coat.near)
        leg(chest + P(0, 1.6) * k, stride + 0.5, 12, -8, 6.6, 7.2, -1, 2.6, coat.near)
    }

    /// His ears, and the square glasses everybody in this building's got.
    private func wear(_ page: inout BigDots, _ at: P, _ k: Double, _ stride: Double, _ coat: Coat, asleep: Bool) {
        let head = poll(at, k, stride), x = Int((head.x - 1.4 * k).rounded()), y = Int((head.y - 1.8 * k).rounded())
        page.lay(["..r.", ".rn.", "ffnn", "ffnn", ".fnn"], ["f": coat.far, "n": coat.near, "r": coat.rim], Int((head.x - 4.4 * k).rounded()), Int((head.y - 2.6 * k).rounded()) - 4)
        page.fill(x - 5, y + 1, 5, 1, coat.glasses)
        for side in [x, x + 5] {
            page.fill(side, y, 5, 5, coat.glasses)
            if asleep { page.fill(side + 1, y + 3, 3, 1, Squares.darker(coat.glasses)) } else { page.fill(side + 1, y + 1, 1, 3, 0xffffff); page.fill(side + 2, y + 1, 2, 3, 0x0b0b10) }
        }
    }

    /// Where a hoof is from where the leg starts. It's on the ground for a third of the time, going back, and then it's picked up and thrown forward.
    private static func step(_ turn: Double, _ ahead: Double, _ behind: Double, _ ground: Double, _ lift: Double) -> P {
        let t = turn - turn.rounded(.down)
        if t < 0.34 { return P(ahead + (behind - ahead) * t / 0.34, ground) }
        let v = (t - 0.34) / 0.66
        return P(behind + (ahead - behind) * v * v * (3 - 2 * v), ground - lift * sin(.pi * pow(v, 0.8)))
    }

    /// Where the knee goes, and how far the foot really gets.
    private static func bend(_ from: P, _ to: P, _ upper: Double, _ lower: Double, _ side: Double) -> (knee: P, foot: P) {
        var way = to - from, far = max(0.01, (way * way).sum().squareRoot())
        let most = (upper + lower) * 0.999
        if far > most { (way, far) = (way * (most / far), most) }
        let along = (upper * upper - lower * lower + far * far) / (2 * far), out = max(0, upper * upper - along * along).squareRoot()
        return (from + way / far * along + P(-way.y, way.x) / far * out * side, from + way)
    }

    // MARK: Everybody working late

    private func lights(_ frame: Int?, _ on: Int) -> BigDots {
        var page = BigDots(wide, Self.tall)
        let sky: [UInt32] = [0x14205a, 0x1b2b6e, 0x243a86, 0x314b9c, 0x4460b0, 0x5f76bd]
        for y in 0..<Self.tall { page.fill(0, y, wide, 1, sky[min(5, y * 7 / Self.tall)]) }
        for (x, y) in [(3, 5), (8, 11), (14, 3), (20, 8), (1, 16), (33, 17)] { page.fill(x, y, 1, 1, 0xc8d2ff) }
        page.limb(P(28, 8), P(28, 8), 4.6, 4.6, 0xfff0d6)
        page.limb(P(26, 7), P(26, 7), 3.8, 3.8, 0x1b2b6e)

        let top = 19, wall: UInt32 = 0x0a1034
        page.fill(1, top, 33, Self.tall - top, wall)
        page.fill(0, top - 1, 35, 2, 0x26357c)
        page.fill(7, top - 7, 1, 6, wall)
        page.fill(7, top - 8, 1, 1, 0xff704e)
        page.fill(21, top - 5, 7, 4, wall)
        // Two bars of it. The lights go up the building on the beat and come down again.
        let beats = [[0: 5, 8: 3, 16: 5, 22: 4, 24: 3], [4: 4, 12: 5, 20: 4, 28: 5], [0: 2, 4: 3, 8: 4, 12: 3, 16: 2, 20: 3, 24: 4, 28: 5], [2: 3, 8: 5, 14: 2, 18: 4, 24: 5, 30: 3]]
        for column in 0..<4 {
            var high = 0, hit = false
            if on >= 0 {
                for age in 0..<8 { if let peak = beats[column][(on - age + 64) % 32] { high = max(1, peak - age / 3); hit = age < 2; break } }
            } else if let frame { high = max(0, frame - 2 - column) / 3 }
            for floor in 0..<5 {
                let x = 2 + column * 8, y = Self.tall - 9 - floor * 8, left = frame == nil && [2, 8, 9, 15].contains(floor * 4 + column)
                guard floor < high || left else { page.fill(x, y, 7, 7, 0x151d4d); page.fill(x, y, 7, 1, 0x1d2860); continue }
                // Somebody's always left a light on.
                page.fill(x, y, 7, 7, left ? 0xffd05e : [0xffd663, 0xffcb52][(floor + column) % 2])
                page.fill(x, y, 7, 1, 0xffeaa6)
                page.fill(x, y + 6, 7, 1, 0xe08f34)
                switch (floor * 3 + column) % 5 {
                case 0, 3: somebody(&page, x, y + (hit ? 0 : 1), (column * 7 + floor * 5) % 6)
                case 1: page.fill(x + 1, y + 4, 2, 2, 0x9a5a2a); page.fill(x, y + 2, 2, 2, 0x4f9a5a); page.fill(x + 2, y + 1, 1, 3, 0x4f9a5a)
                default: break
                }
            }
        }
        return page
    }

    /// One of us, as small as we go: a head, square glasses and a shirt.
    private func somebody(_ page: inout BigDots, _ x: Int, _ y: Int, _ who: Int) {
        let head = [0x8a4a2a, 0x3a4fa8, 0x8b3f6b, 0xc8503a, 0x2f7a68, 0x5a4a8a][who] as UInt32, glasses = [0xff4438, 0x2b83f6, 0xffffff, 0x1c1c28, 0xff638d, 0x1c1c28][who] as UInt32
        page.fill(x + 1, y, 5, 6, head)
        page.fill(x, y + 2, 7, 2, glasses)
        for eye in [x + 1, x + 4] { page.fill(eye, y + 2, 1, 2, 0xffffff); page.fill(eye + 1, y + 2, 1, 2, 0x0b0b10) }
    }

    // MARK: Six bells

    private static let tune = [0, 2, 4, 5, 4, 2, 1, 3, 5, 3, 0, nil]

    private func bells(_ frame: Int?, _ on: Int) -> BigDots {
        var page = BigDots(wide, Self.tall)
        func wall(_ y: Int) -> UInt32 { Horse.mix(0x8d2b43, 0x4a1428, Double(y) / 62) }
        for y in 0..<Self.tall { page.fill(0, y, wide, 1, wall(y)) }
        // How long ago each of them was rung.
        let ages: [Int?] = (0..<6).map { i in
            if on < 0 { return frame.map { $0 - 2 - i * 3 }.flatMap { (0..<9).contains($0) ? $0 : nil } }
            for back in 0..<3 where Self.tune[(on / 4 - back + 12) % 12] == i { return on % 4 + back * 4 < 9 ? on % 4 + back * 4 : nil }
            return nil
        }
        for i in 0..<6 {
            guard let age = ages[i] else { continue }
            let middle = P(Double(9 + (i % 2) * 18), Double(13 + (i / 2) * 20))
            for (ring, much) in [(0, 0.35), (1, 0.75)] {
                let far = 6.5 + min(4, Double(age)) * 1.5 - Double(ring) * 3, y = Int(middle.y)
                page.limb(middle, middle, far, far, Horse.mix(wall(y), Big.tints[i], much * (1 - Double(age) / 9)))
            }
        }
        for i in 0..<6 {
            let foot = 21 + (i / 2) * 20
            if i % 2 == 0 { page.fill(0, foot, wide, 2, 0x2c0c18); page.fill(0, foot, wide, 1, 0xb4505f) }
            bell(&page, 1 + (i % 2) * 18 + (ages[i].map { [1, -1, 1, -1, 1, 0, 0, 0, 0][$0] } ?? 0), foot - 15, Big.tints[i], ages[i].map { 1 - Double($0) / 9 } ?? 0)
        }
        return page
    }

    private func bell(_ page: inout BigDots, _ x: Int, _ y: Int, _ tint: UInt32, _ hot: Double) {
        func warm(_ color: UInt32) -> UInt32 { Horse.mix(color, 0xfff3c4, hot * 0.4) }
        for row in 0..<10 {
            let half = 7.6 * (1 - pow(1 - Double(row + 1) / 10.5, 2.3)).squareRoot(), from = Int((8 - half).rounded()), to = Int((8 + half).rounded())
            for column in from..<to {
                let t = Double(column - from) / Double(max(1, to - from - 1))
                page[x + column, y + 3 + row] = warm(t < 0.12 ? 0xb07a34 : t < 0.3 ? 0xf6d488 : t < 0.42 ? 0xe3b45e : t < 0.74 ? 0xc99243 : 0x96642a)
            }
        }
        page.fill(x + 7, y + 2, 2, 1, 0x7a5222)
        page.fill(x + 5, y, 6, 2, Horse.mix(tint, 0xffffff, hot * 0.6))
        page.fill(x, y + 13, 16, 2, warm(0x7a5222))
        page.fill(x, y + 13, 16, 1, warm(0xb98440))
    }

    // MARK: The owl's got a question

    private static let asks = ["...######...", ".##########.", "####....####", "###......###", "###......###", ".........###", "........###.", "......####..", ".....###....", ".....###....", ".....###....", "............", ".....###....", ".....###...."]
    private static let letters = [
        ["...#####.###", ".###########", ".####..#####", "####.....###", "###......###", "###......###", "####.....###", ".####..#####", ".###########", "...#####.###"],
        ["###.........", "###.........", "###.........", "###.#####...", "###########.", "#####..####.", "###.....####", "###......###", "###......###", "###.....####", "#####..####.", "###########.", "###.#####..."],
        ["....######..", "..#########.", ".####....##.", "####........", "###.........", "###.........", "####........", ".####....##.", "..#########.", "....######.."],
        [".........###", ".........###", ".........###", "...#####.###", ".###########", ".####..#####", "####.....###", "###......###", "###......###", "####.....###", ".####..#####", ".###########", "...#####.###"]
    ]

    /// Him, the way he is everywhere else in the house.
    private static let him = Cast.owl?.standing.flatMap(Squares.init)

    /// What he's doing with the card.
    private struct Pose: Equatable { var card = 0, wide = 26, turn = 0, up = 4, hop = 0, eyes = Horse.Eyes.ahead }

    /// The question's up for a second and three quarters, and then the answers come quicker than you can choose.
    private func pose(_ frame: Int?) -> Pose {
        guard let frame else { return Pose(up: 0, eyes: .shut) }
        let on = frame - wakes
        guard on >= 0 else { return Pose(up: min(4, max(0, frame - 4)), hop: frame < 9 ? [0, 0, 0, 0, 0, 2, 4, 4, 2][frame] : 0, eyes: frame < 4 ? .shut : .ahead) }
        let card = on < 28 ? 0 : 1 + (on - 28) / 15, ago = on < 28 ? on : (on - 28) % 15, left = (card == 0 ? 28 : 15) - ago
        if left < 4 { return Pose(card: card, wide: [6, 14, 22][left - 1], turn: 4 - left, eyes: .down) }
        if card > 0, ago < 5 { return Pose(card: card, wide: ago < 2 ? [12, 20][ago] : 26, turn: ago < 2 ? 4 + ago : 0, eyes: .down) }
        return Pose(card: card, eyes: (card == 0 && ago == 14) || (card == 3 && ago == 8) ? .shut : .ahead)
    }

    /// He holds up the question, and then all four answers, and he isn't going to tell you.
    private func owl(_ frame: Int?) -> BigDots {
        var page = BigDots(wide, Self.tall)
        let pose = pose(frame)
        // The wall behind him goes round when the card does.
        for y in 0..<Self.tall { for x in 0..<wide {
            let slice = atan2(Double(y) - 24.5, Double(x) - 16.5) / (.pi / 10) + Double(pose.turn) / 3
            page[x, y] = Int(slice.rounded(.down)) & 1 == 0 ? 0x1f7a70 : 0x17605a
        } }
        if let him = Self.him?.looking(pose.eyes, lid: 0xeeb78c, line: 0x5d3500) {
            for row in 0..<32 { for column in 0..<32 { if let color = him[row, column] { page.fill(column * 2 - 17, row * 2 + 2 - pose.hop, 2, 2, color) } } }
        }
        let top = 42 - pose.up - pose.hop, left = 17 - pose.wide / 2, plate: UInt32 = pose.card == 0 ? 0xf0d9a8 : Big.tints[pose.card - 1]
        page.fill(left, top, pose.wide, 22, plate)
        page.fill(left, top + 20, pose.wide, 2, Horse.mix(plate, 0, 0.22))
        if pose.wide == 26 {
            let rows = pose.card == 0 ? Self.asks : Self.letters[pose.card - 1]
            page.lay(rows, ["#": 0x1b1e2e], 11, top + 10 - rows.count / 2)
        }
        // His wings, with the feathers round the edge of it.
        for side in [0, 1] {
            for (i, color) in ([0xdb8323, 0xf39d44, 0xdb8323] as [UInt32]).enumerated() { page.fill(side == 0 ? 0 : 28, top + 6 + i * 4, 6, 4, color) }
        }
        return page
    }
}
