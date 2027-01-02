import SwiftUI

extension GeometryProxy {
    /// All of the glass, corner to corner.
    var glass: CGSize { CGSize(width: size.width + safeAreaInsets.leading + safeAreaInsets.trailing, height: size.height + safeAreaInsets.top + safeAreaInsets.bottom) }
    /// The glass between whatever the phone's got down its sides. That's all of it, unless it's a phone that folds. Those keep the clock and the camera in a strip on the right, so the wall goes on behind them and nothing else does.
    var clear: CGRect { CGRect(x: safeAreaInsets.leading, y: 0, width: size.width, height: glass.height) }
    /// What a page leaves down each side of it. On an iPad that's however much keeps a line short enough to read.
    func margin(_ least: CGFloat) -> CGFloat { glass.roomy ? max(least, (size.width - 720) / 2) : least }
}

extension CGSize {
    /// As much room as an iPad has, whichever way up it is, or a good big window on one. No phone has, not even one that's been unfolded, so nothing on a phone goes anywhere else because of this.
    var roomy: Bool { min(width, height) >= 700 }
}

/// Where everything goes in the room, for any phone or iPad and any size of type.
struct Plan: Equatable {
    let size: CGSize
    let top: CGFloat
    let bottom: CGFloat
    /// How much bigger or smaller the person likes their type.
    let type: CGFloat
    /// The part of it there's nothing over. The wall goes on past this, and that's all that does.
    let clear: CGRect
    /// Where it all goes instead when the phone's on its side.
    let lying: Lying?

    init(size: CGSize, top: CGFloat, bottom: CGFloat, type: CGFloat, clear: CGRect? = nil, lying: Bool = false) {
        (self.size, self.top, self.bottom, self.type) = (size, top, bottom, type)
        self.clear = clear ?? CGRect(origin: .zero, size: size)
        self.lying = lying ? Lying(size: size, type: type, clear: self.clear) : nil
    }

    /// The owl and the visitor. Thirty-two squares each, so they only ever stand at a size the squares fit.
    var person: CGFloat { size.roomy && size.height > 1000 ? size.height > 1250 ? 192 : 160 : size.height > 780 ? 128 : 96 }
    var margin: CGFloat { clear.width > 400 ? 26 : 22 }
    /// With a margin down each side.
    var inner: CGRect { clear.insetBy(dx: margin, dy: 0) }
    var floor: CGFloat { lying?.floor ?? size.height - person * 0.66 }
    var owl: CGRect { lying?.owl ?? CGRect(x: inner.minX - 14, y: size.height - person, width: person, height: person) }
    var visitor: CGRect { lying?.visitor ?? CGRect(x: inner.maxX + 14 - person, y: size.height - person, width: person, height: person) }
    var speechBottom: CGFloat { size.height - person - 14 }
    var speech: CGFloat { min(size.height * 0.24, (size.roomy ? 110 : 88) * type) }
    /// How big his lettering is, and how far across the wall it goes. From the other side of an iPad he has to speak up, and he stops for breath before he's got all the way over.
    var loud: CGFloat { size.roomy ? 28 : 22 }
    var breath: CGFloat { size.roomy ? min(inner.width, 760) : inner.width }
    var label: CGFloat { min(size.height * 0.2, 86 * type) }
    /// The wall a picture can have, lamp and frame included.
    var hanging: CGRect {
        if let lying { return lying.hanging }
        let y = max(top, Look.ceiling) + 50, end = speechBottom - speech - label - 34
        return CGRect(x: inner.minX, y: y, width: inner.width, height: max(120, end - y))
    }
    static let frame: CGFloat = 11
    var lintel: CGFloat { lying?.doorway.minY ?? hanging.minY + min(150, hanging.height * 0.3) }
    /// Nearly as wide as the wall, and down to the floor. An iPad's got more wall than that, and a door's always taller than it's wide.
    var doorway: CGRect {
        if let lying { return lying.doorway }
        let tall = floor - lintel, wide = size.roomy ? min(inner.width + 12, tall * 0.85) : inner.width + 12
        return CGRect(x: inner.midX - wide / 2, y: lintel, width: wide, height: tall)
    }

