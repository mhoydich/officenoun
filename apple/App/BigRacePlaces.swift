import SwiftUI

// What they run out of, what they run past, and what they run into.

extension RacePainter {
    // MARK: The sky, and the sea

    static var horizon: Double { 306 }

    func sky(_ c: GraphicsContext, _ dusk: RaceDusk, _ lift: Double) {
        let wide = right - left, q = Double(RaceDowns.square)
        if lift > 0 || spill > 0 { box(c, dusk[.top], left, -spill - lift, wide, spill + lift + 1) }
        draw(c, dusk.sky, left, 0, wide, Self.horizon)
        if dusk.stars > 0 { stars(c, dusk) }
        // The sun's a long way off, so it only moves if the camera's turning.
        let x = 1216 + turned(9), up = dusk.sun
        glow(c, dusk[.sun].opacity(0.5 * min(1, max(0, (up + 26) / 30))), x, Self.horizon - 30, 1500, 760)
        if up > -16 { stamp(c, RaceDowns.sun, dusk[.sun], x - 15.5 * q, Self.horizon - (up + 15.5) * q, 31 * q, 31 * q) }
        draw(c, dusk.sea, left, Self.horizon, wide, Double(RaceDusk.seaRows) * q * 2)
        glitter(c, dusk, x)
        plane(c, dusk)
    }

    private static let starry: [CGRect] = {
        var dice = ArcadeRandom(seed: 17)
        return (0..<56).map { _ in let q = dice.unit() < 0.2 ? 6.0 : 3; return CGRect(x: (dice.range(-700, 2620) / 6).rounded() * 6, y: (dice.range(0, 210) / 6).rounded() * 6, width: q, height: q) }
    }()
    private func stars(_ c: GraphicsContext, _ dusk: RaceDusk) {
        var some = Path()
        some.addRects(Self.starry)
        c.fill(some, with: .color(Look.cream.opacity(0.55 * dusk.stars)))
    }

    /// The sun on the water. It only moves because the water does.
    private func glitter(_ c: GraphicsContext, _ dusk: RaceDusk, _ x: Double) {
        guard dusk.sun > -20 else { return }
        var some = Path()
        let beat = reel.still ? 0 : Int(reel.clock * 5)
        for row in 0..<11 {
            for i in 0..<(3 + row / 3) {
                let dice = (row * 7919 + i * 104_729 + ((beat + row * 3 + i * 5) / 4) * 31) % 997, spread = 84.0 + Double(row) * 11
                some.addRect(CGRect(x: ((x + (Double(dice % 101) / 50 - 1) * spread) / 6).rounded() * 6, y: Self.horizon + Double(row) * 6 + 6, width: Double(2 + dice % 5) * 6, height: 6))
            }
        }
        c.fill(some, with: .color(dusk[.glitter].opacity(0.75 * min(1, (dusk.sun + 20) / 20))))
    }

    /// Coming in to land, from the right, once.
    private func plane(_ c: GraphicsContext, _ dusk: RaceDusk) {
        let much = (reel.evening - 0.27) / 0.34
        guard much > 0, much < 1, !reel.still else { return }
        let q = Double(RaceDowns.square), x = 2000 - 2400 * much, y = 150 + 66 * much, tall = Double(RaceDowns.plane.tall) * q
        stamp(c, RaceDowns.plane.images[0], dusk[.palms], x, y, 46 * q, tall)
        stamp(c, RaceDowns.plane.images[1], Look.bulb, x, y, 46 * q, tall)
        glow(c, Color(rgb: 0xffd890).opacity(0.8), x + 14, y + 54, 170, 170)
        // The one on top goes on and off about once a second.
        if reel.clock.truncatingRemainder(dividingBy: 1.1) < 0.12 { box(c, Color(rgb: 0xff5a4a), x + 24 * q, y + 3 * q, q, q) }
    }

    // MARK: The town, and the palms

