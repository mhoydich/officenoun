import SwiftUI

/// The room when you put the phone down on its side, by a bed or against a lamp. It's the same room with the same things in it, and this is only where they go:
/// the picture on the left, and next to it what it's called, what he's saying about it, and the two of you.
struct Lying: Equatable {
    /// The copy with a television in it turns that on instead.
    #if OFFICE_COIN
    @MainActor static var down = false
    #else
    @MainActor static var down = true
    #endif

    let size: CGSize
    /// How much bigger or smaller the person likes their type.
    let type: CGFloat
    /// The part of it there's nothing over. The camera's at one end, and it could be either.
    let clear: CGRect

    /// Wider than it's tall, and nobody's unfolded it.
    static func fits(_ size: CGSize) -> Bool { size.width > size.height && size.height < 500 }

    private static let top: CGFloat = 42, gap: CGFloat = 26, person: CGFloat = 96
    private var left: CGFloat { max(24, clear.minX + 10) }
    private var right: CGFloat { min(size.width - 24, clear.maxX - 10) }
    /// Everything that isn't the picture. Bigger letters need more of the wall, and it's the picture that makes room.
    private var own: CGFloat { min((right - left) * 0.58, max(214, (right - left) * 0.34 * max(1, type))) }
    var beside: CGRect { CGRect(x: right - own, y: short ? 14 : Self.top, width: own, height: heads - 10 - (short ? 14 : Self.top)) }
    /// There isn't much height on the smallest ones, so he keeps his voice down and the label goes up next to the lamp.
    var short: Bool { size.height < 340 }
    var floor: CGFloat { size.height - 48 }
    /// They're nearer to you than the wall is, so you see them from the shoulders up. Whatever goes by behind them on a walk goes by over their heads.
    private var heads: CGFloat { size.height - 75 }
    var owl: CGRect { CGRect(x: right - own - 14, y: heads, width: Self.person, height: Self.person) }
    var visitor: CGRect { CGRect(x: right + 14 - Self.person, y: heads, width: Self.person, height: Self.person) }
    var hanging: CGRect { CGRect(x: left, y: Self.top, width: beside.minX - Self.gap - left, height: floor - 20 - Self.top) }
    /// The light's all gone by the ends of the wall. The camera's end is a lot nearer the picture than anything is standing up, and when you walk you'd see where it was cut off.
    var spread: some View { across(Self.fade(from: 0, to: left) + Self.fade(from: size.width, to: size.width * 0.8).reversed()) }
    /// Right up to a picture there's only the picture. The rest of it goes dark, and that's before you'd see the end of the wall.
    func dusk(_ box: CGRect) -> some View {
        let hung = box.insetBy(dx: -Plan.frame, dy: 0)
        return across(Self.fade(from: hung.minX, to: 0).reversed() + Self.fade(from: hung.maxX, to: hung.maxX + hung.minX))
    }
    /// From nothing there to all of it, and slowly at both ends.
    private static func fade(from: CGFloat, to: CGFloat) -> [(at: CGFloat, there: Double)] {
        [(0, 0), (0.25, 0.14), (0.5, 0.5), (0.75, 0.86), (1, 1)].map { (from + (to - from) * $0.0, $0.1) }
    }
    private func across(_ stops: [(at: CGFloat, there: Double)]) -> some View {
        LinearGradient(stops: stops.map { .init(color: .black.opacity($0.there), location: $0.at / size.width) }, startPoint: .leading, endPoint: .trailing).frame(width: size.width, height: size.height)
    }
    /// Over the ones that are there already. Those are a Canvas, and once you'd been right up to a picture and come back, it only drew as much of the floor as you could see from there.
    var boards: some View {
        let deep = size.height - floor
        return ZStack(alignment: .topLeading) {
            LinearGradient(colors: [Look.boards, Color(rgb: 0x120c0a)], startPoint: .top, endPoint: .bottom)
            ForEach(1..<5, id: \.self) { Rectangle().fill(.black.opacity(0.4)).frame(height: 1).offset(y: deep * pow(Double($0) / 5, 1.35)) }
        }
        .frame(width: size.width, height: deep)
    }
    var doorway: CGRect {
        let y: CGFloat = 72, wide = min(hanging.width, (floor - y) * 1.1)
        return CGRect(x: hanging.midX - wide / 2, y: y, width: wide, height: floor - y)
    }
    /// As tall as the phone, unless it's a long one.
    func close(_ shape: Double) -> CGRect {
        let h = min(size.height, clear.width / shape), w = h * shape
        return CGRect(x: clear.midX - w / 2, y: (size.height - h) / 2, width: w, height: h)
    }
}

