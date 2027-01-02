import SwiftUI
import UIKit

/// What goes on after hours: games for real rooms, with real people in them. One phone does for everybody, apart from the last one, which wants a television as well.
/// The one you can start by yourself comes first, and the ones that want a shelf and a quiet house, or a television, come last.
enum Game: String, CaseIterable, Identifiable {
    case field, here, owl
    /// Look up wants Office Noun on an Apple TV or a Mac, so the store's copy goes without it until there's one of those in the store as well.
    /// It isn't switched off in there, it's left out, down to the part that looks round your Wi-Fi. Every file that's only for this starts with a line like the next one.
    #if OFFICE_COIN
    case up
    static let said = "four games. three only need one screen."
    #else
    static let said = "three games. one screen does for all of them."
    #endif
    var id: Self { self }

    var name: String {
        switch self {
        case .owl: "don’t wake the owl"
        case .field: "air field"
        case .here: "new here"
        #if OFFICE_COIN
        case .up: "look up"
        #endif
        }
    }
    /// What you do.
    var how: String {
        switch self {
        case .owl: "creep up on him. freeze when he looks."
        case .field: "air hockey in the dark."
        case .here: "they act it out. you guess who you are."
        #if OFFICE_COIN
        case .up: "horses on the television. drum for yours."
        #endif
        }
    }
    /// Where, and how many of you it takes.
    var room: String {
        switch self {
        case .owl: "across a room. two or more."
        case .field: "across a table. two of you, or you and the owl."
        case .here: "on the couch. two or more."
        #if OFFICE_COIN
        case .up: "round the television. a phone each."
        #endif
        }
    }

    @MainActor @ViewBuilder func play(folder: URL, roster: Roster, invitation: Invitation? = nil, onDone: @escaping () -> Void) -> some View {
        switch self {
        case .owl: Perch(folder: folder, onDone: onDone)
        case .field: AirField(folder: folder, roster: roster, onDone: onDone)
        case .here: NewHere(folder: folder, roster: roster, onDone: onDone)
        #if OFFICE_COIN
        case .up: LookUp(invitation: invitation, onDone: onDone)
        #endif
        }
    }
}

/// The other side of the map. It's dark in here, apart from the posters.
struct Hours: View {
    let folder: URL
    let roster: Roster
    var sounding = true
    var onSound: () -> Void = {}
    let play: (Game) -> Void
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .firstTextBaseline) {
                    Text("after hours").font(Look.bold(30, .title)).lineLimit(1).minimumScaleFactor(0.5).layoutPriority(1).accessibilityAddTraits(.isHeader)
                    Spacer()
                    // However you've left the room is how the games come in, so you can change your mind here.
                    Button(action: onSound) { Image(systemName: sounding ? "speaker.wave.2.fill" : "speaker.slash.fill").contentTransition(.symbolEffect(.replace)).font(.system(size: 16, weight: .semibold)).frame(width: 44, height: 44).contentShape(Rectangle()) }
                        .foregroundStyle(Look.cream.opacity(0.6)).accessibilityLabel(sounding ? "Turn the sound off" : "Turn the sound on")
                    Button { dismiss() } label: { Text("close").font(Look.medium(16)).foregroundStyle(Look.cream.opacity(0.6)).frame(minWidth: 44, minHeight: 44, alignment: .trailing).contentShape(Rectangle()) }.fixedSize()
                }
                Text(Game.said).font(Look.medium(17)).foregroundStyle(Look.cream.opacity(0.6))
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
                Spacer(minLength: 92)
                Text(game.name).font(Look.bold(25, .title2)).foregroundStyle(Look.cream)
                Text(game.how).font(Look.medium(16, .subheadline)).foregroundStyle(Look.cream.opacity(0.92)).fixedSize(horizontal: false, vertical: true)
                Text(game.room).font(Look.medium(14, .footnote)).foregroundStyle(Look.cream.opacity(0.6)).fixedSize(horizontal: false, vertical: true)
            }
            .multilineTextAlignment(.leading)
            .shadow(color: .black.opacity(0.7), radius: 6)
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background {
                // Whatever's on the poster, you can read what's under it.
                picture(game).accessibilityHidden(true)
                    .overlay { LinearGradient(stops: [.init(color: .clear, location: 0.46), .init(color: Color(rgb: 0x05060c).opacity(0.88), location: 0.8)], startPoint: .top, endPoint: .bottom) }
            }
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
        #if OFFICE_COIN
        case .up: Lookers(still: still)
        #endif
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
                // On a wide poster he keeps to the right, or his eyes would be behind the words.
                let square = min(Doorman.big ? 15 : .infinity, (space.size.width / 26).rounded()), sight = sight(still ? 0 : time.date.timeIntervalSinceReferenceDate)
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

/// He minds the front door. While a game's on he won't let the phone turn. An iPad goes whichever way up you like and its windows come in any shape, so on one of those he doesn't mind at all.
final class Doorman: NSObject, UIApplicationDelegate {
    static var upright = false { didSet { if upright != oldValue { turn() } } }
    /// In one of the rooms off the front desk, most of which are only drawn one way up.
    static var indoors = false { didSet { if indoors != oldValue { turn() } } }
    private static func turn() {
        for scene in UIApplication.shared.connectedScenes { (scene as? UIWindowScene)?.keyWindow?.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations() }
    }
    func application(_ application: UIApplication, supportedInterfaceOrientationsFor window: UIWindow?) -> UIInterfaceOrientationMask { Self.big ? .all : Self.upright || Self.indoors ? .portrait : .allButUpsideDown }
    /// Somebody might be opening the app by touching one of our calls, and it's only told who's asking if somebody's listening by now.
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        Switchboard.shared.listen()
        return true
    }
    static let big = UIDevice.current.model.hasPrefix("iPad")
    /// Which way up the picture is, on an iPad. A phone's games are only ever the tall way up, and its room's leant like this since it opened.
    static var facing: UIInterfaceOrientation {
        guard big else { return .portrait }
        return UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first?.effectiveGeometry.interfaceOrientation ?? .portrait
    }
}
