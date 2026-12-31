#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import SwiftUI

extension LookUp {
    /// Desk Bell Choir. Your bells and nobody else's. While the television plays the tune they're dark, and then it's your turn.
    struct Bells: View {
        let usher: Usher
        let yours: [Int]
        let how: Part.Bells
        let spot: Spot
        let still: Bool

        var body: some View {
            let places = Self.places(yours.count, spot)
            ZStack(alignment: .topLeading) {
                TimelineView(.animation(minimumInterval: 1 / 60)) { _ in
                    let now = CACurrentMediaTime()
                    ZStack(alignment: .topLeading) {
                        ForEach(Array(zip(yours, places)), id: \.0) { bell, place in
                            let age = now - (usher.rung[bell] ?? -99)
                            Brassy(tint: LookUp.tints[bell % 6], letter: ArcadeEngine.bellNoteNames[bell % 6], lit: how == .ring || how == .lovely ? 1 : how == .quiet ? 0.45 : 0.14, rings: Shine.struck(age, lasts: 0.35), down: usher.held.contains(bell),
                                   swings: still || age > 1.4 ? 0 : sin(age * 34) * exp(-age * 3.4) * 2.4, size: place.size)
                                .position(x: place.midX, y: place.midY)
                        }
                    }
                }
                .allowsHitTesting(false)
                .accessibilityHidden(true)
                Thumbs(spot: spot, spare: [spot.top(to: spot.way.maxY)] + (how == .quiet ? [foot] : []), land: { finger, point, _ in
                    guard let bell = nearest(point, places) else { return }
                    down[finger] = bell
                    usher.push(bell)
                }, lift: { finger in if let bell = down.removeValue(forKey: finger) { usher.letGo(bell) } })
                .accessibilityHidden(true)
                .across(spot)
                words.frame(width: foot.width, height: foot.height).offset(x: foot.minX, y: foot.minY)
                ForEach(Array(zip(yours, places)), id: \.0) { bell, place in
                    Color.clear.frame(width: place.width, height: place.height)
                        .accessibilityElement()
                        .accessibilityLabel("The \(ArcadeEngine.bellNoteNames[bell % 6]) bell")
                        .accessibilityAddTraits(.isButton)
                        .accessibilityAction { usher.push(bell); usher.letGo(bell) }
                        .offset(x: place.minX, y: place.minY)
                        .allowsHitTesting(false)
                }
            }
            .animation(.easeInOut(duration: 0.35), value: how)
        }

        @State private var down: [Int: Int] = [:]

        /// If you've only got the one, it's anywhere at all.
        private func nearest(_ point: CGPoint, _ places: [CGRect]) -> Int? {
            if yours.count == 1 { return yours[0] }
            return zip(yours, places).filter { $0.1.insetBy(dx: -10, dy: -10).contains(point) }.min { hypot($0.1.midX - point.x, $0.1.midY - point.y) < hypot($1.1.midX - point.x, $1.1.midY - point.y) }?.0
        }

        private var foot: CGRect {
            let tall: CGFloat = 92
            return CGRect(x: spot.margin, y: spot.size.height - max(spot.bottom, 12) - tall, width: spot.size.width - spot.margin * 2, height: tall)
        }

        @ViewBuilder private var words: some View {
            ZStack {
                if how == .quiet {
                    Button(action: usher.press) { Capsuled(text: usher.part.button?.says ?? "") }.buttonStyle(Pressed()).transition(.opacity)
                } else {
                    Text(says).font(Look.bold(40, .largeTitle)).foregroundStyle(usher.part.bright ? Look.ink : Look.cream).lineLimit(1).minimumScaleFactor(0.5)
                        .shadow(color: .black.opacity(usher.part.bright ? 0 : 0.5), radius: 8)
                        .id(says).transition(.opacity)
                }
            }
            .dynamicTypeSize(...DynamicTypeSize.accessibility1)
        }
        private var says: String {
            switch how {
            case .quiet: ""
            case .listen: "listen."
            case .ring: "your turn."
            case .lovely: "lovely."
            case .oops: "not quite."
            }
        }

