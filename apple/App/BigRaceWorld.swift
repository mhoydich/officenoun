import SwiftUI

/// El Segundo, from the straight. Every layer's one long drawing in squares, made once. They're only stencils: the light decides what colour they are.
struct RaceStencil {
    let wide: Int, tall: Int
    private var tones: [BigDots]

    init(_ wide: Int, _ tall: Int, tones: Int) { (self.wide, self.tall, self.tones) = (wide, tall, Array(repeating: BigDots(wide, tall), count: tones)) }

    /// Everything's measured up from the ground.
    mutating func dot(_ tone: Int, _ x: Int, _ up: Int) {
        for i in tones.indices { tones[i][x, tall - 1 - up] = i == tone ? 0xffffff : nil }
    }
    mutating func rub(_ x: Int, _ up: Int) { for i in tones.indices { tones[i][x, tall - 1 - up] = nil } }
    mutating func box(_ tone: Int, _ x: Int, _ up: Int, _ wide: Int, _ tall: Int) { for a in 0..<max(0, wide) { for b in 0..<max(0, tall) { dot(tone, x + a, up + b) } } }
    /// Rows of a drawing, top one first, standing on `up`.
    mutating func draw(_ tone: Int, _ rows: [String], _ x: Int, _ up: Int, turned: Bool = false) {
        for (row, line) in rows.enumerated() { for (i, mark) in line.enumerated() where mark != "." { dot(mark == "o" ? tone + 1 : tone, turned ? x + line.count - 1 - i : x + i, up + rows.count - 1 - row) } }
    }
    mutating func line(_ tone: Int, _ from: (Int, Int), _ to: (Int, Int)) {
        let steps = max(abs(to.0 - from.0), abs(to.1 - from.1), 1)
        for i in 0...steps { dot(tone, from.0 + ((to.0 - from.0) * i + (to.0 >= from.0 ? steps / 2 : -steps / 2)) / steps, from.1 + ((to.1 - from.1) * i + (to.1 >= from.1 ? steps / 2 : -steps / 2)) / steps) }
    }
    mutating func round(_ tone: Int, _ x: Double, _ up: Double, _ across: Double, _ down: Double) {
        for a in Int(x - across)...Int(x + across) { for b in Int(up - down)...Int(up + down) where pow((Double(a) - x) / (across + 0.25), 2) + pow((Double(b) - up) / (down + 0.25), 2) <= 1 { dot(tone, a, b) } }
    }
    func images(_ dots: Int = 2) -> [CGImage?] { tones.map { $0.image(dots) } }
}

@MainActor
enum RaceDowns {
    /// How many units to a square, for everything on the far side of the rail.
    static let square: CGFloat = 6

    // MARK: A long way off

    struct Layer { let images: [CGImage?], wide: Int, tall: Int }

    /// The hills across the bay, the refinery, and the water tower. Nothing's any taller than this, because what he's saying goes just above it.
    static let far: Layer = {
        let wide = 800, tall = 36
        var it = RaceStencil(wide, tall, tones: 3)
        // Palos Verdes, going down into the sea.
        for x in 0..<230 { let up = 4 + 7 * exp(-pow(Double(x - 60) / 62, 2)) + 3.5 * exp(-pow(Double(x - 128) / 30, 2)) + sin(Double(x) / 5) * 0.5 - Double(max(0, x - 150)) * 0.09; it.box(0, x, 0, 1, max(0, Int(up.rounded()))) }
        works(&it, at: 330)
        tower(&it, at: 500)
        // The rest of town, low down.
        var x = 560
        for (i, high) in [5, 8, 6, 11, 7, 5, 9, 6, 12, 7, 6, 8, 5, 9, 7, 6, 10, 6].enumerated() { let across = 8 + (i * 7) % 9; it.box(1, x, 0, across, high); if i % 3 == 0 { it.box(1, x + 2, high, 2, 2) }; x += across + (i % 4 == 0 ? 3 : 0) }
        // What's lit up when it gets dark.
        for (i, x) in stride(from: 332, to: 446, by: 3).enumerated() where i % 3 != 1 { it.dot(2, x + i % 2, 3 + (i * 5) % 4) }
        for i in 0..<26 { it.dot(2, 562 + i * 7, 2 + (i * 3) % 4) }
        return Layer(images: it.images(), wide: wide, tall: tall)
    }()
    /// Where the flame is on it, and how far up.
    static let flame = (x: 409, up: 33)

