import CoreGraphics
import Dispatch
import Foundation

/// A brass desk bell, worked out a dot at a time: which way the metal's facing, what's over there, and how much of it comes back.
/// It's the phone's bell, to the hair. There's only more room up here to see what's reflected in it.
/// Everything's painted once and kept, and after that the pictures are only moved about.
struct BigBellsBrass: @unchecked Sendable {
    /// Under its own lamp, and in the dark, when there's only the window to see it by.
    let lit: CGImage?, dark: CGImage?
    /// What it gets from a bell that's lit on its left, and on its right.
    let fromLeft: CGImage?, fromRight: CGImage?
    /// The light of a phone lying in front of it, and its own light when it's ringing. These are only shapes, so they can be any colour.
    let phone: CGImage?, ringing: CGImage?
    /// Itself, upside down, in the polish.
    let below: CGImage?

    /// How tall it is for its width, the same as on the phone.
    static let shape: CGFloat = 1 / 1.16

    init(wide: Int) {
        let kiln = Kiln(wide: wide)
        let made = Kiln.all(6) { i -> CGImage? in
            switch i {
            case 0: kiln.bell(1) { room, way, at in room.lamp(way) + room.window(way, 0.62) + room.around(way) + room.desk(way, at, lit: 1) }
            case 1: kiln.bell(0.03) { room, way, at in room.window(way, 0.2) + room.around(way) * 0.03 + room.desk(way, at, lit: 0.015) }
            case 2: kiln.light { room, way, _ in room.neighbour(way, side: -1) }
            case 3: kiln.light { room, way, _ in room.neighbour(way, side: 1) }
            case 4: kiln.light { room, way, at in room.pool(way, at) }
            default: kiln.inside()
            }
        }
        (lit, dark, fromLeft, fromRight, phone, ringing) = (made[0], made[1], made[2], made[3], made[4], made[5])
        below = lit.flatMap { kiln.mirror($0) }
    }

    /// Where everything is on it, as parts of its width and height. These are the phone's numbers.
    enum Dome {
        static let foot = 0.79, top = 0.235, half = 0.36, sag = 0.075

        static func path(_ w: CGFloat, _ h: CGFloat) -> CGPath {
            func at(_ x: Double, _ y: Double) -> CGPoint { CGPoint(x: w * x, y: h * (1 - y)) }
            let path = CGMutablePath()
            path.move(to: at(0.14, 0.79))
            path.addCurve(to: at(0.5, 0.235), control1: at(0.135, 0.42), control2: at(0.27, 0.235))
            path.addCurve(to: at(0.86, 0.79), control1: at(0.73, 0.235), control2: at(0.865, 0.42))
            path.addQuadCurve(to: at(0.14, 0.79), control: at(0.5, 0.94))
            return path
        }
    }

    typealias Light = SIMD3<Float>

    /// What there is round a bell, for it to reflect. The bell's one across, and it's looked at from a little above.
    struct Room {
        /// The brass lamp overhead: a long bright tube, a bit in front.
        func lamp(_ way: Light) -> Light {
            guard way.y > 0.05 else { return .zero }
            let across = abs(way.x / way.y), along = way.z / way.y - 0.42, near = along * along
            return Light(1, 0.84, 0.56) * (15 * edge(0.1, 0.045, abs(along)) * edge(1.5, 1.1, across) + 0.8 * exp(-near * 5 - across * across * 0.8))
        }

        /// A tall window over on the left, two panes by three, and what's outside it.
        func window(_ way: Light, _ much: Float) -> Light {
            guard way.z > 0 else { return .zero }
            let x = way.x / way.z + 1.18, y = way.y / way.z - 0.92
            guard abs(x) < 0.5, abs(y) < 0.95 else { return .zero }
            let frame = edge(0.40, 0.33, abs(x)) * edge(0.86, 0.78, abs(y))
            let bars = 1 - 0.8 * edge(0.045, 0.015, abs(x)) - 0.8 * edge(0.05, 0.02, abs(abs(y) - 0.27))
            return Light(0.6, 0.86, 1.5) * (2.6 * much * frame * max(0.1, bars))
        }

