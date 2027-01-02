import AVFoundation
import Observation
import SwiftUI
import UIKit

/// Don't Wake the Owl. Stand the phone on a shelf and creep up on him from the far wall.
/// He sleeps while the music box plays. When it stops his lamp comes on, and nobody had better be moving.
struct Perch: View {
    let onDone: () -> Void
    @State private var shift: Shift
    @State private var pieces: Sitter.Pieces?
    @State private var breeze = Breeze()
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.scenePhase) private var phase

    init(folder: URL, onDone: @escaping () -> Void) {
        self.onDone = onDone
        _shift = State(initialValue: Shift(band: Band(folder: folder.appendingPathComponent("Sounds", isDirectory: true))))
        _pieces = State(initialValue: Sitter.Pieces(folder.appendingPathComponent("Guard.png")))
    }

    var body: some View {
        GeometryReader { space in
            let spot = Spot(size: space.glass, top: max(Look.ceiling, space.safeAreaInsets.top), bottom: space.safeAreaInsets.bottom, clear: space.clear)
            ZStack(alignment: .topLeading) {
                TimelineView(.animation) { _ in room(spot, shift.sight(at: CACurrentMediaTime(), still: still)) }
                Poke { shift.touched() }.accessibilityHidden(true)
                if shift.part == .asleep { him }
                words(spot)
                buttons(spot)
            }
            .frame(width: spot.size.width, height: spot.size.height, alignment: .topLeading)
            .ignoresSafeArea()
        }
        .background(Color.black)
        .accessibilityElement(children: .contain)
        .onChange(of: still, initial: true) { breeze.calm = still }
        .onChange(of: phase) {
            switch phase {
            case .active: shift.begin()
            case .inactive: shift.lookAway()
            default: shift.leave()
            }
        }
        .task { await shift.run() }
        .onDisappear { shift.leave() }
    }

    /// All there is of him in the dark for anybody who's listening instead of looking.
    private var him: some View {
        Color.clear
            .allowsHitTesting(false)
            .accessibilityElement()
            .accessibilityLabel(shift.awake ? "The owl, awake" : "The owl, asleep")
            .accessibilityHint("Touch him before he wakes up")
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { shift.touched() }
    }

    // MARK: Him, his lamp and his wall

    private static let wall = SIMD3<Double>(0x1c, 0x2c, 0x61) / 255

    private func room(_ spot: Spot, _ sight: Shift.Sight) -> some View {
        ZStack(alignment: .topLeading) {
            Paint(wall: Self.wall, plan: spot.plan)
            Lamplight(wall: Self.wall * 1.08, box: spot.glow, plan: spot.plan).opacity(sight.light)
            Color(rgb: 0x030409).opacity(0.93 * (1 - min(1, sight.light)))
            lamp(spot, sight.light)
            if let pieces {
                Sitter(pieces: pieces, square: spot.square, sight: sight)
                    .offset(x: spot.owl.minX, y: spot.owl.minY)
                    .frame(width: spot.size.width, height: spot.size.height, alignment: .topLeading) // he's wider than the phone, and nothing else is
            }
            Air(scene: AirScene(size: spot.size, floor: spot.plan.floor, you: 0, hung: [
                .init(place: 0, box: CGRect(x: -999, y: -999, width: 1, height: 1), bulb: CGPoint(x: spot.bulb.x, y: spot.bulb.y), half: spot.bar / 2 - 6, lit: sight.face.lamp, wall: Self.wall, still: nil, dim: sight.dim)
            ]), breeze: breeze)
        }
        .frame(width: spot.size.width, height: spot.size.height, alignment: .topLeading)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private func lamp(_ spot: Spot, _ light: Double) -> some View {
        VStack(spacing: 0) {
            Rectangle().fill(Look.brass.opacity(0.75)).frame(width: 5, height: 18)
            RoundedRectangle(cornerRadius: 2.5).fill(LinearGradient(colors: [Look.gilt, Look.brass, Color(rgb: 0x8a6a34)], startPoint: .top, endPoint: .bottom)).frame(width: spot.bar, height: 14)
            Rectangle().fill(Look.bulb).frame(width: spot.bar - 14, height: 4).opacity(light).shadow(color: Look.bulb.opacity(0.9 * light), radius: 12, y: 4)
        }
        .brightness(-0.42 * (1 - min(1, light)))
        .position(x: spot.bulb.x, y: spot.bulb.y - 18)
    }

    // MARK: What he says, and what you say back

    private func words(_ spot: Spot) -> some View {
        ZStack(alignment: .topLeading) {
            if let line = shift.line {
                Spoken(text: line, size: shift.part == .hello ? 21 : 24, still: still).id(line).transition(.opacity)
            }
        }
        .frame(width: spot.words.width, height: spot.words.height, alignment: .topLeading)
        .offset(x: spot.words.minX, y: spot.words.minY)
        .animation(.easeInOut(duration: 0.3), value: shift.line)
        .allowsHitTesting(false)
    }

    private func buttons(_ spot: Spot) -> some View {
        let foot = spot.size.height - max(spot.bottom, 16) - 42
        return ZStack(alignment: .topLeading) {
            if shift.idle {
                Button { shift.goodnight() } label: {
                    Text("goodnight").font(Look.bold(20, .body)).foregroundStyle(Look.ink).padding(.horizontal, 26).frame(minHeight: 54).background(Look.cream, in: Capsule())
                }
                .accessibilityLabel("Goodnight")
                .accessibilityHint("He goes to sleep in eight seconds. " + Shift.rules.joined(separator: " "))
                .position(x: spot.clear.midX, y: foot)
                .transition(.opacity)
                if shift.faint {
                    HStack(spacing: 8) { Image(systemName: "speaker.wave.3.fill").font(.system(size: 14, weight: .semibold)); Text("turn me up. they’ll need to hear me.") }
                        .font(Look.medium(16, .subheadline)).foregroundStyle(Look.cream)
                        .padding(.horizontal, 16).frame(minHeight: 36).background(Color(rgb: 0x05060d).opacity(0.72), in: Capsule())
                        .position(x: spot.clear.midX, y: foot - 56)
                        .allowsHitTesting(false)
                        .transition(.opacity)
                }
            }
            // Once he's asleep there's only one way to leave him.
            if shift.idle || shift.part == .goodnight {
                Button(action: onDone) {
                    Image(systemName: "xmark").font(.system(size: 18, weight: .semibold)).foregroundStyle(Look.cream.opacity(0.75)).frame(width: 48, height: 48).contentShape(Rectangle())
                }
                .accessibilityLabel("Back to the museum")
                .position(x: spot.clear.maxX - 34, y: spot.words.minY + 14)
                .transition(.opacity)
            }
        }
        .buttonStyle(Pressed())
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
        .animation(.easeOut(duration: 0.3), value: shift.idle)
        .animation(.easeOut(duration: 0.3), value: shift.part)
        .animation(.easeOut(duration: 0.3), value: shift.faint)
    }

    /// Where everything goes, for any phone.
    struct Spot {
        let size: CGSize, top: CGFloat, bottom: CGFloat
        /// The part of the glass there's nothing over. His wall and his shoulders go on past this, and that's all that does.
        let clear: CGRect
        /// One of his thirty-two squares, and he's as big as the phone will take.
        var square: CGFloat { min(clear.width / 20, (size.height - top - 168) / 30).rounded(.down) }
        var owl: CGRect { CGRect(x: (clear.midX - square * 16).rounded(), y: size.height - square * 32, width: square * 32, height: square * 32) }
        /// The top of his head is two squares down.
        var bulb: CGPoint { CGPoint(x: clear.midX, y: owl.minY + square * 2 - 26) }
        var bar: CGFloat { (clear.width * 0.4).rounded() }
        var glow: CGRect { CGRect(x: clear.minX, y: bulb.y + 26, width: clear.width, height: size.height * 0.52) }
        var words: CGRect { CGRect(x: plan.inner.minX, y: top + 8, width: plan.inner.width - 40, height: bulb.y - 40 - top) }
        var plan: Plan { Plan(size: size, top: top, bottom: bottom, type: 1, clear: clear) }
    }
}