    private static func works(_ it: inout RaceStencil, at x: Int) {
        func tank(_ dx: Int, _ across: Int, _ high: Int) { it.box(1, x + dx, 0, across, high); it.box(1, x + dx + 1, high, across - 2, 1); it.box(1, x + dx + across / 2 - 1, high + 1, 2, 1) }
        func column(_ dx: Int, _ across: Int, _ high: Int, _ decks: [Int]) {
            it.box(1, x + dx, 0, across, high)
            it.box(1, x + dx + (across > 3 ? 1 : 0), high, max(1, across - 2), 1)
            for up in decks { it.box(1, x + dx - 1, up, across + 2, 1); it.box(1, x + dx + across, up + 1, 1, 2) }
            // The pipe that comes down the side of it.
            it.box(1, x + dx - 3, 4, 1, high - 5); it.box(1, x + dx - 3, high - 2, 3, 1)
        }
        tank(0, 17, 8); tank(19, 13, 7)
        column(38, 4, 27, [9, 16, 23]); column(47, 3, 21, [8, 15]); column(54, 5, 34, [8, 15, 22, 29]); column(65, 3, 24, [10, 18])
        // The frame they built and never took down.
        for i in 0..<4 { it.box(1, x + 88 + i * 5, 0, 1, 25) }
        for up in [6, 12, 18, 24] { it.box(1, x + 88, up, 16, 1) }
        for up in [0, 12] { it.line(1, (x + 88, up), (x + 93, up + 6)); it.line(1, (x + 98, up + 6), (x + 103, up)) }
        // The flare. There's always a flame on it.
        it.box(1, x + 78, 0, 2, 30); it.box(1, x + 77, 30, 4, 1); it.box(1, x + 78, 31, 2, 2)
        it.line(1, (x + 72, 0), (x + 78, 17)); it.line(1, (x + 85, 0), (x + 80, 17))
        // Pipes along the bottom, and two more tanks at the end.
        it.box(1, x + 30, 5, 62, 1); it.box(1, x + 30, 3, 62, 1)
        for i in 0..<13 { it.box(1, x + 31 + i * 5, 0, 1, 5) }
        tank(108, 15, 7); tank(125, 11, 9)
    }

    private static func tower(_ it: inout RaceStencil, at x: Int) {
        for (top, foot) in [(-8, -10), (8, 10)] { for thick in 0..<2 { it.line(1, (x + foot + thick, 0), (x + top + thick, 16)) } }
        it.box(1, x - 2, 0, 1, 16); it.box(1, x + 4, 0, 1, 16); it.box(1, x, 0, 3, 16)
        it.box(1, x - 9, 8, 20, 1)
        it.line(1, (x - 9, 0), (x + 9, 8)); it.line(1, (x + 9, 0), (x - 8, 8)); it.line(1, (x - 8, 8), (x + 8, 16)); it.line(1, (x + 9, 8), (x - 7, 16))
        it.box(1, x - 11, 16, 24, 1)
        it.round(1, Double(x) + 0.5, 22.5, 11, 6.5)
        for up in 0..<5 { it.box(1, x - 9 + up * 2, 28 + up, 20 - up * 4, 1) }
        it.box(1, x, 33, 2, 2)
    }

    // MARK: Nearer

    private static let crowns = [[
        ".........#...............",
        "....##...##....###.......",
        "..#####..###.#####.......",
        ".########.########.###...",
        "###...#############..##..",
        "#....################..#.",
        "...#####.#######.#####...",
        "..###..#.######...#####..",
        ".##...##.##.####....###..",
        ".#...##..##..####....##..",
        "....##...##...###.....#..",
        "....#....##....##........",
        ".........##.....#........"], [
        "............##...........",
        ".......##...##...###.....",
        "...######..###..#####....",
        "..########.##########....",
        ".###..############..##...",
        ".#...##############..##..",
        "....####.#######.####.#..",
        "...###...######...####...",
        "..##....##.##.##....###..",
        "..#....##..##..##....##..",
        "......##...##...##....#..",
        "......#....##....#......."]]

    /// The palms, and what's growing along the sand. They go by quicker than the town does.
    static let palms: Layer = {
        let wide = 1240, tall = 64
        var it = RaceStencil(wide, tall, tones: 1)
        let crowns = RaceDowns.crowns
        func palm(_ x: Int, _ high: Int, _ which: Int, _ lean: Int) {
            for up in 0..<high { it.box(0, x + Int((Double(lean) * pow(Double(up) / Double(high), 2)).rounded()), up, up < 6 ? 3 : 2, 1) }
            it.draw(0, crowns[which], x + lean - 11, high - 6, turned: which == 0 ? lean > 0 : lean < 0)
        }
        // None of them's so tall that it gets into what he's saying.
        let standing: [(Int, Int, Int, Int)] = [(58, 33, 0, 2), (78, 40, 1, 3), (196, 37, 0, -3), (262, 31, 1, 2), (276, 41, 0, 4), (291, 34, 1, -2), (402, 39, 0, 3), (468, 33, 1, -3), (484, 42, 0, 2),
                                                (590, 36, 1, 3), (604, 30, 0, -2), (706, 41, 0, 3), (722, 35, 1, 2), (846, 38, 1, -3), (960, 40, 0, 2), (978, 32, 1, 3), (1100, 38, 0, 2), (1180, 34, 1, -2)]
        for (x, high, which, lean) in standing { palm(x, high, which, lean) }
        for x in [130, 540, 900] { hut(&it, at: x) }
        for x in 0..<wide { it.box(0, x, 0, 1, 2 + Int((1.1 + sin(Double(x) / 7) * 0.9 + sin(Double(x) / 2.3) * 0.8).rounded())) }
        return Layer(images: it.images(), wide: wide, tall: tall)
    }()

