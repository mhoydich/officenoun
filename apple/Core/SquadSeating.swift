import CoreGraphics
import Foundation

/// Where everybody goes at the long table, on however much of the page is left for it. It's counted in squares from the top left,
/// and it's always the right way up: the table runs away from you up the page, and it's six a side.
struct Seating: Equatable, Sendable {
    /// How big a square is on the page. It's a whole number of the phone's dots.
    let square: CGFloat
    /// The paper it's all drawn on.
    let wide: Int, high: Int
    /// How far that goes over each side of the page, in points.
    let over: CGFloat
    /// From one chair to the one behind it. Everybody's thirty-two squares tall, so you see their heads over each other's, as in a school photograph.
    let pitch: Int
    /// The table top.
    let left: Int, right: Int, far: Int, near: Int
    /// From the seat of a chair to the floor.
    static let legs = 6
    /// A little more than anybody takes up, so there's air over the tallest.
    private static let tall = 32 + legs + 6

    init(room: CGSize, dots: CGFloat) {
        let across = max(1, room.width * dots), down = max(1, room.height * dots)
        // The closest together they can be and you can still tell who's who, or whatever fits between the sides.
        let dot = max(1, min((down / CGFloat(23 * 5 + Self.tall)).rounded(.down), (across / 92).rounded(.down)))
        square = dot / dots
        high = Int(down / dot)
        pitch = min(28, max(16, (high - Self.tall) / 5))
        let squares = Int((across / dot).rounded(.up))
        wide = squares + squares % 2
        over = ((CGFloat(wide) * dot - across) / 2).rounded() / dots
        (left, right) = (wide / 2 - 18, wide / 2 + 18)
        far = high - (32 + Self.legs) - 5 * pitch + 26
        near = high - Self.legs - 1
    }

    /// Where the top left of somebody's box goes when he's sat down, and whether he has his back to us that way round.
    func seat(_ place: Int) -> (x: Int, y: Int, back: Bool) {
        if place == Squad.end { return (wide / 2 - 16, far - 32, false) }
        let row = place / 2, back = place % 2 == 1
        return (back ? right - 7 : left - 25, high - (32 + Self.legs) - (5 - row) * pitch, back)
    }

    /// Where somebody is at a moment, and what he's doing there.
    struct Spot: Equatable, Sendable {
        var x: Int, y: Int
        var back: Bool
        var walking = false
    }

    /// Across the floor, up on to his chair, and sat. Nothing if you can't see him yet, or any more.
    func spot(_ guest: Squad.Guest, at now: Double) -> Spot? {
        guard !guest.unseen(at: now) else { return nil }
        let seat = seat(guest.place), along = guest.along(at: now) - guest.late, outside = seat.back ? wide : -32
        // He's the right way round on the way in, and he turns to go.
        var spot = Spot(x: seat.x, y: seat.y, back: seat.back == guest.staying)
        guard !guest.seated(at: now) else { spot.x += out(guest, at: now) * (seat.back ? 1 : -1); return spot }
        let chair = seat.x + out(guest, at: now) * (seat.back ? 1 : -1)
        if along < guest.walk {
            spot.x = outside + Int((Double(chair - outside) * along / guest.walk).rounded())
            spot.y += (guest.place == Squad.end ? 0 : Self.legs) - Int(along * 10) % 2
            spot.walking = true
        } else {
            let up = guest.climb > 0 ? (along - guest.walk) / guest.climb : 1
            spot.x = chair
            spot.y += Int((Double(Self.legs) * (1 - up) - 5 * sin(up * .pi)).rounded())
        }
        return spot
    }

    /// How far his chair's pulled out for him. It goes in with a knock once he's on it.
    func out(_ guest: Squad.Guest, at now: Double) -> Int {
        guard guest.place != Squad.end, !guest.unseen(at: now) || guest.staying else { return 0 }
        return guest.staying ? max(0, min(2, 2 - Int(((now - guest.arrives) / 0.03).rounded(.down)))) : 2
    }

    /// Sit down hard enough and everybody near you comes up a square.
    func jolt(_ place: Int, _ squad: Squad, at now: Double) -> Int {
        squad.guests.contains { other in
            guard other.place != place, other.place != Squad.end, other.seated(at: now) else { return false }
            let away = abs(other.place / 2 - place / 2) + abs(other.place % 2 - place % 2), since = now - other.arrives - 0.04 * Double(away)
            return away < 3 && since >= 0 && since < 0.1
        } ? 1 : 0
    }

    /// Where a finger means this place and not the next, in points on the page. It starts in his hat, or at the back of the chair if he isn't there, and goes down to the next one's.
    /// Not at the very top of the hat, because that's right where the seat of the chair behind is, and people point at the seat.
    /// Nobody's changes for the worse when somebody comes to sit in it, so the same spot twice is always the same chair.
    func reach(_ place: Int, margin: CGFloat, taken: (Int) -> Bool) -> CGRect {
        let side = CGFloat(wide) * square
        if place == Squad.end { return CGRect(x: side / 2 - 10 * square, y: CGFloat(far - 32) * square, width: 20 * square, height: 32 * square) }
        func top(_ place: Int) -> Int { seat(place).y + (taken(place) ? 8 : 12) }
        let from = top(place) - (place < 2 ? 8 : 0), to = place > 9 ? high : top(place + 2)
        let near = margin + over, far = side / 2 - 11 * square
        return CGRect(x: place % 2 == 0 ? near : side - far, y: CGFloat(from) * square, width: far - near, height: CGFloat(to - from) * square)
    }
}
