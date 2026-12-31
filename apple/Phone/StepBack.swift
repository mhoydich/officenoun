import SwiftUI

/// In front of a picture, right up to it, and now one step back.
///
/// The front desk isn't a menu, and it isn't another sheet of paper. It's where you are if you step back from the wall: the night guard's chair, with the room you were in on one of his screens and the owl still going round in it.
/// Up has always meant closer in here, and down has always meant back. So it's the same finger and the same direction, and there's nothing new to learn. The room never closes, so you can't lose your place, and what's on its screen is the room itself.
/// Paper's for things you hold, like a map or a pass. This is for looking up from them.
struct StepBack<Place: View, Desk: View>: View {
    @Binding var back: Bool
    let still: Bool
    /// The way he's written the time takes more room for some people than others.
    let type: CGFloat
    let special: Bool
    /// You've come in here through a door, so there's a step to hear. If you've only looked up from the television, there isn't.
    var walked: () -> Bool = { false }
    /// Every so often on the way there, and the way back.
    var onStep: () -> Void = {}
    @ViewBuilder let place: (_ pull: @escaping (CGFloat) -> Void, _ letGo: @escaping (CGFloat) -> Void) -> Place
    @ViewBuilder let desk: (Counter) -> Desk
    /// Nought in the room, and one at the desk.
    @State private var part = 0.0
    /// There's no desk to be drawn, or found by anybody listening, until you've started back towards it.
    @State private var laid = false
    @State private var pulling = false
    /// On its way, one way or the other. You can send it back, and take hold of it once it's there.
    @State private var moving = false
    /// How far your finger had gone by then.
    @State private var gone: CGFloat = 0
    @State private var blink = 0.0
    @State private var turn = 0
    /// How fast it was going when you let go of it, in whole trips a second.
    @State private var flung = 0.0

    var body: some View {
        GeometryReader { space in
            let whole = space.glass
            let counter = Counter(size: whole, top: space.safeAreaInsets.top, bottom: space.safeAreaInsets.bottom, type: type, special: special, clear: space.clear)
            let slot = counter.slot, least = slot.width / max(1, whole.width), scale = 1 + (least - 1) * part
            ZStack(alignment: .topLeading) {
                Color.black
                if laid || back {
                    // It's one place, seen from further off. At nought the screen's as big as the phone.
                    desk(counter)
                        .frame(width: whole.width, height: whole.height, alignment: .topLeading)
                        .modifier(Distance(slot: slot, least: least, desk: true, part: part).ignoredByLayout())
                        .allowsHitTesting(back && !pulling)
                    Dusk(part: part).allowsHitTesting(false)
                }
                place({ pull($0, whole) }, { letGo($0, whole) })
                    // All of this goes out to the edges of the glass, and whatever's in it is told there aren't any. The room has to know, or the camera's in the picture.
                    .safeAreaPadding(space.safeAreaInsets)
                    .frame(width: whole.width, height: whole.height)
                    .clipShape(RoundedRectangle(cornerRadius: part == 0 ? 0 : ((space.safeAreaInsets.bottom > 0 ? 38 : 0) * (1 - part) + Counter.corner * part) / scale, style: .continuous))
                    .modifier(Distance(slot: slot, least: least, desk: false, part: part).ignoredByLayout())
                    .allowsHitTesting(!back)
                if back, part > 0.5 {
                    Button { go(false) } label: { Color.clear.contentShape(Rectangle()) }
                        .buttonStyle(.plain)
                        .frame(width: slot.width, height: slot.height)
                        .offset(x: slot.minX, y: slot.minY)
                        .accessibilityLabel("Back to the room")
                        .accessibilityHint("It’s on the screen in front of you. Swiping up takes you there too")
                        .accessibilitySortPriority(4)
                }
                Color.black.opacity(blink).allowsHitTesting(false)
            }
            .frame(width: whole.width, height: whole.height, alignment: .topLeading)
            .clipped()
            .modifier(Forward(on: back, scrolls: counter.scrolls, to: counter.rest.minY, moved: { forward($0, whole) }, ended: { ended($0, whole) }, dropped: { gone = 0; if pulling { go(true) } }))
            .ignoresSafeArea()
        }
        .onAppear { if back { (part, laid) = (1, true) } }
        // Somebody's asked for the desk by name, or there's somewhere else to be.
        .onChange(of: back) { settle(back) }
        .onChange(of: Int(part * 2.99)) { if !still, moving || pulling || walked() { onStep() } }
        .accessibilityAction(.escape) { if back { go(false) } }
    }

