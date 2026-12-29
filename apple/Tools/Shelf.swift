// Draws the television's pictures out of the same light as the phone's icon. The icon is three sheets, so it moves when
// the remote does: the wall, the lamp, and him. The long one above it is what the games are for: him under his lamp,
// and everybody who's come round, in the dark, with their phones lit.
import CoreGraphics
import Foundation
import simd

struct Shelf {
    enum Sheet { case wall, lamp, him }
    typealias Paint = Owl.Paint
    let owl: Owl
    let roster: Roster

    private static let brass = Owl.paint(0xd4b06e), bulb = Owl.paint(0xfff0c8), blue = Owl.paint(0x1c2c61), warm = Owl.paint(0xffd9a0)
    private static let boards = Owl.paint(0x281b16), oak = Owl.paint(0x6b4630), edge = Owl.paint(0x5c4632), dark = Owl.paint(0x0d0c16), black = Owl.paint(0x0b0b10)

    // MARK: The icon

    /// The phone's icon with more wall either side of it. A square's always a whole number of dots, and he stops where his coat starts.
    func icon(_ sheet: Sheet, wide: Int, tall: Int) -> CGImage? {
        let square = (tall * 9 + 120) / 240, left = wide / 2 - (15 * square + square / 10), top = tall - 21 * square, scale = 1024 / Float(tall)
        func him(_ x: Int, _ y: Int) -> (row: Int, color: Paint)? {
            let dx = x - left, dy = y - top
            guard dx >= 0, dy >= 0, dx < 32 * square, dy < 32 * square else { return nil }
            return owl.squares[dy / square * 32 + dx / square].map { (dy / square, $0) }
        }
        return Self.draw(wide, tall, clear: sheet != .wall) { x, y in
            // The phone's own dots, which the lamp's measured in.
            let fx = (Float(x) + 0.5 - Float(wide) / 2) * scale + 512, fy = (Float(y) + 0.5) * scale
            switch sheet {
            case .wall:
                let bright: Paint = Self.blue * 3.4 + Self.warm * 0.16, c: Paint = Self.blue * 0.30 + bright * Owl.fall(fx, fy)
                var shade: Float = 0
                for (sx, sy) in Owl.around where him(x + Int(Float(sx) / scale), y + Int(Float(sy - 26) / scale)) != nil { shade += 1 }
                return (c * (1 - 0.5 * shade / Float(Owl.around.count)), 1)
            case .lamp: return Self.lamp(fx - 512, fy, half: 206, top: 104, bottom: 146, tube: 162)
            case .him:
                guard let (row, color) = him(x, y) else { return (.zero, 0) }
                return (color * Self.warmth(row), 1)
            }
        }
    }

    /// He's under a warm lamp, so the top of him's the brightest.
    private static func warmth(_ row: Int) -> Paint { Paint(1.02, 1, 0.95) * (1.06 - 0.022 * Float(max(0, row - 4))) }

    /// A brass bar on an arm, with a tube of light along the bottom of it. How much of it there is comes back too.
    private static func lamp(_ dx: Float, _ y: Float, half: Float, top: Float, bottom: Float, tube: Float) -> (Paint, Float) {
        let across = abs(dx), past = max(0, across - half + 16), off = max(0, abs(y - (bottom + tube) / 2) - 8)
        let far = past * past + off * off, glow: Float = 0.55 * exp(-far / 900)
        var solid: Paint?
        if across < 9, y < top { solid = brass * 0.42 }
        if across < half, y >= top, y < bottom {
            let round = (y - top) / (bottom - top), shine = pow((round - 0.3) / 0.2, 2)
            solid = brass * (0.5 + 0.75 * exp(-shine))
        }
        if across < half - 16, y >= bottom, y < tube { solid = bulb * 1.25 }
        return solid.map { ($0 + bulb * glow, 1) } ?? (bulb, glow)
    }

    // MARK: The long one

    /// Who's come, from the middle out. Their phones are lit in the colours a television gives them.
    private static let guests = [54, 58, 79, 111, 15, 66, 47, 93]
    private struct Guest { let left: Int, turned: Bool, all: [Paint?], glasses: [Paint?], light: Paint }