/// Every finger that lands on him, the moment it lands, however quickly it's gone again.
private struct Poke: UIViewRepresentable {
    let poked: () -> Void
    func makeUIView(context: Context) -> Glass { Glass() }
    func updateUIView(_ glass: Glass, context: Context) { glass.poked = poked }

    final class Glass: UIView {
        var poked: () -> Void = {}
        init() {
            super.init(frame: .zero)
            isMultipleTouchEnabled = true
        }
        @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }
        /// Whatever he's sitting inside doesn't get to join in.
        override func gestureRecognizerShouldBegin(_ gesture: UIGestureRecognizer) -> Bool { false }
        override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) { poked() }
    }
}

/// Him, close up, in three pieces, so his head can turn and his eyes can move.
struct Sitter: View {
    let pieces: Pieces
    let square: CGFloat
    let sight: Shift.Sight

    struct Pieces {
        let head: CGImage?, body: CGImage?, frames: CGImage?
        /// The four by four squares behind each half of his glasses.
        static let lenses = [11, 18]

        /// Lit from above, like everything else in here. The squares behind his glasses are left empty.
        init?(_ file: URL) {
            guard let all = Look.sprite(file).flatMap(Squares.init) else { return nil }
            func lens(_ row: Int, _ column: Int) -> Bool { (12...15).contains(row) && Self.lenses.contains { ($0..<$0 + 4).contains(column) } }
            let shaded = all.changed { row, _, color in Self.shade(color, 1.05 - 0.013 * Double(max(0, row - 4))) }
            head = shaded.kept { row, column, _ in row <= 20 && !lens(row, column) }.image()
            body = shaded.kept { row, _, _ in row > 20 }.image()
            frames = all.kept { row, _, color in (11...16).contains(row) && color == 0xd19a54 }.image()
        }