        /// One's as big as the phone. More of them share it out.
        static func places(_ count: Int, _ spot: Spot) -> [CGRect] {
            let top = spot.way.maxY + 2, tall = spot.size.height - top - max(spot.bottom, 12) - 96, wide = spot.size.width
            let rows: [Int] = switch count { case ...1: [1]; case 2: [1, 1]; case 3: [1, 2]; case 4: [2, 2]; case 5: [2, 1, 2]; default: [2, 2, 2] }
            // There's a bit of air round a bell, and that can hang over the edge.
            let high = tall / CGFloat(rows.count), side = min(rows.contains(2) ? wide / 2 - 14 : wide * 1.16, high * 1.16)
            return rows.enumerated().flatMap { row, many in
                (0..<many).map { i in
                    let x = many == 1 ? wide / 2 : wide * (i == 0 ? 0.265 : 0.735)
                    return CGRect(x: x - side / 2, y: top + high * CGFloat(row) + (high - side / 1.16) / 2, width: side, height: side / 1.16)
                }
            }
        }
    }

    /// The kind there'd be on a desk, with a button on top that goes down.
    private struct Brassy: View {
        let tint: UInt32
        let letter: String
        /// How much light there is to see it by, and how much of its own it's giving off.
        let lit: Double, rings: Double
        let down: Bool
        let swings: Double
        let size: CGSize

        var body: some View {
            let w = size.width, h = size.height, color = Color(rgb: tint), bright = min(1, lit + rings)
            ZStack {
                // What it throws on the wall.
                Ellipse().fill(EllipticalGradient(colors: [color, color.opacity(0.3), .clear], center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5)).frame(width: w * 1.3, height: h * 1.3).opacity(0.42 * lit + 0.58 * rings)
                Ellipse().fill(.black.opacity(0.5)).frame(width: w * 0.8, height: h * 0.12).offset(y: h * 0.41)
                ZStack {
                    // It's drawn in the dark and in the light, and it's always somewhere in between.
                    both(bright) { Button(tint: tint, bright: $0, size: size).equatable() }.offset(y: down ? h * 0.05 : 0).animation(.easeOut(duration: 0.05), value: down)
                    both(bright) { Shell(tint: tint, letter: letter, bright: $0, size: size).equatable() }
                    Dome().fill(RadialGradient(colors: [color, .clear], center: UnitPoint(x: 0.5, y: 0.8), startRadius: 0, endRadius: w * 0.5)).opacity(0.6 * rings + 0.12 * lit)
                }
                .rotationEffect(.degrees(swings), anchor: UnitPoint(x: 0.5, y: 0.85))
            }
            .frame(width: w, height: h)
        }

        private func both(_ bright: Double, @ViewBuilder _ one: (Double) -> some View) -> some View {
            ZStack { one(0); one(1).compositingGroup().opacity(bright) }
        }

        /// The stalk, and the bit you press. It's the colour the television gives that bell.
        private struct Button: View, Equatable {
            let tint: UInt32, bright: Double
            let size: CGSize
            var body: some View {
                let w = size.width, h = size.height, top = bright > 0.5 ? tint : Horse.mix(tint, 0x0c0a0c, 0.72)
                ZStack {
                    Rectangle().fill(Brassy.brass(0x8a6a34, tint, bright)).frame(width: w * 0.056, height: h * 0.16).offset(y: h * -0.29)
                    Ellipse().fill(Color(rgb: Horse.mix(top, 0, 0.45))).frame(width: w * 0.23, height: h * 0.105).offset(y: h * -0.3745)
                    Ellipse().fill(LinearGradient(colors: [Color(rgb: Horse.mix(top, 0xffffff, 0.3 * bright)), Color(rgb: top)], startPoint: .top, endPoint: .bottom)).frame(width: w * 0.23, height: h * 0.105).offset(y: h * -0.3925)
                }
                .frame(width: w, height: h)
            }
        }