    /// Pictures are never cut, stretched or covered.
    func box(_ shape: Double) -> CGRect {
        let room = hanging.insetBy(dx: Self.frame, dy: Self.frame)
        let scale = min(room.width / shape, room.height)
        let w = (scale * shape).rounded(), h = scale.rounded()
        // Short ones hang a little above the middle, at eye level.
        let slack = room.height - h
        return CGRect(x: (hanging.midX - w / 2).rounded(), y: (room.minY + slack * 0.46).rounded(), width: w, height: h)
    }
    static func bulb(_ box: CGRect) -> CGPoint { CGPoint(x: box.midX, y: box.minY - frame - 15) }
    static func lamp(_ box: CGRect, most: CGFloat = 150) -> CGFloat { min(most, max(64, box.width * 0.34)) }
    func lamp(_ box: CGRect) -> CGFloat { Self.lamp(box, most: size.roomy ? 220 : 150) }

    /// Where the same picture is once you've stepped right up to it, with room under it for the name, a line or two and the buttons.
    func close(_ shape: Double) -> CGRect {
        if let lying { return lying.close(shape) }
        let least = min(size.height * 0.46, 249 * type) + max(14, bottom), tall = size.height - top - 10 - least
        let w = min(clear.width, tall * shape), h = w / shape
        return CGRect(x: clear.midX - w / 2, y: top + 10 + max(0, min(34, (tall - h) * 0.3)), width: w, height: h)
    }
}

/// Where you're looking from. In the room, right up to the picture, or closer than that.
struct Camera: Equatable, Animatable {
    var closer = 0.0
    var zoom = 1.0
    var pan = CGSize.zero

    nonisolated var animatableData: AnimatablePair<AnimatablePair<Double, Double>, CGSize.AnimatableData> {
        get { AnimatablePair(AnimatablePair(closer, zoom), pan.animatableData) }
        set { (closer, zoom, pan.animatableData) = (newValue.first.first, newValue.first.second, newValue.second) }
    }

    func scale(from: CGRect, to: CGRect) -> CGFloat { pow(to.width / max(1, from.width), closer) * zoom }
    func middle(from: CGRect, to: CGRect) -> CGPoint {
        CGPoint(x: from.midX + (to.midX - from.midX) * closer + pan.width, y: from.midY + (to.midY - from.midY) * closer + pan.height)
    }
    /// The picture can go to the edge of the screen and no further. If there's something over the edge, you can always get the picture out from under it.
    mutating func settle(_ to: CGRect, in glass: CGRect) {
        zoom = min(7, max(1, zoom))
        guard zoom > 1 else { return pan = .zero }
        let wide = to.width * zoom, tall = to.height * zoom
        let left = min(0, glass.width - wide) / 2, up = min(0, glass.height - tall) / 2
        let x = to.midX + pan.width - glass.midX, y = to.midY + pan.height - glass.midY
        pan = CGSize(width: min(-left, max(left, x)) + glass.midX - to.midX, height: min(-up, max(up, y)) + glass.midY - to.midY)
    }
}

/// The wall, sliding past. Only what's in front of you is drawn, and one is in front of you unless you're walking.
struct Corridor: View, Animatable {
    var you: Double
    var owl: Double
    var camera: Camera
    let led: Bool
    let day: Int
    let museum: Museum
    let senses: Senses
    let plan: Plan

    nonisolated var animatableData: AnimatablePair<AnimatablePair<Double, Double>, Camera.AnimatableData> {
        get { AnimatablePair(AnimatablePair(you, owl), camera.animatableData) }
        set { (you, owl, camera.animatableData) = (newValue.first.first, newValue.first.second, newValue.second) }
    }

