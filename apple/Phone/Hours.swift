import SwiftUI
import UIKit

/// What goes on after hours: games for real rooms, with real people in them. One phone does for everybody.
enum Game: String, CaseIterable, Identifiable {
    case owl, field, here
    var id: Self { self }

    var name: String {
        switch self {
        case .owl: "don’t wake the owl"
        case .field: "air field"
        case .here: "new here"
        }
    }
    var room: String {
        switch self {
        case .owl: "across a room. two of you or more."
        case .field: "across a table. two of you, and one lamp."
        case .here: "on the couch. as many as fit."
        }
    }

    @MainActor @ViewBuilder func play(folder: URL, roster: Roster, onDone: @escaping () -> Void) -> some View {
        switch self {
        case .owl: Perch(folder: folder, onDone: onDone)
        case .field: AirField(folder: folder, roster: roster, onDone: onDone)
        case .here: NewHere(folder: folder, roster: roster, onDone: onDone)
        }
    }
}

/// The other side of the map. It's dark in here, apart from the posters.
struct Hours: View {
    let folder: URL
    let roster: Roster
    let play: (Game) -> Void
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .firstTextBaseline) {
                    Text("after hours").font(Look.bold(30, .title)).lineLimit(1).minimumScaleFactor(0.5).layoutPriority(1).accessibilityAddTraits(.isHeader)
                    Spacer()
                    Button("close") { dismiss() }.font(Look.medium(16)).foregroundStyle(Look.cream.opacity(0.6)).frame(minWidth: 44, minHeight: 44, alignment: .trailing).fixedSize()
                }
                Text("the office is empty. one phone is enough.").font(Look.medium(17)).foregroundStyle(Look.cream.opacity(0.6))
                VStack(spacing: 14) { ForEach(Game.allCases) { poster($0) } }.padding(.top, 20)
            }
            .padding(.horizontal, 20)
            .padding(.top, 22)
            .padding(.bottom, 30)
        }
        .foregroundStyle(Look.cream)
        .background(Color(rgb: 0x07070f).ignoresSafeArea())
    }

    private func poster(_ game: Game) -> some View {
        Button { play(game) } label: {
            VStack(alignment: .leading, spacing: 1) {
                Spacer(minLength: 96)
                Text(game.name).font(Look.bold(25, .title2)).foregroundStyle(Look.cream)
                Text(game.room).font(Look.medium(16, .subheadline)).foregroundStyle(Look.cream.opacity(0.66))
            }
            .multilineTextAlignment(.leading)
            .shadow(color: .black.opacity(0.7), radius: 6)
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background { picture(game).accessibilityHidden(true) }
            .clipped()
            .overlay { Rectangle().strokeBorder(Look.edge.opacity(0.8), lineWidth: 1) }
            .contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
    }

    @ViewBuilder private func picture(_ game: Game) -> some View {
        switch game {
        case .owl: Dozing(folder: folder, still: still)
        case .field: Rally(still: still)
        case .here: Arrival(folder: folder, roster: roster, still: still)
        }
    }
}

/// Him, asleep on the poster. Watch him for a bit and he watches you.
private struct Dozing: View {
    let still: Bool
    @State private var pieces: Sitter.Pieces?

    init(folder: URL, still: Bool) {
        self.still = still
        _pieces = State(initialValue: Sitter.Pieces(folder.appendingPathComponent("Guard.png")))
    }

    var body: some View {
        GeometryReader { space in
            TimelineView(.animation(minimumInterval: 1 / 20, paused: still)) { time in
                let square = (space.size.width / 26).rounded(), sight = sight(still ? 0 : time.date.timeIntervalSinceReferenceDate)
                ZStack(alignment: .topLeading) {
                    LinearGradient(colors: [Color(rgb: 0x0b1024), Color(rgb: 0x05060d)], startPoint: .top, endPoint: .bottom)
                    if let pieces { Sitter(pieces: pieces, square: square, sight: sight).offset(x: space.size.width - square * 24.5, y: -square * 8.5) }
                }
                .frame(width: space.size.width, height: space.size.height, alignment: .topLeading)
            }
        }
    }

    private func sight(_ now: Double) -> Shift.Sight {
        let beat = now.truncatingRemainder(dividingBy: 7), peep = beat > 5.4 && beat < 6.5
        var face = Night.Face()
        if peep { (face.right, face.eyes) = (beat < 5.5 || beat > 6.4 ? .half : .open, beat < 5.95 ? 0 : 2) }
        // It's three to a bar, whether or not you can hear it.
        let glow = peep ? 0.1 : 0.25 + 0.5 * exp(-now.truncatingRemainder(dividingBy: 0.9) / 0.4)
        return Shift.Sight(light: 0, dim: 1, face: face, glow: glow, sink: 0, hop: 0)
    }
}

/// He minds the front door. While a game's on he won't let the phone turn. An iPad won't always turn back when it's asked, so on one of those it's upright all the time, and the television's behind its button.
final class Doorman: NSObject, UIApplicationDelegate {
    static var upright = false {
        didSet {
            guard upright != oldValue else { return }
            for scene in UIApplication.shared.connectedScenes { (scene as? UIWindowScene)?.keyWindow?.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations() }
        }
    }
    func application(_ application: UIApplication, supportedInterfaceOrientationsFor window: UIWindow?) -> UIInterfaceOrientationMask { Self.upright || Self.big ? .portrait : .allButUpsideDown }
    private static let big = UIDevice.current.model.hasPrefix("iPad")
}
