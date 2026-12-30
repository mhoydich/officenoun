import SwiftUI

/// The sign that stands in a doorway: what the next room's called, a square for every picture in it, and who made some of them.
/// It's part of the door. So it goes by when you do, it's never in front of a picture, and it can't be there after he's gone in.
struct Signpost: View {
    let sign: Placard
    let place: Int
    let museum: Museum
    let plan: Plan

    var body: some View {
        let space = Self.space(plan), talking = museum.atDoor && museum.says != nil
        ZStack(alignment: .top) {
            Color.clear
            // If he's got something to say, that's where he says it, and there isn't a sign until he's finished.
            if !talking {
                // The biggest one there's room for. The name's on all of them, and so is whoever made what's in there: the squares go first.
                ViewThatFits(in: .vertical) {
                    card(rows: 2, all: true)
                    card(rows: 1, all: true)
                    card(rows: 1, all: false)
                    card(rows: 0, all: false)
                }
                .frame(width: space.width, height: space.height, alignment: .bottom)
                .dynamicTypeSize(...DynamicTypeSize.accessibility3)
                .background(alignment: .bottom) { stand.offset(y: plan.floor + 1 - space.maxY) }
                .offset(x: space.midX - plan.size.width / 2, y: space.minY)
                .transition(.opacity)
            }
        }
        .frame(width: plan.size.width, height: plan.size.height, alignment: .top)
        .animation(.easeInOut(duration: 0.3), value: talking)
        .allowsHitTesting(false)
    }

    /// Under the picture at the far end and over everybody's heads.
    static func space(_ plan: Plan) -> CGRect {
        if let lying = plan.lying { return lying.beside } // next to the door, so you can see right in
        let height = plan.floor - plan.lintel, top = plan.lintel + 11 + (height - 11) * 0.63 * 0.76 + 14
        let width = min(plan.doorway.width - 22 - 24, 320), end = plan.size.height - plan.person + 2
        return CGRect(x: plan.clear.midX - width / 2, y: top, width: width, height: max(60, end - top))
    }

    func card(rows: Int, all: Bool) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(sign.heading).font(Look.medium(15, .subheadline)).foregroundStyle(sign.occasion == nil ? Look.pencil : Look.rust).lineLimit(1).minimumScaleFactor(0.6)
            Text(sign.name).font(Look.bold(27)).foregroundStyle(Look.ink).lineLimit(1).minimumScaleFactor(0.5).padding(.top, -3)
            if rows > 0 { Squareful(sign: sign, rows: rows, place: place, museum: museum).padding(.top, 7) }
            if let words = all ? sign.credits + (sign.extra.map { " " + $0 } ?? "") : sign.by {
                Text(words).font(Look.medium(14, .footnote)).foregroundStyle(Look.pencil).lineSpacing(1).lineLimit(all ? nil : 2).minimumScaleFactor(all ? 1 : 0.5).fixedSize(horizontal: false, vertical: all).padding(.top, rows > 0 ? 8 : 2)
            }
        }
        .padding(.horizontal, 16)
        .padding(.top, 10)
        .padding(.bottom, 13)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background {
            Rectangle().fill(LinearGradient(colors: [Color(rgb: 0xfdf3dd), Color(rgb: 0xeadbbf)], startPoint: .top, endPoint: .bottom))
                .overlay(alignment: .top) { if sign.occasion != nil { Rectangle().fill(Look.rust).frame(height: 4) } }
                .shadow(color: .black.opacity(0.55), radius: 9, y: 6)
        }
    }

    private var stand: some View {
        VStack(spacing: 0) {
            Rectangle().fill(LinearGradient(colors: [Look.gilt, Look.brass, Color(rgb: 0x7a5c2c)], startPoint: .leading, endPoint: .trailing)).frame(width: 5)
            Capsule().fill(LinearGradient(colors: [Look.gilt, Color(rgb: 0x7a5c2c)], startPoint: .top, endPoint: .bottom)).frame(width: 58, height: 7).shadow(color: .black.opacity(0.5), radius: 5, y: 3)
        }
        .frame(height: 120)
    }
}

/// A square for every picture, in the colour of the wall it's on and the order you'll come to them.
/// They fill up while he waits, and when they're all there he goes in.
private struct Squareful: View {
    let sign: Placard
    let rows: Int
    let place: Int
    let museum: Museum

    var body: some View {
        let kinds = sign.kinds, across = max(1, (kinds.count + rows - 1) / rows), gap: CGFloat = rows == 1 ? 2 : 4
        TimelineView(.periodic(from: .now, by: 0.25)) { _ in
            let full = filled
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: gap), count: across), spacing: gap) {
                ForEach(kinds.indices, id: \.self) { i in square(i, on: i < full) }
            }
            .animation(.easeOut(duration: 0.3), value: full)
        }
    }

    /// On your own there's nobody to wait for, and in a doorway you're only passing it's how it'll look when you get there.
    private var filled: Int {
        guard museum.withOwl, museum.owlStop == place else { return museum.owlStop == place - 1 ? 0 : sign.kinds.count }
        return Int((museum.elapsed / (Round.hello - 0.6) * Double(sign.kinds.count)).rounded(.down)) + 1
    }

    private func square(_ i: Int, on: Bool) -> some View {
        Rectangle().fill(Look.color(Look.wall(sign.walls[i]) * 1.12 + 0.02)).opacity(on ? 1 : 0.13)
            .aspectRatio(1, contentMode: .fit)
            .overlay {
                if let drawing = Glyph.image(sign.kinds[i]) {
                    GeometryReader { space in
                        Image(decorative: drawing, scale: 1).resizable().interpolation(.none)
                            .frame(width: space.size.width * 0.7, height: space.size.height * 0.7)
                            .frame(width: space.size.width, height: space.size.height)
                    }
                    .opacity(on ? 0.95 : 0)
                }
            }
    }
}

/// Everything there is on the walls, seven squares by seven.
@MainActor
enum Glyph {
    private static var drawn: [Picture.Kind: CGImage] = [:]
    static func image(_ kind: Picture.Kind) -> CGImage? {
        if let known = drawn[kind] { return known }
        drawn[kind] = Sheet(rows(kind), ["x": 0xfff0d6]).image(scale: 8)
        return drawn[kind]
    }

    private static func rows(_ kind: Picture.Kind) -> [String] {
        switch kind {
        case .frog: [".xx.xx.", "x.xxx.x", "xxxxxxx", "xxxxxxx", "x.....x", "xxxxxxx", ".xxxxx."]
        case .cat: ["x.....x", "xx...xx", "xxxxxxx", "x.xxx.x", "xxxxxxx", "xxx.xxx", ".xxxxx."]
        case .skeleton: [".xxxxx.", "xxxxxxx", "x..x..x", "x..x..x", "xxx.xxx", ".xxxxx.", ".x.x.x."]
        case .dozen: [".......", "xxx.xxx", "x.x.x.x", "x.xxx.x", "x.x.x.x", "xxx.xxx", "......."]
        case .animal: ["..x.x..", "x.x.x.x", "x.....x", "..xxx..", ".xxxxx.", ".xxxxx.", "..x.x.."]
        case .place: ["...x...", "..xxx..", ".xxxxx.", "xxxxxxx", ".xx.xx.", ".xx.xx.", ".xx.xx."]
        case .thing: [".......", "xxxxx..", "xxxxxxx", "xxxxx.x", "xxxxxxx", "xxxxx..", ".xxx..."]
        case .present: [".xx.xx.", "..xxx..", "xxxxxxx", "xxx.xxx", ".......", "xxx.xxx", "xxx.xxx"]
        }
    }
}
