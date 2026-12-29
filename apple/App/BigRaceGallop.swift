import SwiftUI

/// The phone's horse, with every step of his gallop drawn. The phone has four pictures of him running, and here he covers a lot of ground,
/// so his legs get one for every two squares he goes. A hoof that's down goes back exactly as fast as the ground does.
@MainActor
enum RaceGallop {
    /// How far one whole stride takes him, in his own squares, and how many pictures of it there are.
    nonisolated static let stride = 64.0, steps = 32
    /// Where the ground is, and how far along his nose is.
    nonisolated static let ground = 45, nose = 42
    nonisolated static let wide = 42, tall = 48
    /// How many dots to a square. He's drawn with none of them smoothed, and if something smooths them anyway he's still not soft.
    private static let dots = 2

    /// What's behind whoever's riding him, and what's in front.
    struct Him { let behind: CGImage?, front: CGImage?, up: Int }
    private struct Key: Hashable { let horse: Int, step: Int, shut: Bool }
    private static var drawn: [Key: Him] = [:]

    /// Which picture he's in when he's come this far.
    nonisolated static func step(_ far: Double) -> Int { Int((far / stride - (far / stride).rounded(.down)) * Double(steps)) % steps }

    /// No step's standing still.
    static func horse(_ horse: Int, _ step: Int?, shut: Bool = false) -> Him {
        let key = Key(horse: horse, step: step ?? -1, shut: shut)
        if let known = drawn[key] { return known }
        let him = step.map { running(horse, $0) } ?? standing(horse, shut)
        drawn[key] = him
        return him
    }

    /// Everything there'll be to see once it's open gets drawn while they're still choosing, a little at a time, so nothing's late. Only these six are kept.
    static func ready(_ horses: [Int]) async {
        drawn = drawn.filter { horses.contains($0.key.horse) }
        func rest() async -> Bool { (try? await Task.sleep(for: .milliseconds(6))) != nil }
        let world: [() -> Void] = [{ _ = RaceDusk.at(0) }, { _ = RaceDowns.far }, { _ = RaceDowns.palms }, { _ = (RaceDowns.rail, RaceDowns.turf, RaceDowns.lamp, RaceDowns.roof, RaceDowns.sun, RaceDowns.plane) },
                                   { _ = (BigSoft.fall, RaceLight.pool, RaceLight.cone, RaceLight.rings) }]
        for one in horses { _ = horse(one, nil); guard await rest() else { return } }
        for some in world { some(); guard await rest() else { return } }
        for step in 0..<steps { for one in horses { _ = horse(one, step); guard await rest() else { return } } }
        for seat in 0..<40 { _ = RaceDowns.crowd(seat); guard await rest() else { return } }
    }

    // MARK: The paint

    private static func paints(_ horse: Int) -> (near: (UInt32, UInt32), far: (UInt32, UInt32), tail: UInt32) {
        let him = RaceHorse.horse(horse)
        return ((him.bodyHex, Horse.mix(him.darkHex, 0, 0.35)), (Horse.mix(him.bodyHex, him.darkHex, 0.75), Horse.mix(him.darkHex, 0, 0.5)), him.darkHex)
    }

    private static func running(_ horse: Int, _ step: Int) -> Him {
        let gone = Double(step) * stride / Double(steps), frame = pose(gone), up = frame % 2 == 0 ? 1 : 0, paint = paints(horse)
        guard let bare = Horse.picture(horse, .running(frame)), var coat = BigDots(bare, wide, tall) else { return Him(behind: nil, front: nil, up: 0) }
        // His own legs come off, and these go on.
        coat.fill(0, ground - 6 - up, wide, tall, nil)
        let tail = coat.lift(paint.tail, columns: 0..<10, rows: 28..<tall)
        var behind = BigDots(wide, tall), front = BigDots(wide, tall)
        behind.leg(hip: 14.5, Leg.hind(gone + 5), thick: 4, paint.far, up)
        behind.leg(hip: 23.5, Leg.fore(gone + 5), thick: 4, paint.far, up)
        behind.lay(tail)
        front.leg(hip: 10, Leg.hind(gone), thick: 5, paint.near, up)
        front.leg(hip: 26.5, Leg.fore(gone), thick: 4, paint.near, up)
        front.lay(coat)
        return Him(behind: behind.image(dots), front: front.image(dots), up: up)
    }

    private static func standing(_ horse: Int, _ shut: Bool) -> Him {
        guard let whole = Horse.picture(horse, eyes: shut ? .shut : .ahead), var coat = BigDots(whole, wide, tall) else { return Him(behind: nil, front: nil, up: 0) }
        let tail = coat.lift(paints(horse).tail, columns: 0..<10, rows: 28..<tall)
        return Him(behind: tail.image(dots), front: coat.image(dots), up: 0)
    }

