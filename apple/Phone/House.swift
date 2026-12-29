import AVFoundation
import Observation
import SwiftUI
import UIKit

/// Everything behind the front door: the museum, what it sounds like, who you are today, and how long to leave the lights on.
@MainActor @Observable
final class House {
    let museum: Museum
    let senses: Senses
    let library: StationLibrary
    /// Resources/Phone, where the owl and the sounds are.
    let folder: URL
    private(set) var day: Int
    /// What you said about the sound, or yes if you've never said.
    private(set) var wantsSound: Bool
    /// You've got music of your own on, and you haven't said you'd rather have ours.
    private(set) var polite = false
    /// Whether there should be any sound of ours, wherever you are.
    var sounding: Bool { wantsSound && !polite }
    @ObservationIgnored private var asked = false
    @ObservationIgnored private let welcome: Welcome
    @ObservationIgnored private var inside = false
    @ObservationIgnored private var elsewhere = false
    @ObservationIgnored private var volume: NSKeyValueObservation?
    @ObservationIgnored private var lastTouch = Date.now
    @ObservationIgnored private let memory: UserDefaults

    init(library: StationLibrary, folder: URL, museum: Museum? = nil, memory: UserDefaults = .standard) {
        let museum = museum ?? Museum()
        self.library = library
        self.folder = folder
        self.museum = museum
        self.memory = memory
        senses = Senses(folder: folder.appendingPathComponent("Sounds", isDirectory: true))
        welcome = Welcome(museum: museum, memory: memory)
        day = OfficeCalendar.day(at: .now)
        wantsSound = memory.object(forKey: "sound") as? Bool ?? true
        Look.bringFonts(from: folder)
        Cast.folder = folder
        Cast.roster = library.roster
        museum.tell = { [senses, weak museum] in senses.hear($0, turn: museum?.turn ?? 0) }
    }

    // MARK: Coming and going

    func open(still: Bool) async {
        inside = true
        lastTouch = .now
        settleSound()
        if !still { senses.tilt.start() }
        volume = AVAudioSession.sharedInstance().observe(\.outputVolume, options: [.old, .new]) { [weak self] _, change in
            guard let old = change.oldValue, let new = change.newValue, new > old else { return }
            Task { @MainActor in self?.louder() }
        }
        await museum.open()
    }

    func close() {
        inside = false
        volume = nil
        museum.close()
        senses.sound(false, asked: false)
        senses.tilt.stop()
        UIApplication.shared.isIdleTimerDisabled = false
        guard !elsewhere else { return } // the television goes on in a small window
        Task {
            try? await Task.sleep(for: .seconds(0.5))
            if !inside { await Sounds.handBack() }
        }
    }

    func greet() async { await welcome.hello() }

    /// You're somebody else after midnight in El Segundo.
    func watchTheCalendar() async {
        while !Task.isCancelled {
            day = OfficeCalendar.day(at: .now)
            try? await Task.sleep(for: .seconds(max(1, OfficeCalendar.nextMidnight(after: .now).timeIntervalSinceNow + 0.5)))
        }
    }

    // MARK: Sound

    func flipSound() {
        guard sounding, !asked, !elsewhere else { return wants(!sounding) }
        // It's on, but the ring switch may be keeping it quiet, and then you're asking to hear it.
        Task { wants(await senses.hushed()) }
    }

    private func wants(_ sound: Bool) {
        (wantsSound, asked) = (sound, sound)
        memory.set(sound, forKey: "sound")
        settleSound()
    }

    /// Turning it up is asking for it, whatever the ring switch says.
    private func louder() {
        guard inside, wantsSound, !elsewhere, !asked, !Sounds.quietPlease else { return }
        asked = true
        settleSound()
    }

    /// The television and the games have sounds of their own, so the room keeps quiet for them. Somebody else's music comes before either, unless you've asked.
    func settleSound() {
        guard inside else { return }
        polite = !asked && Sounds.quietPlease
        Band.manners = !sounding ? .silent : asked ? .asked : .polite
        senses.sound(sounding && !elsewhere, asked: asked)
    }

    /// You're at the television, or playing something.
    func away(_ on: Bool) {
        guard on != elsewhere else { return }
        elsewhere = on
        touched()
        settleSound()
    }

    // MARK: The lights

    func touched() { lastTouch = .now }

    /// He's worth watching without touching anything. So the screen stays on for ten minutes, or for as long as it's plugged in.
    /// Some of the games go all evening on nods, so they get an hour.
    func mindTheLights() async {
        UIDevice.current.isBatteryMonitoringEnabled = true
        defer { UIDevice.current.isBatteryMonitoringEnabled = false }
        while !Task.isCancelled {
            let plugged = [.charging, .full].contains(UIDevice.current.batteryState)
            UIApplication.shared.isIdleTimerDisabled = inside && (plugged || lastTouch.timeIntervalSinceNow > (elsewhere ? -3600 : -600))
            try? await Task.sleep(for: .seconds(15))
        }
    }
}

/// The room, the television if you turn the phone on its side, a game if you're playing one, the gift shop on the way out, and whatever bit of paper you're holding.
struct Front: View {
    let house: House
    @Environment(\.scenePhase) private var phase
    @Environment(\.accessibilityReduceMotion) private var still
    @State private var holding: Paper?
    @State private var game: Game?
    /// What the camera read off the television, if that's how you got here.
    @State private var invitation: Invitation?
    @State private var shopping = false
    @State private var sideways = false
    @State private var upright = false
    @State private var floating = false
    /// Not while you're holding a bit of paper, and not away from a picture that's floating over another app.
    private var watching: Bool { upright || floating || (sideways && holding == nil) }

