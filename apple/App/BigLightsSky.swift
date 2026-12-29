import SwiftUI

extension BigLights {
    /// A warm night, with the airport somewhere behind the building. It's painted once, a quarter of the size, because there's nothing sharp in it.
    @MainActor enum Sky {
        static let size = CGSize(width: Big.size.width + Big.spill * 2, height: Plan.foot + Big.spill)
        static let image: CGImage? = {
            // From the top of the paint down to the pavement.
            let falls: [(Double, UInt32)] = [(-700, 0x04050b), (0, 0x060914), (170, 0x0a0e20), (290, 0x13142a), (400, 0x261a31), (520, 0x402533), (720, 0x643833), (936, 0x7f4d36)]
            func fall(_ y: Double) -> SIMD3<Double> {
                let i = max(1, falls.firstIndex { $0.0 >= y } ?? falls.count - 1), (a, b) = (falls[i - 1], falls[i]), much = min(1, max(0, (y - a.0) / (b.0 - a.0)))
                return BigSoft.parts(a.1) * (1 - much) + BigSoft.parts(b.1) * much
            }
            func hump(_ x: Double, _ middle: Double, _ width: Double) -> Double { exp(-(x - middle) * (x - middle) / (width * width)) }
            let wide = Int(size.width / 4), tall = Int(size.height / 4)
            // The runway lights, on the underside of the weather.
            let paint = (0..<tall).map { fall((Double($0) + 0.5) * 4 - Big.spill) }, glow = BigSoft.parts(0xff9d5c)
            let x = (0..<wide).map { hump((Double($0) + 0.5) * 4 - Big.spill, 1400, 720) }, y = (0..<tall).map { hump((Double($0) + 0.5) * 4 - Big.spill, 620, 270) }
            return BigSoft.paint(wide, tall) { u, v in
                let i = Int(u * Double(wide)), j = Int(v * Double(tall)), much = 0.32 * x[i] * y[j]
                return (paint[j] * (1 - much) + glow * much, 1)
            }
        }()

        /// What's next door, either side: palm trees, and somebody else's office. The trees lean in over the end of the roof.
        static let left = next(door: 41, roof: 74, from: 0, palms: [(188, 8), (150, 34), (96, 20), (40, 40)]), right = next(door: 23, roof: 58, from: 24, palms: [(36, 14), (82, 40), (144, 26), (200, 44)])
        static let width = (Big.size.width - Plan.size.width) / 2 + Big.spill + 24 * Plan.square, high = 160

        /// Whoever's telling the planes what to do. It's a mile off, so it's nearly the colour of the sky.
        static let tower = BigDots([
            "....r....",
            "....s....",
            "..sssss..",
            ".ggggggg.",
            ".ggggggg.",
            "..sssss..",
            ".sssssss.",
            "...sss..."
        ] + Array(repeating: "...sss...", count: 14), ["s": 0x17121f, "g": 0x55553f, "r": 0xb8442f]).image(4)

        private static func next(door seed: UInt64, roof: Int, from start: Int, palms: [(x: Int, top: Int)]) -> CGImage? {
            var page = BigDots(Int(width / Plan.square), high), dice = ArcadeRandom(seed: seed)
            for (x, top) in palms { palm(x, top, &page, &dice) }
            var x = start - Int(dice.next() % 20)
            while x < page.wide {
                let wide = 44 + Int(dice.next() % 40), top = roof + Int(dice.next() % 34)
                page.fill(x, top, wide, high - top, 0x0d0b14)
                page.fill(x - 1, top, wide + 2, 2, 0x16131f)
                // Somebody's working late there as well.
                for row in stride(from: top + 9, to: high - 10, by: 13) { for column in stride(from: x + 6, to: x + wide - 8, by: 11) { page.fill(column, row, 5, 6, dice.unit() < 0.05 ? 0x6b4a30 : 0x08080f) } }
                x += wide
            }
            return page.image(4)
        }

        private static func palm(_ x: Int, _ top: Int, _ page: inout BigDots, _ dice: inout ArcadeRandom) {
            for y in top..<high { page.fill(x + Int((2.4 * sin(Double(y - top) / 34)).rounded()), y, 2, 1, 0x0a0811) }
            for i in 0..<9 {
                let turn = Double(i) / 8 * .pi * 1.24 - 0.12 * .pi, long = 15 + dice.unit() * 5
                for step in 0..<Int(long * 1.3) {
                    let far = Double(step) / (long * 1.3), px = cos(turn) * far * long, py = -sin(turn) * far * long * 0.8 + 11 * far * far
                    page.fill(x + 1 + Int(px.rounded()), top + Int(py.rounded()), 1, 1 + Int((4 * sin(far * .pi * 0.92)).rounded()), 0x0a0811)
                }
            }
        }
    }

    /// Everything behind the building.
    struct Behind: View, Equatable {
        let still: Bool
        /// Nobody's got anything up there. Planes wait for that, or they'd look like somebody's.
        let quiet: Bool
        @State private var landing: CGFloat?
        nonisolated static func == (a: Behind, b: Behind) -> Bool { a.still == b.still && a.quiet == b.quiet }

        var body: some View {
            ZStack {
                if let sky = Sky.image { Image(decorative: sky, scale: 1).resizable().frame(width: Sky.size.width, height: Sky.size.height).position(x: Big.size.width / 2, y: Plan.foot - Sky.size.height / 2) }
                if let tower = Sky.tower { Image(decorative: tower, scale: 1).interpolation(.none).position(x: 1342, y: Plan.roof - 44) }
                if let landing { Plane().position(x: landing, y: 150 - landing * 0.06) }
                let y = Plan.foot - CGFloat(Sky.high) * Plan.square / 2, x = Sky.width / 2 - Big.spill
                if let left = Sky.left { Image(decorative: left, scale: 1).interpolation(.none).position(x: x, y: y) }
                if let right = Sky.right { Image(decorative: right, scale: 1).interpolation(.none).position(x: Big.size.width - x, y: y) }
            }
            .frame(width: Big.size.width, height: Big.size.height)
            .task(id: quiet && !still) {
                while quiet, !still, !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(.random(in: 9...16)))
                    guard !Task.isCancelled, landing == nil else { continue }
                    landing = Big.size.width + 300
                    try? await Task.sleep(for: .milliseconds(50))
                    withAnimation(.linear(duration: 34)) { landing = -300 }
                    // It comes down whatever anybody does.
                    Task { try? await Task.sleep(for: .seconds(35)); landing = nil }
                    try? await Task.sleep(for: .seconds(50))
                }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
    }

    /// Somebody coming home, a long way off.
    private struct Plane: View {
        @MainActor static let picture = BigDots([
            "...........tt",
            "..........ttt",
            ".bbbbbbbbbbbb",
            "bbbbbbbbbbbb.",
            ".....www.....",
            "......ww....."
        ], ["b": 0x1c1e33, "t": 0x24263f, "w": 0x12142a]).image(4)

        var body: some View {
            ZStack {
                if let lamp = Halo.glow(0xfff0cf) { Image(decorative: lamp, scale: 1).resizable().frame(width: 64, height: 64).offset(x: -26, y: 4) }
                if let plane = Self.picture { Image(decorative: plane, scale: 1).interpolation(.none) }
                Color(rgb: 0xffefc8).frame(width: 4, height: 4).offset(x: -24, y: 4)
                Color(rgb: 0xff5a3c).frame(width: 4, height: 4).offset(x: 24, y: -14)
            }
        }
    }
}
