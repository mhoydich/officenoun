import SwiftUI

/// One of the bells, on the desk. It's in the dark and in the light at once, and it's always somewhere in between.
struct BigBellsBell: View, Equatable {
    let things: BigBellsThings
    let bell: Int
    let wide: CGFloat
    /// How much light there is on it, and how quickly that changes.
    let lit: Double
    var quick = false
    /// When it was struck.
    var rung: Date?
    var down = false
    /// The phone lying in front of it: what colour that is, and how bright.
    var phone: (tint: UInt32, much: Double)?
    /// A bell next to it that's got the light: how much it gets on its left, and on its right.
    var left = 0.0, right = 0.0
    var still = false

    nonisolated static func == (a: Self, b: Self) -> Bool {
        a.bell == b.bell && a.wide == b.wide && a.lit == b.lit && a.quick == b.quick && a.rung == b.rung && a.down == b.down && a.phone?.tint == b.phone?.tint && a.phone?.much == b.phone?.much && a.left == b.left && a.right == b.right && a.still == b.still
    }

    var body: some View {
        let w = Self.full, h = Self.full * BigBellsBrass.shape, brass = things.brass, tint = Big.tints[bell % Big.tints.count], button = things.buttons[bell % things.buttons.count]
        ZStack {
            drawn(brass.below, w, h).offset(y: h * BigBellsBrass.starts).opacity(0.1 + 0.9 * lit).animation(light, value: lit)
            Ellipse().fill(RadialGradient(colors: [.black.opacity(0.75), .clear], center: .center, startRadius: w * 0.3, endRadius: w * 0.47)).frame(width: w * 0.94, height: w * 0.94).scaleEffect(x: 1, y: 0.16).offset(y: h * 0.4)
            BigMoving(since: rung, lasts: 2) { age in
                let rings = age.isFinite ? exp(-age / 0.45) : 0, swings = still || !age.isFinite || age > 1.4 ? 0 : sin(age * 34) * exp(-age * 3.4) * 2.4
                ZStack {
                    drawn(brass.dark, w, h)
                    drawn(brass.lit, w, h).opacity(lit).animation(light, value: lit)
                    shape(brass.fromLeft, w, h, Look.bulb).opacity(left).animation(light, value: left)
                    shape(brass.fromRight, w, h, Look.bulb).opacity(right).animation(light, value: right)
                    if let phone { shape(brass.phone, w, h, Color(rgb: Horse.mix(phone.tint, 0xffffff, 0.2))).opacity(phone.much).animation(.easeInOut(duration: 0.35), value: phone.much) }
                    shape(brass.ringing, w, h, Color(rgb: Horse.mix(tint, 0xffd08a, 0.35))).opacity(0.5 * rings)
                    ZStack {
                        drawn(button.dark, w * 0.25, h / 6)
                        drawn(button.lit, w * 0.25, h / 6).opacity(min(1, lit + rings)).animation(light, value: lit)
                    }
                    .offset(y: h * -0.3835 + (down ? h * 0.05 : 0)).animation(.easeOut(duration: 0.05), value: down)
                    letter(h)
                }
                .frame(width: w, height: h)
                .rotationEffect(.degrees(swings), anchor: UnitPoint(x: 0.5, y: 0.93))
            }
        }
        .frame(width: w, height: h)
        // Everything in it is always the same size, so it stays in one piece when they're moved closer together.
        .scaleEffect(wide / Self.full)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
    static let full: CGFloat = 320

    /// When he plays one it's lit the moment you hear it, and then it dies away.
    private var light: Animation? { quick ? (lit > 0.5 ? nil : .easeOut(duration: 0.55)) : .lamp(lit > 0.5) }

    /// It's cut into the brass, so there's a bit of light along the bottom of it. However small the bell is, you can still read it.
    private func letter(_ h: CGFloat) -> some View {
        let text = Text(ArcadeEngine.bellNoteNames[bell % ArcadeEngine.bellNoteNames.count]).font(Big.bold(max(h * 0.14, 38 * Self.full / wide)))
        return ZStack {
            text.foregroundStyle(Color(rgb: 0xffe7ad).opacity(0.5 * lit)).offset(x: 0.8, y: 1.6)
            text.foregroundStyle(Color(rgb: 0x2a1a08).opacity(0.45 + 0.45 * lit))
        }
        .animation(light, value: lit)
        .offset(x: Self.full * 0.02, y: h * 0.18)
    }

    @ViewBuilder private func drawn(_ image: CGImage?, _ w: CGFloat, _ h: CGFloat) -> some View {
        if let image { Image(decorative: image, scale: 1).resizable().interpolation(.high).frame(width: w, height: h) }
    }
    @ViewBuilder private func shape(_ image: CGImage?, _ w: CGFloat, _ h: CGFloat, _ color: Color) -> some View {
        if let image { Image(decorative: image, scale: 1).resizable().renderingMode(.template).foregroundStyle(color).frame(width: w, height: h) }
    }
}

/// What a bell throws on the wall behind it when it's struck. It goes out, and it goes away.
struct BigBellsHalo: View, Equatable {
    let light: CGImage?
    let tint: UInt32
    /// How much it gives off just from being lit.
    let lit: Double
    var rung: Date?
    var still = false

