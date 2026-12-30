import Foundation

/// The owl on the cover, with his own copy. He was here first.
struct Reader: Equatable, Sendable {
    /// `up` is his eyes coming over the top of it, `down` is the magazine going down after them, and `stare` is what he does once he's told you.
    /// `round` is his head coming right round when the rest of him has its back to you. Owls can.
    enum Pose: CaseIterable, Sendable { case reading, up, down, shush, stare, back, round }

    private(set) var pose = Pose.reading
    /// How many times he's been bothered.
    private(set) var asked = 0

    /// He's telling somebody to be quiet, and everybody else had better be.
    var hushing: Bool { pose == .shush || pose == .round }
    var says: String { hushing ? "shh." : "reading" }

    /// Touched. If he's already on his way to telling you off, he doesn't need telling.
    mutating func touch() {
        switch pose {
        case .reading, .shush, .stare: (asked, pose) = (asked + 1, .up)
        case .back: pose = .round
        case .up, .down, .round: break
        }
    }

    /// How long he stays like that, in seconds. Nothing, if he'd stay like it for good.
    var lasts: Double? {
        switch pose {
        case .reading, .back: nil
        case .up: asked == 1 ? 0.42 : asked == 2 ? 0.16 : 0.6
        case .down: 0.14
        case .shush: 1.5
        case .stare: asked == 1 ? 0.8 : 1.7
        case .round: 1.6
        }
    }

    mutating func next() {
        switch pose {
        case .up: pose = asked > 2 ? .back : .down
        case .down: pose = .shush
        case .shush: pose = .stare
        case .stare: pose = .reading
        case .round: pose = .back
        case .reading, .back: break
        }
    }

    /// Somebody's been off to read the rest of it and come back, so it's forgotten.
    mutating func forgive() { self = Reader() }
}
