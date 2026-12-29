import SwiftUI

/// The night guard. He stays with his picture, so if you walk on he's left behind.
struct Owl: View {
    let museum: Museum
    let plan: Plan
    var body: some View {
        Figure(poses: Cast.owl, side: plan.person, walking: museum.owlWalking && !museum.still, lit: museum.lit(museum.owlStop), asleep: museum.asleep, still: museum.still, hops: true, tries: museum.tries)
            .position(x: plan.owl.midX, y: plan.owl.midY)
    }
}

/// You. Somebody new every day, from midnight in El Segundo.
struct Visitor: View {
    let poses: Cast.Poses?
    let museum: Museum
    let plan: Plan
    /// Being dragged along by a finger.
    var led = false
    var body: some View {
        Figure(poses: poses, side: plan.person, walking: (museum.walking || led) && !museum.still, lit: museum.lit(museum.stop) && !museum.walking, asleep: museum.asleep, still: museum.still, hops: false)
            .scaleEffect(x: museum.facingBack && museum.walking ? 1 : -1, y: 1)
            .position(x: plan.visitor.midX, y: plan.visitor.midY)
    }
}

/// Thirty-two squares by thirty-two, moved a square at a time, the way the film does it.
struct Figure: View {
    let poses: Cast.Poses?
    let side: CGFloat
    let walking: Bool
    let lit: Bool
    let asleep: Bool
    let still: Bool
    /// He has to jump to reach the switch.
    let hops: Bool
    /// And he doesn't always get there.
    var tries = 0
    /// Not on a page nobody's looking at.
    var blinks = true
    @State private var blinking = false
    @State private var hopped: Date?

    var body: some View {
        let square = side / 32, tone = lit ? Color.white : asleep ? Color(rgb: 0x100f18) : Color(rgb: 0x4a4860)
        TimelineView(.animation(minimumInterval: 1 / 30, paused: !walking && hopped == nil)) { time in
            let beat = Int(time.date.timeIntervalSinceReferenceDate * 30)
            let up = walking ? ((beat / 3) % 2 == 0 ? 0 : square) : hop(at: time.date) * square
            let pose = !walking ? poses?.standing : (beat / 6) % 2 == 0 ? poses?.left : poses?.right
            ZStack {
                if let pose {
                    drawn(pose).colorMultiply(tone)
                    if let glasses = poses?.glasses { drawn(glasses).opacity(lit || blinking ? 0 : 1) }
                    if blinking, let lids = poses?.lids { drawn(lids).colorMultiply(tone) }
                }
            }
            .offset(y: -up)
        }
        .frame(width: side, height: side)
        .animation(.lamp(lit), value: lit)
        .onChange(of: lit) { if lit, hops, !still { hopped = .now } }
        .onChange(of: tries) { if hops, !still { hopped = .now } }
        .task(id: blinks) { if blinks { await Self.blink { blinking = $0 } } }
        .task(id: hopped) {
            guard hopped != nil else { return }
            try? await Task.sleep(for: .seconds(0.4))
            if !Task.isCancelled { hopped = nil }
        }
    }

    /// Now and then, for as long as somebody's looking, and sometimes twice. Nobody's left with their eyes shut.
    static func blink(every wait: @autoclosure () -> Double = .random(in: 2.2...5.6), _ shut: (Bool) -> Void) async {
        while !Task.isCancelled {
            try? await Task.sleep(for: .seconds(wait()))
            for _ in 0..<(Int.random(in: 0..<4) == 0 ? 2 : 1) where !Task.isCancelled {
                shut(true)
                try? await Task.sleep(for: .milliseconds(120))
                shut(false)
                try? await Task.sleep(for: .milliseconds(150))
            }
        }
    }

    private func drawn(_ image: CGImage) -> some View {
        Image(decorative: image, scale: 1).resizable().interpolation(.none).frame(width: side, height: side)
    }

    /// Two squares, up and down, in three tenths of a second.
    private func hop(at time: Date) -> Double {
        guard let hopped else { return 0 }
        let age = time.timeIntervalSince(hopped) / 0.3
        return age > 0 && age < 1 ? (2 * sin(age * .pi)).rounded() : 0
    }
}

/// Everybody's poses, drawn once, at a size where every square is a whole number of dots.
@MainActor
enum Cast {
    struct Poses {
        let standing: CGImage?, left: CGImage?, right: CGImage?
        /// What shows in the dark, and what shows when they blink.
        let glasses: CGImage?, lids: CGImage?
    }
    static var folder: URL?
    static var roster: Roster?
    private static var visitors: [Int: Poses] = [:]