    /// Which of the phone's four he's nearest: a push from behind, flat out, down on the front ones, and all four off the ground.
    private static func pose(_ gone: Double) -> Int {
        switch gone { case ..<18: 1; case ..<32: 2; case ..<50: 3; default: 0 }
    }

    /// Where a hoof is under his hip, and how far off the ground, when he's gone this far into his stride.
    struct Leg: Sendable {
        let along: Double, lift: Double
        /// How far he goes over a hoof while it's down.
        static let down = 13.0

        static func hind(_ gone: Double) -> Leg { swing(gone - 5, back) }
        static func fore(_ gone: Double) -> Leg { swing(gone - 37, front) }
        private static let back: [(Double, Double, Double)] = [(0, -6.5, 0), (4, -8, 1), (11, -7.5, 2), (17, -5, 2), (24, 0, 3), (32, 5, 2), (41, 7.5, 2), (47, 7.5, 1), (51, 6.5, 0)]
        private static let front: [(Double, Double, Double)] = [(0, -6.5, 0), (4, -6.5, 2), (10, -5, 3), (17, -1.5, 3), (24, 3, 2), (32, 6.5, 2), (40, 8, 1), (47, 7.5, 1), (51, 6.5, 0)]

        /// Down first, then round through the air and back to where it lands.
        private static func swing(_ gone: Double, _ way: [(Double, Double, Double)]) -> Leg {
            let at = (gone / RaceGallop.stride - (gone / RaceGallop.stride).rounded(.down)) * RaceGallop.stride
            guard at >= down else { return Leg(along: 6.5 - at, lift: 0) }
            let air = at - down, next = way.firstIndex { $0.0 >= air } ?? way.count - 1, a = way[max(0, next - 1)], b = way[next]
            let much = b.0 > a.0 ? (air - a.0) / (b.0 - a.0) : 0
            return Leg(along: a.1 + (b.1 - a.1) * much, lift: a.2 + (b.2 - a.2) * much)
        }
    }

    // MARK: Whoever's riding him

    private static var riders: [Int: CGImage] = [:]
    static func rider(_ day: Int, shut: Bool = false) -> CGImage? {
        let key = shut ? -day : day
        if let known = riders[key] { return known }
        if riders.count > 32 { riders = [:] }
        riders[key] = Horse.noun(day, eyes: shut ? .shut : .ahead).flatMap { BigDots($0, 32, 32) }?.image(dots)
        return riders[key]
    }
    private static var sleeves: [Int: UInt32] = [:]
    /// What they've got on, for the arm that's holding the phone up.
    static func sleeve(_ day: Int) -> UInt32 {
        if let known = sleeves[day] { return known }
        let cells = Horse.noun(day, eyes: .ahead).flatMap { BigDots($0, 32, 32) }, found = (12..<22).reversed().lazy.compactMap { cells?[$0, 25] }.first ?? 0x888888
        sleeves[day] = found
        return found
    }
}

extension RaceGallop {
    private static var specs: [Int: CGImage] = [:]
    /// In the dark there's only his glasses.
    static func glasses(_ horse: Int) -> CGImage? {
        if let known = specs[horse] { return known }
        guard let face = Horse.face(horse).flatMap({ BigDots($0, 32, 32) }) else { return nil }
        let rims = [face[12, 11], face[19, 11]], eyes = [face[11, 12], face[14, 12]]
        var only = BigDots(32, 32)
        for y in 9..<18 { for x in 3..<25 { if let color = face[x, y], rims.contains(color) || (eyes.contains(color) && (12..<16).contains(y)) { only[x, y] = Horse.mix(color, 0x0c090b, 0.2) } } }
        specs[horse] = only.image(10)
        return specs[horse]
    }
}

private extension BigDots {
    /// One leg, the way the phone's are drawn: every row a little further along than the one above it.
    mutating func leg(hip: Double, _ leg: RaceGallop.Leg, thick: Int, _ paint: (coat: UInt32, hoof: UInt32), _ up: Int) {
        let top = RaceGallop.ground - 7 - up, foot = RaceGallop.ground - 1 - max(Int(leg.lift.rounded()), 0), rows = foot - top
        for row in 0...rows {
            let much = Double(row) / Double(rows), middle = hip + leg.along * pow(much, 0.85), across = row == rows ? 2 : max(3, thick - row / 2)
            fill(Int((middle - Double(across) / 2 + 0.5).rounded(.down)), top + row, across, 1, row == rows ? paint.hoof : paint.coat)
        }
    }
}
