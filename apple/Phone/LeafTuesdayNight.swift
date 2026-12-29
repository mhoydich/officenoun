import SwiftUI

/// The night shift. Two robots are checking the money in the dark, and all there is to see of them is their glasses. Then he comes by with his lamp.
struct NightShift: View {
    let issue: Issue
    let day: Tuesday
    let calm: Bool
    let plan: Pane
    /// Which of them has got his eyes shut.
    @State private var blinks: Int?
    @State private var stepped = Date.distantPast
    @Environment(\.onTop) private var onTop
    @Environment(\.displayScale) private var dots

    var body: some View {
        let square = max(1, (plan.size.height * 0.35 / 33 * dots).rounded(.down)) / dots
        let spots = Spots(owl: owl, minutes: day.minutes, across: Int((plan.size.width / square).rounded(.up)))
        Drawn(issue: issue, spots: spots, blinks: blinks)
            .equatable()
            .frame(width: CGFloat(spots.across) * square, height: CGFloat(Spots.high) * square)
            .frame(width: plan.size.width, height: plan.size.height, alignment: .bottomLeading)
            .clipped()
            .allowsHitTesting(false)
            .accessibilityHidden(true)
            .task(id: onTop) { if onTop { await Figure.blink { blinks = $0 ? .random(in: 0...1) : nil } } }
            .onChange(of: spots.foot) { step() }
    }

    /// For anybody who'd rather things kept still, he's there or he isn't.
    private var owl: Tuesday.Guard? {
        guard calm else { return day.owl }
        guard var owl = day.owl, owl.way == 0.5 else { return nil }
        owl.lamp = owl.lamp < 0 ? -1 : 1
        owl.up = owl.up.rounded()
        return owl
    }

    /// Soft shoes. Pushed along by the clock he'd be running, so there's a limit.
    private func step() {
        guard onTop, !calm, day.owl != nil, Date.now.timeIntervalSince(stepped) > 0.14 else { return }
        stepped = .now
        issue.band.play("step-\(Int.random(in: 0...3))", 0.16)
    }

    /// The whole of it's one drawing, so where the light stops, it stops for everybody.
    private struct Drawn: View, Equatable {
        let issue: Issue
        let spots: Spots
        let blinks: Int?
        nonisolated static func == (a: Drawn, b: Drawn) -> Bool { a.spots == b.spots && a.blinks == b.blinks }
        var body: some View {
            if let image = spots.drawn(issue.who("robot")?.poses, blinks)?.image { Printing(image: image) }
        }
    }
}

/// Who's where, to the nearest square.
private struct Spots: Equatable {
    /// There's a square more than he needs, for the light to go into.
    static let high = 46
    let across: Int
    /// Where he's standing, and which foot he's on.
    var him: Int?, foot = 0
    /// The lamp, from where he's standing, and how far up it is.
    var lamp = 23, up = 0
    var eyes = 1, shut = false
    /// And where the two of them are looking.
    var others = [1, -1]

    init(owl: Tuesday.Guard?, minutes: Double, across: Int) {
        self.across = across
        // They can hear him coming. When he's gone, they look at each other.
        if minutes < 600 { others = minutes < 557 ? [0, 0] : [-1, -1] }
        guard let owl else { return }
        let from = -50, to = across - 4
        let x = owl.way < 0.5 ? Double(from) + Double(middle - from) * owl.way * 2 : Double(middle) + Double(to - middle) * (owl.way - 0.5) * 2
        him = Int(x.rounded())
        foot = owl.way == 0.5 ? 0 : 1 + Int((x + 60) / 2.5) % 4
        lamp = Int((owl.lamp * 11.5 + 11.5).rounded())
        up = Int((owl.up * 8).rounded())
        (eyes, shut) = (owl.eyes, owl.shut)
        let flame = Int(x.rounded()) + lamp + 4
        // In the dark they watch the lamp. With it in their face they're looking at something else.
        others = robots.map { robot in
            let off = flame - (robot + 16), lit = abs(off) < 22
            return (off < 0) == lit ? 1 : -1
        }
    }

    /// Where he stops, and one of them on either side of him.
    private var middle: Int { (across - 36) / 2 }
    private var robots: [Int] { [middle - 23, middle + 27] }

    @MainActor func drawn(_ robot: Cast.Poses?, _ blinks: Int?) -> Lino? {
        guard let whole = Lino(robot?.standing), let glasses = Lino(robot?.glasses) else { return nil }
        var dark = Lino(across, Self.high), light = dark
        for (i, x) in robots.enumerated() {
            let way = blinks == i ? nil : others[i]
            dark.lay(Self.looking(glasses, way), x, Self.high - 32)
            light.lay(Self.looking(whole, way), x, Self.high - 32)
            light.lay(i == 0 ? Self.hat : Self.hat.mirrored.inked(Ink.rose, Ink.mint).inked(Ink.bright, Ink.navy).inked(Ink.red, Ink.bright), x + (i == 0 ? 13 : 11), Self.high - 40)
        }
        guard let him else { return dark }
        // The light's round, near enough, and nothing past the edge of it gets any.
        let flame = (x: him + lamp + 4, y: Self.high - 14 - up)
        for y in 0..<Self.high {
            for x in 0..<across where hypot(Double(x - flame.x), Double(y - flame.y)) < 22.4 { dark[x, y] = light[x, y] ?? Ink.gold }
        }
        if let owl = Self.owl(foot) {
            let bob = foot % 2
            dark.lay(Self.looking(owl, shut ? nil : eyes), him, Self.high - 32 - bob)
            dark.lay(arm, him, Self.high - 32 - bob)
        }
        return dark
    }

    /// His sleeve, his hand and the lamp, wherever he's holding it.
    private var arm: Lino {
        var it = Lino(40, 32)
        let hand = lamp + (lamp > 11 ? 4 : 3), high = 21 - up
        for x in min(hand, 15)...max(hand + 1, 16) { for y in 22...23 { it[x, y] = 0x5648ed } }
        if high < 22 { for y in high..<22 { for x in hand...hand + 1 { it[x, y] = 0x5648ed } } }
        it.lay(Self.lantern, lamp, high - 1)
        it.lay(["ii", "ii"], hand, high)
        return it
    }

    private static func looking(_ him: Lino, _ way: Int?) -> Lino {
        guard let way else { return him.shut() }
        var again = him
        again.look(way < 0 ? Lino.left : way > 0 ? Lino.right : Lino.ahead)
        return again
    }

    @MainActor private static func owl(_ foot: Int) -> Lino? { Lino(foot == 0 ? Cast.owl?.standing : foot < 3 ? Cast.owl?.left : Cast.owl?.right) }

    private static let lantern = Lino(["..kkkkk..", ".k.....k.", ".k.....k.", ".kkkkkkk.", "..kyyyk..", "..kyWyk..", "..kyWyk..", "..kWWWk..", "..kyWyk..", ".kkkkkkk."])
    /// Happy hour went on a bit.
    private static let hat = Lino(["....r...", "...rrr..", "....r...", "....pp..", "...ppp..", "...WWpp.", "..ppWWp.", "..ppppW.", ".WWpppp.", ".ppWWppp", ".ppppWWp"])
}
