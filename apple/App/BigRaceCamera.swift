import Foundation

/// Somebody with a camera, on a car beside the rail. They know what's about to happen, so they keep as far ahead of the horses as they can without losing anybody.
/// Distances are in units on the sheet, as they'd be in the middle of the track.
struct RaceCamera {
    private(set) var at = RaceCamera.gate
    private(set) var speed = 0.0

    /// From the gate to the post. It's about twelve hundred units a second, which is how fast a racehorse goes for the size he is.
    static let course = 13_000.0
    /// In the gate, with somewhere for them to run into.
    static let gate = -128.0
    /// When they're all together, this is where the first of them is on the sheet.
    private static let first = 1180.0
    /// And nobody's tail wants to be further back than this. Some televisions cut the edge off.
    private static let tail = 170.0

    /// A long lens. Two close together are as far apart as they really are, and however badly it's going for somebody, they're still in the picture.
    static func behind(_ gap: Double, late: Double) -> Double {
        let near = 340.0, most = 860.0, gap = gap * (1 + 0.8 * pow(max(0, 1 - late), 2))
        return gap <= near ? gap : near + (most - near) * (1 - exp(-(gap - near) / (most - near)))
    }

    /// Where his nose is, how big things are there, how much further over it looks than it is, and how far back whoever's last on him is.
    struct Nose { let x: Double, scale: Double, over: Double, long: Double }

    /// `row` is one in the gate, and nothing once the camera's come round.
    mutating func follow(_ horses: [Nose], row: Double, for time: Double) {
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

    mutating func cut(_ horses: [Nose], row: Double = 0) { at = Self.best(horses, row); pack = at }
    func off(_ horses: [Nose], row: Double) -> Double { abs(Self.best(horses, row) - at) }
    static let post: RaceCamera = { var it = RaceCamera(); it.at = course - (RaceReel.post - 960); return it }()
    private static let pull = 3.2

    /// As far ahead as you can be and still see the last one's tail.
    static func best(_ horses: [Nose], _ row: Double) -> Double {
        guard !horses.isEmpty else { return gate }
        // In the gate the furthest of them's a long way over to the right already, and that comes off as the camera comes round.
        let front = horses.map { $0.x - (first - 960 - $0.over) / $0.scale }.max()! * (1 - row) + (horses.map(\.x).max()! + gate) * row, back = horses.map { $0.x - (tail + $0.long - 960 - $0.over) / $0.scale }.min()!
        return least(least(front, back, 70), course - (RaceReel.post - 960), 190)
    }

    /// The smaller of the two, without a corner where one takes over from the other.
    private static func least(_ a: Double, _ b: Double, _ round: Double) -> Double { min(a, b) - round * log(1 + exp(-abs(a - b) / round)) }
}
