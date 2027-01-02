import CoreGraphics
import Foundation

/// Whatever's been drawn on the blank page: how much pencil there is on every dot of it.
/// It's kept in patches. A whole evening's drawing takes no more room than a full page, and only the patch under the finger ever has to be made again.
struct Sketch: Equatable, Sendable {
    /// How long the side of a patch is, in points.
    static let side = 64

    /// Which patch, counting across from the middle of the page and down from the top. So a page that's a bit wider has the same drawing in the middle of it.
    struct Spot: Hashable, Sendable, Comparable {
        let x: Int, y: Int
        static func < (a: Spot, b: Spot) -> Bool { (a.y, a.x) < (b.y, b.x) }
    }
    struct Patch: Sendable {
        /// Nought is paper, and it only goes up.
        fileprivate(set) var lead: [UInt8]
        /// A new number every time it changes.
        fileprivate(set) var version: Int
    }

    /// The phone's dots to a point. It's drawn as finely as the phone can show it.
    let fine: Int
    private(set) var patches: [Spot: Patch] = [:]
    /// How many times it's been changed, and how far the pencil's been altogether, in points.
    private(set) var version = 0
    private(set) var length = 0.0
    private var hand: Hand?

    /// Where the pencil landed, where it is, where it was before that, and how fast it's going.
    private struct Hand: Sendable {
        let down: CGPoint
        var at: CGPoint, before: CGPoint?
        var time: Double, speed = 0.0
        /// How far it's been, there and back, and the furthest it's got from where it landed.
        var been = 0.0, off = 0.0
    }

    init(fine: Int = 3) { self.fine = max(1, min(4, fine)) }

    static func == (a: Sketch, b: Sketch) -> Bool { a.version == b.version && a.fine == b.fine && a.patches.count == b.patches.count && a.rub == b.rub && a.peek == b.peek }

    var isBlank: Bool { patches.isEmpty }
    /// Where the pencil is, while it's on the paper.
    var finger: CGPoint? { hand?.at }
    /// It's down and it isn't going anywhere. Nobody's finger is ever quite still, so it can tremble, as long as it does it where it landed.
    /// Any more than that in one place is somebody colouring something in.
    var isHeld: Bool { hand.map { $0.off < 5 && $0.been < 30 } ?? false }
    /// Every dot of a patch is a whole number of these along.
    var dots: Int { Self.side * fine }

    // MARK: Changing your mind

    /// A finger held still in one place, and when it let go if it did.
    struct Rub: Equatable, Sendable {
        let at: CGPoint, since: Double
        var ended: Double?
        /// How long it takes to have the whole page clean, and how long the drawing takes to come back if you'd rather keep it.
        static let long = 2.6, back = 0.3

        /// How much of the way to clean it's got. It starts slowly.
        func clean(at now: Double) -> Double {
            let much = pow(max(0, min(1, ((ended ?? now) - since) / Self.long)), 1.7)
            return ended.map { much * max(0, 1 - (now - $0) / Self.back) } ?? much
        }
    }
    private(set) var rub: Rub?

    mutating func rub(_ point: CGPoint, at now: Double) { rub = Rub(at: point, since: now) }
    mutating func stopRubbing(at now: Double) { if rub?.ended == nil { rub?.ended = now } }
    /// It's all come back, so that never happened.
    mutating func forget() { rub = nil }
    /// The page has gone, whatever the finger was in the middle of. When it comes back nothing's half rubbed out, and nobody's looking over the edge.
    mutating func leave() { lift(); (rub, peek) = (nil, nil) }

    // MARK: Is that me?

    /// Somebody looking over the bottom of the page, from one moment to another.
    struct Peek: Equatable, Sendable {
        let since: Double
        fileprivate(set) var until: Double
        static let quick = 0.2
        /// How far up he is, from nought to one.
        func up(at now: Double) -> Double { max(0, min(1, (now - since) / Self.quick, (until - now) / Self.quick)) }
    }
    private(set) var peek: Peek?

    mutating func ask(at now: Double) { peek = Peek(since: now, until: now + 3.6) }
    /// You've started again, so he gets out of the way.
    mutating func duck(at now: Double) { if let peek { self.peek?.until = min(peek.until, max(now, peek.since) + Peek.quick * peek.up(at: now)) } }

    // MARK: The pencil

    /// It touches the paper. If that was a rubber a moment ago, it isn't now.
    mutating func press(_ point: CGPoint, at time: Double) {
        rub = nil
        hand = Hand(down: point, at: point, before: nil, time: time)
        draw([Dab(x: point.x, y: point.y, press: 0.5)], much: 0.8)
    }

