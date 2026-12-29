import SwiftUI

/// Somebody's won. All the lights are on, and they're the colour of the phone in the winner's hand, so with the curtains shut that's the colour of the whole room.
struct BigWinner<Who: View>: View {
    let evening: Evening
    let name: String
    /// What the owl's got to say about it.
    let line: String
    let tint: UInt32
    /// Where whoever it is is, across the sheet, because that's where the light goes.
    var at: CGFloat = Big.size.width / 2
    @ViewBuilder let who: Who
    /// Everybody's had a good look, so there's a moment for whoever's only just come.
    @State private var seen = false

    /// White where the bulb is, then their colour, then a deeper one.
    private var fall: [Gradient.Stop] {
        let deep = Horse.mix(tint, 0x000000, 0.22)
        return (0...14).map { i in
            let far = Double(i) / 14, hot = exp(-9 * far * far)
            return .init(color: Color(rgb: Horse.mix(Horse.mix(tint, 0xfffaf0, 0.82 * hot), deep, min(1, max(0, (far - 0.45) / 0.55)))), location: far)
        }
    }

    /// It goes in the middle, unless that'd put the end of it under the number.
    private var place: CGRect {
        let tall: CGFloat = 210, room = Big.size.width - Big.side * 2 - (evening.door == nil ? 0 : BigNumber.room)
        let wide = min(room, Nameplate(text: name).path(in: CGRect(x: 0, y: 0, width: 9000, height: tall)).boundingRect.width)
        return CGRect(x: min(Big.size.width / 2, Big.side + room - wide / 2) - wide / 2, y: Big.edge, width: wide, height: tall)
    }

    var body: some View {
        let place = place
        ZStack {
            Color(rgb: Horse.mix(tint, 0x000000, 0.22)).padding(-Big.spill)
            EllipticalGradient(stops: fall, center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5).frame(width: 3250, height: 1690).offset(x: at - Big.size.width / 2, y: 26)
                .frame(width: Big.size.width + Big.spill * 2, height: Big.size.height + Big.spill * 2).clipped()
            Color(rgb: Horse.mix(tint, 0x000000, Self.shade)).frame(width: Big.size.width + Big.spill * 2, height: Big.spill).offset(y: Big.floor - Big.size.height / 2 + Big.spill / 2)
            who
            BigWords(text: name, size: place.size, color: Look.ink).offset(x: place.midX - Big.size.width / 2, y: place.midY - Big.size.height / 2)
            Text(line).font(Big.medium(54)).foregroundStyle(Look.cream).lineLimit(1).minimumScaleFactor(0.7)
                .frame(width: 1240, height: 80, alignment: .leading).offset(x: Big.side + 620 - Big.size.width / 2, y: Big.foot - Big.size.height / 2)
            BigNumber(evening: evening, ink: true).opacity(seen ? 1 : 0).animation(.easeOut(duration: 0.4), value: seen)
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .task { try? await Task.sleep(for: .seconds(1.8)); seen = true }
        .saidAloud("\(name). \(line)")
    }

    /// How much darker the floor is than the room. Anything less and you couldn't read cream on the pale ones.
    static var shade: Double { 0.55 }
}
