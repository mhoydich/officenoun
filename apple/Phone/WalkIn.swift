import SwiftUI

/// Where the doors off the desk are, so you can walk in through one and come back out of it.
///
/// The little rooms on the desk aren't pictures of the rooms. They're the rooms, from across the street. So the one you touch gets nearer until you're standing in it, and it's still there when you've finished.
@MainActor
final class Doorways {
    /// On the glass, wherever the desk happens to have them.
    var places: [NextDoor: CGRect] = [:]
    /// The one you're going in or out of. If somebody sent you straight there, you didn't come through any of them.
    var through: NextDoor?
    var glass = Glass()

    /// There's more desk than phone, so it starts again from the top when you come back, and the door won't be where you left it.
    var scrolled = false
    /// You've just come out of one, so it starts from the doors this time.
    var been = false

    var approach: Approach? {
        guard let through, let tile = places[through], tile.width > 1, tile.height > 1, glass.whole.width > 1, glass.whole.intersects(tile) else { return nil }
        return Approach(tile: tile, glass: glass.whole, room: glass.room)
    }

    /// The bit of the phone a room gets told it has, and all of it, corner to corner.
    struct Glass: Equatable, Sendable {
        var room = CGRect.zero, whole = CGRect.zero
        init() {}
        init(_ space: GeometryProxy) {
            let edge = space.safeAreaInsets
            room = space.frame(in: .global)
            whole = CGRect(x: room.minX - edge.leading, y: room.minY - edge.top, width: room.width + edge.leading + edge.trailing, height: room.height + edge.top + edge.bottom)
        }
    }
}

/// One of the little rooms, on its way to being the one you're in. Nought's from the desk, and one's inside.
struct Approach: Equatable, Sendable {
    let tile, glass, room: CGRect

    /// How big a whole phone is when it's only as wide as the doorway.
    var least: CGFloat { max(tile.width / glass.width, tile.height / glass.height) }
    /// How much further down than its top the room is, when you look in from the desk. What there is to see is above the middle.
    private var down: CGFloat { (glass.height - tile.height / least) * 0.3 }
    private func between(_ a: CGFloat, _ b: CGFloat, _ part: Double) -> CGFloat { a + (b - a) * part }

    /// The doorway, on the glass. It starts out as the one on the desk and ends up as the edge of the phone.
    func doorway(_ part: Double) -> CGRect {
        CGRect(x: between(tile.minX, glass.minX, part), y: between(tile.minY, glass.minY, part), width: between(tile.width, glass.width, part), height: between(tile.height, glass.height, part))
    }

    /// The room, on the glass. It's always a whole phone's worth, however much of it you can see.
    func inside(_ part: Double) -> CGAffineTransform {
        let scale = between(least, 1, part), across = tile.midX - glass.width * least / 2
        return step(scale, corner: CGPoint(x: between(across, glass.minX, part), y: between(tile.minY - down * least, glass.minY, part)))
    }

    /// The desk, which comes along, so the doorway on it's always behind the room's.
    /// It gets bigger round a spot that stays put, and the spot's always on the glass, so you never see past the end of the desk.
    func outside(_ part: Double) -> CGAffineTransform {
        let most = max(1.01, glass.width / tile.width), scale = between(1, most, part)
        let spot = CGPoint(x: min(glass.maxX, max(glass.minX, (most * tile.minX - glass.minX) / (most - 1))), y: min(glass.maxY, max(glass.minY, (most * tile.midY - glass.midY) / (most - 1))))
        return step(scale, corner: CGPoint(x: spot.x + (glass.minX - spot.x) * scale, y: spot.y + (glass.minY - spot.y) * scale))
    }

    /// Something drawn from the room's own top corner, so that the corner of the phone ends up where we want it.
    private func step(_ scale: CGFloat, corner: CGPoint) -> CGAffineTransform {
        CGAffineTransform(a: scale, b: 0, c: 0, d: scale, tx: corner.x - room.minX - (glass.minX - room.minX) * scale, ty: corner.y - room.minY - (glass.minY - room.minY) * scale)
    }
}

/// The room, through its doorway.
struct Through: ViewModifier {
    let doors: Doorways
    let part: Double
    func body(content: Content) -> some View {
        let way = doors.approach
        content.clipShape(Doorframe(way: way, part: part)).modifier(Footsteps(way: way, inside: true, part: part).ignoredByLayout()).allowsHitTesting(part == 1)
    }
}

/// The desk, with you walking past it. Its lights go down as you go in and come up as you come out, because all of it's going past at once.
struct Nearer: ViewModifier {
    let doors: Doorways
    let part: Double
    func body(content: Content) -> some View {
        let way = doors.approach
        content.overlay { Dusk(part: way == nil ? 1 : 1 - part).ignoresSafeArea().allowsHitTesting(false) }.modifier(Footsteps(way: way, inside: false, part: part).ignoredByLayout())
    }
}

/// It's only the drawing that moves. If the room knew it was moving, it'd measure itself up against the edge of the phone again on every step.
private struct Footsteps: GeometryEffect {
    let way: Approach?
    let inside: Bool
    var part: Double
    nonisolated var animatableData: Double {
        get { part }
        set { part = newValue }
    }
    nonisolated func effectValue(size: CGSize) -> ProjectionTransform { ProjectionTransform(way.map { inside ? $0.inside(part) : $0.outside(part) } ?? .identity) }
}

private struct Doorframe: Shape {
    let way: Approach?
    var part: Double
    var animatableData: Double {
        get { part }
        set { part = newValue }
    }
    func path(in rect: CGRect) -> Path {
        // Once you're in there isn't one, and nothing gets trimmed off the edges.
        guard let way, part < 0.999 else { return Path(rect.insetBy(dx: -2000, dy: -2000)) }
        return Path(way.doorway(part).offsetBy(dx: -way.room.minX, dy: -way.room.minY).applying(way.inside(part).inverted()))
    }
}

extension AnyTransition {
    /// For a room off the desk. It's there almost at once, and it goes when it's nearly shut.
    @MainActor static func room(_ doors: Doorways, still: Bool) -> AnyTransition {
        guard !still else { return .opacity }
        let walk = AnyTransition.modifier(active: Through(doors: doors, part: 0), identity: Through(doors: doors, part: 1))
        return .asymmetric(insertion: walk.combined(with: .opacity.animation(.easeOut(duration: 0.12))), removal: walk.combined(with: .opacity.animation(.easeIn(duration: 0.12).delay(0.3))))
    }
    /// For the desk, while you're on your way in or out of one.
    @MainActor static func desk(_ doors: Doorways, still: Bool) -> AnyTransition {
        guard !still else { return .opacity }
        return .modifier(active: Nearer(doors: doors, part: 1), identity: Nearer(doors: doors, part: 0)).combined(with: .opacity)
    }
}