    /// And goes somewhere, in a curve through everywhere it's been. It always gets all the way to where the finger is.
    mutating func move(_ point: CGPoint, at time: Double) {
        guard var hand else { return }
        let from = hand.at, far = hypot(point.x - from.x, point.y - from.y)
        guard far > 0.2 else { return }
        let speed = far / max(0.001, time - hand.time)
        if hand.before == nil { hand.speed = speed * 0.7 }
        let was = Self.press(at: hand.speed)
        // Fingers judder. It takes a few points of travel for the pencil to believe it's going faster.
        hand.speed += (speed - hand.speed) * min(1, far / 9 + 0.12)
        let now = Self.press(at: hand.speed)
        let into = hand.before.map { CGPoint(x: (point.x - $0.x) / 2, y: (point.y - $0.y) / 2) } ?? CGPoint(x: point.x - from.x, y: point.y - from.y)
        let out = CGPoint(x: point.x - from.x, y: point.y - from.y)
        // A curve that only just turns is all but a straight line, so this is near enough how long it is.
        let steps = max(1, Int((far * Double(fine) / 0.9).rounded(.up)))
        let dabs = (1...steps).map { step -> Dab in
            let t = Double(step) / Double(steps), s = 1 - t
            let a = s * s * (1 + 2 * t), b = t * s * s, c = t * t * (3 - 2 * t), d = -t * t * s
            return Dab(x: a * from.x + b * into.x + c * point.x + d * out.x, y: a * from.y + b * into.y + c * point.y + d * out.y, press: was + (now - was) * t)
        }
        draw(dabs, much: nil)
        (hand.before, hand.at, hand.time) = (from, point, time)
        (hand.been, hand.off) = (hand.been + far, max(hand.off, hypot(point.x - hand.down.x, point.y - hand.down.y)))
        self.hand = hand
        length += far
    }

    /// How it'll be in a moment if the finger carries on the way it's going. It's only to look at, so the line isn't behind the finger, and it's thrown away when the finger's really been there.
    func soon(_ places: [(at: CGPoint, time: Double)]) -> Sketch {
        var ahead = self
        ahead.version += 1 << 40
        for place in places { ahead.move(place.at, at: place.time) }
        return ahead
    }

    /// If it hasn't been anywhere, that was somebody making a dot, and a dot's worth pressing on.
    mutating func lift() {
        if let hand, hand.off < 3 {
            draw([(0, 0), (0.5, 0.2), (-0.3, 0.5), (-0.4, -0.4), (0.3, -0.5)].map { Dab(x: hand.at.x + $0.0, y: hand.at.y + $0.1, press: 1.25) }, much: 0.7)
        }
        hand = nil
    }

    /// All of it.
    mutating func rubOut() {
        (patches, hand, rub, length) = ([:], nil, nil, 0)
        version += 1
    }

    /// Slow is dark and fat, and fast is thin and faint.
    static func press(at speed: Double) -> Double { 0.24 + 0.76 / (1 + pow(max(0, speed) / 420, 1.25)) }
    /// Half as wide as the line, in points.
    static func half(_ press: Double) -> Double { 0.5 + 1.15 * press }

    // MARK: Lead on paper

    private struct Dab { let x: Double, y: Double, press: Double }

    /// The lead rides over the top of the paper, so what's proud of it is marked first, and you have to lean on it to get down between.
    private mutating func draw(_ dabs: [Dab], much: Double?) {
        let fine = Double(fine), dots = dots, reach = Self.half(1) + 1
        guard let first = dabs.first else { return }
        var (left, right, top, bottom) = (first.x, first.x, first.y, first.y)
        for dab in dabs { (left, right, top, bottom) = (min(left, dab.x), max(right, dab.x), min(top, dab.y), max(bottom, dab.y)) }
        func patch(_ place: Double) -> Int { Int((place / Double(Self.side)).rounded(.down)) }
        version += 1
        for y in patch(top - reach)...patch(bottom + reach) {
            for x in patch(left - reach)...patch(right + reach) {
                let spot = Spot(x: x, y: y), corner = (x: x * dots, y: y * dots)
                var patch = patches.removeValue(forKey: spot) ?? Patch(lead: [UInt8](repeating: 0, count: dots * dots), version: 0)
                var marked = patch.version > 0
                patch.lead.withUnsafeMutableBufferPointer { lead in
                    Self.tooth.withUnsafeBufferPointer { tooth in
                        for dab in dabs {
                            let half = Self.half(dab.press) * fine, x = dab.x * fine - Double(corner.x), y = dab.y * fine - Double(corner.y)
                            let from = (x: max(0, Int(x - half - 1)), y: max(0, Int(y - half - 1))), to = (x: min(dots - 1, Int(x + half + 1)), y: min(dots - 1, Int(y + half + 1)))
                            guard from.x <= to.x, from.y <= to.y else { continue }
                            // However close together the dabs are, one pass leaves the same.
                            let rate = much ?? 1 - pow(0.2, 0.45 / half)
                            for row in from.y...to.y {
                                for column in from.x...to.x {
                                    let far = hypot(Double(column) + 0.5 - x, Double(row) + 0.5 - y), edge = min(1, half + 0.5 - far)
                                    guard edge > 0 else { continue }
                                    let lean = dab.press * (1 - 0.4 * (far / half) * (far / half)), proud = Double(tooth[(((row + corner.y) & 255) << 8) | ((column + corner.x) & 255)]) / 255
                                    let mark = min(1, max(0, 1.5 * lean + 1.1 * proud - 0.55)) * (0.42 + 0.52 * lean) * edge * 255
                                    let i = row * dots + column, was = Double(lead[i]), want = min(236, mark + was * 0.4)
                                    if want > was { lead[i] = UInt8((was + (want - was) * rate).rounded()); marked = marked || lead[i] > 0 }
                                }
                            }
                        }
                    }
                }
                guard marked else { continue }
                patch.version = version
                patches[spot] = patch
            }
        }
    }