    /// Half the glass is all the way.
    private func share(_ move: CGFloat, _ size: CGSize) -> Double { min(1, max(0, Double(move / (size.height * 0.5)))) }

    private func pull(_ move: CGFloat, _ size: CGSize) {
        guard !still, !back else { return }
        guard !moving else { gone = move; return }
        if move > 0, !laid { laid = true }
        pulling = move > gone
        part = share(move - gone, size)
    }
    /// In the room, on the way back to the desk.
    private func letGo(_ thrown: CGFloat, _ size: CGSize) {
        gone = 0
        guard !back, pulling || ((still || moving) && thrown > 200) else {
            if !back, !moving, part == 0 { laid = false }
            return
        }
        if pulling { flung = (Double(thrown / (size.height * 0.5)) - part) * 4 }
        go(thrown > 200 || part > 0.5)
    }

    private func forward(_ move: DragGesture.Value, _ size: CGSize) {
        guard !still, back else { return }
        guard !moving else { gone = -move.translation.height; return }
        pulling = true
        part = 1 - share(max(0, -move.translation.height - max(14, gone)), size)
    }
    private func ended(_ move: DragGesture.Value, _ size: CGSize) {
        gone = 0
        guard back else { return }
        if pulling { flung = Double(move.velocity.height / (size.height * 0.5)) }
        go(move.predictedEndTranslation.height > -200)
    }

    private func go(_ to: Bool) {
        pulling = false
        if back == to { settle(to) } else { back = to }
    }

    private func settle(_ to: Bool) {
        if to { laid = true }
        guard !still else {
            // Nothing slides about. He shuts his eyes and it's the other one.
            withAnimation(.easeIn(duration: 0.12)) { blink = 1 } completion: {
                (part, laid) = (to ? 1 : 0, to)
                withAnimation(.easeOut(duration: 0.24)) { blink = 0 }
            }
            return
        }
        turn += 1
        let mine = turn
        moving = true
        let far = (to ? 1 : 0) - part, speed = abs(far) > 0.01 ? min(12, max(-12, flung / far)) : 0
        flung = 0
        withAnimation(.interpolatingSpring(duration: 0.5, bounce: 0.12, initialVelocity: speed)) { part = to ? 1 : 0 } completion: {
            guard mine == turn else { return }
            moving = false
            if !back, !pulling { laid = false }
        }
    }
}

/// How far off you're standing, for the room and for the desk it's on. Nought's in the room, and one's at the desk.
/// It's only the drawing that gets smaller. If the room knew, it'd measure itself against the edges of the phone again on every step, and everything in it would jump.
private struct Distance: GeometryEffect {
    let slot: CGRect
    let least: CGFloat
    let desk: Bool
    var part: Double
    nonisolated var animatableData: Double {
        get { part * 128 }
        set { part = newValue / 128 }
    }
    nonisolated func effectValue(size: CGSize) -> ProjectionTransform {
        let room = 1 + (least - 1) * CGFloat(part), x = slot.minX * CGFloat(part), y = slot.minY * CGFloat(part), whole = room / least
        let step = desk ? CGAffineTransform(a: whole, b: 0, c: 0, d: whole, tx: x - slot.minX * whole, ty: y - slot.minY * whole) : CGAffineTransform(a: room, b: 0, c: 0, d: room, tx: x, ty: y)
        return ProjectionTransform(step)
    }
}

