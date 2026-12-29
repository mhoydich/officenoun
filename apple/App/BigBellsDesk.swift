import CoreGraphics
import Foundation

/// The reception desk, and the wall behind it, painted once. It's walnut, polished on top, with ribs down the front the way they did them in 1962.
struct BigBellsDesk: @unchecked Sendable {
    /// As wide as anybody's window, and in the light. In the dark there's hardly anything to see.
    let desk: CGImage?
    /// Its last row, for windows that go further down than a television does.
    let under: CGImage?
    /// Only the bit of it round one bell, so that can be lit by itself.
    let patch: CGImage?
    /// Light on the wall, from the lamp down, and light off a bell, which can be any colour.
    let wall: CGImage?, halo: CGImage?

    /// Where it starts and stops, down the sheet.
    static let back: CGFloat = 640, edge: CGFloat = 842, lip: CGFloat = 16, foot: CGFloat = 1080
    static let wide: CGFloat = 960

    init(scale: Int) {
        let shop = Shop(scale: scale)
        desk = shop.desk()
        under = desk.flatMap { $0.cropping(to: CGRect(x: 0, y: $0.height - 1, width: $0.width, height: 1)) }
        patch = shop.patch()
        wall = BigBellsSoft.lamp()
        halo = BigBellsSoft.halo()
    }

    private struct Shop {
        let scale: Int

        /// Grain that joins up with itself, so one piece can go end to end for as long as it likes.
        private static func grain(_ x: Double, _ y: Double, _ round: Int) -> Double {
            func dot(_ i: Int, _ j: Int) -> Double {
                var h = UInt64(bitPattern: Int64(((i % round) + round) % round &* 374_761_393 &+ j &* 668_265_263))
                h = (h ^ (h >> 13)) &* 1_274_126_177
                return Double((h ^ (h >> 16)) & 1023) / 1023
            }
            let i = Int(x.rounded(.down)), j = Int(y.rounded(.down)), u = x - Double(i), v = y - Double(j), a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
            let top = dot(i, j) + (dot(i + 1, j) - dot(i, j)) * a, foot = dot(i, j + 1) + (dot(i + 1, j + 1) - dot(i, j + 1)) * a
            return top + (foot - top) * b
        }

        /// How light the wood is here, from nought to one, going along.
        private static func wood(_ x: Double, _ y: Double) -> Double {
            let wave = grain(x * 6, y * 0.02, 6) * 30, fine = grain(x * 40, (y + wave) * 0.9, 40), broad = grain(x * 8, (y + wave) * 0.16, 8), line = pow(grain(x * 14, (y + wave) * 0.42, 14), 3)
            return 0.44 + 0.3 * broad + 0.2 * fine - 0.34 * line
        }

        private static func color(_ light: Double, _ tone: Double) -> (Double, Double, Double) {
            // Dark where the grain is, red in the middle, and gold where the light's on it.
            let r = 0.05 + 0.62 * tone, g = 0.02 + 0.32 * tone, b = 0.012 + 0.15 * tone
            return (r * light, g * light * (0.92 + 0.08 * light), b * light * (0.86 + 0.14 * light))
        }

        /// One piece of it, from its back edge down to the floor.
        func desk() -> CGImage? {
            let wide = Int(BigBellsDesk.wide) * scale, top = BigBellsDesk.back, tall = Int(BigBellsDesk.foot - top) * scale, edge = Double(BigBellsDesk.edge - top), lip = Double(BigBellsDesk.lip)
            // Ribs, a hand's width apart. The grain runs down them and hardly changes on the way, so it's only looked at in three places.
            let deep = Double(BigBellsDesk.foot - top) - edge - lip
            let ribs = (0..<wide).map { column -> (light: Double, tones: (Double, Double, Double)) in
                let x = Double(column) / Double(wide), rib = (x * 32).truncatingRemainder(dividingBy: 1) * 2 - 1, round = (1 - rib * rib).squareRoot(), side = 0.5 + 0.5 * (-0.45 * rib + 0.8 * round)
                func tone(_ down: Double) -> Double { 0.3 + 0.5 * Self.wood(down / 900, x * 460) }
                return (0.62 * side * side * (round < 0.25 ? 0.25 + 3 * round : 1), (tone(0), tone(deep / 2), tone(deep)))
            }
            return Self.image(wide, tall) { column, row in
                let x = Double(column) / Double(wide), y = Double(row) / Double(scale)
                if y < edge {
                    // The top. There's more of the lamp in it further back, because it's polished.
                    let far = y / edge, sheen = 0.5 * exp(-pow((far - 0.1) / 0.36, 2)), tone = Self.wood(x, y * 1.9)
                    let (r, g, b) = Self.color(0.62 + 0.42 * far, tone)
                    return (r + 0.2 * sheen, g + 0.17 * sheen, b + 0.1 * sheen, 1)
                }
                if y < edge + lip {
                    // Its front edge is rounded, and that's where it catches the light.
                    let turn = (y - edge) / lip, light = 1.5 * exp(-pow((turn - 0.22) / 0.26, 2)) + 0.4 * (1 - turn), (r, g, b) = Self.color(light, Self.wood(x, y * 0.6) + 0.12)
                    return (r, g, b, 1)
                }
                // In the shade of the top, and it gets darker towards the floor.
                let down = y - edge - lip, rib = ribs[column], part = down / deep * 2, tones = rib.tones, tone = part < 1 ? tones.0 + (tones.1 - tones.0) * part : tones.1 + (tones.2 - tones.1) * (part - 1)
                let (r, g, b) = Self.color(rib.light * min(1, 0.22 + down / 60) * exp(-down / 330), tone)
                return (r, g, b, 1)
            }
        }

