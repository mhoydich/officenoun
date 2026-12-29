import SwiftUI

/// Somebody who's come in: them, the phone in their hand, and their name on the floor in front.
/// The phone's lit in the colour the television gave it, and so's the real one in their real hand. It's how they find themselves.
struct BigGuest: View {
    let player: PlayerIdentity
    let evening: Evening
    var square: CGFloat = 6
    var eyes = Horse.Eyes.ahead
    /// When it's off, there's their glasses and there's their phone.
    var lit = true
    var turned = false
    /// Change it and they hop.
    var hops = 0
    /// How much room there is for the name. Nothing says no name at all.
    var room: CGFloat? = 216

    private var remote: Bool { player.id == evening.me.id }

    var body: some View {
        VStack(spacing: 10) {
            ZStack(alignment: .topLeading) {
                BigPerson(day: player.nounDay, square: square, eyes: eyes, lit: lit, turned: turned, hops: hops, still: evening.still)
                BigPhone(tint: remote ? nil : player.colorHex, square: square).offset(x: square * (turned ? 23 : 3), y: square * 21)
            }
            if let room {
                Text(evening.name(player.id)).font(Big.bold(40)).foregroundStyle(Look.cream.opacity(lit ? 1 : 0.55)).lineLimit(1).minimumScaleFactor(0.66).truncationMode(.tail)
                    .frame(width: room, height: 48)
                    .animation(.lamp(lit), value: lit)
            }
        }
        .accessibilityElement()
        .accessibilityLabel(evening.name(player.id))
    }
}

/// What they're holding. Whoever's got the remote has got the remote.
struct BigPhone: View {
    let tint: UInt32?
    var square: CGFloat = 6

    var body: some View {
        ZStack {
            if let tint {
                BigGlow(size: CGSize(width: square * 30, height: square * 30), lit: true, color: Color(rgb: tint), strength: 0.7)
                Color(rgb: 0x0b0b10).frame(width: square * 6, height: square * 10)
                Color(rgb: Horse.mix(tint, 0xffffff, 0.25)).frame(width: square * 4, height: square * 8)
            } else {
                Color(rgb: 0x0b0b10).frame(width: square * 4, height: square * 11)
                Look.cream.frame(width: square * 2, height: square * 2).offset(y: square * -3.5)
            }
        }
        .frame(width: square * 6, height: square * 10)
        .accessibilityHidden(true)
    }
}

/// Somebody's won. All the lights are on, and they're the colour of the phone in the winner's hand, so with the curtains shut that's the colour of the whole room.
struct BigWinner<Who: View>: View {
    let name: String
    /// What the owl's got to say about it.
    let line: String
    let tint: UInt32
    @ViewBuilder let who: Who

    /// White where the bulb is, then their colour, then a deeper one.
    private var fall: [Gradient.Stop] {
        let deep = Horse.mix(tint, 0x000000, 0.22)
        return (0...14).map { i in
            let far = Double(i) / 14, hot = exp(-9 * far * far)
            return .init(color: Color(rgb: Horse.mix(Horse.mix(tint, 0xfffaf0, 0.82 * hot), deep, min(1, max(0, (far - 0.45) / 0.55)))), location: far)
        }
    }

    var body: some View {
        ZStack {
            EllipticalGradient(stops: fall, center: UnitPoint(x: 0.5, y: 0.52), startRadiusFraction: 0, endRadiusFraction: 0.62).frame(width: Big.size.width + Big.spill, height: Big.size.height + Big.spill * 0.4)
                .background(Color(rgb: Horse.mix(tint, 0x000000, 0.22)).padding(-Big.spill))
            Color(rgb: Horse.mix(tint, 0x000000, 0.42)).frame(width: Big.size.width + Big.spill * 2, height: Big.spill).offset(y: 936 - Big.size.height / 2 + Big.spill / 2)
            who
            BigWords(text: name, size: CGSize(width: Big.size.width - Big.side * 2, height: 210), color: Look.ink).offset(y: Big.edge + 105 - Big.size.height / 2)
            Text(line).font(Big.medium(54)).foregroundStyle(Look.cream).multilineTextAlignment(.leading).lineLimit(2).minimumScaleFactor(0.7)
                .frame(width: 1100, height: 80, alignment: .leading).offset(x: Big.side + 550 - Big.size.width / 2, y: 1000 - Big.size.height / 2)
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .saidAloud("\(name). \(line)")
    }
}