    var body: some View {
        let first = Int(you.rounded(.down)), last = Int(you.rounded(.up)), part = you - Double(first)
        let a = paint(first), b = paint(last), away = max(0, min(1, camera.closer))
        let from = mix(box(first), box(last), part), to = mix(close(first), close(last), part)
        let scale = camera.scale(from: from, to: to), middle = camera.middle(from: from, to: to)
        ZStack(alignment: .topLeading) {
            Paint(wall: a + (b - a) * part, plan: plan)
            ForEach(first...last, id: \.self) { place in
                let x = (Double(place) - you) * plan.size.width
                if Round.isDoor(place) {
                    Doorway(place: place, museum: museum, senses: senses, plan: plan).offset(x: x)
                } else {
                    Hanging(place: place, museum: museum, senses: senses, plan: plan, away: away).offset(x: x)
                }
            }
            // Until he finds the switch there's nothing in here but two pairs of glasses.
            Color(rgb: 0x030409).opacity(museum.asleep ? 0.94 : 0).animation(museum.still ? .easeOut(duration: 0.4) : .lamp(true), value: museum.asleep)
            ZStack(alignment: .topLeading) {
                if abs(owl - you) < 1.2 {
                    Owl(museum: museum, plan: plan).offset(x: (owl - you) * plan.size.width)
                }
                Visitor(poses: Cast.visitor(on: day), museum: museum, plan: plan, led: led).opacity(museum.expecting ? 0 : 1)
            }
            .modifier(Leaning(tilt: senses.tilt, depth: 9))
            // They stand back when you step up.
            .offset(y: away * plan.person * 1.3)
            Air(scene: scene(first...last), breeze: senses.breeze)
            if let lying = plan.lying, away > 0 {
                ForEach(first...last, id: \.self) { place in
                    if !Round.isDoor(place) { lying.dusk(box(place)).offset(x: (Double(place) - you) * plan.size.width) }
                }
                .opacity(away)
            }
            // Paper takes the light its own way, so the labels go on last and stay easy to read.
            ForEach(first...last, id: \.self) { place in
                Group { if let lying = plan.lying { Beside(place: place, museum: museum, lying: lying) } else { Labelled(place: place, museum: museum, plan: plan) } }
                    .offset(x: (Double(place) - you) * plan.size.width).opacity(1 - away * 1.6)
            }
            // Three steps to a picture, and they land when the floor's actually gone by.
            Color.clear.frame(width: 1, height: 1).onChange(of: Int((you * 3).rounded())) { senses.footfall(mine: museum.leading || led) }
        }
        .frame(width: plan.size.width, height: plan.size.height, alignment: .topLeading)
        .scaleEffect(scale, anchor: .topLeading)
        .offset(x: middle.x - from.midX * scale, y: middle.y - from.midY * scale)
    }

    private func scene(_ places: ClosedRange<Int>) -> AirScene {
        AirScene(size: plan.size, floor: plan.floor, you: you, hung: places.compactMap { place in
            guard !Round.isDoor(place), let picture = museum.gallery?.picture(at: place) else { return nil }
            let box = plan.box(museum.art.shape(picture)).offsetBy(dx: (Double(place) - you) * plan.size.width, dy: 0)
            return .init(place: place, box: box, bulb: Plan.bulb(box), half: plan.lamp(box) / 2 - 5, lit: museum.lit(place), wall: Look.wall(picture), still: museum.art.still(picture))
        })
    }

    private func shape(_ place: Int) -> Double? { Round.isDoor(place) ? nil : museum.gallery?.picture(at: place).map { museum.art.shape($0) } ?? 1 }
    private func box(_ place: Int) -> CGRect { plan.box(shape(place) ?? 1) }
    /// There's nothing to step up to at a door.
    private func close(_ place: Int) -> CGRect { shape(place).map { plan.close($0) } ?? box(place) }
    private func mix(_ a: CGRect, _ b: CGRect, _ part: Double) -> CGRect {
        CGRect(x: a.minX + (b.minX - a.minX) * part, y: a.minY + (b.minY - a.minY) * part, width: a.width + (b.width - a.width) * part, height: a.height + (b.height - a.height) * part)
    }

    /// A door is painted like the first picture behind it.
    private func paint(_ place: Int) -> SIMD3<Double> {
        Look.wall(museum.gallery?.picture(at: Round.isDoor(place) ? place + 1 : place))
    }
}

