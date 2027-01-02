import CoreGraphics

/// The six doors, built out of squares. Each is drawn in three goes, because he might be behind it, in it or in front of it.
struct Joinery {
    var paper: SquaredPaper
    /// The column up the middle of the door, and the row it stands on.
    let middle: Int, floor: Int
    /// How far it's still down through the floor.
    var sunk = 0

    /// How wide each of them is, and how tall the tallest is, counting its clock.
    static let widths = [32, 24, 38, 36, 24, 24], tallest = 47

    private enum Dark { static let red: UInt32 = 0x9c1f0b, mint: UInt32 = 0x4fae97, rose: UInt32 = 0xe87d91 }

    /// Across from the middle, and up from the floor. Nothing of a door shows below the floor.
    private mutating func block(_ x: Int, _ up: Int, _ wide: Int, _ tall: Int, _ ink: UInt32) {
        let bottom = min(floor, floor - up + sunk)
        paper.fill(middle + x, floor - up - tall + sunk, wide, bottom - (floor - up - tall + sunk), ink)
    }
    private mutating func glass(_ x: Int, _ up: Int, _ wide: Int, _ tall: Int, _ ink: UInt32, _ much: UInt32) {
        let bottom = min(floor, floor - up + sunk)
        paper.tint(middle + x, floor - up - tall + sunk, wide, bottom - (floor - up - tall + sunk), ink, much)
    }

    // MARK: What's behind him, whatever he's doing

    mutating func back(_ kind: Doors.Kind, _ scene: Doors.Scene) {
        switch kind {
        case .revolving:
            block(-15, 1, 30, 32, Ink.sky)
            block(12, 1, 3, 32, Ink.gold)
            for wing in wings(scene.door) where wing.deep > 0 { self.wing(wing.x) }
        case .ordinary:
            block(-12, 0, 24, 36, Ink.navy)
            block(-10, 0, 20, 34, Ink.gold)
        case .sliding:
            block(-18, 0, 36, 32, Ink.gold)
        case .window:
            block(-15, 2, 30, 32, Ink.gold)
        case .clock:
            block(-12, 0, 24, 32, Ink.navy)
            block(-10, 0, 20, 30, Ink.gold)
        case .locked:
            block(-12, 0, 24, 36, Ink.night)
        }
    }

    // MARK: What's in front of him, if he's in it

    mutating func front(_ kind: Doors.Kind, _ scene: Doors.Scene, hand: Int) {
        switch kind {
        case .revolving:
            block(-1, 1, 2, 32, Ink.navy)
            for wing in wings(scene.door) where wing.deep <= 0 { self.wing(wing.x) }
        case .ordinary:
            leaf(34, scene.door, Ink.red, Dark.red, knob: Ink.gold)
        case .sliding:
            let open = Int((9 * scene.door).rounded())
            for x in [-9 - open, open, -18, 9] {
                block(x, 0, 9, 32, Ink.mint)
                block(x + 1, 2, 7, 28, Ink.sky)
                block(x + 2, 20, 1, 6, Ink.bright)
                block(x + 3, 18, 1, 6, Ink.bright)
            }
            block(-19, 32, 38, 5, Dark.mint)
            block(-1, 34, 2, 1, Ink.red)
        case .window:
            // The shine on the glass is all there is to say it's there, and it's kept off his face.
            for i in 0..<6 { glass(-14 + i, 3 + i, 3, 1, Ink.bright, 215) }
            for i in 0..<4 { glass(-9 + i, 3 + i, 1, 1, Ink.bright, 215) }
            for i in 0..<4 { glass(5 + i, 28 + i, 3, 1, Ink.bright, 215) }
            block(-17, 0, 2, 36, Ink.edge)
            block(15, 0, 2, 36, Ink.edge)
            block(-17, 34, 34, 2, Ink.edge)
            block(-15, 25, 30, 2, Ink.edge)
            block(-1, 27, 2, 7, Ink.edge)
            block(-18, 0, 36, 2, Ink.shade)
        case .clock:
            leaf(30, scene.door, Ink.rose, Dark.rose, knob: Ink.navy)
            block(-7, 32, 14, 14, Ink.navy)
            block(-5, 34, 10, 10, Ink.bright)
            let turn = Double(hand) / 12 * 2 * .pi
            for i in 1...4 { block(Int((-0.5 + sin(turn) * Double(i)).rounded()), Int((38.5 + cos(turn) * Double(i)).rounded()), 1, 1, Ink.red) }
            block(-1, 38, 2, 2, Ink.navy)
        case .locked:
            let x = scene.shake
            block(x - 10, 0, 20, 34, Ink.navy)
            for up in [26, 5] {
                block(x - 10, up, 20, 3, Ink.sky)
                for bolt in [-8, -1, 6] { block(x + bolt, up + 1, 1, 1, Ink.navy) }
            }
            for side in [-4, 2] { block(x * 2 + side, 18, 2, 5, Ink.steel) }
            block(x * 2 - 3, 22, 6, 2, Ink.steel)
            block(x * 2 - 6, 10, 12, 9, Ink.gold)
            block(x * 2 - 1, 13, 2, 3, Ink.navy)
        }
    }

    // MARK: What's in front of him even when he's in front

    mutating func over(_ kind: Doors.Kind) {
        guard kind == .revolving else { return }
        block(-16, 1, 1, 32, Ink.navy)
        block(15, 1, 1, 32, Ink.navy)
        block(-16, 33, 32, 4, Ink.navy)
        block(-16, 0, 32, 1, Ink.navy)
    }

    /// Hung on the right and opening away from you, so all you see of it is that it gets thinner.
    private mutating func leaf(_ tall: Int, _ open: Double, _ ink: UInt32, _ dark: UInt32, knob: UInt32) {
        let wide = Int((20 * (1 - open * 0.85)).rounded()), x = 10 - wide
        block(x, 0, wide, tall, ink)
        if wide > 9 {
            block(x + 3, tall - 14, wide - 6, 10, dark)
            block(x + 3, 4, wide - 6, 9, dark)
            block(x + 2, 15, 2, 3, knob)
        } else {
            block(x, 0, 1, tall, dark)
        }
    }

    /// Four of them on a post, and where the ends of them have got to. He's always between two.
    private func wings(_ turns: Double) -> [(x: Int, deep: Double)] {
        (0..<4).map { let angle = (turns + 0.625 + Double($0) / 4) * 2 * .pi; return (Int((13 * cos(angle)).rounded()), sin(angle)) }
    }
    private mutating func wing(_ x: Int) {
        let left = min(0, x), wide = abs(x)
        glass(left, 1, wide, 32, Ink.bright, 90)
        block(left, 1, wide, 1, Ink.red)
        block(left, 32, wide, 1, Ink.red)
        block(x - 1, 1, 2, 32, Ink.red)
    }

    /// The light that gets out, lying on the floor in front.
    mutating func spill(_ kind: Doors.Kind, _ scene: Doors.Scene) {
        let half: Double = kind == .sliding ? 9 * scene.door : kind == .ordinary || kind == .clock ? 8.5 * scene.door : 0
        guard half > 0.5, sunk == 0 else { return }
        let wide = Int((half * 2).rounded()), left = kind == .sliding ? -wide / 2 : -10
        for row in 0..<4 { paper.fill(middle + left - row * 2, floor + row, wide + row, 1, Ink.gold) }
    }
}
