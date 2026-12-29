import SwiftUI

/// One good horse, in the Nouns' own squares. The coats are the television's, and he fits them all.
@MainActor
enum Horse {
    /// Standing about, or one of the four ways there are to be in a gallop.
    enum Pose: Hashable { case standing, running(Int), face }
    /// Everybody's eyes work the same way. Up is where the television is, and down is where your phone is.
    enum Eyes: Hashable { case ahead, shut, up, down }
    static let wide = 42, tall = 48

    private struct Key: Hashable { let horse: Int, rider: Int?, pose: Pose, eyes: Eyes }
    private static var drawn: [Key: CGImage] = [:]

    /// All of him, and somebody on his back if there's somebody to ride him.
    static func picture(_ horse: Int, rider: Int? = nil, _ pose: Pose = .standing, eyes: Eyes = .ahead) -> CGImage? {
        let key = Key(horse: horse, rider: rider, pose: pose, eyes: eyes)
        if let known = drawn[key] { return known }
        if drawn.count > 160 { drawn = [:] } // a race and everybody watching it is about sixty
        drawn[key] = paint(horse, rider, pose, eyes).image()
        return drawn[key]
    }

    /// Only his head, for looking over a door.
    static func face(_ horse: Int, eyes: Eyes = .ahead) -> CGImage? { square(Key(horse: horse, rider: nil, pose: .face, eyes: eyes)) { head(horse, eyes) } }

    /// Somebody from one of the days, looking wherever you like.
    static func noun(_ day: Int, eyes: Eyes = .up) -> CGImage? { square(Key(horse: -1, rider: day, pose: .face, eyes: eyes)) { looking(person(day), eyes) } }

    private static func square(_ key: Key, _ cells: () -> [UInt32?]) -> CGImage? {
        if let known = drawn[key] { return known }
        var sheet = Sheet(32, 32)
        sheet.lay(cells(), 0, 0)
        drawn[key] = sheet.image()
        return drawn[key]
    }

    // MARK: The paint

    /// The twelve who live here, and then whoever's been brought to run with them.
    static func coat(_ horse: Int) -> (body: UInt32, dark: UInt32) {
        let guests: [(UInt32, UInt32)] = [(0xf58a2b, 0x5b2f16), (0x4a5f8f, 0x1b2442), (0x8fdc3c, 0x2f6b23), (0xfbf8f0, 0x13204d), (0x8fdc3c, 0x2f6b23), (0x4a5f8f, 0x1b2442), (0x8a4b26, 0x3b2214), (0x5b97ff, 0x17307c)]
        let ours = RaceHorse.horse(horse), here = RaceHorse.catalog.count
        if (here..<here + guests.count).contains(horse) { return guests[horse - here] }
        return (ours.bodyHex, ours.darkHex)
    }

    private static func paint(_ horse: Int, _ rider: Int?, _ pose: Pose, _ eyes: Eyes) -> Sheet {
        let coat = coat(horse), frame: Int? = if case .running(let i) = pose { i & 3 } else { nil }
        let up = frame.map { [1, 0, 1, 0][$0] } ?? 0, nod = frame.map { [0, -1, 0, 1][$0] } ?? 0, top = 14 - up
        let legs = frame.map { gallop[$0] } ?? stand, tail = frame.map { tails[$0] } ?? hanging
        let near: [Character: UInt32] = ["c": coat.body, "s": mix(coat.body, coat.dark, 0.45), "m": coat.dark, "h": mix(coat.dark, 0, 0.35)]
        let far: [Character: UInt32] = ["s": mix(coat.body, coat.dark, 0.75), "h": mix(coat.dark, 0, 0.5)]
        var sheet = Sheet(wide, tall)
        sheet.lay(legs.far, far, top)
        sheet.lay(tail, near, top)
        // Up behind his neck, with a leg either side.
        if let rider { sheet.lay(looking(person(rider), eyes), -2, 5 - up) }
        for layer in [legs.near, body, neck] { sheet.lay(layer, near, top) }
        sheet.lay(head(horse, eyes), 14, 10 - up + nod)
        return sheet
    }