    func shelf(wide: Int, tall: Int) -> CGImage? {
        let u = tall / 720, floor = 624 * u, his = 14 * u, theirs = 11 * u, middle = wide / 2, gap = 238 * u
        let each = min(Self.guests.count, 2 * ((wide / 2 - 290 * u) / gap + 1))
        func paints(_ cells: [UInt8]) -> [Paint?] { cells.map { $0 == 0 ? nil : Owl.paint(Int(roster.palette[Int($0)])) } }
        let guests = Self.guests.prefix(each).enumerated().map { i, day in
            let turned = i % 2 == 1, out = (300 * u + i / 2 * gap) * (turned ? 1 : -1)
            return Guest(left: middle + out - 16 * theirs, turned: turned, all: paints(roster.noun(on: day).pixels), glasses: paints(roster.glasses(on: day) ?? []), light: Owl.paint(Int(PlayerIdentity.palette[i % 8])))
        }.reversed()
        let top = floor - 32 * theirs, step = Float(theirs)
        /// Where the light from the lamp gets to, in the icon's dots.
        func fall(_ x: Int, _ y: Int) -> Float { Owl.fall((Float(x - middle) / Float(u)) * 1.05 + 512, Float(y) / Float(u) * 1.05 + 74) }

        return Self.draw(wide, tall) { x, y in
            let lit = fall(x, y), fx = Float(x) + 0.5, fy = Float(y) + 0.5
            var c: Paint
            if y < floor {
                let bright: Paint = Self.blue * 3.2 + Self.warm * 0.16
                c = Self.blue * 0.10 + bright * lit
            } else {
                let away = Float(y - floor) / Float(tall - floor)
                let bright: Paint = Self.oak + Self.warm * 0.05
                c = Self.boards * 0.34 + bright * (fall(x, floor) * (1.5 - 0.9 * away))
                if y < floor + 3 * u { c = c * 1.7 + Self.edge * 0.06 }
            }
            // What everybody's phone gives off, on the wall and on them.
            var glow = Paint.zero
            for guest in guests {
                let px = Float(guest.left) + step * (guest.turned ? 26 : 6), py = Float(top) + step * 26, far = hypot(fx - px, fy - py) / step
                glow += guest.light * exp(-far * far / 60)
            }
            c += glow * (y < floor ? 0.10 : 0.05)

            for guest in guests where y >= top && y < floor {
                var column = (x - guest.left) / theirs
                guard x >= guest.left, column < 32 else { continue }
                if guest.turned { column = 31 - column }
                let row = (y - top) / theirs
                // The phone's in front of them.
                if (3..<9).contains(column), (21..<31).contains(row) {
                    let glass = (4..<8).contains(column) && (22..<30).contains(row)
                    c = glass ? guest.light * 0.92 + Paint(repeating: 0.08) : Self.black
                    continue
                }
                guard let color = guest.all[row * 32 + column] else { continue }
                let near = min(1, lit * 0.85), lamplit: Paint = color * (0.014 + near), shade: Paint = Self.dark * (1 - near)
                c = lamplit + shade + color * glow * 0.5
                if let frame = guest.glasses[row * 32 + column] { c = simd_max(c, frame * (simd_reduce_min(frame) > 0.9 ? 0.86 : 0.36)) }
            }

            let dx = x - (middle - 15 * his - his / 10), dy = y - (floor - 32 * his)
            if dx >= 0, dy >= 0, dx < 32 * his, dy < 32 * his, let color = owl.squares[dy / his * 32 + dx / his] {
                c = color * Self.warmth(dy / his)
            }
            let scale = 1 / Float(u), (lamp, there) = Self.lamp((fx - Float(middle)) * scale, fy * scale, half: 180, top: 62, bottom: 96, tube: 109)
            return (there == 1 ? lamp : c + lamp * there, 1)
        }
    }

    // MARK: The paper

    /// Asks for every dot: its colour, in light and not in paint, and how much of it there is.
    private static func draw(_ wide: Int, _ tall: Int, clear: Bool = false, _ dot: @escaping (Int, Int) -> (Paint, Float)) -> CGImage? {
        var bytes = [UInt8](repeating: 0, count: wide * tall * 4), seed: UInt64 = 1618
        for y in 0..<tall {
            for x in 0..<wide {
                let (c, there) = dot(x, y), alpha = min(1, max(0, there))
                // A grain too small to see, so the dark parts don't come out in stripes.
                seed = seed &* 6364136223846793005 &+ 1442695040888963407
                let grain = (Float(seed >> 40) / Float(1 << 24) - 0.5) / 255, i = (y * wide + x) * 4
                for k in 0..<3 { bytes[i + k] = UInt8(max(0, min(255, (pow(max(0, min(1, c[k])), 1 / 2.2) * alpha + (alpha > 0 ? grain : 0)) * 255 + 0.5))) }
                bytes[i + 3] = UInt8(alpha * 255 + 0.5)
                for k in 0..<3 where bytes[i + k] > bytes[i + 3] { bytes[i + k] = bytes[i + 3] }
            }
        }
        return CGDataProvider(data: Data(bytes) as CFData).flatMap {
            CGImage(width: wide, height: tall, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: wide * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                    bitmapInfo: CGBitmapInfo(rawValue: (clear ? CGImageAlphaInfo.premultipliedLast : .noneSkipLast).rawValue), provider: $0, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
        }
    }
}
