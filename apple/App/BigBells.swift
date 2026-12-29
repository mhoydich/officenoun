import SwiftUI

/// Desk Bell Choir. This is only holding its place.
struct BigBells: View {
    let evening: Evening

    var body: some View {
        ZStack {
            BigWall()
            BigGlow(size: CGSize(width: 1500, height: 900), lit: true).offset(y: -160)
            BigLamp(lit: true).offset(y: -330)
            BigWords(text: "Desk Bell Choir".lowercased(), size: CGSize(width: 1200, height: 200)).offset(y: -140)
            HStack(spacing: 40) { ForEach(evening.people) { BigPerson(day: $0.nounDay, square: 7, still: evening.still) } }.offset(y: 300)
            BigOwl(square: 6, still: evening.still).offset(x: 760, y: 320)
            BigNumber(evening: evening)
            BigButton(name: "leave", says: "Leave", first: true, act: { evening.turn(.back) }) { BigPlate(text: "leave") }.offset(y: 460)
        }
    }
}
