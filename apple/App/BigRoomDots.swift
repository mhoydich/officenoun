import SwiftUI

/// A picture in whole squares. It's painted once and kept, so all a television has to do is hang it.
struct BigRoomDots {
    let wide: Int, tall: Int
    /// Nothing there is nothing. Anything else is a colour with all its bits.
    private var cells: [UInt32]

    init(_ wide: Int, _ tall: Int, _ color: UInt32? = nil) { (self.wide, self.tall, cells) = (wide, tall, Array(repeating: color.map(Self.solid) ?? 0, count: wide * tall)) }

    private static func solid(_ color: UInt32) -> UInt32 { color | 0xff00_0000 }

    subscript(x: Int, y: Int) -> UInt32? {
        get { x >= 0 && x < wide && y >= 0 && y < tall && cells[y * wide + x] != 0 ? cells[y * wide + x] & 0xff_ffff : nil }
        set { if x >= 0, x < wide, y >= 0, y < tall { cells[y * wide + x] = newValue.map(Self.solid) ?? 0 } }
    }

    mutating func fill(_ x: Int, _ y: Int, _ w: Int, _ h: Int, _ color: UInt32) {
        let left = max(0, x), right = min(wide, x + w)
        guard left < right else { return }
        for row in max(0, y)..<max(0, y, min(tall, y + h)) { for column in left..<right { cells[row * wide + column] = Self.solid(color) } }
    }

    /// A limb: round at both ends, and it can be thicker at one than the other. With both ends in one place it's a ball.
    mutating func limb(_ a: SIMD2<Double>, _ b: SIMD2<Double>, _ thick: Double, _ thin: Double, _ color: UInt32) {
        let reach = max(thick, thin) + 1, along = b - a, long = max(0.0001, (along * along).sum())
        let top = Int(min(a.y, b.y) - reach), foot = Int(max(a.y, b.y) + reach), left = Int(min(a.x, b.x) - reach), right = Int(max(a.x, b.x) + reach)
        for y in max(0, top)..<max(0, top, min(tall, foot + 1)) {
            for x in max(0, left)..<max(0, left, min(wide, right + 1)) {
                let here = SIMD2(Double(x) + 0.5, Double(y) + 0.5), t = min(1, max(0, ((here - a) * along).sum() / long))
                let off = here - (a + along * t), r = thick + (thin - thick) * t
                if (off * off).sum() < r * r { cells[y * wide + x] = Self.solid(color) }
            }
        }
    }

    /// A drawing, a letter to a square.
    mutating func lay(_ rows: [String], _ colors: [Character: UInt32], _ x: Int, _ y: Int) {
        for (row, line) in rows.enumerated() { for (column, letter) in line.enumerated() { if let color = colors[letter] { self[x + column, y + row] = color } } }
    }

    /// One of us, or the owl.
    mutating func lay(_ squares: Squares, _ x: Int, _ y: Int, _ paint: (Int, Int, UInt32) -> UInt32? = { _, _, color in color }) {
        for row in 0..<32 { for column in 0..<32 { if let color = squares[row, column].flatMap({ paint(row, column, $0) }) { self[x + column, y + row] = color } } }
    }

    /// Light along the top of whatever's been painted since.
    mutating func rim(_ color: UInt32, since before: BigRoomDots, above floor: Int) {
        let now = cells
        for y in 1..<min(tall, floor) {
            for x in 0..<wide where now[y * wide + x] != before.cells[y * wide + x] && now[(y - 1) * wide + x] == before.cells[(y - 1) * wide + x] { cells[y * wide + x] = Self.solid(color) }
        }
    }

    func changed(_ change: (UInt32) -> UInt32) -> BigRoomDots {
        var other = self
        for i in cells.indices where cells[i] != 0 { other.cells[i] = Self.solid(change(cells[i] & 0xff_ffff)) }
        return other
    }

    /// Made at the size it's going to hang, so many dots to a square, and then the edges are edges wherever it's seen.
    func image(_ square: Int = 1) -> CGImage? {
        let across = wide * square
        var dots = [UInt32](repeating: 0, count: across * tall * square)
        dots.withUnsafeMutableBufferPointer { page in
            for y in 0..<tall {
                let row = y * square * across
                for x in 0..<wide where cells[y * wide + x] != 0 { for i in 0..<square { page[row + x * square + i] = cells[y * wide + x] } }
                for i in 1..<max(1, square) { page.baseAddress!.advanced(by: row + i * across).update(from: page.baseAddress!.advanced(by: row), count: across) }
            }
        }
        let data = dots.withUnsafeBufferPointer { Data(buffer: $0) }
        return CGDataProvider(data: data as CFData).flatMap {
            CGImage(width: across, height: tall * square, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: across * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                    bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue), provider: $0, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
        }
    }
}

/// A picture made of squares, a unit to a dot unless it says so.
struct BigRoomHung: View, Equatable {
    let image: CGImage?
    var dot: CGFloat = 1

    nonisolated static func == (a: Self, b: Self) -> Bool { a.image === b.image && a.dot == b.dot }

    var body: some View {
        if let image {
            Image(decorative: image, scale: 1).resizable().interpolation(.none).contentTransition(.identity)
                .frame(width: CGFloat(image.width) * dot, height: CGFloat(image.height) * dot)
        }
    }
}
