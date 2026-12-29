import SwiftUI

/// The television's half of the games: one picture at a time, as big as the wall.
/// Everything's laid out on a sheet 1920 wide and 1080 tall, and the whole sheet's made to fit whatever it's on.
enum Big {
    static let size = CGSize(width: 1920, height: 1080)
    /// Nothing anybody has to read or press goes nearer the edge than this. Some televisions still cut it off.
    static let side: CGFloat = 96, edge: CGFloat = 64
    /// How much further than the sheet the paint goes, for windows that aren't the shape of a television.
    static let spill: CGFloat = 700
    static let night = Color(rgb: 0x05060c)
    /// The games' own colours. The phones have the same ones in the same order.
    static let tints: [UInt32] = [0xff704e, 0xffc446, 0x81ddc7, 0xb8b8ef, 0xff9fb0, 0x9de07c]

    /// From the sofa, nothing under 36 can be read.
    static func bold(_ size: CGFloat) -> Font { .custom("Jost-Bold", fixedSize: size) }
    static func medium(_ size: CGFloat) -> Font { .custom("Jost-Medium", fixedSize: size) }

    /// The engine talks like a man with a megaphone. Up here everything's said the way the rest of the museum says it.
    static func quietly(_ words: String) -> String {
        words.lowercased().replacing("'", with: "’").replacing("!", with: ".").replacing(" — ", with: ", ")
    }

    /// The number on the television, in two halves so it can be read out.
    static func number(_ pin: String) -> String { pin.count == 6 ? "\(pin.prefix(3)) \(pin.suffix(3))" : pin }
}

/// Everything a picture's told about tonight. While something's running it comes round thirty times a second.
@MainActor
struct Evening {
    /// The things that aren't part of a game: open the door to phones, put a game on, and go back to the wall.
    enum Turn: Equatable { case open, play(ArcadeGameID), back }

    let world: ArcadeWorldSnapshot
    /// Everybody in the room, with the television first.
    let people: [PlayerIdentity]
    /// Whoever's got the remote.
    let me: PlayerIdentity
    let library: StationLibrary
    /// Phones can come in, and this is what they have to say at the door. There's nothing here if it's shut.
    let door: (code: String, number: String, link: String)?
    /// It couldn't be opened.
    let stuck: Bool
    /// Somebody's asked for less moving about.
    let still: Bool
    let send: (ArcadeAction) -> Void
    let turn: (Turn) -> Void

    /// Everybody who's come in with a phone, in the order they came.
    var phones: [PlayerIdentity] { people.filter { $0.id != me.id && !$0.isBot } }
    /// Everybody who's in this one. The remote only counts if it's being used, or if there's nobody else.
    func playing(_ remote: Bool) -> [PlayerIdentity] { remote || phones.isEmpty ? [me] + phones : phones }
    func who(_ id: UUID?) -> PlayerIdentity? { people.first { $0.id == id } }
    func name(_ id: UUID?) -> String { id == me.id ? "the remote" : who(id)?.name.lowercased() ?? "somebody" }
    /// Something the engine's said, said quietly, about the remote rather than the television.
    func said(_ words: String) -> String { Big.quietly(words.replacing(me.name, with: "the remote")) }
}

extension ArcadeAction {
    /// Which game it's a part of, if it's a part of one.
    var game: ArcadeGameID? {
        switch self {
        case .selectGame(let game): game
        case .setReady, .updateAvatar: nil
        case .derbyPickHorse, .derbyStartRace, .derbyCheer, .derbyReset: .derby
        case .jamToggleStep, .jamPlayNote, .jamSetTempo, .jamSetScale, .jamLoadPreset, .jamClear, .jamTogglePlay: .jam
        case .bellStart, .bellRing: .bells
        case .quizStart, .quizAnswer, .quizNext: .quiz
        }
    }

    /// Whether it's somebody asking for a game, and not what's left of the last one. When whoever's got the remote has gone back to the wall,
    /// there are still people drumming, and phones that ask for the next question by themselves.
    var asks: Bool {
        switch self {
        case .setReady, .updateAvatar, .derbyCheer, .jamPlayNote, .bellRing, .quizAnswer, .quizNext: false
        default: true
        }
    }
}

