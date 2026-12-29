import SwiftUI

/// The straight at Sunset Downs, and everything on it. It's one canvas, painted from the back to the front out of pictures that were made beforehand.
@MainActor
struct RacePainter: RaceInk {
    let reel: RaceReel
    /// How much of the sheet's spill there is to paint.
    let spill: Double
    /// Nothing reads it. It's only so that no two of these are the same, because a canvas that's handed the same thing twice doesn't draw it again.
    var clock = 0.0

    // MARK: Where things are

    /// How far down the sheet they are in the gate, where they're all in a row. After that it's `RaceReel.rows`.
    static let stalls: [Double] = [950, 926, 902, 878, 854, 830]
    /// The back of the grass, where the rail is.
    private static let back = 444.0, backAtGate = 806.0
    static let apart = 272.0

    var swing: Double { reel.swing }
    var camera: Double { reel.camera.at }

    /// How far down the sheet it is at this depth. Nought's the nearest lane, five's the furthest, and the rail's a bit beyond that.
    func down(_ deep: Double) -> Double { Self.along(Self.stalls, Self.backAtGate, deep) * (1 - swing) + Self.along(RaceReel.rows, Self.back, deep) * swing }
    private static func along(_ rows: [Double], _ back: Double, _ deep: Double) -> Double {
        if deep >= 5 { return rows[5] + (back - rows[5]) * (deep - 5) / 0.6 }
        if deep <= 0 { return rows[0] - deep * (rows[0] - rows[1]) * 1.1 }
        let near = Int(deep)
        return rows[near] + (rows[near + 1] - rows[near]) * (deep - Double(near))
    }
    func scale(_ deep: Double) -> Double { RaceReel.scale(Self.along(RaceReel.rows, Self.back, deep)) }
    func across(_ x: Double, _ deep: Double) -> Double { 960 + scale(deep) * (x - camera) + turned(deep) }
    /// Anything a long way off only goes over while the camera's coming round.
    func turned(_ deep: Double) -> Double {
        let left = 1 - swing
        if deep > 6 { return Self.apart * (1 - reel.lean) * left * (deep - 2.5) }
        return Self.apart * reel.row * (deep - 2.5) + (left > 0 ? Self.room(reel.near, deep) * left : 0)
    }
    /// If there's a few of them on the nearest one they stand closer together in the gate, or the last of them's off the side.
    static func room(_ riders: Int, _ deep: Double) -> Double { (RaceReel.long(riders) - 41) * 8 * (1 - deep / 5) }

    var left: Double { -spill }
    var right: Double { 1920 + spill }
    var foot: Double { 1080 + spill }

    // MARK: The picture

    func paint(_ c: GraphicsContext) {
        var c = c
        c.translateBy(x: spill, y: spill)
        // Everybody in the stand's a long way off, so they hardly come any closer, and the roof stays out of what's being said.
        var land = closer(c, 1 + (reel.closer - 1) * 0.3)
        c = closer(c, reel.closer)
        let dusk = RaceDusk.at(reel.evening), lift = down(5.6) - Self.back
        if swing > 0 {
            land.translateBy(x: 0, y: lift)
            sky(land, dusk, lift)
            far(land, dusk)
            stand(land, dusk)
        }
        grass(c, dusk)
        if swing > 0 {
            rail(c, dusk)
            lamps(c, dusk)
        }
        gate(c, dusk)
        post(c, dusk)
        ground(c, dusk)
        for one in reel.runners { shine(c, one.lights, seat(one), 0.12 + 0.42 * dark(one, dusk)) }
        for one in reel.runners.reversed() { mount(c, one.id, one.far > 0 ? RaceGallop.step(one.gone) : nil, one.riders, one.lights, seat(one), air: shade(one, dusk), halo: 0.5 * dark(one, dusk)) }
        nearRail(c, dusk)
        // The lights go out on one and come up on the other.
        if reel.still, let opened = reel.opened, reel.clock - opened < 0.6 { box(c, Color(rgb: 0x0d0a0e).opacity(1 - RaceReel.ease((reel.clock - opened) / 0.6)), left, -spill, right - left, foot + spill) }
    }

    private func closer(_ c: GraphicsContext, _ much: Double) -> GraphicsContext {
        guard much > 1.0005 else { return c }
        var c = c
        c.translateBy(x: RaceReel.post, y: reel.toward)
        c.scaleBy(x: much, y: much)
        c.translateBy(x: -RaceReel.post, y: -reel.toward)
        return c
    }

    // MARK: The grass

    /// Every row of it, from the back to the bottom of the sheet: where it starts, where it stops, and how deep it is.
    func eachRow(_ row: (_ top: Double, _ foot: Double, _ deep: Double) -> Void) {
        var deep = 5.6, top = down(5.6)
        while top < 1080 {
            let next = deep - 0.337, low = down(next)
            row(top, low < 1080 ? low : foot, (deep + next) / 2)
            (deep, top) = (next, low)
        }
    }