    func far(_ c: GraphicsContext, _ dusk: RaceDusk) {
        let q = Double(RaceDowns.square), gone = camera - RaceCamera.gate, town = 960 - gone * 0.1 + turned(8.5) - 1560
        func lay(_ image: CGImage?, _ color: Color, _ layer: RaceDowns.Layer, _ x: Double, _ foot: Double, on c: GraphicsContext) {
            stamp(c, image, color, x, foot - Double(layer.tall) * q, Double(layer.wide) * q, Double(layer.tall) * q)
        }
        for (image, color) in zip(RaceDowns.far.images, [dusk[.hills], dusk[.works], Look.bulb.opacity(dusk.lamps * 0.9)]) { lay(image, color, RaceDowns.far, town, 372, on: c) }
        flame(c, town + Double(RaceDowns.flame.x) * q, 372 - Double(RaceDowns.flame.up) * q, dusk)
        box(c, dusk[.hedge], left, 366, right - left, 90)
        // There's no telling what's behind the stand, so nothing is.
        for (a, b) in [(left, min(right, sat(Self.starts))), (max(left, sat(Self.stops)), right)] where a < b {
            var c = c
            c.clip(to: Path(CGRect(x: a, y: 0, width: b - a, height: 420)))
            lay(RaceDowns.palms.images[0], dusk[.palms], RaceDowns.palms, 960 - gone * 0.3 + turned(7.5) - 1160, 420, on: c)
        }
        box(c, dusk[.palms], left, 414, right - left, 40)
    }

    private static let flames = [["..#.", ".##.", ".###", "####", ".##."], [".#..", ".##.", "###.", "####", ".##."], [".#..", "..#.", ".##.", "####", ".##."]]
    /// There's always one.
    private func flame(_ c: GraphicsContext, _ x: Double, _ foot: Double, _ dusk: RaceDusk) {
        guard x > left - 40, x < right else { return }
        let q = Double(RaceDowns.square)
        var hot = Path(), white = Path()
        for (row, line) in Self.flames[reel.still ? 0 : Int(reel.clock * 7) % 3].enumerated() { for (i, mark) in line.enumerated() where mark == "#" {
            let at = CGRect(x: x + (Double(i) - 1) * q, y: foot - Double(5 - row) * q, width: q, height: q)
            if row >= 3, i == 1 || i == 2 { white.addRect(at) } else { hot.addRect(at) }
        } }
        glow(c, Color(rgb: 0xff7a1c).opacity(0.18 + 0.45 * dusk.lamps), x + q, foot - 15, 240, 240)
        c.fill(hot, with: .color(Color(rgb: 0xff8a3c)))
        c.fill(white, with: .color(Color(rgb: 0xffe9a0)))
    }

    // MARK: The stand

    /// Where it starts and stops along the straight.
    private static var starts: Double { 8900 }
    private static var stops: Double { 15_400 }

    /// It goes by a bit slower than they do.
    private static var speed: Double { 0.74 }
    private func sat(_ x: Double) -> Double { 960 + (x - camera) * Self.speed + turned(6.3) }

    /// All of us. Everybody gets up as they come past.
    func stand(_ c: GraphicsContext, _ dusk: RaceDusk) {
        let q = Double(RaceDowns.square), from = sat(Self.starts), to = sat(Self.stops)
        guard from < right, to > left else { return }
        let a = max(left, from), b = min(right, to), top = 174.0
        box(c, dusk[.stand], a, top, b - a, 246)
        let wide = 128.0, apart = 100.0, front = reel.front, lights = dusk.lamps
        for row in (0..<3).reversed() {
            let head = 324.0 - Double(row) * 62, first = from + 20 + Double(row % 2) * apart / 2
            box(c, dusk[.seats], a, head + 74, b - a, 62)
            var seat = max(0, Int(((left - wide - first) / apart).rounded(.up)))
            while first + Double(seat) * apart < min(right, to - 90) {
                let who = seat &* 7 &+ row &* 31, x = first + Double(seat) * apart, along = Self.starts + (x + 64 - from) / Self.speed
                // How close they are, and how close they are to the end of it.
                let near = max(0, 1 - abs(along - front + 200) / 1500), keen = max(near, min(1, max(0, (reel.evening - 0.9) / 0.06)))
                let beat = reel.clock * (2.3 + Double(who % 5) * 0.17) + Double(who % 11) / 11, jump = keen > 0.05 && !reel.still ? (abs(sin(beat * .pi)) * 4 * keen).rounded() : 0
                draw(c, RaceDowns.crowd(who), x, head - jump * 4, wide, wide)
                seat += 1
            }
        }
        // It's darkest at the bottom, behind the ones who are running.
        c.fill(Path(CGRect(x: a, y: top, width: b - a, height: 246)), with: .linearGradient(Gradient(colors: [dusk[.stand].opacity(dusk.crowd), dusk[.stand].opacity(min(0.94, dusk.crowd + 0.26))]), startPoint: CGPoint(x: 0, y: top), endPoint: CGPoint(x: 0, y: top + 240)))
        // There's a wall in front of them, or all you'd see under the rail is feet.
        box(c, dusk[.palms], a, 396, b - a, 60)
        let bay = Double(RaceDowns.roof.wide) * q, roof = zip(RaceDowns.roof.images, [dusk[.roof], dusk[.stand], Look.bulb.opacity(0.25 + 0.75 * lights)]).map { ink(c, $0, $1) }
        var x = from + max(0, ((left - from) / bay).rounded(.down)) * bay
        while x < min(right, to) {
            for it in roof { put(c, it, x, 138, bay, 54) }
            box(c, dusk[.roof], x, 186, 2 * q, 226)
            x += bay
        }
        glow(c, Self.warm.opacity(0.22 * lights), (a + b) / 2, 194, (b - a) * 1.5, 320)
    }