    private static let glasses = ["teal", "yellow-orange", "red", "magenta", "guava", "blue", "black", "yellow", "sky", "rose", "pink-purple", "green-blue"]
    private static let bare: [UInt32?] = {
        guard let folder = Cast.folder, let intake = try? Intake(reading: folder.appendingPathComponent("Heads.json")), let one = intake.heads.first(where: { $0.name == "horse" }) else { return [] }
        return one.squares.map { $0 == 0 ? nil : intake.palette[Int($0)] }
    }()

    /// The horse out of New Here, in this one's colours and this one's glasses.
    private static func head(_ horse: Int, _ eyes: Eyes) -> [UInt32?] {
        let coat = coat(horse), light = mix(coat.body, 0xffffff, 0.72), warm = mix(coat.body, 0xffffff, 0.12)
        let dye: [UInt32: UInt32] = [0xffe939: light, 0xd4a015: warm, 0xd08b11: coat.body, 0xc16710: coat.dark, 0: 0x0b0b10]
        var cells = bare.map { $0.map { dye[$0] ?? $0 } }
        if let roster = Cast.roster, let worn = roster.glasses.first(where: { $0.label == glasses[RaceHorse.horse(horse).id % glasses.count] + " noggles" }) {
            for (i, color) in worn.pixels.enumerated() where color != 0 && cells.indices.contains(i) { cells[i] = roster.palette[Int(color)] }
        }
        return looking(cells, eyes)
    }

    /// How many empty squares there are over somebody's head. Some of them have ears.
    static func over(_ day: Int) -> Int { (person(day).firstIndex { $0 != nil } ?? 0) / 32 }

    private static func person(_ day: Int) -> [UInt32?] {
        guard let roster = Cast.roster else { return [] }
        return roster.noun(on: day).pixels.map { $0 == 0 ? nil : roster.palette[Int($0)] }
    }

    /// Two eyes, four squares by four, white on the left and black on the right. Turn them and he's looking up, or down.
    private static func looking(_ cells: [UInt32?], _ eyes: Eyes) -> [UInt32?] {
        guard eyes != .ahead, cells.count == 1024 else { return cells }
        var cells = cells
        let rim = cells[11 * 32 + 12] ?? 0x888888
        for left in [11, 18] {
            let white = cells[12 * 32 + left], black = cells[12 * 32 + left + 3]
            for i in 0..<16 {
                let row = i / 4
                cells[(12 + row) * 32 + left + i % 4] = eyes == .shut ? (row == 2 ? Squares.darker(rim) : rim) : (row < 2) == (eyes == .up) ? black : white
            }
        }
        return cells
    }

    nonisolated static func mix(_ a: UInt32, _ b: UInt32, _ much: Double) -> UInt32 {
        func part(_ shift: UInt32) -> UInt32 {
            let from = Double((a >> shift) & 255), to = Double((b >> shift) & 255)
            return UInt32((from + (to - from) * much).rounded()) << shift
        }
        return part(16) | part(8) | part(0)
    }

    // MARK: The drawing. c is coat, s is where it's in shadow, m is mane and h is hoof

    fileprivate struct Rows { let x: Int, y: Int, rows: [String] }

    private static let body = Rows(x: 7, y: 18, rows: [
        "....cccccccccccccccccccc.",
        "..ccccccccccccccccccccccc",
        ".cccccccccccccccccccccccc",
        "ccccccccccccccccccccccccc",
        "ccccccccccccccccccccccccc",
        "cccccccccccccccccccccccc.",
        ".cccccccccccccccccccccc..",
        ".sssssccccccccccccssss..."])
    private static let neck = Rows(x: 21, y: 14, rows: ["...sssss.", "..ccccsss", ".cccccccc", "ccccccccc"])
    private static let hanging = Rows(x: 3, y: 18, rows: [".....mm", "...mmmm", "..mmmm.", "..mmm..", ".mmmm..", ".mmm...", ".mmm...", "..mm...", "..m...."])

    private static let stand = (
        near: Rows(x: 7, y: 25, rows: [".cccc.............cccc..", ".cccc.............cccc..", ".ccc...............ccc..", ".ccc...............ccc..", ".ccc...............ccc..", ".hhh...............hhh.."]),
        far: Rows(x: 7, y: 25, rows: ["......ssss....ssss......", "......ssss....ssss......", ".......sss.....sss......", ".......sss.....sss......", ".......sss.....sss......", ".......hhh.....hhh......"]))

