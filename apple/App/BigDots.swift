import SwiftUI

/// A picture in whole squares. It's painted once and kept, so all a television has to do is hang it.
struct BigDots {
    let wide: Int, tall: Int
    /// Nothing there is nothing. Anything else is a colour with all its bits.
    private var cells: [UInt32]

    init(_ wide: Int, _ tall: Int) { (self.wide, self.tall, cells) = (wide, tall, Array(repeating: 0, count: wide * tall)) }

    /// A drawing, a letter to a square.
    init(_ rows: [String], _ colors: [Character: UInt32]) {
        self.init(rows.map(\.count).max() ?? 0, rows.count)
        lay(rows, colors, 0, 0)
    }

    /// Somebody else's picture, read back as squares.
    init?(_ image: CGImage, _ wide: Int, _ tall: Int) {
        self.init(wide, tall)
        let read = cells.withUnsafeMutableBytes { bytes -> Bool in
            guard let page = CGContext(data: bytes.baseAddress, width: wide, height: tall, bitsPerComponent: 8, bytesPerRow: wide * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: Self.order.rawValue) else { return false }
            page.interpolationQuality = .none
            page.draw(image, in: CGRect(x: 0, y: 0, width: wide, height: tall))
            return true
        }
        guard read else { return nil }
    }

    private static func solid(_ color: UInt32) -> UInt32 { color | 0xff00_0000 }

    subscript(x: Int, y: Int) -> UInt32? {
        get { x >= 0 && x < wide && y >= 0 && y < tall && cells[y * wide + x] != 0 ? cells[y * wide + x] & 0xff_ffff : nil }
        set { if x >= 0, x < wide, y >= 0, y < tall { cells[y * wide + x] = newValue.map(Self.solid) ?? 0 } }
    }

    /// With nothing to fill it with, it's rubbed out.
    mutating func fill(_ x: Int, _ y: Int, _ w: Int, _ h: Int, _ color: UInt32?) {
        let left = max(0, x), right = min(wide, x + w), cell = color.map(Self.solid) ?? 0
        guard left < right else { return }
        for row in max(0, y)..<max(0, y, min(tall, y + h)) { for column in left..<right { cells[row * wide + column] = cell } }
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

    mutating func lay(_ rows: [String], _ colors: [Character: UInt32], _ x: Int, _ y: Int) {
        for (row, line) in rows.enumerated() { for (column, letter) in line.enumerated() { if let color = colors[letter] { self[x + column, y + row] = color } } }
    }

    /// One of us, or the owl.
    mutating func lay(_ squares: Squares, _ x: Int, _ y: Int, _ paint: (Int, Int, UInt32) -> UInt32? = { _, _, color in color }) {
        for row in 0..<32 { for column in 0..<32 { if let color = squares[row, column].flatMap({ paint(row, column, $0) }) { self[x + column, y + row] = color } } }
    }

    /// Another one the same size, on top.
    mutating func lay(_ other: BigDots) { for i in cells.indices where i < other.cells.count && other.cells[i] != 0 { cells[i] = other.cells[i] } }

    /// Takes everything that colour off this part of it, and gives it to you.
    mutating func lift(_ color: UInt32, columns: Range<Int>, rows: Range<Int>) -> BigDots {
        var off = BigDots(wide, tall)
        for y in rows { for x in columns where self[x, y] == color { off[x, y] = color; self[x, y] = nil } }
        return off
    }

    /// Light along the top of whatever's been painted since.
    mutating func rim(_ color: UInt32, since before: BigDots, above floor: Int) {
        let now = cells
        for y in 1..<min(tall, floor) {
            for x in 0..<wide where now[y * wide + x] != before.cells[y * wide + x] && now[(y - 1) * wide + x] == before.cells[(y - 1) * wide + x] { cells[y * wide + x] = Self.solid(color) }
        }
    }

    func changed(_ change: (UInt32) -> UInt32) -> BigDots {
        var other = self
        for i in cells.indices where cells[i] != 0 { other.cells[i] = Self.solid(change(cells[i] & 0xff_ffff)) }
        return other
    }

    /// So many dots to a square, and then the edges are edges wherever it's seen.
    func image(_ dots: Int) -> CGImage? {
        let across = wide * dots
        var page = [UInt32](repeating: 0, count: across * tall * dots)
        page.withUnsafeMutableBufferPointer { page in
            for y in 0..<tall {
                let row = y * dots * across
                for x in 0..<wide where cells[y * wide + x] != 0 { for i in 0..<dots { page[row + x * dots + i] = cells[y * wide + x] } }
                for i in 1..<max(1, dots) { page.baseAddress!.advanced(by: row + i * across).update(from: page.baseAddress!.advanced(by: row), count: across) }
            }
        }
        return Self.image(page, across, tall * dots)
    }

    private static let order = CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)

