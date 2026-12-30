import SwiftUI

/// Where the doors off the desk are, so you can walk in through one and come back out of it.
///
/// The little rooms on the desk aren't pictures of the rooms. They're the rooms, from across the street. So the one you touch gets nearer until you're standing in it, and it's still there when you've finished.
@MainActor @Observable
final class Doorways {
    /// On the glass, wherever the desk happens to have them. That's looked up again on your way out, because the one you went in by may have moved.
    var places: [NextDoor: CGRect] = [:]
    /// The one you're going in or out of. If somebody sent you straight there, you didn't come through any of them.
    @ObservationIgnored var through: NextDoor?
    @ObservationIgnored var glass = Glass()

    /// There's more desk than phone, and it's put away while you're out.
    @ObservationIgnored var scrolled = false
    /// You've just come out of one, so it starts from the doors this time.
    @ObservationIgnored var been = false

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
    private static func ease(_ part: Double) -> Double { let part = min(1, max(0, part)); return part * part * (3 - 2 * part) }

    /// The doorway doesn't open out until you're this near. Before that it's only the one on the desk, so the big room and the little one are the same shape in the same place, and that's when one gives way to the other.
    static let sill = 0.25
    /// How much of the big room there is, over the little one.
    static func there(_ part: Double) -> Double { ease(part / sill) }

    /// The desk gets nearer round a spot that stays put, and the spot's always on the glass, so you never see past the end of it.
    private var most: CGFloat { max(1.01, glass.width / tile.width) }
    private var spot: CGPoint {
        CGPoint(x: min(glass.maxX, max(glass.minX, (most * tile.minX - glass.minX) / (most - 1))), y: min(glass.maxY, max(glass.minY, (most * tile.midY - glass.midY) / (most - 1))))
    }
    func nearer(_ part: Double) -> CGFloat { between(1, most, part) }

    /// All of the room, on the glass. It's always a whole phone's worth, however much of it you can see.
    private func whole(_ part: Double) -> CGRect {
        let scale = between(least, 1, part), across = tile.midX - glass.width * least / 2
        return CGRect(x: between(across, glass.minX, part), y: between(tile.minY - down * least, glass.minY, part), width: glass.width * scale, height: glass.height * scale)
    }

    /// The doorway, on the glass. It starts out as the one on the desk and ends up as the edge of the phone.
    func doorway(_ part: Double) -> CGRect {
        let all = whole(part), near = nearer(part), open = Self.ease((part - Self.sill) / (1 - Self.sill))
        let door = CGRect(x: spot.x + (tile.minX - spot.x) * near, y: spot.y + (tile.minY - spot.y) * near, width: tile.width * near, height: tile.height * near).intersection(all)
        return CGRect(x: between(door.minX, all.minX, open), y: between(door.minY, all.minY, open), width: between(door.width, all.width, open), height: between(door.height, all.height, open))
    }

    /// Where the wood round it starts. It's on the edge of the door to begin with, and off the edge of the phone by the time you're in.
    func wood(_ part: Double) -> CGRect { doorway(part).insetBy(dx: -nearer(part) * part, dy: -nearer(part) * part) }

    /// The room, which gets nearer.
    func inside(_ part: Double) -> CGAffineTransform { step(whole(part).width / glass.width, corner: whole(part).origin) }

    /// The desk, which comes along, so the doorway on it's always behind the room's.
    func outside(_ part: Double) -> CGAffineTransform {
        let scale = nearer(part)
        return step(scale, corner: CGPoint(x: spot.x + (glass.minX - spot.x) * scale, y: spot.y + (glass.minY - spot.y) * scale))
    }

    /// Something drawn from the room's own top corner, so that the corner of the phone ends up where we want it.
    private func step(_ scale: CGFloat, corner: CGPoint) -> CGAffineTransform {
        CGAffineTransform(a: scale, b: 0, c: 0, d: scale, tx: corner.x - room.minX - (glass.minX - room.minX) * scale, ty: corner.y - room.minY - (glass.minY - room.minY) * scale)
    }
}

/// The room, through its doorway. The wood round the doorway's what's round it on the desk, and it gets thicker as it gets nearer.
struct Through: ViewModifier {
    let doors: Doorways
    let part: Double
    func body(content: Content) -> some View {
        let way = doors.approach
        content.clipShape(Threshold(way: way, part: part)).modifier(Footsteps(way: way, inside: true, part: part).ignoredByLayout())
            .overlay {
                ZStack {
                    Doorframe(way: way, from: 0, to: Building.beam, part: part).fill(Look.wood, style: FillStyle(eoFill: true))
                    Doorframe(way: way, from: -1, to: 0, part: part).fill(Building.line, style: FillStyle(eoFill: true))
                }
                .allowsHitTesting(false)
            }
            .modifier(Giving(way: way != nil, part: part))
            .allowsHitTesting(part == 1) // you've left, so nothing in there's for touching any more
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

/// How much of the room you can see.
private struct Threshold: Shape {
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

/// What the doorway's set in, from one distance off its edge to another. They're the distances on the desk, and they get bigger with everything else.
private struct Doorframe: Shape {
    let way: Approach?
    let from, to: CGFloat
    var part: Double
    var animatableData: Double {
        get { part }
        set { part = newValue }
    }
    func path(in rect: CGRect) -> Path {
        guard let way, part < 0.999 else { return Path() }
        let edge = way.wood(part).offsetBy(dx: -way.room.minX, dy: -way.room.minY), near = way.nearer(part)
        var path = Path(edge.insetBy(dx: -to * near, dy: -to * near))
        path.addRect(edge.insetBy(dx: -from * near, dy: -from * near))
        return path
    }
}

/// The big room over the little one. It comes and goes with your feet and not with a clock, so it's never there when they don't match. If you didn't come by a door there's nothing to match.
/// Nothing in it's for touching until you're nearly there. Plenty of people touch a door twice.
private struct Giving: ViewModifier, Animatable {
    let way: Bool
    var part: Double
    nonisolated var animatableData: Double {
        get { part }
        set { part = newValue }
    }
    func body(content: Content) -> some View { content.opacity(way ? Approach.there(part) : part).allowsHitTesting(part > 0.97) }
}

extension AnyTransition {
    /// For a room off the desk.
    @MainActor static func room(_ doors: Doorways, still: Bool) -> AnyTransition {
        still ? .modifier(active: Giving(way: false, part: 0), identity: Giving(way: false, part: 1)) : .modifier(active: Through(doors: doors, part: 0), identity: Through(doors: doors, part: 1))
    }
    /// For the desk, while you're on your way in or out of one.
    @MainActor static func desk(_ doors: Doorways, still: Bool) -> AnyTransition {
        guard !still else { return .opacity }
        return .modifier(active: Nearer(doors: doors, part: 1), identity: Nearer(doors: doors, part: 0)).combined(with: .opacity)
    }
}
