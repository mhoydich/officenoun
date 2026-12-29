import SwiftUI
import UIKit

/// Everybody you met, on the museum's shelves, with a lamp each. The ones you got are lit.
struct Lineup: View {
    let met: [Minute.Met]
    /// How many he's seen to so far. He does them one at a time.
    let shown: Int
    let who: (Starter) -> Newcomer?
    let spot: Spot
    let still: Bool
    @ScaledMetric(relativeTo: .body) private var type: CGFloat = 1

    var body: some View {
        let shelves = Shelves(names: met.map(\.who.name), spot: spot, type: type)
        ZStack(alignment: .topLeading) {
            Look.color(Look.wall(.place) * 0.15)
            // The light goes up first, so nobody's standing in anybody else's.
            ForEach(met.indices, id: \.self) { i in
                let place = shelves.place(i)
                Pool(wall: who(met[i].who)?.wall ?? .zero, side: shelves.side)
                    .position(x: place.x, y: place.y - shelves.side * 0.55)
                    .opacity(lit(i) ? 1 : 0)
                    .animation(change(i), value: lit(i))
            }
            ForEach(0..<shelves.rows, id: \.self) { row in
                LinearGradient(colors: [.clear, Look.gilt.opacity(0.34), .clear], startPoint: .leading, endPoint: .trailing)
                    .frame(width: spot.size.width, height: 1.5)
                    .offset(y: shelves.feet(row))
            }
            ForEach(met.indices, id: \.self) { i in
                one(i, shelves).position(shelves.place(i))
            }
        }
        .frame(width: spot.size.width, height: spot.size.height, alignment: .topLeading)
    }

    private func lit(_ i: Int) -> Bool { i < shown && met[i].got }
    private func change(_ i: Int) -> Animation { still ? .easeOut(duration: 0.3) : .lamp(lit(i)) }

    private func one(_ i: Int, _ shelves: Shelves) -> some View {
        let seen = i < shown, lit = lit(i)
        return Figure(poses: who(met[i].who)?.poses, side: shelves.side, walking: false, lit: lit, asleep: !seen, still: still, hops: true)
            .overlay(alignment: .top) {
                Lamp(width: shelves.side * 0.44 / shelves.lamp, lit: lit).animation(change(i), value: lit)
                    .scaleEffect(shelves.lamp, anchor: .top).offset(y: 4 - shelves.above)
            }
            .overlay(alignment: .bottom) {
                if shelves.letters > 0 {
                    Text(met[i].who.name.replacing(" ", with: "\n"))
                        .font(.custom("Jost-Medium", fixedSize: shelves.letters))
                        .foregroundStyle(Look.cream.opacity(lit ? 0.95 : 0.55))
                        .multilineTextAlignment(.center)
                        .lineSpacing(-3)
                        .fixedSize()
                        .frame(height: shelves.name, alignment: .top)
                        .offset(y: shelves.name + 3)
                        .opacity(seen ? 1 : 0)
                        .animation(.easeOut(duration: 0.3), value: seen)
                }
            }
            // Its middle is its feet, so it can be put on a shelf.
            .frame(width: shelves.cell, height: 0, alignment: .bottom)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(met[i].got ? "\(met[i].who.name), got it" : "\(met[i].who.name), no idea")
    }
}

/// As big as they'll go, and then as many to a shelf as there's room for at that size.
@MainActor
private struct Shelves {
    let across: Int, rows: Int
    let side: CGFloat, cell: CGFloat, name: CGFloat
    /// Everybody's name is the same size, whatever the longest one needs. If there are too many of them to read, it's nothing.
    let letters: CGFloat
    /// Half the size, if there's been a stampede.
    let lamp: CGFloat
    var above: CGFloat { 24 * lamp }
    private let count: Int
    private let middle: CGFloat, top: CGFloat, tall: CGFloat
    private static let font = UIFont(name: "Jost-Medium", size: 100) ?? .systemFont(ofSize: 100)
    /// How long a word is, for every point of lettering.
    private static func long(_ word: Substring) -> CGFloat { NSString(string: String(word)).size(withAttributes: [.font: font]).width / 100 }