        /// Everything else, going round. There's a warm wall off to the left with a lamp of its own, a doorway on the right that's dark, and the painted wall behind.
        func around(_ way: Light) -> Light {
            let turn = atan2(way.x, way.z), up = max(0, way.y), level = (way.x * way.x + way.z * way.z).squareRoot()
            let warm = turn + 0.86, side: Float = 1.15 * exp(-warm * warm * 2.3) * edge(-0.02, 0.34, way.y, up: true) * level
            let front: Float = 0.16 * exp(-turn * turn * 0.7) * edge(0.0, 0.5, way.y, up: true)
            let behind = max(0, abs(turn) - 2.1), wall: Float = 0.13 * min(1, behind * behind * 1.4) * edge(-0.05, 0.16, way.y, up: true)
            let ceiling: Float = 0.03 + 0.5 * up * up * up
            return Light(1, 0.8, 0.52) * (side + front + ceiling) + Light(0.8, 0.86, 0.6) * wall
        }

        /// The desk it's standing on, as far as its front edge, and before that its own plate. After that there's nothing.
        func desk(_ way: Light, _ at: Light, lit: Float) -> Light {
            guard way.y < -0.01 else { return .zero }
            let far = at.y / -way.y, x = at.x + way.x * far, z = at.z + way.z * far, out = (x * x + z * z).squareRoot()
            if out < 0.41 { return Light(1, 0.66, 0.24) * (lit * (0.16 + 0.5 * edge(0.36, 0.42, out, up: true))) }
            let shade: Float = 0.2 + 0.8 * edge(0.41, 0.56, out, up: true), fall: Float = exp(-0.55 * x * x - 0.35 * z * z), line: Float = edge(0.03, 0.01, abs(z - 0.82)) * exp(-0.4 * x * x)
            let wood: Float = 0.72 * shade * fall * edge(0.86, 0.8, z) * (0.72 + 0.5 * exp(-(x + 0.5) * (x + 0.5)))
            return Light(1, 0.54, 0.24) * (lit * wood) + Light(1, 0.8, 0.5) * (lit * 1.2 * line)
        }

        /// The one next to it, when that's got the light.
        func neighbour(_ way: Light, side: Float) -> Light {
            let to = way.x * side, off = way.y - 0.12
            guard to > 0 else { return .zero }
            let round = atan2(way.z, to) + 0.1
            return Light(1, 1, 1) * (1.3 * exp(-off * off * 8 - round * round * 7))
        }

        /// What it'd be like if it weren't so shiny. It's only a little like that.
        func satin(_ facing: Light) -> Light {
            let lamp = max(0, (facing * Light(-0.42, 0.7, 0.58)).sum())
            return Light(0.95, 0.5, 0.11) * (0.3 * lamp * lamp + 0.012)
        }

        /// A phone, lying on the desk in front with its light on.
        func pool(_ way: Light, _ at: Light) -> Light {
            guard way.y < -0.01 else { return .zero }
            let far = at.y / -way.y, x = at.x + way.x * far, z = at.z + way.z * far - 0.62
            return Light(1, 1, 1) * (1.7 * exp(-x * x * 2.2 - z * z * 9))
        }

        /// One inside, nothing outside, and soft between the two.
        func edge(_ from: Float, _ to: Float, _ value: Float, up: Bool = false) -> Float {
            let part = min(1, max(0, (value - from) / (to - from)))
            return part * part * (3 - 2 * part)
        }
    }

    /// Where they're made.
    private struct Kiln {
        let wide: Int, tall: Int
        let room = Room()
        /// How wide the dome is, and how steeply it's coming in, at each height.
        private let turned: [(half: Float, slope: Float)]
        private static let high: Float = 0.4784, sine: Float = 0.18, cosine: Float = 0.9837, looking = Light(0, 0.18, 0.9837)

        init(wide: Int) {
            self.wide = wide
            tall = Int((Double(wide) / 1.16).rounded())
            // The side of the dome, read off its own curve.
            var side: [(Float, Float)] = []
            for i in 0...400 {
                let t = Float(i) / 400, s = 1 - t
                let x = s * s * s * 0.14 + 3 * s * s * t * 0.135 + 3 * s * t * t * 0.27 + t * t * t * 0.5
                let y = s * s * s * 0.79 + 3 * s * s * t * 0.42 + 3 * s * t * t * 0.235 + t * t * t * 0.235
                side.append(((0.79 - y) / 1.16, 0.5 - x))
            }
            var turned: [(Float, Float)] = [], from = 0
            for i in 0...256 {
                let up = Float(i) / 256 * Self.high
                while from + 2 < side.count, side[from + 1].0 < up { from += 1 }
                let a = side[from], b = side[from + 1], rise = max(1e-5, b.0 - a.0), part = min(1, max(0, (up - a.0) / rise))
                turned.append((max(0.001, a.1 + (b.1 - a.1) * part), max(-14, (b.1 - a.1) / rise)))
            }
            self.turned = turned.map { (half: $0.0, slope: $0.1) }
            box = Dome.path(CGFloat(wide), CGFloat(tall)).boundingBox.insetBy(dx: -2, dy: -2).integral.intersection(CGRect(x: 0, y: 0, width: wide, height: tall))
            dome = []
            dome = Self.dome(self, box)
        }