/// The desk comes up out of the dark, like every other room, and most of it once you're nearly there. All of it rushing in with the lights on is a lot of flickering.
struct Dusk: View, Animatable {
    var part: Double
    nonisolated var animatableData: Double {
        get { part }
        set { part = newValue }
    }
    var body: some View { Color.black.opacity(0.94 * pow(1 - min(1, max(0, part)), 0.6)) }
}

/// Swiping up at the desk takes you forward again. If there's more desk than phone, the bottom of it's for scrolling and only the screens do this.
private struct Forward: ViewModifier {
    let on: Bool
    let scrolls: Bool
    let to: CGFloat
    let moved: (DragGesture.Value) -> Void
    let ended: (DragGesture.Value) -> Void
    /// The phone's taken the touch away, or another finger has, and nobody let go.
    let dropped: () -> Void
    @GestureState private var touching = false

    private var drag: some Gesture {
        DragGesture(minimumDistance: 14, coordinateSpace: .global)
            .updating($touching) { _, on, _ in on = true }
            .onChanged { if mine($0) { moved($0) } }
            .onEnded { if mine($0) { ended($0) } }
    }
    private func mine(_ move: DragGesture.Value) -> Bool { !scrolls || move.startLocation.y < to }

    func body(content: Content) -> some View {
        // Both of them all the time, and never both at once. Swapping one for the other would mean putting the whole room up again.
        content.simultaneousGesture(drag, including: on && scrolls ? .all : .subviews).highPriorityGesture(drag, including: on && !scrolls ? .all : .subviews)
            .onChange(of: touching) { if !touching { dropped() } }
    }
}

/// Where everything goes on the desk, for any phone or iPad and any size of type.
struct Counter: Equatable {
    let size: CGSize, top: CGFloat, bottom: CGFloat
    /// How much bigger or smaller the person likes their type.
    let type: CGFloat
    /// There's something on today that isn't on every day, and it needs a line of its own.
    let special: Bool
    /// The part of the glass there's nothing over. The wall goes on past this, and that's all that does.
    let clear: CGRect

    init(size: CGSize, top: CGFloat, bottom: CGFloat, type: CGFloat, special: Bool, clear: CGRect? = nil) {
        (self.size, self.top, self.bottom, self.type, self.special) = (size, top, bottom, type, special)
        self.clear = clear ?? CGRect(origin: .zero, size: size)
    }

    static let corner: CGFloat = 9
    /// What's round the edge of his screens.
    static let rim: CGFloat = 5
    /// Any bigger than this and only the room stays where it is. The rest's a list, and it scrolls.
    var big: Bool { type > 1.6 }
    private var words: CGFloat { min(1.35, type) }
    /// Not wide enough for two rooms with writing on the wall, so they're one on top of another.
    var tower: Bool { big || clear.width / type < 300 }
    /// How many rooms there are side by side. With an iPad on its side it's all four, or there'd be nowhere to put the screens.
    var across: Int { tower ? 1 : size.roomy && size.width > size.height ? 4 : 2 }
    private var floors: CGFloat { across == 4 ? 1 : 2 }

    var margin: CGFloat { clear.width > 400 ? 20 : 16 }
    /// With a margin down each side.
    var inner: CGRect { clear.insetBy(dx: margin, dy: 0) }
    private var start: CGFloat { max(Look.ceiling, top) + 4 }
    private var end: CGFloat { size.height - max(8, bottom - 6) }
    private var shape: CGFloat { size.width / max(1, size.height) }

    /// What he's written.
    var note: CGRect {
        guard big else { return CGRect(x: inner.minX, y: start, width: inner.width, height: (clear.width < 350 ? 62 : 76) * words) }
        let x = slot.maxX + Self.rim + 14
        return CGRect(x: x, y: start, width: inner.maxX - x, height: slot.height + Self.rim)
    }
    /// The two lines under a screen.
    var caption: CGFloat { 40 * words }
    /// With the space after it, if there is one.
    private var strip: CGFloat { special ? 46 + 12 : 0 }
    var papers: CGFloat { 96 * words }
    /// How tall one of the rooms is. On an iPad there's more of the wall to fill, so they get nearly all that's left.
    var room: CGFloat { size.roomy ? min(240, 80 * words + spare * 0.83 / floors) : min(116, max(80 * words, 80 * words + spare / 4)) }

