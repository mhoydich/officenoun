import SwiftUI

/// He's conducting, so he's got his back to us. He's also an owl, so when it's your turn he only has to turn his head.
@MainActor
enum BigBellsOwl {
    /// He's got his arms out, so he's on a bigger sheet than anybody else. This is where his own corner is on it.
    static let wide = 48, tall = 44, corner = (x: 8, y: 12)

    /// How far round his head's gone: none of the way is looking at them, and all of it is looking at you.
    static let steps = 6
    private static var drawn: [Int: CGImage] = [:], rims: [Int: CGImage] = [:], pencils: [Int: CGImage] = [:], feet: [Int: CGImage] = [:]

    /// Pointing at one of them, or both up in the air, which is your turn, or not doing anything yet.
    enum Arms: Int {
        case point, up, rest
        /// The hand with the pencil in it, on the same sheet.
        var hand: (x: Int, y: Int) {
            switch self {
            case .point: (36, 11)
            case .up: (38, 19)
            case .rest: (36, 28)
            }
        }
    }

    static func picture(_ turned: Int, _ arms: Arms, shut: Bool = false) -> CGImage? {
        let key = turned * 100 + arms.rawValue * 10 + (shut ? 1 : 0)
        if let known = drawn[key] { return known }
        guard let front else { return nil }
        var sheet = Sheet(wide, tall)
        for (rows, x, y) in sleeves(arms) { sheet.lay(rows, coat, x, y) }
        sheet.lay(back, coat, corner.x, corner.y + 21)
        sheet.lay(head(turned, front, shut), corner.x, corner.y)
        drawn[key] = sheet.image(scale: 8)
        return drawn[key]
    }

    /// His last row, which is only coat. A window that's taller than a television sees more of him.
    static func foot(_ arms: Arms) -> CGImage? {
        if let known = feet[arms.rawValue] { return known }
        feet[arms.rawValue] = picture(0, arms).flatMap { $0.cropping(to: CGRect(x: 0, y: $0.height - $0.height / tall, width: $0.width, height: $0.height / tall)) }
        return feet[arms.rawValue]
    }

    /// Only the squares down one side of him and over the top, for when that's where the light is. Which side is minus one, or one.
    static func rim(_ arms: Arms, _ side: Int) -> CGImage? {
        let key = arms.rawValue * 2 + (side > 0 ? 1 : 0)
        if let known = rims[key] { return known }
        var full = Array(repeating: false, count: wide * tall)
        func mark(_ rows: [String], _ x: Int, _ y: Int) {
            for (row, line) in rows.enumerated() { for (column, letter) in line.enumerated() where letter != "." && (0..<tall).contains(y + row) && (0..<wide).contains(x + column) { full[(y + row) * wide + x + column] = true } }
        }
        for (rows, x, y) in sleeves(arms) { mark(rows, x, y) }
        mark(behind, corner.x, corner.y)
        mark(back, corner.x, corner.y + 21)
        func empty(_ column: Int, _ row: Int) -> Bool { row < 0 || !(0..<wide).contains(column) || !full[row * wide + column] }
        var sheet = Sheet(wide, tall)
        for row in 0..<tall { for column in 0..<wide where !empty(column, row) && (empty(column, row - 1) || empty(column + side, row)) { sheet.lay(["l"], ["l": 0xffffff], column, row) } }
        rims[key] = sheet.image(scale: 8)
        return rims[key]
    }

    // MARK: His pencil

    /// How many squares there are each way from the hand that's holding it.
    static let reach = 20

    /// It's a straight line at any angle, but it's still made of whole squares. Three degrees at a time is as fine as they can show.
    static func pencil(_ degrees: Double) -> CGImage? {
        let key = Int((degrees / 3).rounded())
        if let known = pencils[key] { return known }
        let turn = Double(key) * 3 * .pi / 180, side = reach * 2 + 1
        var sheet = Sheet(side, side)
        for row in 0..<side {
            for column in 0..<side {
                let x = Double(column - reach), y = Double(reach - row), along = x * cos(turn) + y * sin(turn), across = y * cos(turn) - x * sin(turn)
                guard along > -3.4, along < 18.2, abs(across) <= (along > 13 ? max(0.55, 1.45 * (18.6 - along) / 5.6) : 1.45) else { continue }
                let color: UInt32 = switch along {
                case ..<(-1.6): 0xff9fb0
                case ..<(-0.2): 0xb9b4a8
                case ..<13: across * cos(turn) < -0.5 ? 0xd79a22 : 0xffc446
                case ..<16.2: 0xf0cf9a
                default: 0x33303a
                }
                sheet.lay(["p"], ["p": color], column, row)
            }
        }
        if pencils.count > 80 { pencils = [:] }
        pencils[key] = sheet.image(scale: 8)
        return pencils[key]
    }

    // MARK: The drawing. a is his feathers and e is where they're darker, f is his frames, i is his coat