    // MARK: The post

    /// The last of the gold's here.
    func post(_ c: GraphicsContext, _ dusk: RaceDusk) {
        let q = Double(RaceDowns.square), foot = down(5.6) + q, x = across(RaceCamera.course, 5.6), bright = min(1, max(0, (reel.evening - 0.55) / 0.3))
        guard x < right + 1100 else { return }
        stamp(c, BigSoft.fall, Self.lawn.opacity(0.95 * bright), across(RaceCamera.course, 2.5) - 1050, down(5.6) - 160, 2100, 900, smooth: true)
        var white = Path(), black = Path(), row = 0
        eachRow { high, low, deep in
            let side = 15 * scale(deep), x = across(RaceCamera.course, deep)
            var y = high
            while y < low {
                let tall = min(side, low - y), first = Int((y - high) / side) + row
                for i in 0..<2 { let at = CGRect(x: x + Double(i - 1) * side, y: y, width: side, height: tall); if (first + i) % 2 == 0 { white.addRect(at) } else { black.addRect(at) } }
                y += side
            }
            row += Int(((low - high) / side).rounded(.up))
        }
        c.fill(white, with: .color(Look.cream))
        c.fill(black, with: .color(Look.ink))
        // It stops short of what's being said along the top, however close you are.
        box(c, Look.cream, x - 1.5 * q, foot - 31 * q, 3 * q, 31 * q)
        glow(c, Self.warm.opacity(0.35 + 0.35 * bright), x, foot - 35 * q, 520, 520)
        stamp(c, RaceDowns.sun, Look.bulb, x - 5.5 * q, foot - 40.5 * q, 11 * q, 11 * q)
    }

    // MARK: The gate

    /// How far along it's still dark.
    private static var wall: Double { 230 }

    /// The lamp over whoever's in this lane, and nothing at all once it's open.
    private func lit(_ lane: Int) -> Double {
        let i = lane / 2
        guard i < reel.lamps.count else { return 0 }
        return Strike.level(reel.clock - reel.lamps[i]) * (reel.opened.map { Strike.off(reel.clock - $0) } ?? 1)
    }

    /// How far out of there he is, and how dark it is where he's got to.
    private func out(_ one: RaceReel.Runner) -> Double { min(1, max(0, (one.x - one.stood * (1 - reel.swing) - Self.wall + 120) / 420)) }
    func dark(_ one: RaceReel.Runner, _ dusk: RaceDusk) -> Double { max(1 - out(one), min(1, max(0, (reel.evening - 0.3) / 0.5))) }

    /// What the light's doing to them. Anybody with a light of their own is a bit the colour of it by the time it's dark, and at the post you can see everybody.
    func shade(_ one: RaceReel.Runner, _ dusk: RaceDusk) -> Color {
        let out = out(one), post = 1 - 0.7 * max(0, 1 - abs(one.x - 150 - RaceCamera.course) / 800)
        // Whoever's riding one that nobody chose might look just like you, so they're never as bright.
        var air = dusk.value(.air), much = max(0.4, dusk.much * 1.2) * post, lamp = 0.5
        if let tint = one.lights.first?.tint { (air, much, lamp) = (air * 0.65 + BigSoft.parts(RaceLight.deep(tint)) * 0.35, dusk.much * 0.72 * post, 0.84) }
        // The dark first, and the evening over the top of it once they're nearly out.
        let dark = (0.9 - lamp * lit(one.lane)) * (1 - out), light = much * out * out * out, both = 1 - (1 - dark) * (1 - light)
        return RaceDusk.color((BigSoft.parts(0x0b0912) * dark * (1 - light) + air * light) / max(0.001, both)).opacity(both)
    }

