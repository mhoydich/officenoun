// Draws the iPhone app's icon: the museum's owl under his picture lamp. In dark mode somebody has turned
// the lamp off, and all you can see is his glasses. The app opens the same way.
import CoreGraphics
import Foundation
import ImageIO
import simd
import UniformTypeIdentifiers

struct Owl {
    enum Light { case on, off, grey }
    private typealias Paint = SIMD3<Float>
    private static let side = 1024
    private let squares: [Paint?]

    /// His thirty-two squares by thirty-two, as they are in the app.
    init(_ file: URL) throws {
        guard let source = CGImageSourceCreateWithURL(file as CFURL, nil), let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { throw StationError.badCollection }
        var bytes = [UInt8](repeating: 0, count: 4096)
        bytes.withUnsafeMutableBytes { memory in
            let page = CGContext(data: memory.baseAddress, width: 32, height: 32, bitsPerComponent: 8, bytesPerRow: 128, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                                 bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
            page.interpolationQuality = .none
            page.draw(image, in: CGRect(x: 0, y: 0, width: 32, height: 32))
        }
        squares = stride(from: 0, to: 4096, by: 4).map { i in
            bytes[i + 3] < 128 ? nil : Self.linear(Paint(Float(bytes[i]), Float(bytes[i + 1]), Float(bytes[i + 2])) / 255)
        }
    }

    private static func linear(_ c: Paint) -> Paint { Paint(pow(c.x, 2.2), pow(c.y, 2.2), pow(c.z, 2.2)) }
    private static func paint(_ rgb: Int) -> Paint { linear(Paint(Float(rgb >> 16), Float((rgb >> 8) & 255), Float(rgb & 255)) / 255) }

    // Where he stands, in dots from the top left. His glasses are the middle of the picture.
    private static let square = 40, left = 512 - 15 * 40 - 4, top = 184
    // The lamp: a brass bar with a tube of light along the bottom.
    private static let bar = (half: Float(206), top: Float(104), bottom: Float(146)), tube = Float(162)

    private func cell(_ x: Int, _ y: Int) -> (row: Int, column: Int, color: Paint)? {
        let dx = x - Self.left, dy = y - Self.top
        guard dx >= 0, dy >= 0, dx < 32 * Self.square, dy < 32 * Self.square else { return nil }
        let row = dy / Self.square, column = dx / Self.square
        return squares[row * 32 + column].map { (row, column, $0) }
    }

    private static func isGlasses(_ row: Int, _ column: Int, _ color: Paint) -> Bool {
        (11...16).contains(row) && (7...22).contains(column) && [paint(0xd19a54), paint(0xffffff), paint(0x000000)].contains { simd_distance($0, color) < 0.004 }
    }

    /// How much light lands on the wall at a point.
    private static func fall(_ x: Float, _ y: Float) -> Float {
        let across = max(0, abs(x - 512) - bar.half * 0.5), down = y - tube
        guard down > 0 else { return exp(-pow(across / 120, 2)) * exp(down / 60) }
        let spread = 120 + down * 0.62
        return exp(-pow(across / spread, 2)) / (1 + pow(down / 430, 1.7))
    }

    func image(_ light: Light) -> CGImage? {
        let side = Self.side, on = light != .off
        let wall = Self.paint(0x1c2c61), warm = Self.paint(0xffd9a0), brass = Self.paint(0xd4b06e), bulb = Self.paint(0xfff0c8)
        var bytes = [UInt8](repeating: 255, count: side * side * 4)
        var seed: UInt64 = 1618
        for y in 0..<side {
            for x in 0..<side {
                let fx = Float(x) + 0.5, fy = Float(y) + 0.5, lit = Self.fall(fx, fy)
                var c = on ? wall * 0.30 + (wall * 3.4 + warm * 0.16) * lit : Self.paint(0x07070f) + Self.paint(0x15131f) * lit * 0.6

                // His shadow, soft, a little below him.
                if on {
                    var shade: Float = 0
                    for (sx, sy) in Self.around where cell(x + sx, y + sy - 26) != nil { shade += 1 }
                    c *= 1 - 0.5 * shade / Float(Self.around.count)
                }

                // The arm, the bar and the tube.
                let across = abs(fx - 512)
                if across < 9, fy < Self.bar.top { c = on ? brass * 0.42 : Self.paint(0x1c1812) }
                if across < Self.bar.half, fy >= Self.bar.top, fy < Self.bar.bottom {
                    let round = (fy - Self.bar.top) / (Self.bar.bottom - Self.bar.top), shine = 0.5 + 0.75 * exp(-pow((round - 0.3) / 0.2, 2))
                    c = on ? brass * shine : Self.paint(0x2a2418) * (0.6 + shine * 0.5)
                }
                if across < Self.bar.half - 16, fy >= Self.bar.bottom, fy < Self.tube { c = on ? bulb * 1.25 : Self.paint(0x17151b) }
                if on {
                    let past = max(0, across - Self.bar.half + 16), off = max(0, abs(fy - 154) - 8)
                    c += bulb * 0.55 * exp(-(past * past + off * off) / 900)
                }

                if let (row, column, color) = cell(x, y) {
                    let glasses = Self.isGlasses(row, column, color)
                    if on {
                        c = color * (1.06 - 0.022 * Float(max(0, row - 4))) * Paint(1.02, 1, 0.95)
                    } else if glasses {
                        c = simd_reduce_min(color) > 0.9 ? color : color * 0.34
                    } else {
                        c = color * 0.012 + Self.paint(0x0d0c16)
                    }
                } else if !on {
                    // What his glasses give off.
                    let near = min(hypot(fx - Self.eye(12.5), fy - Self.eyeLine), hypot(fx - Self.eye(19.5), fy - Self.eyeLine))
                    c += Self.paint(0x8f7bd0) * 0.05 * exp(-pow(near / 150, 2))
                }

                if light == .grey { c = Paint(repeating: simd_dot(c, Paint(0.24, 0.66, 0.10)) * 1.05) }
                // A grain too small to see, so the dark parts don't come out in stripes.
                seed = seed &* 6364136223846793005 &+ 1442695040888963407
                let grain = (Float(seed >> 40) / Float(1 << 24) - 0.5) / 255
                for k in 0..<3 { bytes[(y * side + x) * 4 + k] = UInt8(max(0, min(255, (pow(max(0, min(1, c[k])), 1 / 2.2) + grain) * 255 + 0.5))) }
            }
        }
        return CGDataProvider(data: Data(bytes) as CFData).flatMap {
            CGImage(width: side, height: side, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: side * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                    bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue), provider: $0, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
        }
    }

    private static func eye(_ column: Float) -> Float { Float(left) + (column + 0.5) * Float(square) }
    private static let eyeLine = Float(top) + 14 * Float(square)
    /// Points around one point, for a soft edge.
    private static let around: [(Int, Int)] = (0..<40).map { i in
        let far = 46 * (Double(i) / 40).squareRoot(), turn = Double(i) * 2.399963
        return (Int(far * cos(turn)), Int(far * sin(turn)))
    }

    func write(_ light: Light, to url: URL) throws {
        guard let image = image(light), let file = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else { throw StationError.badCollection }
        CGImageDestinationAddImage(file, image, nil)
        guard CGImageDestinationFinalize(file) else { throw StationError.badCollection }
    }
}
