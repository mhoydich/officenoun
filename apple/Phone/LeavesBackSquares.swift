import CoreGraphics
import SwiftUI

/// The paper edition's inks as numbers, for colouring in squares with. Stock has the same ones as colours.
enum Ink {
    static let navy: UInt32 = 0x13204d, night: UInt32 = 0x0b1330, gold: UInt32 = 0xffb81f, red: UInt32 = 0xc92c12, mint: UInt32 = 0x79d3bd, rose: UInt32 = 0xff9fb0
    static let cream: UInt32 = 0xffeecb, bright: UInt32 = 0xfbf8f0, sky: UInt32 = 0xc3ccef
    /// The brown of the desk, the edge of it that catches the light, and the side that doesn't.
    static let wood: UInt32 = 0xa3522f, edge: UInt32 = 0xb5663f, shade: UInt32 = 0x7e3e29
    static let steel: UInt32 = 0x8b90a0
}

/// Squared paper, as big as you like. You colour squares in, and it's blown up on the page with every one of them crisp.
/// Whatever moves in the back half is done on this, a whole square at a time, so a Noun and his chair can't help belonging to each other.
struct SquaredPaper {
    let wide: Int, high: Int
    /// A byte each of red, green, blue and how solid it is.
    private var squares: [UInt32]

    init(_ wide: Int, _ high: Int) {
        (self.wide, self.high) = (wide, high)
        squares = [UInt32](repeating: 0, count: wide * high)
    }

    /// Colours in a block of them. Whatever hangs off the edge of the paper is left off.
    mutating func fill(_ x: Int, _ y: Int, _ across: Int, _ down: Int, _ ink: UInt32) {
        let left = max(0, x), right = min(wide, x + across), top = max(0, y), bottom = min(high, y + down)
        guard left < right, top < bottom else { return }
        let ink = Self.solid(ink)
        for row in top..<bottom { for i in (row * wide + left)..<(row * wide + right) { squares[i] = ink } }
    }

    /// Goes over a block of them with something you can see through. `much` is out of 256.
    mutating func tint(_ x: Int, _ y: Int, _ across: Int, _ down: Int, _ ink: UInt32, _ much: UInt32) {
        let left = max(0, x), right = min(wide, x + across), top = max(0, y), bottom = min(high, y + down)
        guard left < right, top < bottom else { return }
        let ink = Self.solid(ink)
        for row in top..<bottom {
            for i in (row * wide + left)..<(row * wide + right) where squares[i] != 0 { squares[i] = Self.mixed(squares[i], ink, much) }
        }
    }

    /// Sticks somebody down with the top left of his box at a square, facing the way he was drawn or the other way.
    mutating func stick(_ who: [UInt32], _ x: Int, _ y: Int, back: Bool = false) {
        for row in max(0, -y)..<max(max(0, -y), min(32, high - y)) {
            for column in max(0, -x)..<max(max(0, -x), min(32, wide - x)) {
                let ink = who[row * 32 + (back ? 31 - column : column)]
                if ink != 0 { squares[(y + row) * wide + x + column] = ink }
            }
        }
    }

    /// The same, but squashed, or further off, or flat on his back with his feet towards the door, and only where he shows through a gap.
    /// If he's to keep his face, whatever has to give comes out of the rest of him.
    mutating func stick(_ who: [UInt32], middle: Int, foot: Int, wide across: Int, tall down: Int, back: Bool, lying: Bool = false, face: Bool = false, within gap: (left: Int, top: Int, right: Int, bottom: Int)? = nil) {
        let x = middle - across / 2, y = foot - down, gap = gap ?? (0, 0, wide, high), chin = face ? min(20, down - 1) : 0
        for row in 0..<down where y + row >= max(0, gap.top) && y + row < min(high, gap.bottom) {
            for column in 0..<across where x + column >= max(0, gap.left) && x + column < min(wide, gap.right) {
                let over = (back ? across - 1 - column : column) * 32 / across, along = row < chin ? row : chin + (row - chin) * (32 - chin) / (down - chin)
                let ink = lying ? who[over * 32 + 31 - along] : who[along * 32 + over]
                if ink != 0 { squares[(y + row) * wide + x + column] = ink }
            }
        }
    }

    /// Puts another sheet the same size over the top. You can see this one wherever that one's empty.
    mutating func lay(_ other: SquaredPaper) {
        guard other.squares.count == squares.count else { return }
        for i in squares.indices where other.squares[i] != 0 { squares[i] = other.squares[i] }
    }

    /// Something drawn in letters, one a square. A letter that isn't in the inks is a square left alone.
    mutating func letters(_ rows: [String], _ x: Int, _ y: Int, _ inks: [Character: UInt32], back: Bool = false) {
        for (row, line) in rows.enumerated() {
            for (column, letter) in (back ? String(line.reversed()) : line).enumerated() { if let ink = inks[letter] { fill(x + column, y + row, 1, 1, ink) } }
        }
    }

    var image: CGImage? {
        guard let provider = CGDataProvider(data: squares.withUnsafeBytes { Data($0) } as CFData) else { return nil }
        return CGImage(width: wide, height: high, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: wide * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                       bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue), provider: provider, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
    }

    /// From the way a colour's written to the way the phone keeps it.
    static func solid(_ ink: UInt32) -> UInt32 { 0xff00_0000 | (ink & 0xff) << 16 | (ink & 0xff00) | (ink >> 16) & 0xff }
    private static func mixed(_ a: UInt32, _ b: UInt32, _ much: UInt32) -> UInt32 {
        func part(_ shift: UInt32) -> UInt32 { ((((a >> shift) & 0xff) * (256 - much) + ((b >> shift) & 0xff) * much) >> 8) << shift }
        return 0xff00_0000 | part(16) | part(8) | part(0)
    }
}

/// Somebody cut out along his squares, ready to be stuck down.
struct Cutout {
    /// How he stands, one foot and then the other, with his eyes shut, and looking down and up.
    let standing: [UInt32], left: [UInt32], right: [UInt32], shut: [UInt32], down: [UInt32], up: [UInt32]

    init?(_ poses: Cast.Poses?) {
        guard let poses, let standing = Self.cut(poses.standing) else { return nil }
        self.standing = standing
        left = Self.cut(poses.left) ?? standing
        right = Self.cut(poses.right) ?? standing
        shut = Self.cut(poses.lids).map { lids in zip(standing, lids).map { $1 == 0 ? $0 : $1 } } ?? standing
        // Everybody's eyes are the same four by four squares, white on the left and black on the right.
        let white = SquaredPaper.solid(0xffffff), black = SquaredPaper.solid(0)
        func looking(_ dark: ClosedRange<Int>) -> [UInt32] {
            standing.enumerated().map { i, ink in
                let row = i / 32, column = i % 32, eye = (12...15).contains(row) && ((11...14).contains(column) || (18...21).contains(column))
                return eye && (ink == white || ink == black) ? (dark.contains(row) ? black : white) : ink
            }
        }
        down = looking(14...15)
        up = looking(12...13)
    }

    /// One foot, then the other, a fifth of a second each.
    func walking(_ time: Double) -> [UInt32] { Int(time * 5) % 2 == 0 ? left : right }

    private static func cut(_ image: CGImage?) -> [UInt32]? {
        guard let image, let squares = Squares(image) else { return nil }
        return (0..<1024).map { i in squares[i / 32, i % 32].map(SquaredPaper.solid) ?? 0 }
    }
}