        private func round(_ up: Float) -> (half: Float, slope: Float) {
            let at = min(255.99, max(0, up / Self.high * 256)), i = Int(at), part = at - Float(i), a = turned[i], b = turned[i + 1]
            return (a.half + (b.half - a.half) * part, a.slope + (b.slope - a.slope) * part)
        }

        private enum Part { case dome, plate, rim, stalk }

        /// Which way it's facing at a dot, and where that is.
        private func faces(_ part: Part, _ x: Float, _ y: Float) -> (way: Light, at: Light) {
            switch part {
            case .dome:
                // The height that ends up on this row, once you allow for looking down on it.
                var up = y / Self.cosine, it = round(up)
                for _ in 0..<5 {
                    let front = max(0, it.half * it.half - x * x).squareRoot()
                    up = min(Self.high, max(0, (y + front * Self.sine) / Self.cosine))
                    it = round(up)
                }
                let sine = min(0.999, max(-0.999, x / it.half)), cosine = (1 - sine * sine).squareRoot()
                return (unit(Light(sine, -it.slope, cosine)), Light(x, up + 0.02, it.half * cosine))
            case .plate:
                let a: Float = 0.41, b: Float = 0.0647, px = x / a, pz = -y / b, out = min(1, (px * px + pz * pz).squareRoot()), over = max(0, (out - 0.86) / 0.14)
                return (unit(Light(px * over * 1.4, 1 - 0.6 * over, pz * over * 1.4)), Light(x, 0.02, pz * a))
            case .rim:
                let px = min(1, max(-1, x / 0.41))
                return (unit(Light(px, 0.05, (1 - px * px).squareRoot())), Light(x, 0.01, 0.41 * (1 - px * px).squareRoot()))
            case .stalk:
                let px = min(1, max(-1, x / 0.028))
                return (unit(Light(px, 0.02, (1 - px * px).squareRoot())), Light(x, 0.55, 0.03))
            }
        }

        private func unit(_ v: Light) -> Light { v / max(1e-6, (v * v).sum().squareRoot()) }

        /// Brass is yellow because of what it keeps. Edge on, it gives everything back.
        private static func brass(_ edge: Float) -> Light { Light(1.04, 0.62, 0.17) + Light(-0.04, 0.38, 0.83) * edge }

        private func back(_ way: Light) -> Light { way * (2 * (way * Self.looking).sum()) - Self.looking }

        /// Several at once, on a machine that can.
        static func all<One>(_ many: Int, _ make: @escaping @Sendable (Int) -> One) -> [One] {
            let slots = Slots<One>(many)
            DispatchQueue.concurrentPerform(iterations: many) { slots.put(make($0), $0) }
            return slots.taken
        }
        private final class Slots<One>: @unchecked Sendable {
            private var made: [One?]
            private let lock = NSLock()
            init(_ many: Int) { made = Array(repeating: nil, count: many) }
            func put(_ one: One, _ i: Int) { lock.withLock { made[i] = one } }
            var taken: [One] { made.compactMap { $0 } }
        }

        /// One dot of the dome: which way that bit's facing, what it can see from there, where it is, and how much it's in its own way.
        private struct Dot { let way: Light, to: Light, at: Light, edge: Float, shade: Float }
        /// It's the same dome whatever the light's doing, so that's only worked out once.
        private var dome: [Dot?]
        private let box: CGRect

