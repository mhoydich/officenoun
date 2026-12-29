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
    private(set) var day: Int
    /// What you said about the sound, or yes if you've never said.
    private(set) var wantsSound: Bool
    @ObservationIgnored private var asked = false
    @ObservationIgnored private var inside = false
    @ObservationIgnored private var watching = false
    @ObservationIgnored private var volume: NSKeyValueObservation?
    @ObservationIgnored private var lastTouch = Date.now
    @ObservationIgnored private let memory: UserDefaults

    init(library: StationLibrary, folder: URL, museum: Museum? = nil, memory: UserDefaults = .standard) {
        let museum = museum ?? Museum()
        self.library = library
        self.museum = museum
        self.memory = memory
        senses = Senses(folder: folder.appendingPathComponent("Sounds", isDirectory: true))
        day = OfficeCalendar.day(at: .now)
        wantsSound = memory.object(forKey: "sound") as? Bool ?? true
        Look.bringFonts(from: folder)
        Cast.folder = folder
        Cast.roster = library.roster
        museum.tell = { [senses] in senses.hear($0) }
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
    }

    /// The first time through the door, and never again.
    func greet() async {
        guard !memory.bool(forKey: "been") else { return }
        await museum.greet(["hello. i’m the owl. i do the rounds.", "come with me, or swipe and have a wander.", "tap a picture to step closer. tap me for the map."])
        if !Task.isCancelled { memory.set(true, forKey: "been") }
    }

    /// You're somebody else after midnight in El Segundo.
    func watchTheCalendar() async {
        while !Task.isCancelled {
            day = OfficeCalendar.day(at: .now)
            try? await Task.sleep(for: .seconds(max(1, OfficeCalendar.nextMidnight(after: .now).timeIntervalSinceNow + 0.5)))
        }
    }

    // MARK: Sound

    func flipSound() {
        wantsSound = watching ? !wantsSound : !senses.sounding
        asked = wantsSound
        memory.set(wantsSound, forKey: "sound")
        settleSound()
    }

    /// Turning it up is asking for it, whatever the ring switch says.
    private func louder() {
        guard inside, wantsSound, !watching, !asked else { return }
        asked = true
        settleSound()
    }

    /// The television has its own sound, so the room keeps quiet for it. Somebody else's music comes before either, unless you've asked.
    func settleSound() {
        guard inside else { return }
        senses.sound(wantsSound && !watching && (asked || !Sounds.quietPlease), asked: asked)
    }

    func watch(_ on: Bool) {
        guard on != watching else { return }
        watching = on
        settleSound()
    }

    // MARK: The lights

    func touched() { lastTouch = .now }

    /// He's worth watching without touching anything. So the screen stays on for ten minutes, or for as long as it's plugged in.
    func mindTheLights() async {
        UIDevice.current.isBatteryMonitoringEnabled = true
        defer { UIDevice.current.isBatteryMonitoringEnabled = false }
        while !Task.isCancelled {
            let plugged = [.charging, .full].contains(UIDevice.current.batteryState)
            UIApplication.shared.isIdleTimerDisabled = inside && (plugged || lastTouch.timeIntervalSinceNow > -600)
            try? await Task.sleep(for: .seconds(15))
        }
    }
}

/// The room, the television if you turn the phone on its side, and whatever bit of paper you're holding.
struct Front: View {
    let house: House
    @Environment(\.scenePhase) private var phase
    @Environment(\.accessibilityReduceMotion) private var still
    @State private var holding: Paper?
    @State private var sideways = false
    @State private var upright = false

    enum Paper: String, Identifiable { case map, you, cards; var id: Self { self } }

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            if sideways || upright {
                Television(museum: house.museum, senses: house.senses, sounding: house.wantsSound, onSound: house.flipSound, onClose: roomAgain)
                    .transition(.opacity)
                    .onAppear { house.watch(true) }
                    .onDisappear { house.watch(false) }
            } else {
                Room(museum: house.museum, senses: house.senses, day: house.day, onSound: house.flipSound, onTelevision: television, onMap: { holding = .map }, onYou: { holding = .you })
                    .transition(.opacity)
            }
        }
        .animation(.easeInOut(duration: 0.35), value: sideways || upright)
        .onGeometryChange(for: Bool.self) { $0.size.width > $0.size.height } action: { now in
            if !now, sideways { upright = false }
            sideways = now
        }
        .simultaneousGesture(DragGesture(minimumDistance: 0).onChanged { _ in house.touched() })
        .statusBarHidden()
        .persistentSystemOverlays(.hidden)
        .preferredColorScheme(.dark)
        .sheet(item: $holding) { paper in
            sheet(paper)
                .presentationDragIndicator(.visible)
                .presentationBackground(Look.paper)
                .presentationCornerRadius(6)
        }
        .onChange(of: holding) { before, now in if (before == nil) != (now == nil) { house.senses.paper(now != nil) } }
        .onChange(of: still, initial: true) {
            house.museum.still = still
            house.senses.breeze.calm = still
            if still { house.senses.tilt.stop() }
        }
        .onOpenURL(perform: visit)
        .task(id: phase == .background) { if phase == .background { house.close() } else { await house.open(still: still) } }
        .task(id: phase == .background) { if phase != .background { await house.greet() } }
        .task(id: phase == .background) { if phase != .background { await house.watchTheCalendar() } }
        .task(id: phase == .background) { if phase != .background { await house.mindTheLights() } }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification)) { _ in house.settleSound() }
    }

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
            }, postcards: { holding = .cards }, help: { open("https://officenoun.xyz/support/") }, privacy: { open("https://officenoun.xyz/privacy/") })
        case .you: Pass(roster: house.library.roster)
        case .cards: Postcards(library: house.library)
        }
    }

    private func open(_ page: String) { URL(string: page).map { UIApplication.shared.open($0) } }

    /// Links from the widget, and from anybody else who knows the address.
    private func visit(_ link: URL) {
        guard link.scheme == "officenoun" else { return }
        switch link.host() {
        case "you": holding = .you
        case "map": holding = .map
        case "cards": holding = .cards
        case "tv", "walls": holding = nil; television()
        default: holding = nil
        }
    }

    // MARK: Turning it on its side

    private var scene: UIWindowScene? { UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first { $0.activationState != .background } }

    private func television() {
        upright = true // and it stays on if the phone won't turn
        scene?.requestGeometryUpdate(.iOS(interfaceOrientations: .landscapeRight)) { _ in }
    }
    private func roomAgain() {
        upright = false
        if sideways { scene?.requestGeometryUpdate(.iOS(interfaceOrientations: .portrait)) { _ in } }
    }
}
