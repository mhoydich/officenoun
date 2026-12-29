import SwiftUI

/// The wall with the four pictures on it. Each has a lamp of its own, and only the one that's lit is awake.
extension BigRoomScene {
    private static let left: CGFloat = 726, top: CGFloat = 126, frame: CGFloat = 9, gap: CGFloat = 24

    /// Where it hangs, frame and all.
    var place: CGRect {
        let before = Self.allCases.prefix(rawValue).map { CGFloat($0.wide * Self.square) + Self.frame * 2 + Self.gap }.reduce(0, +)
        return CGRect(x: Self.left + before, y: Self.top, width: CGFloat(wide * Self.square) + Self.frame * 2, height: CGFloat(Self.tall * Self.square) + Self.frame * 2)
    }

    var game: ArcadeGameID { [.derby, .jam, .bells, .quiz][rawValue] }
    var button: String { ["room.derby", "room.jam", "room.bells", "room.quiz"][rawValue] }
    /// What it's called and the one thing there is to know, the same as on the phones.
    var bill: (name: String, line: String) {
        [("sunset downs", "six horses. drum for yours."), ("el segundo jam", "everybody plays something."), ("desk bell choir", "ring it back, one at a time."), ("office blitz", "four plates. one’s right.")][rawValue]
    }
    /// The colour the wall goes round it.
    var light: UInt32 { [0xff9a62, 0x7d97ff, 0xff8296, 0x6fe0c4][rawValue] }
}

/// What the lamp over it does to the wall, and to the boards in front.
struct BigRoomPool: View {
    let scene: BigRoomScene
    let lit: Bool

    var body: some View {
        let place = scene.place
        ZStack {
            BigRoomGlow(kind: .wall, color: scene.light, size: CGSize(width: place.width + 860, height: 1120), lit: lit).position(x: place.midX, y: 440)
            BigRoomGlow(kind: .floor, color: scene.light, size: CGSize(width: place.width + 760, height: 220), lit: lit).position(x: place.midX, y: 1000)
        }
    }
}

/// One of the pictures, in its frame, under its lamp.
struct BigRoomPicture: View {
    let scene: BigRoomScene
    let lit: Bool
    let still: Bool
    let told: () -> Void, pressed: () -> Void
    @Environment(\.aimed) private var aimed
    @Environment(\.pushed) private var pushed

    var body: some View {
        let place = scene.place
        ZStack {
            Look.wood
            Rectangle().strokeBorder(Look.gilt, lineWidth: 2).padding(5).opacity(lit ? 1 : 0.28).animation(.lamp(lit), value: lit)
            BigRoomHung(image: scene.image(nil))
            BigRoomAwake(scene: scene, lit: lit, still: still).equatable()
        }
        .frame(width: place.width, height: place.height)
        .brightness(pushed ? 0.05 : 0)
        .overlay(alignment: .top) { BigLamp(width: place.width * 0.62, lit: lit).opacity(lit ? 1 : 0.4).animation(.lamp(lit), value: lit).offset(y: -62) }
        .onChange(of: aimed, initial: true) { if aimed { told() } }
        .onChange(of: pushed) { if pushed { pressed() } }
    }
}

/// The picture getting on with it.
private struct BigRoomAwake: View, Equatable {
    let scene: BigRoomScene
    let lit: Bool
    let still: Bool
    @State private var since: Date?

    nonisolated static func == (a: Self, b: Self) -> Bool { a.scene == b.scene && a.lit == b.lit && a.still == b.still }

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / BigRoomScene.pace, paused: !lit || still || since == nil)) { time in
            // If nobody's to move about, it's a good moment out of the middle of it.
            BigRoomHung(image: scene.image(still ? 38 : since.map { Int(max(0, time.date.timeIntervalSince($0)) * BigRoomScene.pace) } ?? 0))
        }
        .opacity(lit ? 1 : 0)
        .animation(.lamp(lit), value: lit)
        .onChange(of: lit, initial: true) { if lit { since = .now } }
    }
}

/// Its name, painted on the wall under all four of them. You only see the one that's lit.
struct BigRoomTitle: View {
    let scene: BigRoomScene
    let lit: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(scene.bill.name).font(Big.bold(140)).foregroundStyle(Look.cream).lineLimit(1).fixedSize().frame(height: 146)
            Text(scene.bill.line).font(Big.medium(44)).foregroundStyle(Look.cream.opacity(0.82)).lineLimit(1).fixedSize().frame(height: 50).padding(.leading, 6)
        }
        .frame(width: 1098, height: 204, alignment: .topLeading)
        .opacity(lit ? 1 : 0)
        // The last one's gone before this one's here. They're in the same place.
        .animation(lit ? .lamp(true).delay(0.07) : .linear(duration: 0.06), value: lit)
        .position(x: 726 + 549 - 6, y: 638)
        .accessibilityHidden(true)
    }
}
