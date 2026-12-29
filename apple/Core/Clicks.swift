import Foundation

/// A dial you can feel: a click every few degrees on the way over, each harder than the last, and nothing on the way back.
struct Clicks: Sendable {
    private static let first = 16.0, every = 6.0, most = 5
    /// How far it has to come back before the same one can click again, so a trembling hand on the edge of one doesn't rattle.
    private static let slack = 3.0
    private var past = 0

    /// Says how hard, from nought to one, if it's just gone past another.
    mutating func turn(to degrees: Double) -> Double? {
        let far = abs(degrees), now = far < Self.first ? 0 : min(Self.most, Int((far - Self.first) / Self.every) + 1)
        if now > past {
            past = now
            return Double(now) / Double(Self.most)
        }
        if now < past, far < Self.first + Double(past - 1) * Self.every - Self.slack { past = now }
        return nil
    }
}
