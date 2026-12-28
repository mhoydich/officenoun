import SwiftUI

/// Two station idents. The figures are the original clock-in clerk and gallery guard.
/// All scenery uses the same 360 x 184 coordinate system at every display size.
struct StationArt: View {
    let channel: Channel
    let mascot: CGImage?

    var body: some View {
        Color.clear.aspectRatio(360.0 / 184, contentMode: .fit)
            .overlay {
                GeometryReader { proxy in
                    let unit = proxy.size.width / 360
                    let office = channel == .office
                    let ink = office ? Color.ink : .paper
                    ZStack(alignment: .topLeading) {
                        Canvas { context, _ in
                            context.scaleBy(x: unit, y: unit)
                            if office { rooftop(&context) } else { gallery(&context) }
                        }
                        PixelArt(image: mascot)
                            .frame(width: (office ? 99 : 54) * unit, height: (office ? 99 : 85) * unit)
                            .offset(x: (office ? 215 : 246) * unit, y: (office ? 13 : 81) * unit)
                        VStack(alignment: .leading, spacing: 0) {
                            HStack(spacing: 6 * unit) {
                                Text("CH \(channel.number)")
                                    .font(.system(size: 10 * unit, weight: .black, design: .monospaced))
                                    .tracking(unit)
                                Rectangle().frame(width: 22 * unit, height: 1.3 * unit)
                            }
                            .padding(.bottom, 7 * unit)
                            Text(office ? "The\nOffice" : "The\nWalls")
                                .font(.system(size: 42 * unit, weight: .black, design: .rounded))
                                .tracking(-1.7 * unit).lineSpacing(-5 * unit)
                                .fixedSize()
                            Spacer(minLength: 0)
                            HStack(spacing: 6 * unit) {
                                Image(systemName: "play.fill").font(.system(size: 10 * unit))
                                Text("Watch live").font(.system(size: 12.5 * unit, weight: .heavy, design: .rounded))
                            }
                            .foregroundStyle(office ? Color.paper : Color.ink)
                            .frame(width: 107 * unit, height: 32 * unit)
                            .background(ink, in: Capsule())
                        }
                        .foregroundStyle(ink)
                        .padding(.vertical, 17 * unit)
                        .padding(.leading, 20 * unit)
                    }
                }
            }
            .clipped()
            .accessibilityHidden(true)
    }

    private func rooftop(_ ctx: inout GraphicsContext) {
        func box(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ color: Color) {
            ctx.fill(Path(CGRect(x: x, y: y, width: w, height: h)), with: .color(color))
        }
        let sky = Color(rgb: 0xff975b)
        let glow = Color(rgb: 0xffb568)
        box(0, 0, 360, 184, sky)
        let hub = CGPoint(x: 268, y: 90)
        for i in 0..<21 {
            let angle = CGFloat(i) * 2 * .pi / 21
            var ray = Path()
            ray.move(to: hub)
            for offset: CGFloat in [0, 0.14] {
                ray.addLine(to: CGPoint(x: hub.x + cos(angle + offset) * 420, y: hub.y + sin(angle + offset) * 420))
            }
            ray.closeSubpath()
            ctx.fill(ray, with: .color(glow))
        }
        ctx.fill(Path(ellipseIn: CGRect(x: 201, y: 16, width: 131, height: 131)), with: .color(Color(rgb: 0xffde80)))
        for (x, y, w) in [(151, 74, 78), (302, 43, 70), (326, 67, 42), (171, 95, 29)] {
            box(CGFloat(x), CGFloat(y), CGFloat(w), 3, .paper.opacity(0.8))
            box(CGFloat(x + 12), CGFloat(y - 3), CGFloat(w / 3), 3, .paper.opacity(0.8))
        }
        for x in stride(from: 138, to: 365, by: 13) {
            let height = 19 + (x * 71 % 53)
            box(CGFloat(x), CGFloat(184 - height), 15, CGFloat(height), Color(rgb: 0xf47447))
            box(CGFloat(x + 3), CGFloat(181 - height), 8, 5, Color(rgb: 0xf47447))
        }
        for (x, y) in [(166, 38), (189, 30), (181, 51)] {
            box(CGFloat(x), CGFloat(y), 3, 1.5, .ink)
            box(CGFloat(x + 3), CGFloat(y + 1), 3, 1.5, .ink)
            box(CGFloat(x + 6), CGFloat(y - 1), 3, 1.5, .ink)
        }
        box(206, 111, 117, 73, .ink)
        box(184, 129, 161, 55, .ink)
        box(161, 151, 207, 33, .ink)
        for row in 0..<8 {
            let columns = row < 2 ? 10 : (row < 4 ? 14 : 18)
            for col in 0..<columns {
                let x = 265 - CGFloat(columns) * 5.5 + CGFloat(col) * 11
                let hue = (col * 5 + row * 17 + row * col * 3) % 13
                let paint: Color = hue < 5 ? .gold : (hue < 8 ? .paper : Color(rgb: 0x3f5489))
                box(x, CGFloat(115 + row * 10), 7.5, 5, paint)
            }
        }
        box(307, 92, 1.5, 20, .ink)
        box(304, 94, 8, 1.5, .ink)
        box(302, 98, 12, 1.5, .ink)
    }

