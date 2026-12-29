import SwiftUI

/// Office Blitz. This is only holding its place.
struct BigQuiz: View {
    let evening: Evening

    var body: some View {
        ZStack {
            let who = evening.phones.first ?? evening.me
            BigWinner(name: evening.name(who.id), line: "knows everything.", tint: who.colorHex) { BigPerson(day: who.nounDay, square: 18, still: evening.still).offset(y: 110) }
            BigButton(name: "leave", says: "Leave", first: true, act: { evening.turn(.back) }) { BigPlate(text: "leave") }.offset(y: 460)
        }
    }
}