        private static func dome(_ kiln: Kiln, _ box: CGRect) -> [Dot?] {
            let across = Int(box.width), down = Int(box.height), w = Float(kiln.wide), h = Float(kiln.tall)
            var dots = [Dot?](repeating: nil, count: across * down)
            for row in 0..<down {
                let y = ((Float(box.maxY) - Float(row) - 0.5) / h - 0.21) / 1.16
                guard y > -0.1 else { continue }
                for column in 0..<across {
                    let x = (Float(box.minX) + Float(column) + 0.5) / w - 0.5
                    guard abs(x) < 0.37 else { continue }
                    let (way, at) = kiln.faces(.dome, x, y), turned = 1 - max(0, (way * looking).sum()), square = turned * turned
                    // It's darker in the crook where it sits on its plate, and right under the button.
                    let crook: Float = min(1, at.y / 0.05), up = at.y - 0.52, far = (x * x + up * up).squareRoot(), under: Float = min(1, max(0, far - 0.045) / 0.09)
                    dots[row * across + column] = Dot(way: way, to: kiln.back(way), at: at, edge: square * square * turned, shade: (0.45 + 0.55 * crook) * (0.3 + 0.7 * under))
                }
            }
            return dots
        }

        /// Paints one part of it, a dot at a time, and then cuts it out with a clean edge.
        private func paint(_ page: CGContext, _ part: Part, _ cut: CGPath, _ satin: Float, _ under: (Room, Light, Light) -> Light) {
            let box = part == .dome ? box : cut.boundingBox.insetBy(dx: -2, dy: -2).integral.intersection(CGRect(x: 0, y: 0, width: wide, height: tall))
            guard box.width > 0, box.height > 0 else { return }
            let across = Int(box.width), down = Int(box.height), w = Float(wide), h = Float(tall)
            var bytes = [UInt8](repeating: 255, count: across * down * 4)
            var seed: UInt32 = 77
            // Where nought is for this part, from the foot of the picture.
            let zero: Float = part == .plate ? 1 - 0.835 : 1 - 0.79
            for row in 0..<down {
                let up = (Float(box.maxY) - Float(row) - 0.5) / h, y = (up - zero) / 1.16
                for column in 0..<across {
                    var got: Light
                    if part == .dome {
                        guard let dot = dome[row * across + column] else { continue }
                        got = (under(room, dot.to, dot.at) * Self.brass(dot.edge) + room.satin(dot.way) * satin) * dot.shade
                    } else {
                        let x = (Float(box.minX) + Float(column) + 0.5) / w - 0.5, (way, at) = faces(part, x, y), turned = 1 - max(0, (way * Self.looking).sum()), square = turned * turned
                        got = under(room, back(way), at) * Self.brass(square * square * turned) + room.satin(way) * satin
                        if part == .rim {
                            let turn = atan2(way.x, way.z) + 0.5
                            got *= 0.4 + 0.75 * exp(-turn * turn * 1.6)
                        } else if part == .plate, way.y > 0.95 {
                            // What you see in the flat of it is the foot of the dome, and next to that it's dark.
                            let gap = max(0, at.z - max(0, 0.1296 - x * x).squareRoot()), left = x + 0.17
                            got = Light(0.95, 0.52, 0.15) * (max(0.02, satin) * (0.1 + 0.42 * exp(-left * left * 11)) * (0.15 + 0.85 * min(1, gap / 0.05)))
                        }
                    }
                    // Polish isn't perfect. This is about a two hundredth part of it.
                    seed = seed &* 1_664_525 &+ 1_013_904_223
                    let grain = Float(seed >> 24) / 160, i = (row * across + column) * 4
                    for part in 0..<3 { bytes[i + part] = Self.seen(got[part], grain) }
                }
            }
            guard let image = Self.image(bytes, across, down) else { return }
            page.saveGState()
            page.addPath(cut)
            page.clip()
            page.draw(image, in: box)
            page.restoreGState()
        }

        /// How a screen shows that much light. It never quite gets to white.
        private static let shown: [Float] = (0...4096).map { i in
            let soft = 1 - exp(-1.35 * Float(i) / 1024)
            return (soft <= 0.0031 ? soft * 12.92 : 1.055 * pow(soft, 1 / 2.4) - 0.055) * 255
        }
        private static func seen(_ light: Float, _ grain: Float) -> UInt8 {
            let at = min(4095.9, max(0, light * 1024)), i = Int(at), a = shown[i]
            return UInt8(min(255, max(0, a + (shown[i + 1] - a) * (at - Float(i)) + grain)))
        }

        private static func image(_ bytes: [UInt8], _ wide: Int, _ tall: Int) -> CGImage? {
            CGDataProvider(data: Data(bytes) as CFData).flatMap {
                CGImage(width: wide, height: tall, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: wide * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                        bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue), provider: $0, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
            }
        }