    private func gallery(_ ctx: inout GraphicsContext) {
        func box(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ color: Color) {
            ctx.fill(Path(CGRect(x: x, y: y, width: w, height: h)), with: .color(color))
        }
        let teal = Color(rgb: 0x175856)
        let shadow = Color(rgb: 0x0c4247)
        box(0, 0, 360, 184, teal)
        for col in 0..<18 { box(CGFloat(col * 22), 0, 0.7, 150, shadow.opacity(0.4)) }
        box(0, 144, 360, 41, Color(rgb: 0x103f49))
        box(0, 143, 360, 2, Color(rgb: 0x8ad3b8))
        for row in 0..<3 {
            for col in 0..<14 where (row + col).isMultiple(of: 2) {
                let x = CGFloat(col * 32 - 16), y = CGFloat(146 + row * 14)
                var tile = Path()
                tile.move(to: CGPoint(x: x, y: y))
                tile.addLine(to: CGPoint(x: x + 32, y: y))
                tile.addLine(to: CGPoint(x: x + 25, y: y + 14))
                tile.addLine(to: CGPoint(x: x - 7, y: y + 14))
                tile.closeSubpath()
                ctx.fill(tile, with: .color(Color(rgb: 0x266264)))
            }
        }
        func frame(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat) {
            box(x + 2, y + 4, w, h, shadow)
            box(x, y, w, h, .ink)
            box(x + 1, y + 1, w - 2, h - 2, .gold)
            box(x + 3, y + 3, w - 6, h - 6, .paper)
        }
        frame(162, 26, 76, 91)
        box(170, 34, 60, 75, Color(rgb: 0x789ed7))
        ctx.fill(Path(ellipseIn: CGRect(x: 182, y: 44, width: 37, height: 37)), with: .color(.gold))
        box(170, 73, 60, 36, .coral)
        for x in 0..<15 {
            let rise = CGFloat(abs(x - 10) * 2 + 7)
            box(CGFloat(170 + x * 4), 109 - rise, 4, rise, .ink)
        }
        box(191, 124, 18, 3, .paper)
        frame(250, 17, 48, 47)
        box(256, 23, 36, 35, Color(rgb: 0xff8063))
        for i in 0..<4 { box(CGFloat(256 + i * 9), CGFloat(50 - i * 8), 9, CGFloat(8 * i + 8), .ink) }
        frame(310, 32, 65, 86)
        box(317, 39, 55, 72, .ink)
        for i in 0..<6 {
            let shade: Color = [.coral, .gold, .surf][i % 3]
            box(CGFloat(321 + i * 7), CGFloat(47 + i * 3), 5, CGFloat(56 - i * 6), shade)
        }
        ctx.fill(Path(ellipseIn: CGRect(x: 232, y: 160, width: 76, height: 10)), with: .color(.night.opacity(0.55)))
    }
}