    private func grass(_ c: GraphicsContext, _ dusk: RaceDusk) {
        let top = down(5.6)
        box(c, dusk[.turf], left, top, right - left, foot - top)
        // Mown one way and then the other. They're what you see going by, so they lie down properly: a bit further over in every row.
        var mown = Path()
        eachRow { top, foot, deep in
            let start = across(0, deep), band = 430 * scale(deep)
            var x = start + ((left - start) / (band * 2)).rounded(.down) * band * 2
            while x < right { mown.addRect(CGRect(x: x, y: top, width: band, height: foot - top)); x += band * 2 }
        }
        c.fill(mown, with: .color(dusk[.mown]))
        for lane in 0..<6 {
            let q = RaceReel.squares[lane], deep = Double(lane), y = down(deep), wide = Double(RaceDowns.turfWide) * q, tufts = ink(c, RaceDowns.turf[lane], dusk[.tuft].opacity(0.6))
            var x = across(0, deep)
            x += ((left - x) / wide).rounded(.down) * wide
            while x < right { put(c, tufts, x, y - 6 * q, wide, 16 * q); x += wide }
        }
    }

    // MARK: Along the rail

    private func rail(_ c: GraphicsContext, _ dusk: RaceDusk) {
        let q = Double(RaceDowns.square), wide = Double(RaceDowns.rail.wide) * q, y = down(5.6) + q, light = ink(c, RaceDowns.rail.images[0], dusk[.rail]), shade = ink(c, RaceDowns.rail.images[1], dusk[.railShade])
        var x = across(0, 5.6)
        x += ((left - x) / wide).rounded(.down) * wide
        while x < right { put(c, shade, x, y - 9 * q, wide, 9 * q); put(c, light, x, y - 9 * q, wide, 9 * q); x += wide }
    }

    static let lawn = Color(rgb: 0xa8843a), warm = Color(rgb: 0xffa84a)

    /// They come on one after another as it gets dark, the way street lamps do.
    private func lamps(_ c: GraphicsContext, _ dusk: RaceDusk) {
        let q = Double(RaceDowns.square), foot = down(5.6) + q
        for i in 0..<7 {
            let x = across(5000 + Double(i) * 1080, 5.6)
            guard x > left - 500, x < right + 500 else { continue }
            let lit = Strike.level((reel.evening - 0.42 - Double(i) * 0.062) * 10.7)
            stamp(c, RaceDowns.lamp.images[0], dusk[.palms], x - 7 * q, foot - 46 * q, 15 * q, 46 * q)
            stamp(c, RaceDowns.lamp.images[1], Look.bulb.opacity(lit), x - 7 * q, foot - 46 * q, 15 * q, 46 * q)
            guard lit > 0 else { continue }
            stamp(c, BigSoft.fall, Self.lawn.opacity(0.6 * lit), x - 420, foot - 40, 840, 170, smooth: true)
            glow(c, Self.warm.opacity(0.42 * lit), x, foot - 38 * q, 300, 300)
        }
    }

    // MARK: Them

    /// The light they're throwing. It's all on the grass, so it goes down before anybody does.
    private func ground(_ c: GraphicsContext, _ dusk: RaceDusk) {
        var light = c
        light.blendMode = .plusLighter
        for one in reel.runners {
            let q = one.square, deep = Double(one.lane), y = down(deep), middle = across(one.x, deep) - 24 * q, some = Double(min(4, one.lights.count))
            for (i, it) in one.lights.prefix(4).enumerated() {
                // Two of them on one horse light half of it each.
                let side = (Double(i) - (some - 1) / 2) * 5 * q / max(1, some - 1), much = min(1, 0.52 + 0.38 * one.loud + 0.3 * one.beat) / some.squareRoot()
                stamp(light, RaceLight.pool, Color(rgb: RaceLight.deep(it.tint)).opacity(much), middle - 27 * q, y - 9 * q + side, (78 + 74 * one.loud) * q, 18 * q, smooth: true)
            }
            stamp(c, BigSoft.fall, .black.opacity(one.lights.isEmpty ? 0.7 : 0.5), middle - 21 * q, y - 3.4 * q, 43 * q, 7 * q, smooth: true)
            for (i, ring) in one.rings.enumerated() where !one.lights.isEmpty {
                let age = min(1, (reel.clock - ring.born) / RaceReel.ringing), it = RaceLight.rings[min(RaceLight.rings.count - 1, Int(Double(RaceLight.rings.count) * (1 - pow(1 - age, 2))))], x = (across(ring.x, deep) / q).rounded() * q
                stamp(c, it.image, Color(rgb: Horse.mix(one.lights[i % one.lights.count].tint, 0xffffff, 0.12)).opacity(pow(1 - age, 0.8) * ring.much), x - Double(it.wide / 2) * q, y - Double(it.tall / 2 + 1) * q, Double(it.wide) * q, Double(it.tall) * q)
            }
        }
    }

    private func seat(_ one: RaceReel.Runner) -> RaceSeat {
        RaceSeat(square: one.square, nose: across(one.x, Double(one.lane)), ground: down(Double(one.lane)) - one.off * one.square, rise: (one.loud * 1.2 + one.beat * 1.4).rounded(), beat: one.beat, aim: one.aim)
    }

    /// The one you're looking over.
    private func nearRail(_ c: GraphicsContext, _ dusk: RaceDusk) {
        guard swing > 0 else { return }
        let y = 1046 + (1 - swing) * 160, period = 620.0
        var x = left - period - (camera * 1.34).truncatingRemainder(dividingBy: period)
        while x < right { box(c, dusk[.railShade], x.rounded(), y, 20, foot - y); x += period }
        box(c, dusk[.nearRail], left, y - 10, right - left, 20)
        box(c, dusk[.railShade], left, y + 10, right - left, 10)
    }
}