/// Whichever picture's up. There's never anything else on the wall with it.
struct BigHouse: View {
    @ObservedObject var coordinator: ArcadeCoordinator
    let library: StationLibrary
    /// Back to whatever was on before.
    let leave: () -> Void
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.scenePhase) private var scene
    #if os(tvOS)
    @Namespace private var room
    #endif

    init(coordinator: ArcadeCoordinator, library: StationLibrary, leave: @escaping () -> Void) {
        (self.coordinator, self.library, self.leave) = (coordinator, library, leave)
        Self.unpack(library)
    }

    var body: some View {
        let evening = evening
        BigSheet {
            ZStack {
                switch coordinator.displayedGame {
                case nil: BigRoom(evening: evening).transition(.lights)
                case .derby: BigRace(evening: evening).transition(.lights)
                case .jam: BigLights(evening: evening).transition(.lights)
                case .bells: BigBells(evening: evening).transition(.lights)
                case .quiz: BigQuiz(evening: evening).transition(.lights)
                }
            }
            .animation(.linear(duration: 0.6), value: coordinator.displayedGame)
        }
        #if os(tvOS)
        .environment(\.bigRoom, room)
        .focusScope(room)
        .onExitCommand(perform: back)
        #elseif os(macOS)
        .overlay(alignment: .topLeading) { WayOut(act: back) }
        #endif
        .task(id: scene) { if scene == .active { openUp() } }
    }

    private var evening: Evening {
        #if STATION_RENDER
        let still = still || Pretend.shared.still
        #endif
        let room = coordinator.room, open = room.role == .host
        return Evening(world: coordinator.displayedWorld, people: coordinator.displayedPlayers, me: room.localPlayer, library: library,
                       door: open ? (room.roomCode, room.pairingPIN, coordinator.pairingURLString) : nil, stuck: room.role == .solo && !room.statusNote.isEmpty,
                       still: still, send: coordinator.send, turn: turn)
    }

    private func turn(_ turn: Evening.Turn) {
        switch turn {
        case .open: coordinator.startHosting()
        case .play(let game): coordinator.openGame(game)
        case .back: coordinator.leaveGame()
        }
    }

    /// A game goes back to the wall, and the wall goes back to the television.
    private func back() { coordinator.displayedGame == nil ? leave() : coordinator.leaveGame() }

    /// A television opens its door as soon as you get here. A Mac has to ask somebody first, so there it waits to be told.
    private func openUp() {
        #if os(tvOS)
        guard coordinator.room.role == .solo, ProcessInfo.processInfo.environment["OFFICE_OFFLINE_TEST"] != "1" else { return }
        coordinator.startHosting()
        #endif
    }

    /// The lettering, the people and the horses all come out of the phone's box.
    static func unpack(_ library: StationLibrary) {
        guard Cast.roster == nil else { return }
        let folder = library.directory.deletingLastPathComponent().appendingPathComponent("Phone", isDirectory: true)
        Look.bringFonts(from: folder)
        Cast.folder = folder
        Cast.roster = library.roster
    }
}

extension AnyTransition {
    /// The lights go down on one before they come up on the next.
    static var lights: AnyTransition { .asymmetric(insertion: .opacity.animation(.easeOut(duration: 0.4).delay(0.25)), removal: .opacity.animation(.easeIn(duration: 0.25))) }
}

#if os(macOS)
/// A television has a button on its remote for this. A Mac's is only there while the mouse is moving.
private struct WayOut: View {
    let act: () -> Void
    @State private var moved: Date?

    var body: some View {
        Color.clear.contentShape(Rectangle()).allowsHitTesting(false)
            .overlay(alignment: .topLeading) {
                Button(action: act) { Image(systemName: "xmark").font(.system(size: 17, weight: .bold)).foregroundStyle(Look.cream).frame(width: 52, height: 52).contentShape(Rectangle()) }
                    .buttonStyle(.plain)
                    .keyboardShortcut(.cancelAction)
                    .accessibilityLabel("Leave")
                    .opacity(moved == nil ? 0 : 0.8)
                    .animation(.easeOut(duration: 0.3), value: moved == nil)
            }
            .onContinuousHover { if case .active = $0 { if moved.map({ $0.timeIntervalSinceNow < -0.3 }) ?? true { moved = .now } } else { moved = nil } }
            .task(id: moved) {
                guard moved != nil else { return }
                try? await Task.sleep(for: .seconds(2.5))
                if !Task.isCancelled { moved = nil }
            }
    }
}
#endif

/// A sheet the shape of a television, made to fit. Paint that goes past its edges shows if there's anywhere for it to show.
struct BigSheet<Picture: View>: View {
    @ViewBuilder let picture: Picture

    var body: some View {
        GeometryReader { space in
            let scale = min(space.size.width / Big.size.width, space.size.height / Big.size.height)
            picture
                .frame(width: Big.size.width, height: Big.size.height)
                .scaleEffect(scale)
                .frame(width: space.size.width, height: space.size.height)
                .clipped()
        }
        .background(Big.night)
        .ignoresSafeArea()
        .environment(\.colorScheme, .dark)
    }
}

/// The engine says where things are thirty times a second, or less, and a television draws sixty. This fills in the ones between.
/// Ask it every time you draw, with whatever was last heard.
@MainActor
final class Glides {
    struct Track {
        private(set) var from: Double, to: Double, since: TimeInterval, lasts = 1 / 30.0
        init(_ value: Double, _ now: TimeInterval) { (from, to, since) = (value, value, now) }

        func value(_ now: TimeInterval) -> Double { from + (to - from) * min(1, max(0, (now - since) / lasts)) }
        mutating func hear(_ value: Double, _ now: TimeInterval, _ most: TimeInterval) {
            guard value != to else { return }
            let here = self.value(now)
            lasts = min(most, max(1 / 120, now - since))
            (from, to, since) = (here, value, now)
        }
    }
    private var tracks: [String: Track] = [:]

    /// `most` is the longest it'll take to get anywhere. A jump bigger than `jump` is somewhere new, and it just goes there.
    func follow(_ name: String, _ heard: Double, _ now: TimeInterval, most: TimeInterval = 0.12, jump: Double = .infinity) -> Double {
        var track = tracks[name] ?? Track(heard, now)
        if abs(track.to - heard) > jump { track = Track(heard, now) } else { track.hear(heard, now, most) }
        tracks[name] = track
        return track.value(now)
    }
    func forget() { tracks = [:] }
}