/// Nearer things move more when the phone tips, and things through a door move the other way.
struct Leaning: ViewModifier {
    let tilt: Tilt
    let depth: CGFloat
    func body(content: Content) -> some View { content.offset(x: tilt.lean.x * depth, y: tilt.lean.y * depth * 0.4) }
}

/// Plaster, skirting board and floor, with nobody's lamp on.
struct Paint: View {
    let wall: SIMD3<Double>
    let plan: Plan

    var body: some View {
        ZStack(alignment: .topLeading) {
            Look.color(wall * 0.31 + SIMD3(0, 0.008, 0.03))
            LinearGradient(colors: [.black.opacity(0.34), .clear, .black.opacity(0.12)], startPoint: .top, endPoint: .bottom).frame(height: plan.floor)
            Rectangle().fill(.black.opacity(0.36)).frame(height: 9).offset(y: plan.floor - 9)
            Rectangle().fill(.white.opacity(0.07)).frame(height: 1).offset(y: plan.floor - 10)
            boards.offset(y: plan.floor)
            if let plaster = Look.plaster {
                Image(decorative: plaster, scale: 3).resizable(resizingMode: .tile).blendMode(.overlay).opacity(0.1)
            }
        }
        .frame(width: plan.size.width, height: plan.size.height, alignment: .topLeading)
    }

    /// These aren't a Canvas. Once you'd been right up to a picture and come back, one of those only drew as much of the floor as you could see from there, and across a whole iPad you could see where it was joined.
    private var boards: some View {
        let deep = plan.size.height - plan.floor
        return ZStack(alignment: .topLeading) {
            LinearGradient(colors: [Look.boards, Color(rgb: 0x120c0a)], startPoint: .top, endPoint: .bottom)
            ForEach(1..<5, id: \.self) { Rectangle().fill(.black.opacity(0.4)).frame(height: 1).offset(y: deep * pow(Double($0) / 5, 1.35)) }
        }
        .frame(width: plan.size.width, height: deep)
    }
}

/// One picture on the wall: its lamp, its light and its frame.
struct Hanging: View {
    let place: Int
    let museum: Museum
    let senses: Senses
    let plan: Plan
    /// How far up to it you've stepped.
    var away = 0.0

    var body: some View {
        let picture = museum.gallery?.picture(at: place), shape = picture.map { museum.art.shape($0) } ?? 1, box = plan.box(shape), to = plan.close(shape), lit = museum.lit(place)
        ZStack(alignment: .topLeading) {
            Group {
                let light = Lamplight(wall: Look.wall(picture), box: box, plan: plan)
                if let lying = plan.lying { light.mask(alignment: .topLeading) { lying.spread } } else { light }
            }
            .opacity(lit ? 1 : 0)
            Lamp(width: plan.lamp(box), lit: lit, asks: museum.asking && place == museum.stop, still: museum.still)
                // Up close, a tall picture's lamp is behind the phone's camera. The light's still there, and the brass isn't.
                .opacity(to.minY - (Plan.frame + 15) * to.width / box.width < plan.top - 4 ? 1 - away : 1).position(x: box.midX, y: box.minY - Plan.frame - 25)
            Frame(picture: picture, museum: museum, senses: senses, lit: lit, size: box.size)
                .frame(width: box.width + Plan.frame * 2, height: box.height + Plan.frame * 2)
                .offset(x: box.minX - Plan.frame, y: box.minY - Plan.frame)
        }
        .frame(width: plan.size.width, height: plan.size.height, alignment: .topLeading)
        .animation(museum.still ? .easeOut(duration: 0.4) : .lamp(lit), value: lit)
    }
}

/// The label under it, once there's light to read it by.
struct Labelled: View {
    let place: Int
    let museum: Museum
    let plan: Plan