        private struct Shell: View, Equatable {
            let tint: UInt32, letter: String, bright: Double
            let size: CGSize
            var body: some View {
                let w = size.width, h = size.height
                func brass(_ value: UInt32) -> Color { Brassy.brass(value, tint, bright) }
                return ZStack {
                    Ellipse().fill(brass(0x5f431b)).frame(width: w * 0.82, height: h * 0.15).offset(y: h * 0.357)
                    Ellipse().fill(LinearGradient(colors: [brass(0x9a7534), brass(0xd9b56c), brass(0x7a5a26)], startPoint: .leading, endPoint: .trailing)).frame(width: w * 0.82, height: h * 0.15).offset(y: h * 0.335)
                    Dome().fill(LinearGradient(stops: [.init(color: brass(0x6d4d1e), location: 0.14), .init(color: brass(0xc99c4c), location: 0.26), .init(color: brass(0xffefc6), location: 0.36), .init(color: brass(0xd9b063), location: 0.48), .init(color: brass(0x96702f), location: 0.68), .init(color: brass(0x5a3f18), location: 0.82), .init(color: brass(0x94703a), location: 0.86)], startPoint: .leading, endPoint: .trailing))
                    // It's shiny, so there's a bit of the room in it: the ceiling, the dark across the other side, and the desk.
                    Dome().fill(LinearGradient(stops: [.init(color: .white.opacity(0.5), location: 0.2), .init(color: .white.opacity(0.08), location: 0.42), .init(color: .black.opacity(0.3), location: 0.6), .init(color: .black.opacity(0.06), location: 0.72), .init(color: Color(rgb: 0xffe2a4).opacity(0.5), location: 0.86)], startPoint: .top, endPoint: .bottom)).opacity(0.25 + 0.75 * bright)
                    Dome.Lip().stroke(brass(0xffe9b8), style: StrokeStyle(lineWidth: h * 0.012, lineCap: .round)).opacity(0.9)
                    Ellipse().fill(LinearGradient(colors: [.white.opacity(0.95), .white.opacity(0.1)], startPoint: .top, endPoint: .bottom)).frame(width: w * 0.075, height: h * 0.2).rotationEffect(.degrees(24)).offset(x: w * -0.205, y: h * -0.07).opacity(0.12 + 0.7 * bright)
                    Text(letter).font(.custom("Jost-Bold", fixedSize: h * 0.14)).foregroundStyle(Color(rgb: 0x2a1a08).opacity(0.4 + 0.5 * bright)).offset(x: w * 0.02, y: h * 0.18)
                }
                .frame(width: w, height: h)
            }
        }

        private static func brass(_ value: UInt32, _ tint: UInt32, _ bright: Double) -> Color { Color(rgb: Horse.mix(0x0c0a0c, Horse.mix(value, tint, 0.05), 0.24 + 0.76 * bright)) }

        private struct Dome: Shape {
            func path(in box: CGRect) -> Path {
                func at(_ x: Double, _ y: Double) -> CGPoint { CGPoint(x: box.minX + box.width * x, y: box.minY + box.height * y) }
                return Path { path in
                    path.move(to: at(0.14, 0.79))
                    path.addCurve(to: at(0.5, 0.235), control1: at(0.135, 0.42), control2: at(0.27, 0.235))
                    path.addCurve(to: at(0.86, 0.79), control1: at(0.73, 0.235), control2: at(0.865, 0.42))
                    path.addQuadCurve(to: at(0.14, 0.79), control: at(0.5, 0.94))
                }
            }

            /// Round the bottom, where it's thickest.
            struct Lip: Shape {
                func path(in box: CGRect) -> Path {
                    Path { path in
                        path.move(to: CGPoint(x: box.minX + box.width * 0.145, y: box.minY + box.height * 0.785))
                        path.addQuadCurve(to: CGPoint(x: box.minX + box.width * 0.855, y: box.minY + box.height * 0.785), control: CGPoint(x: box.midX, y: box.minY + box.height * 0.935))
                    }
                }
            }
        }
    }
}
#endif