    /// Where the lifeguard sits.
    private static func hut(_ it: inout RaceStencil, at x: Int) {
        it.box(0, x, 11, 17, 8); it.box(0, x - 2, 19, 21, 1); it.box(0, x, 20, 17, 1)
        for i in [1, 8, 15] { it.box(0, x + i, 0, 1, 11) }
        it.line(0, (x + 1, 2), (x + 15, 10)); it.line(0, (x + 17, 11), (x + 31, 1)); it.line(0, (x + 17, 12), (x + 32, 1))
        for i in 0..<4 { it.rub(x + 4 + i, 15); it.rub(x + 4 + i, 16); it.rub(x + 10 + i, 15); it.rub(x + 10 + i, 16) }
        it.box(0, x + 3, 21, 1, 6); it.box(0, x + 4, 24, 5, 3)
    }

    // MARK: On the rail

    /// Four lengths of rail. It's the same all the way.
    static let rail: Layer = {
        var it = RaceStencil(192, 9, tones: 2)
        it.box(0, 0, 7, 192, 2); it.box(1, 0, 6, 192, 1); it.box(0, 0, 3, 192, 1)
        for x in stride(from: 22, to: 192, by: 48) { it.box(0, x, 0, 2, 7); it.box(1, x + 2, 0, 1, 6) }
        return Layer(images: it.images(), wide: 192, tall: 9)
    }()

    /// What there is on the ground, for something to go by. A different bit for every lane.
    static let turf: [CGImage?] = (0..<6).map { lane in
        var it = RaceStencil(turfWide, 20, tones: 1), dice = ArcadeRandom(seed: UInt64(lane) &* 77 &+ 5)
        for _ in 0..<74 { let x = Int(dice.next() % UInt64(turfWide)), up = Int(dice.next() % 20); it.dot(0, x, up); if dice.unit() < 0.45 { it.dot(0, x + 1, up) }; if dice.unit() < 0.2 { it.dot(0, x + 1, up + 1) } }
        return it.images(1)[0]
    }
    static let turfWide = 320

    /// A lamp along the straight, and the one at the end of it.
    static let lamp: Layer = {
        var it = RaceStencil(15, 46, tones: 2)
        it.box(0, 6, 0, 2, 40); it.box(0, 5, 0, 4, 2); it.box(0, 5, 40, 5, 1); it.box(0, 4, 41, 7, 1); it.box(0, 3, 42, 9, 2); it.box(0, 5, 44, 5, 1); it.box(1, 4, 40, 7, 1)
        it.box(1, 5, 39, 5, 1)
        return Layer(images: it.images(), wide: 15, tall: 46)
    }()

    /// The roof over the stand from one post to the next, and the lights under it. It's folded like paper, the way they did it in 1961.
    static let roof: Layer = {
        var it = RaceStencil(96, 9, tones: 3)
        for x in 0..<96 { let up = min(x % 16, 15 - x % 16) / 2; it.box(0, x, up + 2, 1, 3); it.box(1, x, 1, 1, up + 1) }
        for x in stride(from: 6, to: 96, by: 16) { it.box(2, x, 0, 4, 1) }
        return Layer(images: it.images(), wide: 96, tall: 9)
    }()

    /// Everybody who's come to watch. There are forty of them, and they sit in a different order every time you look along a row.
    static func crowd(_ seat: Int) -> CGImage? {
        let who = seat % 40
        if let known = sitting[who] { return known }
        sitting[who] = Horse.noun(1 + (who * 37 + 5) % 127, eyes: .ahead).flatMap { BigDots($0, 32, 32) }?.image(2)
        return sitting[who]
    }
    private static var sitting: [Int: CGImage] = [:]

    static let sun: CGImage? = {
        var it = RaceStencil(31, 31, tones: 1)
        it.round(0, 15, 15, 15, 15)
        return it.images()[0]
    }()

    // MARK: Coming in to land

    /// It's coming down over the water with its wheels out.
    static let plane: Layer = {
        let rows = [
            ".........................................##...",
            "........................................###...",
            ".......................................####...",
            "......................................#####...",
            "...##################################.####....",
            ".#########################################....",
            "###########################################...",
            "##################################..#######...",
            ".################################.............",
            "...###########################................",
            "..............###########.....................",
            "............####...#########..................",
            "............####....#######...................",
            ".....#...........#............................",
            "....##..........##............................"]
        var it = RaceStencil(46, rows.count, tones: 2)
        it.draw(0, rows, 0, 0)
        for x in stride(from: 6, to: 34, by: 2) { it.dot(1, x, 8) }
        it.dot(1, 2, 9); it.dot(1, 3, 9)
        return Layer(images: it.images(), wide: 46, tall: rows.count)
    }()
}