    var body: some View {
        if !Round.isDoor(place), let picture = museum.gallery?.picture(at: place) {
            let box = plan.box(museum.art.shape(picture)), shown = museum.labelled(place), top = box.maxY + Plan.frame + 22
            ZStack(alignment: .topLeading) {
                Color.clear
                // In line with the frame, unless it's too long for that. On a phone's bit of wall it always is.
                Label(picture: picture, width: plan.size.roomy ? min(plan.hanging.width, 520) : plan.hanging.width, room: plan.speechBottom - plan.speech - top - 8)
                    .alignmentGuide(.leading) { label in -max(plan.inner.minX, min(box.minX - Plan.frame, plan.inner.maxX - label.width)) }
            }
                .frame(width: plan.size.width, height: plan.size.height)
                .offset(y: top)
                .opacity(shown ? 1 : 0)
                .animation(.easeOut(duration: 0.4), value: shown)
        }
    }
}

/// What one small brass lamp does to a painted wall and a wooden floor.
struct Lamplight: View {
    let wall: SIMD3<Double>
    let box: CGRect
    let plan: Plan

    private static func fall(_ color: SIMD3<Double>, _ strength: Double) -> Gradient {
        Gradient(stops: (0...12).map { i in
            let d = Double(i) / 12 * 1.9
            return .init(color: Look.color(color).opacity(strength * exp(-1.25 * d * d) * (i == 12 ? 0 : 1)), location: Double(i) / 12)
        })
    }

    var body: some View {
        let reach = CGSize(width: plan.size.width * 1.15, height: max(box.height * 1.05, plan.size.height * 0.42))
        ZStack(alignment: .topLeading) {
            EllipticalGradient(gradient: Self.fall(wall * 1.6 + 0.012, 0.94), center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5)
                .frame(width: reach.width * 1.62, height: reach.height * 1.68)
                .position(x: box.midX, y: box.midY - 20)
            EllipticalGradient(gradient: Self.fall(SIMD3(1, 0.66, 0.26), 0.3), center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5)
                .frame(width: plan.size.width * 1.7, height: 420)
                .position(x: box.midX, y: box.minY - 26)
                .blendMode(.plusLighter)
        }
        .frame(width: plan.size.width, height: plan.floor - 9, alignment: .topLeading)
        .clipped()
        .overlay(alignment: .bottom) {
            EllipticalGradient(gradient: Self.fall(SIMD3(0.62, 0.42, 0.26), 0.42), center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5)
                .frame(width: plan.size.width * 1.5, height: (plan.size.height - plan.floor) * 2.2)
                .offset(x: plan.hanging.midX - plan.size.width / 2)
                .frame(width: plan.size.width, height: plan.size.height - plan.floor, alignment: .center)
                .clipped()
                .blendMode(.plusLighter)
                .offset(y: plan.size.height - plan.floor + 9)
        }
        .allowsHitTesting(false)
    }
}

struct Lamp: View {
    let width: CGFloat
    let lit: Bool
    /// It could do with somebody turning it on.
    var asks = false
    var still = false

    var body: some View {
        VStack(spacing: 0) {
            Rectangle().fill(Look.brass.opacity(0.75)).frame(width: 3, height: 12).brightness(lit ? 0 : -0.3)
            RoundedRectangle(cornerRadius: 1.5).fill(LinearGradient(colors: [Look.gilt, Look.brass, Color(rgb: 0x8a6a34)], startPoint: .top, endPoint: .bottom)).frame(width: width, height: 8)
                .brightness(lit ? 0 : -0.3)
                .overlay { if asks { Glint(width: width, still: still).transition(.opacity) } }
            Rectangle().fill(Look.bulb).frame(width: width - 10, height: 2).opacity(lit ? 1 : 0).shadow(color: Look.bulb.opacity(0.9), radius: 7, y: 3)
        }
        .animation(.easeInOut(duration: 0.4), value: asks)
        .accessibilityHidden(true)
    }
}

/// The light from somewhere else, running along the brass.
private struct Glint: View {
    let width: CGFloat
    let still: Bool