        private static func shade(_ color: UInt32, _ much: Double) -> UInt32 {
            func part(_ shift: UInt32, _ tint: Double) -> UInt32 { UInt32(min(255, Double((color >> shift) & 255) * much * tint)) << shift }
            return part(16, 1.02) | part(8, 1) | part(0, 0.95)
        }
    }

    var body: some View {
        let light = min(1, sight.light), night = SIMD3(0.07, 0.066, 0.10) + 0.10 * sight.glow, turned = sight.face.head < 0
        let tone = Look.color(night + (1 - night) * light), side = square * 32
        ZStack(alignment: .topLeading) {
            piece(pieces.body, side).colorMultiply(tone)
            ZStack(alignment: .topLeading) {
                piece(pieces.head, side).colorMultiply(tone)
                // In the dark it's his glasses you see, and the music's what lights them.
                piece(pieces.frames, side).colorMultiply(Color(white: 0.2 + 0.55 * sight.glow)).opacity(1 - light)
                ForEach(0..<2) { i in
                    // His left is whoever's looking at him's left.
                    eye((turned ? 1 - i : i) == 0 ? sight.face.left : sight.face.right, turned ? 2 - sight.face.eyes : sight.face.eyes, tone)
                        .offset(x: CGFloat(Pieces.lenses[i]) * square, y: 12 * square)
                }
            }
            .scaleEffect(x: turned ? -1 : 1, y: 1)
            .offset(y: CGFloat(sight.sink) * square)
        }
        .frame(width: side, height: side, alignment: .topLeading)
        .offset(y: CGFloat(-sight.hop) * square)
    }

    private func piece(_ image: CGImage?, _ side: CGFloat) -> some View {
        Group { if let image { Image(decorative: image, scale: 1).resizable().interpolation(.none) } }.frame(width: side, height: side)
    }

    /// His eyes don't need a lamp. His eyelids do.
    private func eye(_ lid: Night.Lid, _ from: Int, _ tone: Color) -> some View {
        ZStack(alignment: .topLeading) {
            if lid != .shut {
                Rectangle().fill(Color(white: 0.97))
                Rectangle().fill(.black).frame(width: square * 2).offset(x: CGFloat(from) * square)
            }
            if lid != .open {
                VStack(spacing: 0) {
                    Rectangle().fill(Color(rgb: 0xeeb78c)).frame(height: square * (lid == .shut ? 2 : 1))
                    Rectangle().fill(Color(rgb: 0x5d3500)).frame(height: square)
                    if lid == .shut { Rectangle().fill(Color(rgb: 0xeeb78c)).frame(height: square) }
                }
                .colorMultiply(tone)
            }
        }
        .frame(width: square * 4, height: square * 4, alignment: .topLeading)
    }
}