    private static let front: Squares? = Cast.folder.flatMap { Look.sprite($0.appendingPathComponent("Guard.png")) }.flatMap { Squares($0) }
    private static let coat: [Character: UInt32] = ["i": 0x5648ed, "d": 0x4338c4, "a": 0xf39d44, "e": 0xdb8323, "f": 0xd19a54]

    /// The back of his head. It's the front of it the other way round, without a face on.
    private static let behind = [
        "................................",
        "................................",
        "..........aaaaaaaaaa............",
        ".........aaaaaaaaaaaa...........",
        "........aaaaeaaaaeaaaa..........",
        "........aaaaaaaaaaaaaa..........",
        "........aeaaaaeaaaaeaa..........",
        "........aaaaaaaaaaaaaa..........",
        "........aaaeaaaaeaaaea..........",
        "........aaaaaaaaaaaaaa..........",
        "........aaaaaeaaaaeaaae.........",
        "........aeaaaaaaaaaaaaee........",
        "........aaaaaaeaaaaeaaee........",
        "........fffaaaaaaaaaaffff.......",
        "........aaaaaaaaeaaaaaeef.......",
        "........aeaaaeaaaaaeaeeef.......",
        ".........aaaaaaaaaaaaeeee.......",
        "..........aaaeaaaeaaeeeee.......",
        "...........aaaaaaaaeeeeee.......",
        "...........aaaaaaaeeeeeea.......",
        ".........aaaaaaaaaaaaaaaaa......"]
    private static let back = [
        ".........iiiiiidiiiiiii.........",
        ".........iiiiiidiiiiiii.........",
        ".........iiiiiidiiiiiii.........",
        ".........iiiiiidiiiiiii.........",
        ".........iiiiiidiiiidii.........",
        ".........iiiiiidiiiidii.........",
        ".........iiiiiidiiiidii.........",
        ".........iiiiiidiiiidii.........",
        ".........iiiiiidiiiidii.........",
        ".........iiiiiidiiiidii.........",
        ".........iiiiiidiiiidii........."]

    /// Everything he's got from the shoulder. The one on the right's got the pencil, and when it goes up so does the other one.
    private static func sleeves(_ arms: Arms) -> [(rows: [String], x: Int, y: Int)] {
        let high = ["....aaa..", "....aaae.", "....aaae.", "....iii..", "....iii..", "....iiii.", "....iiii.", "....iiii.", "....iiii.", "....iiii.", ".....iii.", ".....iiii", ".....iiii", ".....iiii", ".....iiii", ".....iiii", ".....iiii", "....iiiii", "....iiii.", "...iiiii.", "..iiiiii.", ".iiiiiid.", "iiiiiidd.", "iiiiidd..", "iiiidd...", "iiidd....", "ddd......"]
        let bent = ["....aaa.", "....aaae", "....aaae", "....iii.", "...iiii.", "...iiii.", "..iiiii.", ".iiiiii.", "iiiiiid.", "iiiiidd.", "iiiidd..", "iiidd...", "ddd....."]
        let raised = ["......aaa", ".....aaae", ".....aaae", "......iii", ".....iiii", ".....iiii", ".....iiii", ".....iii.", "....iiii.", "....iiii.", "....iiii.", "...iiiii.", "..iiiiii.", ".iiiiiid.", "iiiiiidd.", "iiiiidd..", "iiiidd...", "iiidd....", "ddd......"]
        let loose = ["..ii", ".iii", ".iii", ".iii", "iii.", "iii.", "iii.", "iii.", "aae.", "aae."]
        return switch arms {
        case .point: [(high, 31, 10), (loose, 13, 34)]
        case .up: [(raised, 31, 18), (bent.map { String($0.reversed()) }, 9, 27)]
        case .rest: [(bent, 31, 27), (loose, 13, 34)]
        }
    }

    /// His face slides round out of sight and the back of his head comes after it, the way it would on anything round.
    private static func head(_ turned: Int, _ front: Squares, _ shut: Bool) -> [UInt32?] {
        let part = Double(turned) / Double(steps)
        var cells = [UInt32?](repeating: nil, count: 1024)
        for row in 0..<21 {
            let line = Array(behind[row]).map { coat[$0] }, face = (0..<32).map { column -> UInt32? in
                guard shut, (12...15).contains(row), (11...14).contains(column) || (18...21).contains(column) else { return front[row, column] }
                return row == 14 ? 0x5d3500 : 0xeeb78c
            }
            if turned == 0 { for column in 0..<32 { cells[row * 32 + column] = line[column] } } else if turned == steps { for column in 0..<32 { cells[row * 32 + column] = face[column] } } else {
                func ends(_ of: [UInt32?]) -> (Int, Int) { (of.firstIndex { $0 != nil } ?? 0, of.lastIndex { $0 != nil } ?? -1) }
                let (a, b) = (ends(line), ends(face)), left = Int((Double(a.0) + Double(b.0 - a.0) * part).rounded()), right = Int((Double(a.1) + Double(b.1 - a.1) * part).rounded())
                guard right > left, b.1 > b.0, a.1 > a.0 else { continue }
                for column in left...right {
                    // Nought at one side of him and one at the other. The face comes in from the right.
                    let across = Double(column - left) / Double(right - left), slid = across - (1 - part)
                    cells[row * 32 + column] = slid >= 0 ? face[b.0 + Int((slid * Double(b.1 - b.0)).rounded())] ?? 0xf39d44 : line[a.0 + Int(((across + part) * Double(a.1 - a.0)).rounded())] ?? 0xf39d44
                }
            }
        }
        return cells
    }
}