    nonisolated static func == (a: Self, b: Self) -> Bool { a.tint == b.tint && a.lit == b.lit && a.rung == b.rung && a.still == b.still }

    var body: some View {
        BigMoving(since: rung, lasts: 2) { age in
            let rings = age.isFinite ? exp(-age / 0.45) : 0, out = age.isFinite && !still ? 1 - exp(-age / 0.3) : 1
            if let light {
                ZStack {
                    Image(decorative: light, scale: 1).resizable().renderingMode(.template).foregroundStyle(Color(rgb: Horse.mix(0xffc98a, tint, 0.45))).frame(width: 900, height: 760).opacity(0.4 * lit).animation(lit > 0 ? nil : .easeOut(duration: 0.55), value: lit)
                    Image(decorative: light, scale: 1).resizable().renderingMode(.template).foregroundStyle(Color(rgb: tint)).frame(width: 760, height: 660).scaleEffect(0.6 + 0.6 * out).opacity(0.5 * rings)
                }
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// The desk, and all the light that falls on it.
struct BigBellsTop: View {
    let things: BigBellsThings
    let soft: CGImage?
    let plan: BigBellsPlan
    let lit: Double
    /// How much of its own light each bell's got, over what the room has.
    let own: [Double]
    let phones: [Pool]
    struct Pool: Equatable, Identifiable { let id: UUID, x: CGFloat, wide: CGFloat, tint: UInt32?, much: Double }

    var body: some View {
        let desk = things.desk, tall = BigBellsDesk.foot - BigBellsDesk.back
        ZStack {
            Color(rgb: 0x070504).frame(width: Big.size.width + Big.spill * 2, height: tall + Big.spill).offset(y: BigBellsDesk.back + (tall + Big.spill) / 2 - 540)
            // One piece, end to end, for as far as the window goes.
            HStack(spacing: 0) { ForEach(0..<4, id: \.self) { _ in piece(desk.desk, BigBellsDesk.wide, tall) } }.opacity(lit).animation(.lamp(lit > 0.5), value: lit).offset(y: BigBellsDesk.back + tall / 2 - 540)
            ForEach(own.indices, id: \.self) { i in
                piece(desk.patch, 760, 218).offset(x: plan.bells[i], y: BigBellsDesk.back + 109 - 540).opacity(own[i]).animation(own[i] > 0 ? nil : .easeOut(duration: 0.55), value: own[i])
            }
            ForEach(phones) { pool in Lying(pool: pool, soft: soft) }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    @ViewBuilder private func piece(_ image: CGImage?, _ w: CGFloat, _ h: CGFloat) -> some View {
        if let image { Image(decorative: image, scale: 1).resizable().interpolation(.high).frame(width: w, height: h) }
    }

    /// Somebody's phone, flat on the desk with its light on.
    private struct Lying: View {
        let pool: Pool
        let soft: CGImage?

        var body: some View {
            let color = Color(rgb: pool.tint ?? Big.remote)
            ZStack {
                if let soft {
                    let light = Image(decorative: soft, scale: 1).resizable().renderingMode(.template).foregroundStyle(color)
                    light.frame(width: pool.wide * 1.25 + 60, height: 170).offset(y: 798 - 540).opacity(0.9 * pool.much)
                    // It gets to the front edge, and that's shiny.
                    light.frame(width: pool.wide * 1.1 + 40, height: 22).offset(y: 848 - 540).opacity(pool.much)
                }
                if pool.tint == nil {
                    // The remote, on its side.
                    Plank(lean: 0.02).fill(LinearGradient(colors: [Color(rgb: 0x2c2a30), Color(rgb: 0x0b0b10)], startPoint: .top, endPoint: .bottom)).frame(width: 118, height: 20).offset(y: 798 - 540)
                    Ellipse().fill(Look.cream.opacity(0.35 + 0.6 * min(1, pool.much * 1.6))).frame(width: 18, height: 9).offset(x: -40, y: 797 - 540)
                } else {
                    Plank(lean: 0.07).fill(Color(rgb: 0x0b0b10)).frame(width: 106, height: 25).offset(y: 798 - 540)
                    Plank(lean: 0.07).fill(Color(rgb: Horse.mix(pool.tint ?? 0, 0x0b0b10, 0.6))).frame(width: 100, height: 20).offset(y: 797 - 540)
                    Plank(lean: 0.07).fill(Color(rgb: Horse.mix(pool.tint ?? 0, 0xffffff, 0.2))).frame(width: 100, height: 20).offset(y: 797 - 540).opacity(min(1, pool.much * 1.3))
                }
            }
            .offset(x: pool.x)
            .animation(.easeInOut(duration: 0.35), value: pool)
        }
    }
    /// A flat thing, seen from a little above: it's narrower at the back.
    private struct Plank: Shape {
        let lean: Double
        func path(in box: CGRect) -> Path {
            Path { path in
                path.move(to: CGPoint(x: box.minX + box.width * lean, y: box.minY))
                path.addLine(to: CGPoint(x: box.maxX - box.width * lean, y: box.minY))
                path.addLine(to: CGPoint(x: box.maxX, y: box.maxY))
                path.addLine(to: CGPoint(x: box.minX, y: box.maxY))
                path.closeSubpath()
            }
        }
    }
}

/// Where the desk goes down into the dark. A television's edge comes first, so it's only for windows.
struct BigBellsUnder: View {
    let desk: BigBellsDesk
    let lit: Double
    /// Over him, or under him.
    let shade: Bool
    private static let tall: CGFloat = 330

    var body: some View {
        ZStack {
            if shade {
                LinearGradient(colors: [Color(rgb: 0x070504).opacity(0), Color(rgb: 0x070504)], startPoint: .top, endPoint: .bottom).frame(width: Big.size.width + Big.spill * 2, height: Self.tall)
            } else if let under = desk.under {
                HStack(spacing: 0) { ForEach(0..<4, id: \.self) { _ in Image(decorative: under, scale: 1).resizable().frame(width: BigBellsDesk.wide, height: Self.tall) } }.opacity(lit).animation(.lamp(lit > 0.5), value: lit)
            }
        }
        .offset(y: BigBellsDesk.foot + Self.tall / 2 - 540)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// One small lamp for each note there is in the tune, along the front of the desk. They come on as you go.
struct BigBellsFootlights: View, Equatable {
    let many: Int, on: Int
    let soft: CGImage?
    /// How well you can see the ones that are off.
    let room: Double

    nonisolated static func == (a: Self, b: Self) -> Bool { a.many == b.many && a.on == b.on && a.room == b.room }

    var body: some View {
        ZStack {
            ForEach(0..<many, id: \.self) { i in
                let lit = i < on
                ZStack {
                    if let soft { Image(decorative: soft, scale: 1).resizable().renderingMode(.template).foregroundStyle(Look.bulb).frame(width: 170, height: 130).offset(y: -8).opacity(lit ? 0.75 : 0) }
                    Circle().fill(Color(rgb: 0x2b2117)).overlay { Circle().fill(RadialGradient(colors: [.white, Look.bulb, Color(rgb: 0xffc46a)], center: UnitPoint(x: 0.45, y: 0.4), startRadius: 0, endRadius: 15)).opacity(lit ? 1 : 0) }.frame(width: 28, height: 28).offset(y: -9)
                    UnevenRoundedRectangle(topLeadingRadius: 2, bottomLeadingRadius: 7, bottomTrailingRadius: 7, topTrailingRadius: 2).fill(LinearGradient(colors: [Color(rgb: 0x8a6a34), Look.gilt, Color(rgb: 0x6d4f22)], startPoint: .leading, endPoint: .trailing)).overlay { Color.black.opacity(0.85 * (1 - max(room, lit ? 1 : 0))) }.frame(width: 36, height: 13).offset(y: 5)
                }
                .animation(.lamp(lit), value: lit)
                .offset(x: place(i), y: 838 - 540)
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    /// His pencil goes up through the middle, so there's never one there.
    private func place(_ i: Int) -> CGFloat { (CGFloat(i) - CGFloat(many - 1) / 2) * 96 + (many % 2 == 1 ? 48 : 0) }
}