    var body: some View {
        TimelineView(.animation(paused: still)) { time in
            let part = time.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 1.5) / 1.5
            let along = still ? 0.5 : min(1, part / 0.7) * 1.5 - 0.25
            ZStack {
                RoundedRectangle(cornerRadius: 1.5).fill(Look.brass.opacity(0.7))
                Rectangle().fill(LinearGradient(colors: [.clear, Color(rgb: 0xfff6dc), .clear], startPoint: .leading, endPoint: .trailing)).frame(width: width * 0.36).position(x: width * along, y: 4)
            }
            .frame(width: width, height: 8)
            .clipShape(RoundedRectangle(cornerRadius: 1.5))
            .shadow(color: Look.bulb.opacity(0.5), radius: 6)
        }
    }
}

/// Dark wood, a thin line of gilt, and the whole picture.
struct Frame: View {
    let picture: Picture?
    let museum: Museum
    let senses: Senses
    let lit: Bool
    let size: CGSize

    var body: some View {
        ZStack {
            Rectangle().fill(.black.opacity(lit ? 0.62 : 0.36)).blur(radius: 12).offset(y: 12).modifier(Leaning(tilt: senses.tilt, depth: -8))
            Rectangle().fill(Look.wood)
            Rectangle().strokeBorder(Look.edge, lineWidth: 1.5)
            Rectangle().strokeBorder(Look.gilt, lineWidth: 1).padding(Plan.frame - 3)
            ZStack {
                Color(rgb: 0x14100e)
                if let picture {
                    if let still = museum.art.still(picture) {
                        Image(decorative: still, scale: 1).resizable().interpolation(.high).aspectRatio(picture.shape, contentMode: .fit).transition(.opacity)
                    }
                    if lit, museum.moving(picture), let film = museum.art.film(picture) { Moving(film: film).transition(.opacity) }
                }
            }
            .frame(width: size.width, height: size.height)
            Rectangle().fill(Color(rgb: 0x04050a).opacity(lit ? 0 : 0.7))
        }
    }
}

/// The card on the wall. The name, and who made it.
struct Label: View {
    let picture: Picture
    let width: CGFloat
    /// How far down it can go before it's in the way of what he's saying. If nobody says, it's his words that make room.
    var room: CGFloat?
    var body: some View {
        // With a year after it the maker can take two lines, and on a small phone the lettering comes down to fit.
        if let room, picture.when != nil {
            ViewThatFits(in: .vertical) { card(1); card(0.85); card(0.7) }.frame(height: max(0, room), alignment: .topLeading)
        } else { card(1) }
    }

    private func card(_ scale: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(picture.name).font(Look.bold((picture.name.count > 20 ? 18 : 21) * scale)).foregroundStyle(Look.ink).lineLimit(2).minimumScaleFactor(0.7)
            if !picture.made.isEmpty {
                Text(picture.made).font(Look.medium(17 * scale)).foregroundStyle(Look.pencil).lineLimit(picture.when == nil && room != nil ? 1 : 2).minimumScaleFactor(0.7)
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 9)
        // Lit from above, like everything else on the wall.
        .background { Rectangle().fill(LinearGradient(colors: [Color(rgb: 0xfdf3dd), Color(rgb: 0xf0e2c8)], startPoint: .top, endPoint: .bottom)).shadow(color: .black.opacity(0.4), radius: 4, x: 1, y: 3) }
        .frame(maxWidth: width, alignment: .leading)
        .fixedSize(horizontal: false, vertical: true)
        .dynamicTypeSize(...DynamicTypeSize.xxLarge) // it comes in any size you like once you step up to it
    }
}

/// The way through to the next room, with its number over it, its first picture waiting in the dark, and a sign to read while he waits for you.
struct Doorway: View {
    let place: Int
    let museum: Museum
    let senses: Senses
    let plan: Plan