    /// How much there is, then red, green and blue, already multiplied. It's the way round a television wants them.
    static func image(_ page: [UInt32], _ wide: Int, _ tall: Int) -> CGImage? { image(page.withUnsafeBytes { Data($0) }, wide, tall, order) }
    /// The other way round, a byte each.
    static func image(_ page: [UInt8], _ wide: Int, _ tall: Int) -> CGImage? { image(Data(page), wide, tall, CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue)) }

    private static func image(_ page: Data, _ wide: Int, _ tall: Int, _ order: CGBitmapInfo) -> CGImage? {
        CGDataProvider(data: page as CFData).flatMap {
            CGImage(width: wide, height: tall, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: wide * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: order, provider: $0, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
        }
    }
}

/// A picture made of squares, and they're still squares whatever size it's hung at. If nobody says, it's a unit to a dot.
struct BigHung: View, Equatable {
    let image: CGImage?
    var size: CGSize?

    nonisolated static func == (a: Self, b: Self) -> Bool { a.image === b.image && a.size == b.size }

    var body: some View {
        if let image {
            let size = size ?? CGSize(width: image.width, height: image.height)
            Image(decorative: image, scale: 1).resizable().interpolation(.none).contentTransition(.identity).frame(width: size.width, height: size.height)
        }
    }
}

/// Something soft: a colour, and how much of it there is, all over.
/// It's roughened by less than anybody could see, or light falling off a dark wall shows up in rings on a good screen.
enum BigSoft {
    static func paint(_ wide: Int, _ tall: Int, _ light: (Double, Double) -> (color: SIMD3<Double>, much: Double)) -> CGImage? {
        var page = [UInt32](repeating: 0, count: wide * tall), dice = ArcadeRandom(seed: 9)
        for y in 0..<tall {
            for x in 0..<wide {
                let (color, much) = light((Double(x) + 0.5) / Double(wide), (Double(y) + 0.5) / Double(tall))
                if much > 0 { page[y * wide + x] = dot(color, much, dice.unit()) }
            }
        }
        return BigDots.image(page, wide, tall)
    }

    /// With no colour of its own yet.
    static func light(_ wide: Int, _ tall: Int, _ much: (Double, Double) -> Double) -> CGImage? { paint(wide, tall) { x, y in (.one, much(x, y)) } }

    static func dot(_ color: SIMD3<Double>, _ much: Double, _ rough: Double) -> UInt32 {
        let a = min(1, much) * 255, c = color * a + rough, alpha = UInt32(min(255, a + rough))
        func part(_ value: Double) -> UInt32 { min(alpha, UInt32(max(0, value))) }
        return alpha << 24 | part(c.x) << 16 | part(c.y) << 8 | part(c.z)
    }
    static func parts(_ color: UInt32) -> SIMD3<Double> { SIMD3(Double((color >> 16) & 255), Double((color >> 8) & 255), Double(color & 255)) / 255 }

    /// It falls away the way light does, so there's no edge to it anywhere.
    @MainActor static let fall = light(96, 96) { x, y in let d = hypot(x * 2 - 1, y * 2 - 1); return d >= 1 ? 0 : exp(-1.25 * pow(d * 2.1, 2)) - 0.004 }
}

/// What comes down off a long lamp, and what comes off something small. They take a moment, so they're painted off to one side, once.
struct BigLight: @unchecked Sendable {
    let lamp: CGImage?, halo: CGImage?
    @MainActor private static var kept: BigLight?

    @MainActor
    static func made() async -> BigLight {
        if let kept { return kept }
        let light = await Task.detached(priority: .userInitiated) { BigLight() }.value
        kept = light
        return light
    }

    private init() {
        // It spreads out as it goes, and it's all gone before the edge of the picture.
        lamp = BigSoft.light(480, 300) { x, y in
            let across = (x - 0.5) * 2, spread = 0.4 + 0.42 * y, fall = exp(-pow(abs(across) / spread, 2.4) * 1.1) * (1 - pow(abs(across), 6)), top = min(1, y / 0.13), foot = 1 - y
            let down = exp(-pow(max(0, y - 0.13) / 0.6, 1.6)) * top * top * (3 - 2 * top) * min(1, foot * foot * 6)
            return fall * down
        }
        halo = BigSoft.light(256, 256) { x, y in
            let far = hypot(x - 0.5, y - 0.5) * 2
            return far >= 1 ? 0 : exp(-3.1 * far * far) * (1 - far * far)
        }
    }
}
