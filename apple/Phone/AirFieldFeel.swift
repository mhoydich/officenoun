extension AirField {
    /// What it feels like. The harder it's hit, the more you know about it. None of it's as strong as it could be, because the phone's lying on a table and a table joins in.
    @MainActor enum Feel {
        static func knock(_ hard: Double) -> [Touch.Bump] { [.init(strength: Float(0.2 + 0.47 * hard), sharpness: 0.3), .init(at: 0.012, strength: Float(0.2 * hard), sharpness: 0.05, lasts: 0.05)] }
        static func ringing(_ hard: Double) -> [Touch.Bump] { [.init(strength: Float(0.17 + 0.35 * hard), sharpness: 1), .init(at: 0.045, strength: Float(0.13 * hard), sharpness: 0.9)] }
        static func cushion(_ hard: Double) -> [Touch.Bump] { [.init(strength: Float(0.08 + 0.28 * hard), sharpness: 0.12)] }
        /// In the glasses, then the chord, and then a tick when the lens lights at the other end.
        static func goal(after lens: Double) -> [Touch.Bump] {
            [.init(strength: 0.7, sharpness: 0.75), .init(at: 0.05, strength: 0.35, sharpness: 0.4), .init(at: 0.1, strength: 0.28, sharpness: 0.4), .init(at: 0.15, strength: 0.18, sharpness: 0.05, lasts: 0.3),
             .init(at: lens, strength: 0.35, sharpness: 0.95)]
        }
        /// The lamp, but not until then.
        static func lamp(after wait: Double = 0) -> [Touch.Bump] { Touch.lamp.map { .init(at: $0.at + wait, strength: $0.strength * 0.67, sharpness: $0.sharpness, lasts: $0.lasts) } }
        static let hopOff: [Touch.Bump] = [.init(at: 0.015, strength: 0.3, sharpness: 0.2), .init(at: 0.175, strength: 0.45, sharpness: 0.1)]
    }
}