    /// Between his screens and everything else. An iPad on its side has nothing to spare, and the words under them still want a bit of air.
    private var gap: CGFloat { size.roomy ? 12 : 4 }
    private var under: CGFloat { gap + strip + papers + 12 + 80 * words * floors + Building.beam * (floors + 1) }
    private var space: CGFloat { end - note.maxY - 14 - under }
    /// Tall enough that the room's own screen, and the two televisions next to it, come out the same height.
    private var natural: CGFloat {
        let across = inner.width - Self.rim * 4 - 12, k = 1 / shape
        let one = (1.125 * across + caption * 2 + Self.rim * 4 + 12 - caption - Self.rim * 2) / (k + 1.125)
        return one * k + caption + Self.rim * 2
    }
    /// A bit smaller's all right, and on an iPad so's a lot, because they start so big. Any smaller than that and you couldn't see what's on, so they stay as they are and there's more desk than phone.
    private var fits: Bool { !tower && space >= (size.roomy ? min(280, natural * 0.66) : natural * 0.88) }
    private var row: CGFloat { min(natural, fits ? space : low ? size.height - note.maxY - 144 - gap : .infinity) }
    /// A window on an iPad can be a lot wider than it's tall. Then his screens are only as big as leaves you some of the list to get hold of. A phone that's been unfolded is 669 tall, and it stays as it was.
    private var low: Bool { size.width > size.height && (size.roomy || size.height < 669) }
    private var spare: CGFloat { fits ? max(0, space - row) : 0 }
    var scrolls: Bool { !fits }

    /// The room you've just stepped back from, in the same proportions as the phone, because it's the whole of it.
    var slot: CGRect {
        if big { return CGRect(x: inner.minX + Self.rim, y: start + Self.rim, width: clear.width * 0.27, height: clear.width * 0.27 / shape) }
        let tall = row - caption - Self.rim * 2
        // If his screens don't reach across an iPad they go in the middle of it.
        let over = size.roomy ? max(0, inner.width - tall * shape - pair - Self.rim * 4 - 12) / 2 : 0
        return CGRect(x: inner.minX + Self.rim + over, y: note.maxY + 14 + Self.rim, width: tall * shape, height: tall)
    }
    /// How wide a television is when there are two of them, one over the other, as tall as the room is.
    private var pair: CGFloat { (row - caption * 2 - Self.rim * 4 - 12) / 1.125 }
    /// Channel one over channel two.
    var telly: CGSize {
        // One that went right across an iPad would be all you could see of the list.
        let wide = big ? min(size.roomy ? 640 : .infinity, inner.width - Self.rim * 2) : min(pair, inner.width - slot.width - Self.rim * 4 - 12)
        return CGSize(width: wide, height: wide * 0.5625)
    }
    /// What's pinned up under a channel that hasn't got another one under it. It's about as tall as that would have been, words and all.
    var pin: CGSize { CGSize(width: telly.width + Self.rim * 2, height: telly.height + Self.rim * 2 + caption - 8) }
    /// Next to the room. On a phone that's up against the other edge of the desk as well, when there's a bit to spare.
    var tellies: CGPoint { CGPoint(x: max(slot.maxX + Self.rim + 12, size.roomy ? 0 : inner.maxX - telly.width - Self.rim * 2), y: slot.minY - Self.rim) }
    /// Everything that isn't his screens.
    var rest: CGRect {
        let y = big ? slot.maxY + Self.rim + 14 : slot.maxY + Self.rim + caption + gap + min(16, spare / 6)
        return CGRect(x: 0, y: y, width: size.width, height: size.height - y)
    }
}