        private var page: CGContext? {
            CGContext(data: nil, width: wide, height: tall, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
        }

        private var size: (w: CGFloat, h: CGFloat) { (CGFloat(wide), CGFloat(tall)) }
        private func oval(_ y: Double) -> CGPath { let (w, h) = size; return CGPath(ellipseIn: CGRect(x: w * 0.09, y: h * (1 - y) - h * 0.075, width: w * 0.82, height: h * 0.15), transform: nil) }

        /// All the metal of it. The button goes on afterwards, because that's a different colour every time and it goes down.
        func bell(_ satin: Float, _ under: (Room, Light, Light) -> Light) -> CGImage? {
            guard let page else { return nil }
            let (w, h) = size
            paint(page, .rim, oval(0.857), satin, under)
            paint(page, .plate, oval(0.835), satin, under)
            paint(page, .stalk, CGPath(rect: CGRect(x: w * 0.472, y: h * 0.74, width: w * 0.056, height: h * 0.13), transform: nil), satin, under)
            paint(page, .dome, Dome.path(w, h), satin, under)
            // Its edge is rolled over, so there's a line of light all the way round the foot of it.
            let lip = CGMutablePath()
            lip.move(to: CGPoint(x: w * 0.143, y: h * 0.206))
            lip.addQuadCurve(to: CGPoint(x: w * 0.857, y: h * 0.206), control: CGPoint(x: w * 0.5, y: h * 0.056))
            page.saveGState()
            page.addPath(lip.copy(strokingWithWidth: h * 0.012, lineCap: .round, lineJoin: .round, miterLimit: 1))
            page.clip()
            let much = CGFloat(min(1, 0.12 + satin)), shine: [CGFloat] = [0.35, 0.95, 0.7, 0.25, 0.5]
            if let shade = CGGradient(colorsSpace: nil, colors: shine.map { CGColor(srgbRed: 1, green: 0.88, blue: 0.62, alpha: $0 * much) } as CFArray, locations: [0, 0.3, 0.5, 0.82, 1]) {
                page.drawLinearGradient(shade, start: CGPoint(x: w * 0.14, y: 0), end: CGPoint(x: w * 0.86, y: 0), options: [])
            }
            page.restoreGState()
            return page.makeImage()
        }

        /// Only the light, with nothing where there isn't any, so it can go over the top of the others.
        func light(_ under: (Room, Light, Light) -> Light) -> CGImage? {
            guard let page else { return nil }
            let across = Int(box.width), down = Int(box.height), (w, h) = size
            var bytes = [UInt8](repeating: 0, count: across * down * 4)
            for (i, dot) in dome.enumerated() {
                guard let dot else { continue }
                let got = under(room, dot.to, dot.at).x * dot.shade
                guard got > 0.002 else { continue }
                let much = UInt8(min(255, (1 - exp(-1.2 * got)) * 255))
                for part in 0..<4 { bytes[i * 4 + part] = much }
            }
            guard let image = Self.image(bytes, across, down) else { return nil }
            page.addPath(Dome.path(w, h))
            page.clip()
            page.draw(image, in: box)
            return page.makeImage()
        }

        /// It's brightest low down, where the note comes out.
        func inside() -> CGImage? {
            guard let page else { return nil }
            let (w, h) = size, fall = (0...12).map { i in let d = Double(i) / 12; return i == 12 ? 0 : exp(-3.2 * d * d) }
            page.addPath(Dome.path(w, h))
            page.clip()
            let colors = fall.map { CGColor(srgbRed: 1, green: 1, blue: 1, alpha: $0) } as CFArray
            if let shade = CGGradient(colorsSpace: CGColorSpace(name: CGColorSpace.sRGB)!, colors: colors, locations: (0...12).map { CGFloat($0) / 12 }) {
                page.drawRadialGradient(shade, startCenter: CGPoint(x: w * 0.5, y: h * 0.2), startRadius: 0, endCenter: CGPoint(x: w * 0.5, y: h * 0.2), endRadius: w * 0.52, options: [])
            }
            return page.makeImage()
        }

        /// Every part of it is as far under the desk as it is over it, so the curve at the front goes the same way in both.
        func mirror(_ bell: CGImage) -> CGImage? {
            guard let page, let from = page.data?.assumingMemoryBound(to: UInt8.self) else { return nil }
            page.draw(bell, in: CGRect(x: 0, y: 0, width: wide, height: tall))
            let row = page.bytesPerRow, h = Float(tall), top = Float(Int(Double(tall) * 0.8))
            var bytes = [UInt8](repeating: 0, count: wide * tall * 4)
            for column in 0..<wide {
                let x = ((Float(column) + 0.5) / Float(wide) - 0.5) / 0.41
                guard abs(x) < 1 else { continue }
                // Where it touches.
                let foot = h * (0.857 + 0.075 * (1 - x * x).squareRoot())
                for out in max(0, Int(foot - top))..<min(tall, Int(foot - top + h * 0.62)) {
                    let down = max(0, top + Float(out) + 0.5 - foot), fade = 0.6 * exp(-down / h * 7) * min(1, down / 2)
                    guard fade > 0.004 else { continue }
                    for part in 0..<4 {
                        // The further down it is, the less sharp.
                        var sum: Float = 0
                        for tap in -2...2 {
                            let y = foot - down + Float(tap) * down / 14 - 0.5, i = min(tall - 2, max(0, Int(y))), much = min(1, max(0, y - Float(i)))
                            sum += Float(from[i * row + column * 4 + part]) * (1 - much) + Float(from[(i + 1) * row + column * 4 + part]) * much
                        }
                        bytes[(out * wide + column) * 4 + part] = UInt8(min(255, sum / 5 * fade))
                    }
                }
            }
            return Self.image(bytes, wide, tall)
        }
    }

