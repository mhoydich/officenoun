import SwiftUI

/// The kind there is on a school wall. It's the only round thing in the magazine.
struct WallClock: View {
    let lit: Bool
    /// Turns of each hand, from the top.
    let big: Double, small: Double
    let radius: CGFloat

    /// With the lights out you can only just see it.
    private static let dim = Color(rgb: 0x5a69a8)

    var body: some View {
        ZStack {
            Face(lit: lit, radius: radius).equatable()
            Hand(long: 0.52, tail: 0.13, wide: 0.088, radius: radius).fill(lit ? Stock.blue : Self.dim).rotationEffect(.degrees(small * 360))
            Hand(long: 0.8, tail: 0.2, wide: 0.072, radius: radius).fill(lit ? Stock.red.paper : Stock.rose).rotationEffect(.degrees(big * 360))
            Circle().fill(lit ? Stock.red.paper : Stock.rose).frame(width: radius * 0.15, height: radius * 0.15)
        }
        .frame(width: radius * 2, height: radius * 2)
    }

    /// Everything that doesn't go round.
    private struct Face: View, Equatable {
        let lit: Bool
        let radius: CGFloat
        var body: some View {
            let ink = lit ? Stock.blue : WallClock.dim
            ZStack {
                Circle().fill(ink)
                Circle().fill(lit ? Stock.bright : Stock.blue).padding(radius * 0.07)
                Marks(five: false).fill(ink)
                Marks(five: true).fill(ink)
                ForEach(1...12, id: \.self) { hour in
                    let turn = Double(hour) * .pi / 6
                    Text("\(hour)").font(.custom("Jost-Bold", fixedSize: radius * 0.2)).foregroundStyle(ink)
                        .offset(x: sin(turn) * radius * 0.67, y: -cos(turn) * radius * 0.67)
                }
            }
        }
    }

    /// The minutes, or the twelve that count.
    private struct Marks: Shape {
        let five: Bool
        func path(in room: CGRect) -> Path {
            let radius = room.width / 2, wide = radius * (five ? 0.026 : 0.012), from = radius * (five ? 0.8 : 0.835)
            return Path { path in
                for minute in 0..<60 where (minute % 5 == 0) == five {
                    let turn = CGAffineTransform(translationX: room.midX, y: room.midY).rotated(by: Double(minute) * .pi / 30)
                    path.addRect(CGRect(x: -wide / 2, y: -radius * 0.88, width: wide, height: radius * 0.88 - from), transform: turn)
                }
            }
        }
    }

    /// A plain bar, a bit thinner at the far end, with a tail behind the pin to balance it.
    private struct Hand: Shape {
        let long: CGFloat, tail: CGFloat, wide: CGFloat, radius: CGFloat
        func path(in room: CGRect) -> Path {
            let x = room.midX, y = room.midY, half = wide * radius / 2
            return Path { path in
                path.addLines([CGPoint(x: x - half, y: y + tail * radius), CGPoint(x: x - half * 0.72, y: y - long * radius), CGPoint(x: x + half * 0.72, y: y - long * radius), CGPoint(x: x + half, y: y + tail * radius)])
                path.closeSubpath()
            }
        }
    }
}
