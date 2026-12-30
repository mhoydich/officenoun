import SwiftUI

/// What's outside. It's a print, so it's flat inks: a day is a few of them going up the window one after another, a square sun, and the sea along the bottom.
struct Sky: View {
    let minutes: Double
    /// The middle of the night, with nothing out there at all.
    let dark: Bool
    let plan: Pane

    /// From half past seven in the morning, whichever side of a quarter to nine that is.
    private var m: Double { minutes > Tuesday.dark + 20 ? minutes - Tuesday.round : minutes }

    var body: some View {
        let size = plan.size
        ZStack(alignment: .topLeading) {
            if !dark {
                ForEach(Self.day.indices, id: \.self) { i in ink(Self.day[i].ink, CGRect(origin: CGPoint(x: 0, y: Self.height(Self.day[i].heights, at: m) * size.height), size: size)) }
                if let sun {
                    ink(Stock.gold, sun)
                    // Where the sky's the colour it is, it's the colour that's coming next.
                    ink(Stock.red.paper, below(Self.height(Self.gold, at: m) * size.height, of: sun))
                    ink(Stock.gold, below(Self.height(Self.red, at: m) * size.height, of: sun))
                }
                ink(Stock.mint.paper, CGRect(x: 0, y: size.height - plan.sea * Self.height([(-75, 0), (-60, 1)], at: m), width: size.width, height: plan.sea))
                // The clock hangs from the ceiling.
                ink(Stock.blue, CGRect(x: plan.middle.x - plan.radius * 0.04, y: 0, width: plan.radius * 0.08, height: plan.middle.y))
            }
        }
        .frame(width: size.width, height: size.height, alignment: .topLeading)
        .clipped()
        .accessibilityHidden(true)
    }

    private func ink(_ ink: Color, _ box: CGRect) -> some View { ink.frame(width: box.width, height: box.height).offset(x: box.minX, y: box.minY) }
    private func below(_ top: CGFloat, of box: CGRect) -> CGRect {
        let from = min(box.maxY, max(box.minY, top))
        return CGRect(x: box.minX, y: from, width: box.width, height: box.maxY - from)
    }

    /// Each ink, and how far down the window its top edge is, minute by minute. One is the bottom and nought's the top.
    private static let day: [(ink: Color, heights: [(Double, Double)])] = [
        (Stock.pink.paper, [(-74, 1), (-24, 0)]),
        (Stock.cream.paper, [(-50, 1), (0, 0.34), (75, 0)]),
        (Stock.sky, [(-30, 1), (0, 0.68), (105, 0)]),
        (Stock.cream.paper, [(330, 1), (405, 0.72), (480, 0.25), (525, 0)]),
        (Stock.gold, gold),
        (Stock.red.paper, red)
    ]
    private static let gold = [(400.0, 1.0), (480, 0.55), (525, 0.12), (540, 0)], red = [(480.0, 1.0), (525, 0.62), (555, 0.1)]

    private static func height(_ heights: [(Double, Double)], at m: Double) -> Double {
        guard let next = heights.firstIndex(where: { $0.0 > m }) else { return heights.last?.1 ?? 0 }
        guard next > 0 else { return heights[0].1 }
        let (a, b) = (heights[next - 1], heights[next])
        return a.1 + (b.1 - a.1) * (m - a.0) / (b.0 - a.0)
    }

    /// It comes up on the left, goes over the top of the clock and down on the right.
    private var sun: CGRect? {
        let part = (m + 24) / 560, side = (plan.radius * 0.35).rounded(), low = plan.size.height - plan.sea
        guard part > 0, part < 1 else { return nil }
        let across = plan.size.width / 2 - side * 0.78, high = low - (plan.middle.y - plan.radius - side * 0.86)
        return CGRect(x: plan.middle.x - across * cos(part * .pi) - side / 2, y: low - high * pow(sin(part * .pi), 0.8) - side / 2, width: side, height: side)
    }
}
