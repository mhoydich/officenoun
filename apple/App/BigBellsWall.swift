import SwiftUI

/// Everything that only has to be painted once. It's done off to one side while the lights come up.
struct BigBellsThings: Sendable {
    let brass: BigBellsBrass, desk: BigBellsDesk
    let buttons: [Button]
    struct Button: @unchecked Sendable { let lit: CGImage?, dark: CGImage? }

    @MainActor private static var kept: (scale: Int, things: BigBellsThings)?

    /// Two dots to a unit, on a television that's got them.
    @MainActor
    static func made(_ scale: Int) async -> BigBellsThings {
        if let kept, kept.scale == scale { return kept.things }
        let things = await Task.detached(priority: .userInitiated) {
            let wide = 320 * scale
            async let desk = BigBellsDesk(scale: scale)
            return BigBellsThings(brass: BigBellsBrass(wide: wide), desk: await desk, buttons: Big.tints.map { Button(lit: BigBellsBrass.button($0, lit: true, wide: wide), dark: BigBellsBrass.button($0, lit: false, wide: wide)) })
        }.value
        kept = (scale, things)
        return things
    }
}

/// The wall behind the desk, with a long lamp over it and a row of hooks.
struct BigBellsWall: View, Equatable {
    let light: CGImage?
    /// How much of the lamp there is, and whether it's only just been put on.
    let lit: Double
    var body: some View {
        ZStack {
            Color(rgb: 0x050b09).padding(-Big.spill)
            // The paint, as far as the light gets.
            if let light {
                Image(decorative: light, scale: 1).resizable().renderingMode(.template).foregroundStyle(Color(rgb: 0x3d6a51)).frame(width: 2900, height: 1000).offset(y: 430 - 540)
                    .opacity(lit)
                Image(decorative: light, scale: 1).resizable().renderingMode(.template).foregroundStyle(Color(rgb: 0xe9c98c)).frame(width: 1500, height: 620).offset(y: 300 - 540)
                    .opacity(0.3 * lit)
            }
            BigLamp(width: 760, lit: lit > 0.5).offset(y: 70 - 540).opacity(0.14 + 0.86 * lit)
            Look.brass.opacity(0.08 + 0.62 * lit).background(Color(rgb: 0x070908)).frame(width: 6, height: Big.spill + 73).offset(y: (73 - Big.spill) / 2 - 540)
        }
        .animation(.lamp(lit > 0.5), value: lit)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// Somewhere to put the keys. There's one for every tune you've done since you last got one wrong, and the hook the best of them got to is brass.
struct BigBellsKeys: View, Equatable {
    let keys: Int, best: Int
    let lit: Double
    /// When the last one was hung up, and where whoever hung it was standing.
    var hung: Date?
    var from: CGFloat = 0
    var still = false

    static let hooks = 12, apart: CGFloat = 90, high: CGFloat = 176, square: CGFloat = 5
    static func place(_ i: Int) -> CGFloat { (CGFloat(i % hooks) - CGFloat(hooks - 1) / 2) * apart }

    var body: some View {
        ZStack {
            ZStack {
                RoundedRectangle(cornerRadius: 6).fill(LinearGradient(colors: [Color(rgb: 0x6b4429), Color(rgb: 0x3a2215)], startPoint: .top, endPoint: .bottom)).frame(width: Self.apart * CGFloat(Self.hooks) + 20, height: 34)
                ForEach(0..<Self.hooks, id: \.self) { i in
                    Hook(brass: best > 0 && (best - 1) % Self.hooks == i).offset(x: Self.place(i), y: 4)
                }
            }
            .offset(y: Self.high - 8 - 540)
            // More than a rowful, and they go two to a hook.
            ForEach(Array(0..<min(keys, Self.hooks * 3)), id: \.self) { i in
                let newest = i == keys - 1
                BigBellsMoving(since: newest && !still ? hung : nil, lasts: 2.4) { age in
                    let (x, y, turn) = way(i, age)
                    drawn(Self.key, 8, 17).rotationEffect(.degrees(turn), anchor: UnitPoint(x: 0.5, y: 0.2)).offset(x: x, y: y + 42)
                }
            }
        }
        .opacity(lit)
        .animation(.easeOut(duration: 0.3), value: lit)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    /// Whoever rang the last bell throws it, and it swings there for a bit.
    private func way(_ i: Int, _ age: Double) -> (CGFloat, CGFloat, Double) {
        let row = CGFloat(i / Self.hooks), to = CGPoint(x: Self.place(i) + row * 10, y: Self.high + row * 10 - 540), fly = 0.42
        guard age.isFinite else { return (to.x, to.y, 0) }
        guard age < fly else { let since = age - fly; return (to.x, to.y, sin(since * 11) * exp(-since * 2.6) * 16) }
        let part = age / fly, start = CGPoint(x: from, y: 480 - 540), over = -150 * 4 * part * (1 - part)
        func whole(_ value: CGFloat) -> CGFloat { (value / Self.square).rounded() * Self.square }
        return (whole(start.x + (to.x - start.x) * part), whole(start.y + (to.y - start.y) * part + over), (Double(Int(part * 8)) * 45).truncatingRemainder(dividingBy: 360))
    }

    @ViewBuilder private func drawn(_ image: CGImage?, _ wide: CGFloat, _ tall: CGFloat) -> some View {
        if let image { Image(decorative: image, scale: 1).resizable().interpolation(.none).frame(width: wide * Self.square, height: tall * Self.square) }
    }

    private static let metal: [Character: UInt32] = ["l": 0xffe9b0, "b": 0xd9ac4e, "d": 0x94682a]
    private static let key = Sheet(["..lbbb..", ".lbbbbd.", "lbb..bbd", "lb....bd", "lb....bd", "lbb..bbd", ".lbbbbd.", "..bbdd..", "...lb...", "...lb...", "...lb...", "...lbbd.", "...lbbd.", "...lb...", "...lbbd.", "...lbbd.", "...bd..."], metal).image(scale: 10)

    /// A plate with two screws in it, and a hook that comes out at you.
    private struct Hook: View {
        let brass: Bool
        var body: some View {
            let (light, dark) = brass ? (Color(rgb: 0xffe3a0), Color(rgb: 0xa87a34)) : (Color(rgb: 0x57453a), Color(rgb: 0x1c130e))
            let metal = LinearGradient(colors: [light, dark], startPoint: .topLeading, endPoint: .bottomTrailing)
            ZStack {
                RoundedRectangle(cornerRadius: 5).fill(metal).frame(width: 13, height: 26).offset(y: -4)
                Capsule().fill(metal).frame(width: 7, height: 24).offset(y: 8)
                Circle().fill(RadialGradient(colors: [light, dark], center: UnitPoint(x: 0.35, y: 0.3), startRadius: 0, endRadius: 9)).frame(width: 14, height: 14).offset(y: 18)
            }
        }
    }
}