    /// There's a bit of the evening coming in under the door.
    private func crack(_ c: GraphicsContext, _ much: Double, from: CGPoint, to: CGPoint) {
        let lean = (to.y - from.y) / (to.x - from.x)
        var line = Path(), x = left
        while x < min(right, to.x) { line.addRect(CGRect(x: x, y: ((to.y + (x - to.x) * lean) / 6).rounded() * 6, width: 48, height: 6)); x += 48 }
        var along = c
        along.translateBy(x: 960, y: to.y + (960 - to.x) * lean + 6)
        along.rotate(by: .radians(atan(lean)))
        glow(along, Color(rgb: 0xd08a30).opacity(0.5 * much), 0, 0, 2500, 150)
        c.fill(line, with: .color(Color(rgb: 0xffd48a).opacity(much)))
    }

    /// It's dark in there. Three lamps come on, one at a time, and when they go out it's open, and there's the evening.
    func gate(_ c: GraphicsContext, _ dusk: RaceDusk) {
        let edge = across(Self.wall, 5.6), foot = down(5.6), night = Color(rgb: 0x120d10), open = reel.opened.map { min(1, max(0, (reel.clock - $0) / 0.4)) } ?? 0
        guard edge > left else { return }
        // Nothing's got any light on it until it's past the end of the wall, and when it opens the evening comes in along the ground.
        var dark = Path()
        eachRow { high, low, deep in
            let end = across(Self.wall, deep), gap = end + open * open * 3000
            if end > left { dark.addRect(CGRect(x: left, y: high, width: end - left, height: low - high)) }
            if open < 1, gap < right { dark.addRect(CGRect(x: max(left, gap), y: high, width: right - max(left, gap), height: low - high)) }
        }
        c.fill(dark, with: .color(Color(rgb: 0x0d0a0e).opacity(0.88)))
        if open < 1 { crack(c, 1 - open, from: CGPoint(x: across(Self.wall, 0), y: down(0)), to: CGPoint(x: edge, y: foot)) }
        // The wall, and the door while it's shut. You only ever see the door in a very wide window.
        var gaps = Path()
        for (from, to) in [(left, min(edge, right)), (max(left, open < 1 ? edge + open * open * 3000 : right), right)] where to > from {
            box(c, night, from, -spill - 10, to - from, foot + spill + 10)
            var x = across(Self.wall - 6000, 5.6)
            x += ((from - x) / 96).rounded(.up) * 96
            while x < to { gaps.addRect(CGRect(x: x, y: -spill, width: 6, height: foot + spill)); x += 96 }
        }
        c.fill(gaps, with: .color(Color(rgb: 0x0b0809)))
        for i in 0..<3 {
            let deep = 0.5 + Double(i) * 2, x = across(-150, deep), y = 250 - Double(i) * 36, lit = lit(i * 2)
            var light = c
            light.blendMode = .plusLighter
            if lit > 0 { stamp(light, RaceLight.cone, Color(rgb: 0xffb866).opacity(0.42 * lit), x - 470, y, 940, 820, smooth: true) }
            glow(c, Color(rgb: 0xffb866).opacity(0.4 * lit), x, down(deep) + 6, 860, 130)
            box(c, Look.brass.opacity(0.75), x - 3, y - 900, 6, 890)
            c.fill(Path(roundedRect: CGRect(x: x - 120, y: y - 16, width: 240, height: 16), cornerRadius: 3), with: .linearGradient(Gradient(colors: [Look.gilt, Look.brass, Color(rgb: 0x8a6a34)]), startPoint: CGPoint(x: x, y: y - 16), endPoint: CGPoint(x: x, y: y)))
            box(c, .black.opacity(0.4 * (1 - lit)), x - 120, y - 16, 240, 16)
            box(c, Look.bulb.opacity(lit), x - 110, y, 220, 4)
            glow(c, Look.bulb.opacity(0.6 * lit), x, y + 6, 340, 60)
        }
    }
}
