import SwiftUI

/// A picture in a wooden frame on a nail, with somebody standing in it. Everything's in squares, the same size as his.
struct Hung: View {
    let who: Linocut?
    let ink: UInt32
    let square: CGFloat
    /// How far down he's ducked.
    let sunk: Int
    let plates: [Choosing.Person]
    let hammered: [Choosing.Person: Date]

    /// Across and down, with the nail, and the most room there is for anybody inside it.
    static let wide = 36, high = 39, inside = 33
    private static let nail = 2, rail = 2
    /// How long after the first tap of the hammer the second one is.
    static let second = 0.17
    private static let settles = 0.62

    var body: some View {
        let last = plates.compactMap { hammered[$0] }.max()
        After(last, Self.settles) { time in
            drawn(time).rotationEffect(.degrees(last.map { Self.swing(time.timeIntervalSince($0)) } ?? 0), anchor: .top)
        }
        .frame(width: CGFloat(Self.wide) * square, height: CGFloat(Self.high) * square)
    }

    private func drawn(_ now: Date) -> some View {
        ZStack(alignment: .topLeading) {
            block(0x13204d, x: Double(Self.wide) / 2 - 1, y: 0, 2, 3)
            block(0xa3522f, x: 0, y: Self.nail, Self.wide, Self.high - Self.nail)
            block(0xb8673a, x: 1, y: Self.nail + 1, Self.wide - 2, Self.high - Self.nail - 2)
            Standing(who: who, square: square, up: -sunk, hops: false)
                .frame(width: CGFloat(Self.wide - Self.rail * 2) * square, height: CGFloat(Self.inside) * square)
                .background(Color(rgb: ink)).clipped()
                .offset(x: CGFloat(Self.rail) * square, y: CGFloat(Self.nail + Self.rail) * square)
            ForEach(plates, id: \.self) { person in
                let age = hammered[person].map { now.timeIntervalSince($0) } ?? 1
                Plate(square: square)
                    // It hangs off the first nail until the second one's in.
                    .rotationEffect(.degrees(age < Self.second ? 9 : 0), anchor: UnitPoint(x: 0.1, y: 0.5))
                    .offset(x: CGFloat(person == .first ? 5 : 20) * square, y: CGFloat(Self.high - 3) * square)
            }
        }
        .frame(width: CGFloat(Self.wide) * square, height: CGFloat(Self.high) * square, alignment: .topLeading)
    }

    private func block(_ ink: UInt32, x: Double, y: Int, _ wide: Int, _ high: Int) -> some View {
        Color(rgb: ink).frame(width: CGFloat(wide) * square, height: CGFloat(high) * square).offset(x: x * square, y: CGFloat(y) * square)
    }
    private func block(_ ink: UInt32, x: Int, y: Int, _ wide: Int, _ high: Int) -> some View { block(ink, x: Double(x), y: y, wide, high) }

    /// Each tap knocks it, and it's dead straight again long before anybody could look to see which one moved.
    private static func swing(_ age: Double) -> Double {
        func knock(_ age: Double) -> Double { age > 0 ? 1.7 * sin(age * 2 * .pi / 0.3) * exp(-age / 0.13) : 0 }
        return age < settles ? (knock(age) + knock(age - second)) * min(1, (settles - age) / 0.12) : 0
    }
}

/// Brass, twelve squares by three, and a nail at each end.
private struct Plate: View {
    let square: CGFloat
    private static let drawing = Lino(["yyyyyyyyyyyy", "ynyyyyyyyyny", "yyyyyyyyyyyy"]).image
    var body: some View { if let image = Self.drawing { Printing(image: image).frame(width: 12 * square, height: 3 * square) } }
}