    var body: some View {
        let next = museum.gallery?.picture(at: place + 1), number = museum.gallery?.room(at: place).number
        let opening = plan.doorway, top = opening.minY, wall = Look.wall(next)
        ZStack(alignment: .topLeading) {
            Text(number.map(String.init) ?? " ")
                .font(.custom("Jost-Bold", fixedSize: min(104, (top - plan.top) * 0.62)))
                .foregroundStyle(LinearGradient(colors: [Look.gilt, Look.brass], startPoint: .top, endPoint: .bottom))
                .shadow(color: .black.opacity(0.5), radius: 5, y: 4)
                .frame(width: opening.width, height: top - plan.top - 12)
                .offset(x: opening.minX, y: plan.top)
            ZStack {
                Rectangle().fill(Look.wood).shadow(color: .black.opacity(0.5), radius: 14, y: 6)
                Rectangle().strokeBorder(Look.edge, lineWidth: 1.5)
                Rectangle().strokeBorder(Look.gilt.opacity(0.8), lineWidth: 1).padding(8)
                beyond(next, wall: wall).padding([.horizontal, .top], 11)
            }
            .frame(width: opening.width, height: opening.height + 20) // the frame goes on into the floor
            .frame(height: opening.height, alignment: .top)
            .mask(Rectangle().padding([.horizontal, .top], -40))
            .offset(x: opening.minX, y: top)
            if let sign = museum.sign(at: place) {
                Signpost(sign: sign, place: place, museum: museum, plan: plan).modifier(Leaning(tilt: senses.tilt, depth: 4))
            }
        }
        .frame(width: plan.size.width, height: plan.size.height, alignment: .topLeading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(number.map { "The door to room \($0)" } ?? "A door")
    }

    /// The next room from here: smaller, darker, and one lamp's worth of light left on.
    private func beyond(_ next: Picture?, wall: SIMD3<Double>) -> some View {
        GeometryReader { space in
            let size = CGSize(width: space.size.width, height: space.size.height - 20), skirting = size.height * 0.63, inset = size.width * 0.16
            let shape = next?.shape ?? 1, tall = min(size.width * 0.44 / shape, skirting * 0.6), wide = tall * shape, middle = CGPoint(x: size.width / 2, y: skirting * 0.46)
            let far = [CGPoint(x: inset, y: skirting), CGPoint(x: size.width - inset, y: skirting)]
            ZStack(alignment: .topLeading) {
                Look.color(wall * 0.3)
                RadialGradient(colors: [Look.color(wall * 1.25 + SIMD3(0.09, 0.055, 0.02)), Look.color(wall * 0.72), Look.color(wall * 0.28)],
                               center: UnitPoint(x: 0.5, y: (middle.y - tall * 0.3) / skirting), startRadius: 0, endRadius: size.width * 0.62).frame(height: skirting)
                Path { side in // the two side walls, going away from you
                    side.addLines([.zero, CGPoint(x: inset, y: 0), far[0], CGPoint(x: 0, y: space.size.height)])
                    side.closeSubpath()
                    side.addLines([CGPoint(x: size.width, y: 0), CGPoint(x: size.width - inset, y: 0), far[1], CGPoint(x: size.width, y: space.size.height)])
                    side.closeSubpath()
                }.fill(Look.color(wall * 0.24))
                Path { floor in
                    floor.addLines(far + [CGPoint(x: size.width, y: space.size.height), CGPoint(x: 0, y: space.size.height)])
                    floor.closeSubpath()
                }.fill(LinearGradient(colors: [Color(rgb: 0x3a281f), Color(rgb: 0x17100d)], startPoint: UnitPoint(x: 0.5, y: 0.6), endPoint: .bottom))
                Rectangle().fill(.black.opacity(0.6)).frame(width: size.width - inset * 2, height: 4).offset(x: inset, y: skirting - 2)
            }
            ZStack {
                Rectangle().fill(Look.wood)
                Rectangle().strokeBorder(Look.gilt.opacity(0.8), lineWidth: 0.7).padding(3)
                if let next, let still = museum.art.still(next) { Image(decorative: still, scale: 1).resizable().interpolation(.high).padding(4.5) }
            }
            .frame(width: wide + 9, height: tall + 9)
            .shadow(color: .black.opacity(0.5), radius: 6, y: 5)
            .overlay(Color.black.opacity(0.22))
            .position(middle)
            .modifier(Leaning(tilt: senses.tilt, depth: -7))
            Capsule().fill(Look.brass).frame(width: max(24, wide * 0.36), height: 3).position(x: middle.x, y: middle.y - tall / 2 - 13).modifier(Leaning(tilt: senses.tilt, depth: -7))
        }
        .clipped()
    }
}