    init(names: [String], spot: Spot, type: CGFloat) {
        let count = max(1, names.count), start = max(spot.top, 12) + 26
        let room = CGRect(x: 10, y: start, width: spot.size.width - 20, height: spot.split(type) - start)
        let words = names.flatMap { $0.split(separator: " ") }, longest = words.map(Self.long).max() ?? 1
        let lines: CGFloat = names.contains { $0.contains(" ") } ? 2 : 1
        func under(_ letters: CGFloat) -> CGFloat { letters == 0 ? 3 : letters * 1.32 * lines + 4 }
        var best = (side: -CGFloat.infinity, letters: CGFloat(0), rows: 0, across: 1)
        for across in 1...12 {
            let rows = (count + across - 1) / across, wide = room.width / CGFloat(across)
            // Nobody gets a shelf to themselves, unless there's nobody else.
            if rows > 1, count - (rows - 1) * across == 1 { continue }
            let fits = min(13 * min(1.65, max(1, type)), (wide - 5) / longest), letters = fits < 8 ? 0 : fits
            let side = spot.whole(min(wide / 0.86, room.height / CGFloat(rows) - (letters == 0 ? 12 : 24) - under(letters), 176))
            // If they'd be the same size, it's bigger names, and then fewer shelves.
            if (side, letters, -rows) > (best.side, best.letters, -best.rows) { best = (side, letters, rows, across) }
        }
        (self.count, side, letters, rows, across) = (count, best.side, best.letters, best.rows, best.across)
        lamp = letters == 0 ? 0.5 : 1
        name = under(letters)
        cell = min(room.width / CGFloat(across), max(side * 1.06, letters * longest + 5))
        tall = 24 * lamp + side + name
        middle = spot.size.width / 2
        // Whatever's left over goes above and below.
        top = room.minY + (room.height - tall * CGFloat(rows)) / 2
    }

    func feet(_ row: Int) -> CGFloat { (top + CGFloat(row) * tall + above + side).rounded() }
    func place(_ i: Int) -> CGPoint {
        let row = i / across, many = min(across, count - row * across)
        return CGPoint(x: middle + (CGFloat(i % across) - CGFloat(many - 1) / 2) * cell, y: feet(row))
    }
}

/// What a small lamp does to the wall behind one person.
private struct Pool: View {
    let wall: SIMD3<Double>
    let side: CGFloat
    var body: some View {
        EllipticalGradient(stops: [
            .init(color: Look.color(wall * 1.9 + 0.05), location: 0), .init(color: Look.color(wall * 1.6).opacity(0.72), location: 0.45),
            .init(color: Look.color(wall * 1.2).opacity(0.2), location: 0.8), .init(color: Look.color(wall).opacity(0), location: 1)
        ], center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5)
            .frame(width: side * 1.5, height: side * 1.75)
    }
}

/// The owl in his corner, and whatever he's got to say.
struct Aside: View {
    let says: [String]
    /// How many of them he's said. The rest keep their places.
    let said: Int
    /// The lamps are on, so you can see him.
    let up: Bool
    let spot: Spot
    let still: Bool
    @ScaledMetric(relativeTo: .body) private var type: CGFloat = 1
    private static let goes = Animation.easeOut(duration: 0.14)

    var body: some View {
        // If the words need all the room, he goes and stands somewhere else. If they need more than that, they all get smaller together.
        ViewThatFits(in: .vertical) {
            VStack(alignment: .leading, spacing: 8) {
                words(1)
                Figure(poses: Cast.owl, side: spot.whole(spot.size.height > 780 ? 128 : 88), walking: false, lit: up, asleep: true, still: still, hops: true).offset(x: -14).padding(.top, 4)
            }
            ForEach([1, 0.92, 0.84, 0.76, 0.68], id: \.self) { much in
                VStack(alignment: .leading, spacing: 8) { words(much) }.padding(.bottom, max(spot.margin, spot.bottom))
            }
        }
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
        .frame(width: spot.size.width - spot.margin * 2, height: up ? spot.size.height - spot.split(type) + 14 : spot.size.height * 0.58, alignment: .bottomLeading)
        .frame(height: spot.size.height, alignment: .bottom)
        .offset(x: spot.margin)
        .opacity(says.isEmpty ? 0 : 1)
        // He waits for whatever was there before to go.
        .animation(says.isEmpty ? Self.goes : .easeInOut(duration: 0.3).delay(0.16), value: says)
        .allowsHitTesting(false)
    }

    private func words(_ much: CGFloat) -> some View {
        ForEach(Array(says.enumerated()), id: \.element) { i, line in
            let size = (i == 0 ? 25 : 19) * much
            ZStack(alignment: .topLeading) {
                Text(line).font(Look.medium(size)).lineSpacing(1).minimumScaleFactor(0.6).hidden()
                if i < said { Spoken(text: line, size: size, still: still).opacity(i == 0 ? 1 : 0.72).transition(.opacity) }
            }
            .transition(.asymmetric(insertion: .opacity, removal: .opacity.animation(Self.goes)))
        }
    }
}
