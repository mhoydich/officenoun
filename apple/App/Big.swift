import CoreText
import SwiftUI

/// The television's half of the games: one picture at a time, as big as the wall.
/// Everything's laid out on a sheet 1920 wide and 1080 tall, and the whole sheet's made to fit whatever it's on.
enum Big {
    static let size = CGSize(width: 1920, height: 1080)
    /// Nothing anybody has to read or press goes nearer the edge than this. Some televisions still cut it off.
    static let side: CGFloat = 96, edge: CGFloat = 64
    /// Where most walls stop and the floor starts, and the line underneath that the last of the words go along.
    static let floor: CGFloat = 936, foot: CGFloat = 986
    /// How much further than the sheet the paint goes, for windows that aren't the shape of a television.
    static let spill: CGFloat = 700
    static let night = Color(rgb: 0x05060c)
    /// The games' own colours. The phones have the same ones in the same order.
    static let tints: [UInt32] = [0xff704e, 0xffc446, 0x81ddc7, 0xb8b8ef, 0xff9fb0, 0x9de07c]
    /// A remote hasn't got a colour of its own, so whoever's got it is in ordinary lamplight.
    static let remote: UInt32 = 0xffe2b0

    /// From the sofa, nothing under 36 can be read.
    static func bold(_ size: CGFloat) -> Font { .custom("Jost-Bold", fixedSize: size) }
    static func medium(_ size: CGFloat) -> Font { .custom("Jost-Medium", fixedSize: size) }
    /// How wide some words are going to be.
    @MainActor static func wide(_ words: String, _ size: CGFloat, bold: Bool = true) -> CGFloat {
        let key = bold ? words : words + "\n"
        if let known = widths[key] { return known * size / 100 }
        if widths.count > 200 { widths = [:] }
        let line = NSAttributedString(string: words, attributes: [NSAttributedString.Key(kCTFontAttributeName as String): CTFontCreateWithName((bold ? "Jost-Bold" : "Jost-Medium") as CFString, 100, nil)])
        let wide = CGFloat(CTLineGetTypographicBounds(CTLineCreateWithAttributedString(line), nil, nil, nil))
        widths[key] = wide
        return wide * size / 100
    }
    /// At a hundred to the letter.
    @MainActor private static var widths: [String: CGFloat] = [:]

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
    /// The colour of the light in somebody's hand.
    func light(_ one: PlayerIdentity) -> UInt32 { one.id == me.id ? Big.remote : one.colorHex }
    /// Something the engine's said, said quietly, about the remote rather than the television.
    func said(_ words: String) -> String {
        // Only where it's the whole of a name. On a Mac, Mackenzie would be “the remotekenzie”.
        let mine = "(?<![\\p{L}\\p{N}])" + NSRegularExpression.escapedPattern(for: me.name) + "(?![\\p{L}\\p{N}])"
        return Big.quietly(words.replacingOccurrences(of: mine, with: "the remote", options: .regularExpression))
    }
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

    /// Whether it's somebody in the middle of playing, and not somebody asking for something.
    var plays: Bool {
        switch self {
        case .derbyCheer, .jamPlayNote, .bellRing, .quizAnswer, .quizNext: true
        default: false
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
            BigBlackout(scene: coordinator.displayedGame) { game in
                switch game {
                case nil: BigRoom(evening: evening)
                case .derby: BigRace(evening: evening)
                case .jam: BigLights(evening: evening)
                case .bells: BigBells(evening: evening)
                case .quiz: BigQuiz(evening: evening)
                }
            }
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

/// One picture at a time. When there's another one to show the lights go down, it's changed while nobody can see, and they come back up.
/// It's the dark that comes and goes. If the pictures faded you'd see through everybody in them, and an old television would have two to draw at once.
struct BigBlackout<Scene: Equatable, Inside: View>: View {
    let scene: Scene
    /// It starts in the dark anyway, so there's nothing to hide.
    var cut = false
    @ViewBuilder let inside: (Scene) -> Inside
    @State private var shown: Scene?
    @State private var dark = false
    @State private var kept = Kept()

    /// The way it was, because by the time the lights are down the world's moved on.
    private final class Kept { var last: Inside? }

    var body: some View {
        let picture = cut || (shown ?? scene) == scene ? inside(scene) : kept.last ?? inside(scene)
        let _ = kept.last = picture
        // In one piece, or everything in it gets a dark of its own.
        ZStack { picture }.dark(dark).task(id: scene) {
            guard shown != nil, !cut else { return (shown, dark) = (scene, false) }
            if shown != scene {
                withAnimation(.easeIn(duration: 0.25)) { dark = true }
                try? await Task.sleep(for: .seconds(0.26))
                if Task.isCancelled { return }
                shown = scene
                // An old one might want a moment to hang the next picture.
                try? await Task.sleep(for: .seconds(0.06))
                if Task.isCancelled { return }
            }
            if dark { withAnimation(.easeOut(duration: 0.4)) { dark = false } }
        }
    }
}

extension View {
    /// All the lights are off, as far as there's any window.
    func dark(_ dark: Bool) -> some View { overlay { Big.night.padding(-Big.spill).opacity(dark ? 1 : 0).allowsHitTesting(false).accessibilityHidden(true) } }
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
