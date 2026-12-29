import SwiftUI

/// What there is to look at. It's never got a title on it, because sometimes that's the answer.
enum BigQuizPicture: Equatable {
    case card(String), noun(Int), horse(Int)

    /// Only some of them can be up while there's still a question to answer.
    init?(_ question: QuizQuestion, answered: Bool) {
        guard answered || ["Picture Lesson", "Timeline", "Noun Roster"].contains(question.category) else { return nil }
        if let card = question.lessonCard { self = .card(card) } else if let day = question.nounDay { self = .noun(day) } else if question.id.hasPrefix("horse-"), let horse = Int(question.id.dropFirst(6)) { self = .horse(horse) } else { return nil }
    }

    /// How big one is, for how big the squares in it are.
    static func size(_ square: CGFloat) -> CGSize { CGSize(width: square * 45, height: square * 34.875) }
    /// The drawing's this much of a card, from here down to here.
    static let top = 0.128, foot = 0.748
}

/// Cards are opened off to one side, because an old television takes a moment over it. Only the last few are kept.
@MainActor
enum BigQuizCards {
    private struct Open: @unchecked Sendable { let image: CGImage? }
    private static var opened: [(card: String, image: CGImage)] = []

    static func known(_ card: String) -> CGImage? { opened.first { $0.card == card }?.image }

    static func open(_ card: String, _ library: StationLibrary) async {
        guard known(card) == nil else { return }
        let file = library.directory.appendingPathComponent("cards/" + card)
        let open = await Task.detached(priority: .userInitiated) { () -> Open in
            guard let whole = Look.open(file, most: 1350) else { return Open(image: nil) }
            let tall = CGFloat(whole.height)
            return Open(image: whole.cropping(to: CGRect(x: 0, y: tall * BigQuizPicture.top, width: CGFloat(whole.width), height: tall * (BigQuizPicture.foot - BigQuizPicture.top)).integral))
        }.value
        if let image = open.image { opened = Array(([(card, image)] + opened).prefix(3)) }
    }
}

/// It hangs on the wall like anything else in the museum: dark wood, a thin line of gilt, and the light falling down it.
struct BigQuizHung: View {
    let picture: BigQuizPicture
    let library: StationLibrary
    let square: CGFloat
    let soft: BigQuizSoft?
    /// Its own lamp, if there's room for one.
    var lamp = true
    /// How much of the big one there is.
    var level = 1.0
    @State private var image: CGImage?

    nonisolated static func rim(_ square: CGFloat) -> CGFloat { square > 10 ? 18 : 12 }

    var body: some View {
        let size = BigQuizPicture.size(square), rim = Self.rim(square), outer = CGSize(width: size.width + rim * 2, height: size.height + rim * 2)
        ZStack {
            if let halo = soft?.halo {
                Image(decorative: halo, scale: 1).resizable().renderingMode(.template).foregroundStyle(.black).frame(width: outer.width * 1.42, height: outer.height * 1.42).offset(y: rim * 1.6).opacity(0.85)
            }
            Rectangle().fill(LinearGradient(colors: [Color(rgb: 0x3a2b20), Look.wood, Color(rgb: 0x120d0a)], startPoint: .top, endPoint: .bottom)).frame(width: outer.width, height: outer.height)
            Rectangle().strokeBorder(LinearGradient(colors: [Look.edge, Look.edge.opacity(0.2)], startPoint: .top, endPoint: .bottom), lineWidth: 2).frame(width: outer.width, height: outer.height)
            Rectangle().strokeBorder(LinearGradient(colors: [Look.gilt, Look.brass.opacity(0.7)], startPoint: .top, endPoint: .bottom), lineWidth: 2.5).frame(width: size.width + 9, height: size.height + 9)
            ZStack(alignment: .bottom) {
                Color(rgb: paper)
                switch picture {
                case .card: if let image { Image(decorative: image, scale: 1).resizable().interpolation(.high).frame(width: size.width, height: size.height).transition(.opacity) }
                case .noun(let day): drawn(Horse.noun(day, eyes: .ahead))
                case .horse(let horse): drawn(Horse.face(horse))
                }
            }
            .frame(width: size.width, height: size.height)
            .clipped()
            .overlay { LinearGradient(colors: [.black.opacity(0), .black.opacity(0.12), .black.opacity(0.42)], startPoint: .top, endPoint: .bottom) }
            .overlay { Color(rgb: 0x04050a).opacity(0.42 * (1 - level)) }
            if lamp { BigLamp(width: size.width * 0.36, lit: true).offset(y: -outer.height / 2 - 34).opacity(0.55 + 0.45 * level) }
        }
        .animation(.easeOut(duration: 0.2), value: image == nil)
        .task(id: picture) {
            guard case .card(let card) = picture else { return }
            image = BigQuizCards.known(card)
            if image == nil { await BigQuizCards.open(card, library); image = BigQuizCards.known(card) }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    /// The colours they've always stood in front of.
    private var paper: UInt32 {
        switch picture {
        case .card: 0x15131a
        case .noun(let day): day % 2 == 0 ? 0xd5d7e1 : 0xe1d7d5
        case .horse: 0xf0d9b0
        }
    }
    @ViewBuilder private func drawn(_ image: CGImage?) -> some View {
        if let image { Image(decorative: image, scale: 1).resizable().interpolation(.none).frame(width: square * 32, height: square * 32) }
    }
}
