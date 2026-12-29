import Foundation

/// Somebody with a camera, on a car beside the rail. They know what's about to happen, so they keep as far ahead of the horses as they can without losing anybody.
/// Distances are in units on the sheet, as they'd be in the middle of the track.
struct RaceCamera {
    /// Which bit of the straight is in the middle of the picture, and how quickly that's changing.
    private(set) var at = RaceCamera.gate
    private(set) var speed = 0.0

    /// From the gate to the post. It's about twelve hundred units a second, which is how fast a racehorse goes for the size he is.
    static let course = 13_000.0
    /// In the gate, with somewhere for them to run into.
    static let gate = -128.0
    /// When they're all together, this is where the first of them is on the sheet.
    private static let first = 1180.0
    /// Nobody's tail goes nearer the edge than this, and nobody's nose.
    static let tail = 84.0, nose = 1800.0

    /// A long lens. Two horses close together are as far apart as they really are, and one that's a long way behind looks nearer than he is.
    /// However badly it's going for somebody, they're still in the picture. To begin with, when there's nothing in it, it makes a bit more of what there is.
    static func behind(_ gap: Double, late: Double) -> Double {
        let near = 340.0, most = 860.0, gap = gap * (1 + 0.8 * pow(max(0, 1 - late), 2))
        return gap <= near ? gap : near + (most - near) * (1 - exp(-(gap - near) / (most - near)))
    }

    /// `horses` is where every nose is, and how big things are there. `row` is how much they're still all in a row.
    mutating func follow(_ horses: [(x: Double, scale: Double)], row: Double, for time: Double) {
        guard time > 0 else { return }
        let want = Self.best(horses, row), pack = self.pack ?? want
        self.pack = want
        // It keeps their pace, and makes up whatever's left gently.
        let pace = min(2500, max(-2500, (want - pack) / time))
        wanted += (pace - wanted) * (1 - exp(-time / 0.1))
        var left = time
        while left > 1e-6 {
            let step = min(left, 1 / 120.0), pull = Self.pull
            speed += (pull * pull * (want - (left - step) * wanted - at) + 2 * pull * (wanted - speed)) * step
            at += speed * step
            left -= step
        }
    }
    private var pack: Double?, wanted = 0.0

    /// Straight there, at whatever pace it was going.
    mutating func cut(_ horses: [(x: Double, scale: Double)], row: Double = 0) { at = Self.best(horses, row); pack = at }
    /// How far off it is from where it wants to be.
    func off(_ horses: [(x: Double, scale: Double)], row: Double) -> Double { abs(Self.best(horses, row) - at) }
    /// Beside the post, where it ends up.
    static let post: RaceCamera = { var it = RaceCamera(); it.at = course - (RaceReel.post - 960); return it }()
    private static let pull = 3.2

    /// As far ahead as you can be and still see the last one's tail.
    static func best(_ horses: [(x: Double, scale: Double)], _ row: Double) -> Double {
        guard !horses.isEmpty else { return gate }
        // In the gate the furthest of them's a long way over to the right already, and that comes off as the camera comes round.
        let front = horses.map { $0.x - (first - 960) / $0.scale }.max()! * (1 - row) + (horses.map(\.x).max()! + gate) * row, back = horses.map { $0.x - (tail + 294 * $0.scale - 960) / $0.scale }.min()!
        return least(least(front, back, 70), course - (RaceReel.post - 960), 190)
    }

    /// The smaller of the two, without a corner where one takes over from the other.
    private static func least(_ a: Double, _ b: Double, _ round: Double) -> Double { min(a, b) - round * log(1 + exp(-abs(a - b) / round)) }
}
