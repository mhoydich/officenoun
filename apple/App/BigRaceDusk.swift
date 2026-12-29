import SwiftUI

/// The light, from gold to rose to blue. It's how far they've got that brings the evening on, so it's always the same time when they come home.
/// Nothing's ever laid over the picture to darken it. Everything in it is painted again in the colours it would be by then.
struct RaceDusk {
    enum Paint: Int, CaseIterable {
        case top, high, middle, low, glow, horizon
        case sun, seaFar, seaNear, glitter
        case hills, works, palms, hedge
        case roof, stand, seats
        case rail, railShade, turf, mown, tuft, nearRail
        /// What the light does to a horse, and to the crowd.
        case air
    }
    private let colors: [SIMD3<Double>]
    /// How much of that light's on them. By night there's a lot of it.
    let much: Double, crowd: Double
    /// How far the lamps have come up, and the stars.
    let lamps: Double, stars: Double
    /// How far the middle of the sun is over the sea, in squares.
    let sun: Double
    let sky: CGImage?, sea: CGImage?

    func value(_ paint: Paint) -> SIMD3<Double> { colors[paint.rawValue] }
    subscript(_ paint: Paint) -> Color { Self.color(colors[paint.rawValue]) }
    static func color(_ value: SIMD3<Double>) -> Color { Color(.sRGB, red: value.x, green: value.y, blue: value.z) }
    static func parts(_ rgb: UInt32) -> SIMD3<Double> { SIMD3(Double((rgb >> 16) & 255), Double((rgb >> 8) & 255), Double(rgb & 255)) / 255 }

    /// Gold, copper, rose, violet, blue. In the order they're listed up there.
    private static let hours: [(at: Double, much: Double, crowd: Double, paints: [UInt32])] = [
        (0, 0.10, 0.34, [0x5e3a58, 0x98525c, 0xda844e, 0xf4b154, 0xfccb6a, 0xffe7a0, 0xfffbe0, 0xe9b066, 0x9c7a62, 0xfff3c0, 0xcf8d5c, 0x8c5a4a, 0x57362f, 0x4a3a28,
                          0xf6dcae, 0x6e4636, 0x8a5a40, 0xfff0cc, 0xc99f74, 0x6d7430, 0x7f8638, 0xc4b458, 0xffe9bd, 0xffb657]),
        (0.32, 0.17, 0.42, [0x452c58, 0x7c3c60, 0xc65c58, 0xec874e, 0xf9ab58, 0xffd487, 0xffd98a, 0xd08058, 0x744c5c, 0xffc46c, 0xa8604f, 0x5f3644, 0x3a2230, 0x33272a,
                            0xe5b193, 0x4c2c36, 0x6b3f41, 0xfbd3ac, 0xa8706a, 0x545c30, 0x636a38, 0xa88c4c, 0xf2c49c, 0xe8744e]),
        (0.6, 0.30, 0.52, [0x2d2456, 0x5a346c, 0x974270, 0xcf5868, 0xea7a66, 0xffa877, 0xff8a58, 0xa04e64, 0x4b3258, 0xff9068, 0x713f58, 0x3a2342, 0x23172e, 0x211c2a,
                           0xb07a8a, 0x2f1d36, 0x482b43, 0xe0a0a0, 0x7c4c6a, 0x32453c, 0x3d5245, 0x7c7060, 0xc48c94, 0x7c3a5c]),
        (0.82, 0.46, 0.60, [0x131842, 0x272860, 0x4b3676, 0x7e4680, 0xb35c7e, 0xe08878, 0xd8605c, 0x5c3a68, 0x282450, 0xc86a78, 0x372a54, 0x1c1734, 0x120f24, 0x131428,
                            0x5e5684, 0x1a1630, 0x2b2342, 0x9287b4, 0x483e70, 0x17303a, 0x1d3a43, 0x3f5868, 0x7a76a6, 0x262452]),
        (1, 0.56, 0.62, [0x080c24, 0x0f173e, 0x1b2456, 0x2f306a, 0x4b3f7c, 0x6f4e84, 0x6f4e84, 0x26285a, 0x121940, 0x5a508c, 0x181b42, 0x0d1026, 0x080a1a, 0x0a0e20,
                         0x373e70, 0x0e1026, 0x1a1c38, 0x5f6ba6, 0x2a3266, 0x0b1e2e, 0x0f2637, 0x25425a, 0x4a5490, 0x0e1540])
    ]

    /// Two hundred and forty of them, about one for every fifteenth of a second, so nobody ever sees it change.
    private static let all: [RaceDusk] = (0...240).map { RaceDusk(Double($0) / 240) }
    static func at(_ time: Double) -> RaceDusk { all[Int((min(1, max(0, time)) * 240).rounded())] }

    static let skyRows = 51, seaRows = 12

    private init(_ time: Double) {
        let next = max(1, Self.hours.firstIndex { $0.at >= time } ?? Self.hours.count - 1), a = Self.hours[next - 1], b = Self.hours[next]
        let far = (time - a.at) / (b.at - a.at)
        func between(_ a: Double, _ b: Double) -> Double { a + (b - a) * far }
        colors = zip(a.paints, b.paints).map { Self.parts($0) + (Self.parts($1) - Self.parts($0)) * far }
        (much, crowd) = (between(a.much, b.much), between(a.crowd, b.crowd))
        lamps = min(1, max(0, (time - 0.5) / 0.4))
        stars = min(1, max(0, (time - 0.74) / 0.26))
        sun = 13 - 30 * time
        let colors = colors
        func paint(_ paint: Paint) -> SIMD3<Double> { colors[paint.rawValue] }
        let stops: [(Double, Paint)] = [(0, .top), (0.26, .high), (0.5, .middle), (0.72, .low), (0.88, .glow), (1, .horizon)]
        sky = Self.rows(Self.skyRows) { row in
            let next = stops.firstIndex { $0.0 >= row && $0.0 > 0 } ?? stops.count - 1, a = stops[next - 1], b = stops[next]
            return paint(a.1) + (paint(b.1) - paint(a.1)) * min(1, max(0, (row - a.0) / (b.0 - a.0)))
        }
        sea = Self.rows(Self.seaRows) { row in paint(.seaFar) + (paint(.seaNear) - paint(.seaFar)) * row }
    }

    /// One square wide, and as many rows as that. It's stretched the whole way across.
    private static func rows(_ count: Int, _ color: (Double) -> SIMD3<Double>) -> CGImage? {
        var grid = RaceGrid(1, count)
        for row in 0..<count {
            let value = color(Double(row) / Double(count - 1)) * 255
            grid.put(UInt32(value.x.rounded()) << 16 | UInt32(value.y.rounded()) << 8 | UInt32(value.z.rounded()), 0, row)
        }
        return grid.image(1)
    }
}
