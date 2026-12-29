import SwiftUI

/// the room, before anybody's playing anything. This is only holding its place.
struct BigRoom: View {
    let evening: Evening

    var body: some View {
        ZStack {
            BigWall()
            BigGlow(size: CGSize(width: 1500, height: 900), lit: true).offset(y: -160)
            BigLamp(lit: true).offset(y: -330)
            BigWords(text: "the room".lowercased(), size: CGSize(width: 1200, height: 200)).offset(y: -140)
            HStack(spacing: 0) { ForEach(evening.playing(false)) { BigGuest(player: $0, evening: evening) } }.offset(y: 330)
            BigOwl(square: 6, still: evening.still).offset(x: 760, y: 320)
            BigNumber(evening: evening)
            if let door = evening.door { QRCodeView(text: door.link, foreground: .night, background: .paper).frame(width: 460, height: 460).offset(x: -600, y: -60) }
            BigButton(name: "room.derby", says: "Leave", first: true, act: { evening.turn(.back) }) { BigPlate(text: "leave") }.offset(y: 460)
        }
    }
}
