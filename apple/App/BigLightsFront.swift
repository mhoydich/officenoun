import SwiftUI

// The building. It's painted twice: how it is at night, and how it'd be if you shone something at it. The second one's only ever seen where there's a light.

extension BigLights {
    /// Where everything is. The building's drawn in squares four across, and so is everybody in it.
    enum Plan {
        static let square: CGFloat = 4
        static let steps = ArcadeEngine.jamSteps, floors = ArcadeEngine.jamTracks
        /// A window with the wall round it, in squares, and the glass in the middle of that.
        static let bay = 27, storey = 25
        static let glass = (x: 3, y: 3, wide: 21, tall: 18)
        static let across = CGFloat(bay) * square, up = CGFloat(storey) * square
        static let pane = CGSize(width: CGFloat(glass.wide) * square, height: CGFloat(glass.tall) * square)
        static let left = Big.side, foot: CGFloat = 936
        /// How far the wall goes past the last window, and how far it goes over the top ones.
        static let end = 6, coping = 8
        static let wide = steps * bay + end * 2, tall = coping + floors * storey
        static let roof = foot - CGFloat(tall) * square
        static let size = CGSize(width: CGFloat(wide) * square, height: CGFloat(tall) * square)
        static let middle = CGPoint(x: Big.size.width / 2, y: roof + size.height / 2)

        /// The middle of the glass.
        static func window(_ floor: Int, _ step: Int) -> CGPoint {
            CGPoint(x: along(Double(step)), y: foot - CGFloat(floor + 1) * up + (CGFloat(glass.y) + CGFloat(glass.tall) / 2) * square)
        }
        /// Where something is when it's in front of a window, or between two of them.
        static func along(_ place: Double) -> CGFloat { left + (CGFloat(place) + 0.5) * across }
    }

    @MainActor enum Front {
        static let night = paint(dark).image()
        static let bright = paint(lamp)
        static let lamplight = bright.image()

        private struct Paint {
            let bricks: [UInt32], mortar: UInt32
            let ledge: UInt32, slab: UInt32, under: UInt32
            let post: UInt32, lit: UInt32, shade: UInt32
            let frame: UInt32, glass: UInt32, shine: UInt32, blind: UInt32
            /// How much you can see of anybody in the dark.
            let seen: Double
        }
        // At night what light there is comes off the sky, so it's only on the tops of things.
        private static let dark = Paint(bricks: [0x1c1a27, 0x1a1825, 0x1f1c2a, 0x181723], mortar: 0x15141f, ledge: 0x3a384f, slab: 0x272536, under: 0x0b0a13, post: 0x232231, lit: 0x31304a, shade: 0x100f18,
                                        frame: 0x07070d, glass: 0x080a13, shine: 0x12172f, blind: 0x11121d, seen: 0)
        private static let lamp = Paint(bricks: [0xb48f69, 0xa8835e, 0xc19d76, 0x9c7855], mortar: 0x806449, ledge: 0xffecc8, slab: 0xd9c19b, under: 0x4a3a31, post: 0xd0ba96, lit: 0xf6e3c0, shade: 0x68543f,
                                        frame: 0x241d1c, glass: 0x191c28, shine: 0x39425c, blind: 0x62584d, seen: 0.5)

        private static func paint(_ paint: Paint) -> Tiles {
            var page = Tiles(Plan.wide, Plan.tall), dice = ArcadeRandom(seed: 41)
            let x0 = Plan.end, y0 = Plan.coping
            page.fill(0, 0, Plan.wide, Plan.tall, paint.mortar)
            // Long thin bricks, the kind everything was made of round here in 1962.
            for (course, y) in stride(from: 0, to: Plan.tall, by: 3).enumerated() {
                for x in stride(from: course % 2 == 0 ? 0 : -4, to: Plan.wide, by: 8) { page.fill(x, y, 7, 2, paint.bricks[Int(dice.next() % 4)]) }
            }
            for beat in 0...4 { post(x0 + beat * 4 * Plan.bay - 3, paint, &page) }
            for floor in 0..<Plan.floors {
                let y = y0 + (Plan.floors - 1 - floor) * Plan.storey
                page.fill(0, y, Plan.wide, 1, paint.ledge)
                page.fill(0, y + 1, Plan.wide, 1, paint.slab)
                page.fill(0, y + 2, Plan.wide, 1, paint.under)
                for step in 0..<Plan.steps { window(floor, step, x0 + step * Plan.bay, y, paint, &page) }
            }
            // The roof hangs over a bit.
            page.fill(0, 0, Plan.wide, 1, paint.ledge)
            page.fill(0, 1, Plan.wide, 4, paint.slab)
            page.fill(0, 5, Plan.wide, 1, paint.under)
            page.fill(0, Plan.tall - 2, Plan.wide, 2, paint.shade)
            return page
        }

        /// One of the four beats, and something to hold the roof up.
        private static func post(_ x: Int, _ paint: Paint, _ page: inout Tiles) {
            page.fill(x, 0, 6, Plan.tall, paint.post)
            page.fill(x, 0, 1, Plan.tall, paint.lit)
            page.fill(x + 5, 0, 1, Plan.tall, paint.shade)
        }