    /// All four off the ground, a push from behind, flat out, and down on the front ones.
    private static let gallop = [
        (near: Rows(x: 7, y: 25, rows: [".ccccc............cccc..", "..ccccc..........cccc...", "....cccc........cccc....", "......ccc......ccc......", ".......hh......hh......."]),
         far: Rows(x: 7, y: 25, rows: ["......ssss.....ssss.....", ".......ssss...ssss......", ".........sss.sss........", "..........hh.hh........."])),
        (near: Rows(x: 7, y: 25, rows: [".ccccc............cccc..", ".cccc..............cccc.", ".ccc................cccc", "ccc..................ccc", "ccc..................hh.", "hh......................"]),
         far: Rows(x: 7, y: 25, rows: ["......ssss......ssss....", ".....ssss........ssss...", ".....sss..........ssss..", "....sss.............sss.", "....sss.............hh..", "....hh.................."])),
        (near: Rows(x: 3, y: 25, rows: [".....ccccc............cccc.....", "...ccccc...............cccc....", "..cccc..................cccc...", "cccc......................cccc.", "hh..........................hh."]),
         far: Rows(x: 3, y: 25, rows: [".........ssss.......ssss.......", ".......ssss..........ssss......", ".....ssss..............ssss....", "....sss..................sss...", "....hh....................hh..."])),
        (near: Rows(x: 7, y: 25, rows: [".ccccc............cccc..", "..ccccc............ccc..", "....cccc...........ccc..", "......ccc..........ccc..", ".......hh..........ccc..", "...................hh..."]),
         far: Rows(x: 7, y: 25, rows: ["......ssss.....ssss.....", ".......ssss....sss......", ".........sss..sss.......", "..........hh..sss.......", ".............sss........", ".............hh........."]))
    ]
    private static let tails = [
        Rows(x: 1, y: 18, rows: ["....mmmmm", "..mmmmmm.", ".mmmmm...", "mmmm.....", "mm......."]),
        Rows(x: 1, y: 18, rows: ["......mmm", "....mmmmm", "..mmmmm..", ".mmmm....", "mmm......", "mm......."]),
        Rows(x: 1, y: 18, rows: [".mmmmmmmm", "mmmmmmmm.", "mmmm.....", ".m......."]),
        Rows(x: 1, y: 18, rows: [".......mm", ".....mmmm", "....mmmm.", "...mmmm..", "..mmm....", "..mm.....", ".mm......"])
    ]
}

/// A sheet of squares, any size.
struct Sheet {
    let wide: Int, tall: Int
    private var cells: [UInt32?]

    init(_ wide: Int, _ tall: Int) { (self.wide, self.tall, cells) = (wide, tall, Array(repeating: nil, count: wide * tall)) }
    /// A drawing, a letter to a square.
    init(_ rows: [String], _ colors: [Character: UInt32]) {
        self.init(rows.map(\.count).max() ?? 0, rows.count)
        lay(rows, colors, 0, 0)
    }

    fileprivate mutating func lay(_ layer: Horse.Rows, _ colors: [Character: UInt32], _ top: Int) { lay(layer.rows, colors, layer.x, layer.y + top) }

    mutating func lay(_ rows: [String], _ colors: [Character: UInt32], _ x: Int, _ y: Int) {
        for (row, line) in rows.enumerated() { for (column, letter) in line.enumerated() { if let color = colors[letter] { put(color, x + column, y + row) } } }
    }
    /// Thirty-two by thirty-two, on top of whatever's there.
    mutating func lay(_ squares: [UInt32?], _ x: Int, _ y: Int) {
        for (i, color) in squares.enumerated() { if let color { put(color, x + i % 32, y + i / 32) } }
    }
    private mutating func put(_ color: UInt32, _ x: Int, _ y: Int) {
        if x >= 0, x < wide, y >= 0, y < tall { cells[y * wide + x] = color }
    }

    func image(scale: Int = 12) -> CGImage? {
        guard let page = CGContext(data: nil, width: wide * scale, height: tall * scale, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        for (i, color) in cells.enumerated() {
            guard let color else { continue }
            page.setFillColor(red: CGFloat((color >> 16) & 255) / 255, green: CGFloat((color >> 8) & 255) / 255, blue: CGFloat(color & 255) / 255, alpha: 1)
            page.fill(CGRect(x: i % wide * scale, y: (tall - 1 - i / wide) * scale, width: scale, height: scale))
        }
        return page.makeImage()
    }
}