    static let owl: Poses? = {
        guard let image = folder.flatMap({ Look.sprite($0.appendingPathComponent("Guard.png")) }), let squares = Squares(image) else { return nil }
        // His frames are three squares narrower than everybody else's, and he has feathers for eyelids.
        let frames = squares.kept { row, column, color in (11...16).contains(row) && (10...22).contains(column) && [0xd19a54, 0xffffff, 0x000000].contains(color) }
        return poses(squares, glasses: frames, lid: 0xeeb78c, line: 0x5d3500)
    }()

    static func visitor(on day: Int) -> Poses? {
        if let known = visitors[day] { return known }
        guard let roster else { return nil }
        let noun = roster.noun(on: day)
        func color(_ index: UInt8) -> UInt32? { index == 0 ? nil : roster.palette[Int(index)] }
        let made: Poses
        if let frames = roster.glasses(on: day) {
            let layer = Squares(frames.map(color)), rim = layer[11, 12] ?? 0x888888
            made = poses(Squares(noun.pixels.map(color)), glasses: layer, lid: rim, line: Squares.darker(rim))
        } else {
            made = poses(Squares(noun.pixels.map(color)), glasses: nil, lid: 0, line: 0)
        }
        visitors = [day: made]
        return made
    }

    static func poses(_ all: Squares, glasses: Squares?, lid: UInt32, line: UInt32) -> Poses {
        // The eyes are the same four by four squares on everybody.
        func eye(_ row: Int, _ column: Int) -> Bool { (12...15).contains(row) && ((11...14).contains(column) || (18...21).contains(column)) }
        // One foot, then the other.
        let feet = (0..<32).filter { all[31, $0] != nil }, middle = ((feet.first ?? 9) + (feet.last ?? 22)) / 2
        return Poses(
            standing: all.image(), left: all.kept { row, column, _ in row < 29 || column > middle }.image(), right: all.kept { row, column, _ in row < 29 || column <= middle }.image(),
            glasses: glasses?.changed { row, column, color in eye(row, column) ? color : Squares.darker(color) }.image(),
            lids: glasses.flatMap { layer in Squares((0..<1024).map { i in eye(i / 32, i % 32) && layer[i / 32, i % 32] != nil ? (i / 32 == 14 ? line : lid) : nil }).image() })
    }
}

/// A drawing as its squares.
struct Squares {
    private let cells: [UInt32?]
    init(_ cells: [UInt32?]) { self.cells = cells }

    init?(_ image: CGImage) {
        var bytes = [UInt8](repeating: 0, count: 4096)
        let drawn = bytes.withUnsafeMutableBytes { memory -> Bool in
            guard let page = CGContext(data: memory.baseAddress, width: 32, height: 32, bitsPerComponent: 8, bytesPerRow: 128, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                                       bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return false }
            page.interpolationQuality = .none
            page.draw(image, in: CGRect(x: 0, y: 0, width: 32, height: 32))
            return true
        }
        guard drawn else { return nil }
        cells = stride(from: 0, to: 4096, by: 4).map { i -> UInt32? in
            guard bytes[i + 3] >= 128 else { return nil }
            let red = UInt32(bytes[i]) << 16, green = UInt32(bytes[i + 1]) << 8
            return red | green | UInt32(bytes[i + 2])
        }
    }

    subscript(row: Int, column: Int) -> UInt32? { cells[row * 32 + column] }
    func kept(_ keep: (Int, Int, UInt32) -> Bool) -> Squares { Squares(cells.enumerated().map { i, color in color.flatMap { keep(i / 32, i % 32, $0) ? $0 : nil } }) }
    func changed(_ change: (Int, Int, UInt32) -> UInt32) -> Squares { Squares(cells.enumerated().map { i, color in color.map { change(i / 32, i % 32, $0) } }) }
    static func darker(_ color: UInt32) -> UInt32 { (color >> 1) & 0x7f7f7f }

    func image(side: Int = 384) -> CGImage? {
        let scale = side / 32
        guard let page = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                                   bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        for (i, color) in cells.enumerated() {
            guard let color else { continue }
            page.setFillColor(red: CGFloat((color >> 16) & 255) / 255, green: CGFloat((color >> 8) & 255) / 255, blue: CGFloat(color & 255) / 255, alpha: 1)
            page.fill(CGRect(x: i % 32 * scale, y: (31 - i / 32) * scale, width: scale, height: scale))
        }
        return page.makeImage()
    }
}

extension Look {
    static func sprite(_ file: URL) -> CGImage? {
        CGImageSourceCreateWithURL(file as CFURL, nil).flatMap { CGImageSourceCreateImageAtIndex($0, 0, nil) }
    }
}