        private static func window(_ floor: Int, _ step: Int, _ x: Int, _ y: Int, _ paint: Paint, _ page: inout Tiles) {
            let glass = Plan.glass, x = x + glass.x, y = y + glass.y
            page.fill(x - 1, y - 1, glass.wide + 2, glass.tall + 2, paint.frame)
            page.fill(x - 2, y + glass.tall + 1, glass.wide + 4, 1, paint.ledge)
            page.fill(x - 2, y + glass.tall + 2, glass.wide + 4, 1, paint.under)
            page.fill(x, y, glass.wide, glass.tall, paint.glass)
            let people = Staff.person(floor, step)
            if paint.seen > 0 { Staff.draw(people, on: &page, x, y) { color, _, _ in Horse.mix(0x10131d, color, paint.seen) } } else if Staff.late.contains(floor * Plan.steps + step) {
                Staff.draw(Staff.glasses(people), on: &page, x, y) { color, _, _ in Horse.mix(paint.glass, color, 0.3) }
            }
            // Somebody's left the blind down.
            let place = (floor * 7 + step * 5) % 11, down = place == 0 ? 5 : place == 4 ? 3 : place == 7 ? 7 : 0
            for row in 0..<down where row % 2 == 0 { page.fill(x, y + row, glass.wide, 1, paint.blind) }
            for i in 0..<9 { page.fill(x + 13 - i - 4, y + 2 * i, 5, 1, Horse.mix(page[x + 13 - i, y + 2 * i] ?? 0, paint.shine, 0.5)) }
        }

        /// Whether it's window or wall.
        static func isGlass(_ x: Int, _ y: Int) -> Bool {
            let x = x - Plan.end, y = y - Plan.coping, glass = Plan.glass
            guard x >= 0, y >= 0, x < Plan.steps * Plan.bay, y < Plan.floors * Plan.storey else { return false }
            return (glass.x..<glass.x + glass.wide).contains(x % Plan.bay) && (glass.y..<glass.y + glass.tall).contains(y % Plan.storey)
        }
    }

    /// A drawing in squares. It's quicker to make than one of the phone's, because there's a whole street of it.
    struct Tiles {
        let wide: Int, tall: Int
        private var cells: [UInt32]

        init(_ wide: Int, _ tall: Int) { (self.wide, self.tall, cells) = (wide, tall, Array(repeating: 0, count: wide * tall)) }
        /// A letter to a square.
        init(_ rows: [String], _ colors: [Character: UInt32]) {
            self.init(rows.map(\.count).max() ?? 0, rows.count)
            for (y, row) in rows.enumerated() { for (x, letter) in row.enumerated() { if let color = colors[letter] { self[x, y] = color } } }
        }

        subscript(x: Int, y: Int) -> UInt32? {
            get { x >= 0 && x < wide && y >= 0 && y < tall && cells[y * wide + x] != 0 ? cells[y * wide + x] & 0xffffff : nil }
            set { if x >= 0, x < wide, y >= 0, y < tall { cells[y * wide + x] = newValue.map { $0 | 0xff00_0000 } ?? 0 } }
        }
        mutating func fill(_ x: Int, _ y: Int, _ wide: Int, _ tall: Int, _ color: UInt32) {
            let across = max(0, x)..<max(0, x, min(self.wide, x + wide))
            for row in max(0, y)..<max(0, y, min(self.tall, y + tall)) { for column in across { cells[row * self.wide + column] = color | 0xff00_0000 } }
        }
        mutating func change(_ change: (Int, Int, UInt32) -> UInt32) {
            for i in cells.indices where cells[i] != 0 { cells[i] = change(i % wide, i / wide, cells[i] & 0xffffff) | 0xff00_0000 }
        }

        /// Every square's a whole number of dots, so it's sharp whoever's drawing it.
        func image(dots: Int = 4) -> CGImage? {
            var page = [UInt32](repeating: 0, count: wide * tall * dots * dots)
            page.withUnsafeMutableBufferPointer { page in
                let line = wide * dots
                for y in 0..<tall {
                    let first = y * dots * line
                    for x in 0..<line { page[first + x] = cells[y * wide + x / dots] }
                    for down in 1..<max(2, dots) where down < dots { for x in 0..<line { page[first + down * line + x] = page[first + x] } }
                }
            }
            return Dots.image(page, wide * dots, tall * dots)
        }
    }

    enum Dots {
        /// Alpha, red, green and blue, already multiplied.
        static func image(_ page: [UInt32], _ wide: Int, _ tall: Int) -> CGImage? {
            CGDataProvider(data: page.withUnsafeBytes { Data($0) } as CFData).flatMap {
                CGImage(width: wide, height: tall, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: wide * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                        bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue), provider: $0, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
            }
        }

        /// Something soft: a colour and how much of it, all over. It's roughened by less than anybody could see, or it'd show up in rings on a good screen.
        static func soft(_ wide: Int, _ tall: Int, _ light: (Double, Double) -> (color: SIMD3<Double>, much: Double)) -> CGImage? {
            var page = [UInt32](repeating: 0, count: wide * tall), dice = ArcadeRandom(seed: 9)
            for y in 0..<tall {
                for x in 0..<wide {
                    let (color, much) = light((Double(x) + 0.5) / Double(wide), (Double(y) + 0.5) / Double(tall))
                    if much > 0 { page[y * wide + x] = dot(color, much, dice.unit()) }
                }
            }
            return image(page, wide, tall)
        }
        static func dot(_ color: SIMD3<Double>, _ much: Double, _ rough: Double) -> UInt32 {
            let a = min(1, much) * 255, c = color * a + rough, alpha = UInt32(min(255, a + rough))
            func part(_ value: Double) -> UInt32 { min(alpha, UInt32(max(0, value))) }
            return alpha << 24 | part(c.x) << 16 | part(c.y) << 8 | part(c.z)
        }
        static func parts(_ color: UInt32) -> SIMD3<Double> { SIMD3(Double((color >> 16) & 255), Double((color >> 8) & 255), Double(color & 255)) / 255 }
    }
}