    // MARK: Tomorrow

    /// All of it, folded up as small as it'll go.
    var folded: Data? {
        var all = Data([Self.kind, UInt8(fine)])
        all.reserveCapacity(2 + patches.count * (dots * dots + 2) + 4)
        for (spot, patch) in patches.sorted(by: { $0.key < $1.key }) {
            all.append(contentsOf: [UInt8(bitPattern: Int8(clamping: spot.x)), UInt8(bitPattern: Int8(clamping: spot.y))])
            all.append(contentsOf: patch.lead)
        }
        withUnsafeBytes(of: Self.sum(all).littleEndian) { all.append(contentsOf: $0) }
        return try? (all as NSData).compressed(using: .lzfse) as Data
    }

    /// And opened out again. If anything's happened to it in the meantime it's nothing, and not half a drawing.
    init?(folded: Data) {
        guard let all = try? (folded as NSData).decompressed(using: .lzfse) as Data, all.count >= 6, all[all.startIndex] == Self.kind else { return nil }
        let body = [UInt8](all.dropLast(4)), fine = Int(body[1]), each = (Self.side * fine) * (Self.side * fine) + 2
        guard (1...4).contains(fine), (body.count - 2).isMultiple(of: each), all.suffix(4).reversed().reduce(UInt32(0), { $0 << 8 | UInt32($1) }) == Self.sum(Data(body)) else { return nil }
        self.init(fine: fine)
        for from in stride(from: 2, to: body.count, by: each) {
            let spot = Spot(x: Int(Int8(bitPattern: body[from])), y: Int(Int8(bitPattern: body[from + 1])))
            patches[spot] = Patch(lead: Array(body[(from + 2)..<(from + each)]), version: 1)
        }
        version = 1
    }

    private static let kind: UInt8 = 13
    private static func sum(_ all: Data) -> UInt32 { all.withUnsafeBytes { $0.reduce(2_166_136_261) { ($0 ^ UInt32($1)) &* 16_777_619 } } }

    /// The tooth of the paper, over and over, two hundred and fifty-six dots at a time. As much of it's high as low.
    static let tooth: [UInt8] = {
        let side = 256
        var dice = Dice(13)
        func grain() -> [Double] { (0..<side * side).map { _ in Double(dice.roll()) / Double(UInt32.max) } }
        // Smoothed over a few dots, and wrapped round at the edges so you can't see the join.
        func smooth(_ from: [Double], _ much: Int) -> [Double] {
            var now = from
            for _ in 0..<much {
                let was = now
                for y in 0..<side {
                    for x in 0..<side {
                        let beside = was[y * side + (x + 1) % side] + was[y * side + (x + side - 1) % side], above = was[(y + 1) % side * side + x] + was[(y + side - 1) % side * side + x]
                        now[y * side + x] = (was[y * side + x] * 2 + beside + above) / 6
                    }
                }
            }
            return now
        }
        func even(_ from: [Double]) -> [Double] {
            var ranked = [Double](repeating: 0, count: from.count)
            for (rank, i) in from.indices.sorted(by: { from[$0] < from[$1] }).enumerated() { ranked[i] = Double(rank) / Double(from.count - 1) }
            return ranked
        }
        let small = even(smooth(grain(), 1)), large = even(smooth(grain(), 5))
        return even(zip(small, large).map { $0 * 0.55 + $1 * 0.45 }).map { UInt8($0 * 255) }
    }()
}