    enum Paper: String, Identifiable { case map, you, cards, hours; var id: Self { self } }

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            if let game {
                game.play(folder: house.folder, roster: house.library.roster, invitation: invitation) { (self.game, invitation) = (nil, nil) }.transition(.opacity)
            } else if shopping {
                Shop(folder: house.folder, breeze: house.senses.breeze) { shopping = false }.transition(.opacity)
            } else if watching {
                Television(museum: house.museum, senses: house.senses, sounding: house.sounding, onSound: house.flipSound, onClose: roomAgain, floating: $floating).transition(.opacity)
            } else {
                Room(museum: house.museum, senses: house.senses, day: house.day, onSound: house.flipSound, onTelevision: television, onHours: { holding = .hours }, onMap: { holding = .map }, onYou: { holding = .you })
                    .transition(.opacity)
            }
        }
        .animation(.easeInOut(duration: 0.35), value: watching)
        .animation(.easeInOut(duration: 0.5), value: game)
        .animation(.easeInOut(duration: 0.5), value: shopping)
        .onChange(of: busy || holding != nil) { _, stay in Doorman.upright = stay }
        .onChange(of: busy || watching) { _, out in house.away(out) }
        .onChange(of: busy || watching || holding != nil) { _, elsewhere in house.museum.watched = !elsewhere }
        .onGeometryChange(for: Bool.self) { $0.size.width > $0.size.height } action: { now in
            if !now, sideways { upright = false }
            sideways = now
        }
        .simultaneousGesture(DragGesture(minimumDistance: 0).onChanged { _ in house.touched() })
        .statusBarHidden()
        // Without the bar at the foot, one push up from your own goal on the air field sends you both home, and so does a run up the glass.
        .persistentSystemOverlays(game == .field || game == .up ? .automatic : .hidden)
        .preferredColorScheme(.dark)
        .sheet(item: $holding) { paper in
            sheet(paper)
                .presentationDragIndicator(.visible)
                .presentationBackground(paper == .hours ? Color(rgb: 0x07070f) : Look.paper)
                .presentationCornerRadius(6)
        }
        .onChange(of: holding) { before, now in
            guard (before == nil) != (now == nil) else { return }
            // The games aren't on a bit of paper. The lights go out, and unless you've gone to play something they come back on.
            if (before ?? now) != .hours { house.senses.paper(now != nil) } else if game == nil { house.senses.lights(now == nil) }
        }
        .onChange(of: still, initial: true) {
            house.museum.still = still
            house.senses.breeze.calm = still
            if still { house.senses.tilt.stop() } else if phase != .background { house.senses.tilt.start() }
        }
        .onOpenURL(perform: visit)
        .task(id: phase == .background) { if phase == .background { house.close() } else { await house.open(still: still) } }
        .task(id: phase == .background) { if phase != .background { await house.greet() } }
        .task(id: phase == .background) { if phase != .background { await house.watchTheCalendar() } }
        .task(id: phase == .background) { if phase != .background { await house.mindTheLights() } }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification)) { _ in house.settleSound() }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.silenceSecondaryAudioHintNotification)) { _ in house.settleSound() }
    }

    /// Doing something that wants the phone the right way up.
    private var busy: Bool { game != nil || shopping }

    @ViewBuilder private func sheet(_ paper: Paper) -> some View {
        switch paper {
        case .map:
            Leaflet(museum: house.museum, visitor: Cast.visitor(on: house.day)?.standing, go: { stop in
                holding = nil
                // Put the map away first, then walk.
                Task {
                    try? await Task.sleep(for: .seconds(0.35))
                    house.museum.walk(to: stop)
                }
            }, postcards: { holding = .cards }, shop: { start(nil); shopping = true }, help: { open("https://officenoun.xyz/support/") }, privacy: { open("https://officenoun.xyz/privacy/#app") })
        case .you: Pass(roster: house.library.roster)
        case .cards: Postcards(library: house.library)
        case .hours: Hours(folder: house.folder, roster: house.library.roster, sounding: house.sounding, onSound: house.flipSound) { start($0) }
        }
    }

    private func start(_ next: Game?) {
        holding = nil
        (upright, shopping) = (false, false)
        game = next
    }

    private func open(_ page: String) { URL(string: page).map { UIApplication.shared.open($0) } }

    /// Links from the widget, and from anybody else who knows the address. A link to a game plays it, and any other puts it away.
    private func visit(_ link: URL) {
        guard link.scheme == "officenoun" else { return }
        let asked = Invitation(link)
        start(asked != nil ? .up : link.host().flatMap(Game.init))
        // Pointing the camera at the same one again means have another go.
        if asked != nil, asked == invitation { invitation = nil; Task { invitation = asked } } else { invitation = asked }
        switch link.host() {
        case "you": holding = .you
        case "map": holding = .map
        case "cards": holding = .cards
        case "hours": holding = .hours
        case "shop": shopping = true
        case "tv", "walls": television()
        default: break
        }
    }

    // MARK: Turning it on its side

    private var scene: UIWindowScene? { UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first { $0.activationState != .background } }

    private func television() {
        Doorman.upright = false
        upright = true // and it stays on if the phone won't turn
        scene?.requestGeometryUpdate(.iOS(interfaceOrientations: .landscapeRight)) { @Sendable _ in }
    }
    private func roomAgain() {
        upright = false
        floating = false
        if sideways { scene?.requestGeometryUpdate(.iOS(interfaceOrientations: .portrait)) { @Sendable _ in } }
    }
}