    /// How far down the picture of it in the polish starts, as part of its height.
    static let starts: CGFloat = 0.8

    /// The bit you press. It's enamel, and it's the colour the television gives that bell. The picture's a quarter as wide as the bell, and a sixth as tall.
    static func button(_ tint: UInt32, lit: Bool, wide: Int) -> CGImage? {
        let w = CGFloat(wide), h = w / 1.16, across = w * 0.25, down = h / 6, middle = down / 2
        guard let page = CGContext(data: nil, width: Int(across.rounded(.up)), height: Int(down.rounded(.up)), bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        func mix(_ to: UInt32, _ much: Double, _ alpha: Double = 1) -> CGColor {
            func part(_ shift: UInt32) -> CGFloat {
                let own = Double((tint >> shift) & 255) / 255, dark = Double((UInt32(0x0c0a0c) >> shift) & 255) / 255, from = lit ? own : own + (dark - own) * 0.72
                return CGFloat(from + (Double((to >> shift) & 255) / 255 - from) * much)
            }
            return CGColor(srgbRed: part(16), green: part(8), blue: part(0), alpha: CGFloat(alpha))
        }
        func fall(_ colors: [CGColor], _ at: [CGFloat]) -> CGGradient? { CGGradient(colorsSpace: nil, colors: colors as CFArray, locations: at) }
        // From the foot of the picture: the side of it, and the top of it a bit further up.
        let wideness = w * 0.23, tallness = h * 0.105, side = CGRect(x: (across - wideness) / 2, y: middle - h * 0.009 - tallness / 2, width: wideness, height: tallness), top = side.offsetBy(dx: 0, dy: h * 0.018)
        page.saveGState()
        let all = CGMutablePath()
        all.addEllipse(in: side)
        all.addRect(CGRect(x: side.minX, y: side.midY, width: side.width, height: top.midY - side.midY))
        page.addPath(all)
        page.clip()
        if let shade = fall([mix(0, 0.66), mix(0, 0.28), mix(0, 0.5), mix(0, 0.72)], [0, 0.28, 0.6, 1]) { page.drawLinearGradient(shade, start: CGPoint(x: side.minX, y: 0), end: CGPoint(x: side.maxX, y: 0), options: []) }
        page.restoreGState()
        page.saveGState()
        page.addEllipse(in: top)
        page.clip()
        if let face = fall([mix(0, 0.1), mix(0xffffff, lit ? 0.06 : 0), mix(0xffffff, lit ? 0.4 : 0.08)], [0, 0.45, 1]) { page.drawLinearGradient(face, start: CGPoint(x: 0, y: top.minY), end: CGPoint(x: 0, y: top.maxY), options: []) }
        // The lamp's in that as well.
        page.translateBy(x: top.midX - wideness * 0.1, y: top.midY + tallness * 0.2)
        page.scaleBy(x: 1, y: 0.2)
        if let shine = fall([mix(0xffffff, 1, lit ? 0.9 : 0.14), mix(0xffffff, 1, lit ? 0.55 : 0.08), mix(0xffffff, 1, 0)], [0, 0.45, 1]) { page.drawRadialGradient(shine, startCenter: .zero, startRadius: 0, endCenter: .zero, endRadius: wideness * 0.27, options: []) }
        page.restoreGState()
        return page.makeImage()
    }
}