/// Where his pencil is, on its way from one bell to another.
struct BigBellsBaton: Equatable {
    private(set) var from = 62.0, to = 62.0, since = Date.distantPast
    static let lasts = 0.26

    func angle(_ now: Date) -> Double {
        let part = min(1, max(0, now.timeIntervalSince(since) / Self.lasts))
        return from + (to - from) * part * part * (3 - 2 * part)
    }
    mutating func go(_ to: Double, _ now: Date) {
        guard to != self.to else { return }
        (from, self.to, since) = (angle(now), to, now)
    }
}

/// Him, at the front, with his pencil. When it's their turn he turns his head all the way round, because he can.
struct BigBellsConductor: View, Equatable {
    var square: CGFloat = 8
    let arms: BigBellsOwl.Arms
    /// Looking at you, and not at them.
    let facing: Bool
    var shut = false
    let baton: BigBellsBaton
    /// The last time he came down on a beat.
    var beat: Date?
    /// Change it and he hops.
    var hops = 0
    /// How much light there is, and what he gets from the bell that's lit: which side it's on, minus one or one, what colour it is, and how much.
    let lit: Double
    var glow: (side: Int, tint: UInt32, much: Double) = (1, 0xffffff, 0)
    var still = false
    @State private var turned: Date?
    @State private var hopped: Date?

    nonisolated static func == (a: Self, b: Self) -> Bool {
        a.square == b.square && a.arms == b.arms && a.facing == b.facing && a.shut == b.shut && a.baton == b.baton && a.beat == b.beat && a.hops == b.hops && a.lit == b.lit && a.glow.side == b.glow.side && a.glow.tint == b.glow.tint && a.glow.much == b.glow.much && a.still == b.still
    }

    var body: some View {
        let w = CGFloat(BigBellsOwl.wide) * square, h = CGFloat(BigBellsOwl.tall) * square
        BigBellsMoving(since: hopped, lasts: 0.4) { up in
            ZStack {
                // The pencil's behind his hand, and his hand's on his arm.
                BigBellsMoving(since: [baton.since, beat ?? .distantPast].max(), lasts: 0.6) { age in
                    let now = age.isFinite ? Date.now : .distantFuture, since = beat.map { now.timeIntervalSince($0) } ?? 99, flick = since >= 0 && since < 0.2 && !still ? sin(since / 0.2 * .pi) : 0
                    let angle = still ? baton.to : baton.angle(now) + (baton.to > 90 ? 1 : -1) * 12 * flick, side = CGFloat(BigBellsOwl.reach * 2 + 1) * square, hand = arms.hand
                    BigBellsShaded(image: BigBellsOwl.pencil(angle), size: CGSize(width: side, height: side), light: max(lit, 0.6))
                        .offset(x: (CGFloat(hand.x) + 0.5) * square - w / 2, y: (CGFloat(hand.y) + 0.5 + (flick > 0.5 ? 1 : 0)) * square - h / 2)
                }
                BigBellsMoving(since: still ? nil : turned, lasts: 0.3) { age in
                    let part = min(1, age / 0.26), steps = Int((Double(BigBellsOwl.steps) * (facing ? part : 1 - part)).rounded())
                    ZStack {
                        BigBellsShaded(image: BigBellsOwl.foot(arms), size: CGSize(width: w, height: square * 40), light: lit).offset(y: h / 2 + square * 19)
                        BigBellsShaded(image: BigBellsOwl.picture(steps, arms, shut: shut), size: CGSize(width: w, height: h), light: lit)
                        // In the dark he's only what the bell shows of him.
                        rim(w, h).opacity(glow.much).animation(glow.much > 0 ? nil : .easeOut(duration: 0.55), value: glow.much)
                    }
                }
            }
            .offset(y: up.isFinite && up < 0.3 ? -(2 * sin(up / 0.3 * .pi)).rounded() * square : 0)
        }
        .frame(width: w, height: h)
        .animation(.lamp(lit > 0.5), value: lit)
        .onChange(of: facing) { turned = .now }
        .onChange(of: hops) { if !still { hopped = .now } }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    @ViewBuilder private func rim(_ w: CGFloat, _ h: CGFloat) -> some View {
        if let image = BigBellsOwl.rim(arms, glow.side) { Image(decorative: image, scale: 1).resizable().renderingMode(.template).interpolation(.none).foregroundStyle(Color(rgb: Horse.mix(0xe0a860, glow.tint, 0.45))).frame(width: w, height: h) }
    }
}
