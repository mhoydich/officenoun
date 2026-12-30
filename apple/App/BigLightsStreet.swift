import CoreText
import SwiftUI

extension BigLights {
    /// The words along the street. They're painted on it, so they're there when there's a light on them.
    enum Word: String, CaseIterable { case tune, slower, play, faster, out }

    /// Somewhere the torch can be.
    enum Place: Hashable {
        case window(Int, Int), word(Word)

        var name: String {
            switch self {
            case .window(let floor, let step): "lights.\(floor).\(step)"
            case .word(let word): "lights.\(word.rawValue)"
            }
        }
        var number: Int? { if case .window(let floor, let step) = self { floor * Plan.steps + step } else { nil } }
        var middle: CGPoint {
            switch self {
            case .window(let floor, let step): Plan.window(floor, step)
            case .word(let word): word.middle
            }
        }
        var pool: CGSize {
            switch self {
            case .window: CGSize(width: 312, height: 296)
            case .word: CGSize(width: 620, height: 236)
            }
        }
    }

    /// The pavement and the road, as far as you can see both ways.
    @MainActor enum Road {
        /// How many squares of it there are before the building starts.
        static let out = Int((Big.spill + (Big.size.width - Plan.size.width) / 2) / Plan.square), wide = Plan.wide + out * 2, tall = 36
        static let size = CGSize(width: CGFloat(wide) * Plan.square, height: CGFloat(tall) * Plan.square)
        static let middle = CGPoint(x: Big.size.width / 2, y: Plan.foot + size.height / 2)
        static let tar: UInt32 = 0x0c0b12
        /// The words with no light on them. Any quieter and whoever's got the remote can't read where it could go.
        static let paint: UInt32 = 0x837a6c
        static let night = paint(path: 0x1b1a25, join: 0x13121b, kerb: 0x2d2b3b, drop: 0x07070c, tar: tar, line: 0x1a1921, rough: 0.02).image(4)
        static let bright = paint(path: 0xa08a6e, join: 0x6d5b48, kerb: 0xf0dcb8, drop: 0x3a2f28, tar: 0x54483f, line: 0xd9c49a, rough: 0.07)
        static let lamplight = bright.image(4)

        private static func paint(path: UInt32, join: UInt32, kerb: UInt32, drop: UInt32, tar: UInt32, line: UInt32, rough: Double) -> BigDots {
            var page = BigDots(wide, tall), dice = ArcadeRandom(seed: 5)
            page.fill(0, 0, wide, 5, path)
            for slab in stride(from: 4, to: wide, by: 14) { page.fill(slab, 0, 1, 5, join) }
            page.fill(0, 5, wide, 1, kerb)
            page.fill(0, 6, wide, 1, drop)
            page.fill(0, 7, wide, tall - 7, tar)
            for dash in stride(from: 10, to: wide, by: 44) { page.fill(dash, 30, 24, 1, line) }
            return page.changed { Horse.mix($0, dice.unit() < 0.5 ? 0 : 0xffffff, dice.unit() * rough) }
        }
    }

    /// The words, painted once each, and there are only eleven of them. Working out letters takes longer than everything that moves out here put together.
    @MainActor enum Lettering {
        private static var painted: [String: CGImage] = [:]

        /// It's twice as fine as the sheet, for the better televisions.
        static func picture(_ words: String) -> CGImage? {
            if let known = painted[words] { return known }
            let ink = CGColor(srgbRed: 1, green: 0xf0 / 255, blue: 0xd6 / 255, alpha: 1), font = CTFontCreateWithName("Jost-Bold" as CFString, 88, nil)
            let line = CTLineCreateWithAttributedString(NSAttributedString(string: words, attributes: [kCTFontAttributeName as NSAttributedString.Key: font, kCTForegroundColorAttributeName as NSAttributedString.Key: ink]))
            let box = CTLineGetBoundsWithOptions(line, []), wide = Int(box.width / 2 + 3) * 2, tall = Int(box.height / 2 + 3) * 2
            guard let page = CGContext(data: nil, width: wide, height: tall, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
            page.textPosition = CGPoint(x: (CGFloat(wide) - box.width) / 2 - box.minX, y: (CGFloat(tall) - box.height) / 2 - box.minY)
            CTLineDraw(line, page)
            painted[words] = page.makeImage()
            return painted[words]
        }
        /// On whole dots, so a word's in the same place with a light on it as it is without.
        static func box(_ picture: CGImage, at middle: CGPoint) -> CGRect {
            let wide = CGFloat(picture.width) / 2, tall = CGFloat(picture.height) / 2
            return CGRect(x: (middle.x - wide / 2).rounded(), y: (middle.y - tall / 2).rounded(), width: wide, height: tall)
        }
    }

    /// The building and the street, the way they are with nobody shining anything at them.
    struct Outside: View, Equatable {
        let words: [Word: String]

        var body: some View {
            ZStack {
                Color(rgb: Road.tar).frame(width: Road.size.width, height: Big.spill + 8).position(x: Big.size.width / 2, y: Big.size.height + Big.spill / 2)
                if let road = Road.night { Image(decorative: road, scale: 1).interpolation(.none).position(Road.middle) }
                if let front = Front.night { Image(decorative: front, scale: 1).interpolation(.none).position(Plan.middle) }
                ForEach(Word.allCases, id: \.self) { word in
                    if let paint = Lettering.picture(words[word] ?? "") {
                        let box = Lettering.box(paint, at: word.middle)
                        Image(decorative: paint, scale: 2).renderingMode(.template).foregroundStyle(Color(rgb: Road.paint)).position(x: box.midX, y: box.midY)
                    }
                }
            }
            .frame(width: Big.size.width, height: Big.size.height)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
    }
}

extension BigLights.Word {
    /// Between them they reach from one end of the building to the other, so there's always one straight down from wherever you are.
    static let wide = Big.size.width - Big.side * 2, each = wide / CGFloat(allCases.count), tall: CGFloat = 80
    /// The windows it's underneath.
    var steps: ClosedRange<Int> {
        let left = CGFloat(Self.allCases.firstIndex(of: self) ?? 0) * Self.each / BigLights.Plan.across
        return Int(left)...min(BigLights.Plan.steps - 1, Int(left + Self.each / BigLights.Plan.across))
    }
    var middle: CGPoint { CGPoint(x: Big.side + (CGFloat(Self.allCases.firstIndex(of: self) ?? 0) + 0.5) * Self.each, y: BigLights.Plan.foot + 52) }
}