        /// Lit from right over it. It falls off to nothing.
        func patch() -> CGImage? {
            let wide = 760 * scale / 2, tall = Int(BigBellsDesk.edge + BigBellsDesk.lip - BigBellsDesk.back) * scale / 2, edge = Double(BigBellsDesk.edge - BigBellsDesk.back)
            return Self.image(wide, tall) { column, row in
                let x = Double(column) / Double(wide), y = Double(row) / Double(scale) * 2, across = (x - 0.5) * 2, down = (y - 104) / 100
                let fall = exp(-3 * across * across - 1.1 * down * down) * (1 - pow(across, 8)), front = y > edge
                let turn = (y - edge) / Double(BigBellsDesk.lip), light = front ? 1.7 * exp(-pow((turn - 0.22) / 0.26, 2)) : 1.25, (r, g, b) = Self.color(light, Self.wood(x * 0.8, y * 1.9) + 0.08)
                return (r, g, b, fall * min(1, y / 26))
            }
        }

        /// Eight bits aren't enough for something this dark to be smooth, so it's shaken up a little.
        private static func image(_ wide: Int, _ tall: Int, _ paint: (Int, Int) -> (Double, Double, Double, Double)) -> CGImage? {
            var bytes = [UInt8](repeating: 0, count: wide * tall * 4), seed: UInt32 = 5
            for row in 0..<tall {
                for column in 0..<wide {
                    let (r, g, b, a) = paint(column, row), i = (row * wide + column) * 4
                    seed = seed &* 1_664_525 &+ 1_013_904_223
                    let shake = Double(seed >> 24) / 255 - 0.5, alpha = min(1, max(0, a))
                    bytes[i] = UInt8(min(255 * alpha, max(0, r * 255 * alpha + shake + 0.5)))
                    bytes[i + 1] = UInt8(min(255 * alpha, max(0, g * 255 * alpha + shake + 0.5)))
                    bytes[i + 2] = UInt8(min(255 * alpha, max(0, b * 255 * alpha + shake + 0.5)))
                    bytes[i + 3] = UInt8(alpha * 255)
                }
            }
            return CGDataProvider(data: Data(bytes) as CFData).flatMap {
                CGImage(width: wide, height: tall, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: wide * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                        bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue), provider: $0, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
            }
        }
    }
}

/// Light with no edge to it anywhere, and no colour of its own yet. The questions have it on their wall as well.
enum BigBellsSoft {
    /// Down off a long lamp. It spreads out as it goes, and it's all gone before the edge of the picture.
    static func lamp() -> CGImage? {
        paint(480, 300) { x, y in
            let across = (x - 0.5) * 2, spread = 0.4 + 0.42 * y, fall = exp(-pow(abs(across) / spread, 2.4) * 1.1) * (1 - pow(abs(across), 6)), top = min(1, y / 0.13), foot = 1 - y
            let down = exp(-pow(max(0, y - 0.13) / 0.6, 1.6)) * top * top * (3 - 2 * top) * min(1, foot * foot * 6)
            return fall * down
        }
    }

    /// Off something small, every way at once.
    static func halo() -> CGImage? {
        paint(256, 256) { x, y in
            let far = hypot(x - 0.5, y - 0.5) * 2
            return far >= 1 ? 0 : exp(-3.1 * far * far) * (1 - far * far)
        }
    }

    private static func paint(_ wide: Int, _ tall: Int, _ much: (Double, Double) -> Double) -> CGImage? {
        var bytes = [UInt8](repeating: 0, count: wide * tall * 4), seed: UInt32 = 11
        for row in 0..<tall {
            for column in 0..<wide {
                seed = seed &* 1_664_525 &+ 1_013_904_223
                let shake = Double(seed >> 24) / 255, value = UInt8(min(255, max(0, much((Double(column) + 0.5) / Double(wide), (Double(row) + 0.5) / Double(tall)) * 254 + shake)))
                for part in 0..<4 { bytes[(row * wide + column) * 4 + part] = value }
            }
        }
        return CGDataProvider(data: Data(bytes) as CFData).flatMap {
            CGImage(width: wide, height: tall, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: wide * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                    bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue), provider: $0, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
        }
    }
}