/// The label, and under it whatever's being said. They're on the wall by their picture, so they go by with it.
struct Beside: View {
    let place: Int
    let museum: Museum
    let lying: Lying
    /// He was in the middle of it when you turned the phone, and he doesn't start again.
    @State private var heard: String?

    var body: some View {
        let picture = Round.isDoor(place) ? nil : museum.gallery?.picture(at: place), shown = museum.labelled(place), says = place == museum.stop ? museum.says : nil
        let space = lying.beside, size: CGFloat = museum.withOwl || museum.remark != nil ? 22 : 19
        VStack(alignment: .leading, spacing: 10) {
            if let picture { Label(picture: picture, width: space.width, lines: 2).opacity(shown ? 1 : 0).animation(.easeOut(duration: 0.4), value: shown) }
            ZStack(alignment: .bottomLeading) {
                Color.clear
                if let says { Spoken(text: says, size: lying.short ? size - 3 : size, still: museum.still || says == heard).id(says).transition(.said(still: museum.still)) }
                if says == nil, museum.dark, place == museum.stop { Spoken(text: "no signal in here. i’ll keep trying the switch.", size: lying.short ? 19 : 22, still: museum.still).transition(.opacity) }
            }
            .animation(.easeInOut(duration: 0.3), value: says)
        }
        .frame(width: space.width, height: space.height, alignment: .topLeading)
        .geometryGroup() // or what he's just finished saying stays where it was when you walk, and the next picture goes by under it
        .offset(x: space.minX, y: space.minY)
        .onAppear { heard = says }
    }
}

/// One way up or the other. While the phone's turning there are two rooms for a moment, and each of them keeps the shape it was made for and stays in the middle.
struct EitherWay<Up: View, Down: View>: View {
    let lying: Bool
    @ViewBuilder let up: Up
    @ViewBuilder let down: Down
    @State private var kept: [Bool: Glass] = [:]

    private struct Glass: Equatable {
        let size: CGSize, edges: EdgeInsets
        @MainActor init(_ space: GeometryProxy) { (size, edges) = (space.glass, space.safeAreaInsets) }
        var lies: Bool { Lying.fits(size) }
    }

    var body: some View {
        GeometryReader { space in
            let now = Glass(space)
            ZStack {
                if lying { hold(down, now.lies ? now : kept[true] ?? now) } else { hold(up, now.lies ? kept[false] ?? now : now) }
            }
            .frame(width: now.size.width, height: now.size.height)
            .environment(\.turned, kept.count > 1)
            .geometryGroup() // or whichever's just come in would already be where it's going
            .ignoresSafeArea()
            .onChange(of: now, initial: true) { kept[now.lies] = now }
        }
    }

    /// The new one comes up in front of the old one, which stays as it is until it's covered. If they both faded you'd see the dark behind them.
    private func hold(_ room: some View, _ glass: Glass) -> some View {
        room.safeAreaPadding(glass.edges).frame(width: glass.size.width, height: glass.size.height)
            .transition(.asymmetric(insertion: .opacity, removal: .modifier(active: Waiting(part: 0), identity: Waiting(part: 1))))
    }
}

extension EnvironmentValues {
    private struct Turned: EnvironmentKey { static let defaultValue = false }
    /// You've had the phone both ways up since you came in, so a room that's only just appeared is one you were in already.
    var turned: Bool {
        get { self[Turned.self] }
        set { self[Turned.self] = newValue }
    }
}

private struct Waiting: ViewModifier, Animatable {
    var part: Double
    nonisolated var animatableData: Double {
        get { part }
        set { part = newValue }
    }
    func body(content: Content) -> some View { content.opacity(0.99 + part * 0.01) }
}
