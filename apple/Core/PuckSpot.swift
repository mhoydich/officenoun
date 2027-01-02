import Foundation

/// A place on the field, or a way across it.
extension Rink {
    struct Spot: Equatable, Sendable {
        var x: Double, y: Double
        init(_ x: Double, _ y: Double) { self.x = x; self.y = y }
        static let zero = Spot(0, 0)
        var length: Double { (x * x + y * y).squareRoot() }
        /// A quarter turn.
        var across: Spot { Spot(-y, x) }
        func dot(_ b: Spot) -> Double { x * b.x + y * b.y }
        static func + (a: Spot, b: Spot) -> Spot { Spot(a.x + b.x, a.y + b.y) }
        static func - (a: Spot, b: Spot) -> Spot { Spot(a.x - b.x, a.y - b.y) }
        static func * (a: Spot, by: Double) -> Spot { Spot(a.x * by, a.y * by) }
        static func += (a: inout Spot, b: Spot) { a = a + b }
    }

    /// One for each end.
    struct Both<Value> {
        var near: Value, far: Value
        subscript(side: Side) -> Value {
            get { side == .near ? near : far }
            set { if side == .near { near = newValue } else { far = newValue } }
        }
    }
}
extension Rink.Both: Equatable where Value: Equatable {}
extension Rink.Both: Sendable where Value: Sendable {}
