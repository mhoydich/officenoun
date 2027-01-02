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
    /// Who's in, what's on and what's in the paper.
    let lobby: Lobby
    /// The ones off the desk.
    let doors = Doorways()
    /// Whether anybody has to ask how old you are.
    let ages: Ages
    @ObservationIgnored private let welcome: Welcome
    @ObservationIgnored private var inside = false
    @ObservationIgnored private var earshot = Earshot.all
    private var elsewhere: Bool { earshot != .all }
    /// You've got the magazine.
    @ObservationIgnored var reading = false
    @ObservationIgnored private var volume: NSKeyValueObservation?
    @ObservationIgnored private var lastTouch = Date.now
    @ObservationIgnored private let memory: UserDefaults

    init(library: StationLibrary, folder: URL, museum: Museum? = nil, memory: UserDefaults = .standard, lobby: Lobby? = nil, clerk: (any Clerk)? = nil, notes: URL = .applicationSupportDirectory) {
        let museum = museum ?? Museum()
        self.library = library
        self.folder = folder
        self.museum = museum
        self.memory = memory
        let lobby = lobby ?? Lobby(museum: museum, roster: library.roster, memory: memory)
        self.lobby = lobby
        ages = Ages(clerk: clerk, memory: memory, notes: notes, here: { [museum, lobby] in museum.watched && lobby.arrival == nil }) { [museum] in OfficeCalendar.day(at: museum.time) }
        senses = Senses(folder: folder.appendingPathComponent("Sounds", isDirectory: true))
        welcome = Welcome(museum: museum, memory: memory, lies: lobby.channels.isEmpty && !Doorman.big)
        day = OfficeCalendar.day(at: .now)
        wantsSound = memory.object(forKey: "sound") as? Bool ?? true
        // A link can open something with sounds of its own before the house has opened its door.
        Band.manners = wantsSound ? .polite : .silent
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
        lobby.arrive(listening: UIAccessibility.isVoiceOverRunning)
        volume = AVAudioSession.sharedInstance().observe(\.outputVolume, options: [.old, .new]) { [weak self] _, change in
            guard let old = change.oldValue, let new = change.newValue, new > old else { return }
            Task { @MainActor in self?.louder() }
        }
        ages.look()
        await museum.open()
    }

    func close() {
        // The phone can say you've gone before you've ever come in.
        guard inside else { return }
        inside = false
        volume = nil
        lobby.leave()
        museum.close()
        senses.sound(false, asked: false)
        senses.tilt.stop()
        UIApplication.shared.isIdleTimerDisabled = false
        guard !elsewhere else { return } // the television goes on in a small window
        Task {
            try? await Task.sleep(for: .seconds(0.5))
            if !inside { await senses.handBack() }
        }
    }

    func greet() async { await welcome.hello() }
    /// The one line on the way in. If there’s something in the rack he hasn’t told you about, that comes first.
    var greeting: String { welcome.next == .magazine ? "the winter magazine’s in. it’s by the way out." : lobby.hello }
    /// So he needn't tell you there are magazines.
    func tookOne() { memory.set(true, forKey: "magazine") }
    /// Or that the room lies down when the phone does.
    func laidDown() { memory.set(true, forKey: "side") }
    /// You've had a look at your pass, so you know who you are.
    func sawYourself() { memory.set(true, forKey: "you") }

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

    /// The television and the games have sounds of their own, so the room keeps quiet for them. Next door there's still its air. Somebody else's music comes before any of it, unless you've asked.
    func settleSound() {
        guard inside else { return }
        polite = !asked && Sounds.quietPlease
        Band.manners = !sounding ? .silent : asked ? .asked : .polite
        senses.sound(sounding, asked: asked, earshot)
    }

    /// You're next door, or at the television, or playing something.
    func away(_ now: Earshot) {
        guard now != earshot else { return }
        earshot = now
        touched()
        settleSound()
    }

    // MARK: The lights

    func touched() { lastTouch = .now }

    /// He's worth watching without touching anything. So the screen stays on for ten minutes, or for as long as it's plugged in.
    /// Some of the games go all evening on nods, so they get an hour. Nobody's that slow a reader.
    func mindTheLights() async {
        UIDevice.current.isBatteryMonitoringEnabled = true
        defer { UIDevice.current.isBatteryMonitoringEnabled = false }
        while !Task.isCancelled {
            let plugged = [.charging, .full].contains(UIDevice.current.batteryState)
            UIApplication.shared.isIdleTimerDisabled = inside && (plugged || lastTouch.timeIntervalSinceNow > (elsewhere && !reading ? -3600 : -600))
            try? await Task.sleep(for: .seconds(15))
        }
    }
}

/// The room, the television if you turn the phone on its side, a game if you're playing one, the gift shop on the way out, the magazine off the rack, and whatever bit of paper you're holding.
struct Front: View {
    let house: House
    @Environment(\.scenePhase) private var phase
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.accessibilityDimFlashingLights) private var dimmed
    @State private var holding: Paper?
    @State private var game: Game?
    /// What the camera read off the television, if that's how you got here.
    @State private var invitation: Invitation?
    @State private var shopping = false
    @State private var issue: Issue?
    @State private var wide = false
    @State private var flat = false
    @Environment(\.verticalSizeClass) private var height
    @State private var upright = false
    @State private var floating = false
    /// Which one's on. It's The Walls again every time you put it down, because that's what's in front of you when you turn the phone.
    @State private var channel = Channel.walls
    /// You're sitting at the front desk.
    @State private var desk = false
    /// Which of the rooms off it you've gone into.
    @State private var next: NextDoor?
    @State private var shutting: Task<Void, Never>?
    /// There's a film on in the screening room.
    @State private var film = false
    @ScaledMetric(relativeTo: .body) private var type: CGFloat = 1
    /// Lying down, the way you'd hold it to watch something. A phone that unfolds is wider than it's tall too, but that's only a bigger room.
    private var sideways: Bool { wide && height == .compact }
    /// Not every copy's got a television.
    private var telly: Bool { !house.lobby.channels.isEmpty }
    /// Not while you're holding a bit of paper, and not away from a picture that's floating over another app.
    private var watching: Bool { telly && (upright || floating || (sideways && holding == nil)) }
    /// Without one it's the room that lies down when you do.
    private var lying: Bool { !telly && flat && holding == nil }

    enum Paper: String, Identifiable { case map, you, cards, hours, news; var id: Self { self } }

    var body: some View {
        ZStack {
            Color.clear
            if let next {
                room(next).transition(.room(house.doors, still: still)).zIndex(1)
            } else if let game {
                game.play(folder: house.folder, roster: house.library.roster, invitation: invitation) { (self.game, invitation) = (nil, nil) }.transition(.opacity)
            } else if shopping {
                Shop(folder: house.folder, breeze: house.senses.breeze) { shopping = false }.transition(.opacity)
            } else if let issue {
                Magazine(issue: issue, breeze: house.senses.breeze) { if self.issue === issue { self.issue = nil } }.id(ObjectIdentifier(issue)).transition(.opacity)
            } else if watching {
                Television(museum: house.museum, senses: house.senses, lobby: house.lobby, sounding: house.sounding, onSound: house.flipSound, onClose: roomAgain, channel: $channel, floating: $floating).transition(.opacity)
            } else {
                EitherWay(lying: lying) { inside } down: { Room(museum: house.museum, senses: house.senses, day: house.day, lying: true, onSound: house.flipSound) }
                    .transition(.desk(house.doors, still: still))
            }
        }
        // Behind all of them, and not one of them: whatever's leaving goes to the back of the pile, and it would leave from behind this.
        .background { Color.black.ignoresSafeArea() }
        .animation(.easeInOut(duration: 0.35), value: watching)
        .animation(.easeInOut(duration: 0.35), value: lying)
        .animation(.easeInOut(duration: 0.5), value: game)
        .animation(.easeInOut(duration: 0.5), value: shopping)
        .animation(.easeInOut(duration: 0.5), value: issue == nil)
        .onChange(of: busy || holding != nil) { _, stay in Doorman.upright = stay }
        .onChange(of: earshot) { house.away(earshot) }
        .onChange(of: issue != nil) { _, reading in house.reading = reading }
        // Where you are now, not where you were when it noticed. A card can go up and come down in the moment a link takes you somewhere, and nobody's told about the third of three changes as quick as that.
        .onChange(of: elsewhere) { house.museum.watched = !elsewhere }
        .onGeometryChange(for: Doorways.Glass.self) { Doorways.Glass($0) } action: { house.doors.glass = $0 }
        .onGeometryChange(for: Bool.self) { $0.size.width > $0.size.height } action: { wide = $0 }
        .onGeometryChange(for: Bool.self) { Lying.fits($0.size) } action: { flat = $0 }
        .onChange(of: lying) { if lying { house.laidDown() } }
        .onChange(of: lying && house.lobby.arrival != nil, initial: true) { _, card in if card { house.lobby.seen() } } // the card's for somebody standing up
        .onChange(of: sideways) { if !sideways { upright = false } }
        .background { Footfall { house.touched() } }
        .statusBarHidden()
        // Without the bar at the foot, one push up from your own goal on the air field sends you both home, and so does a run up the glass.
        .persistentSystemOverlays(game == nil || game == .owl || game == .here ? .hidden : .automatic)
        .preferredColorScheme(.dark)
        .sheet(item: $holding) { paper in
            sheet(paper)
                .presentationDragIndicator(.visible)
                .presentationBackground(paper == .hours ? Color(rgb: 0x07070f) : Look.paper)
                .presentationCornerRadius(6)
        }
        .onChange(of: holding) { before, now in
            guard before != now else { return }
            if now == .you { house.sawYourself() }
            // The games aren't on a bit of paper. The lights go out, and unless you've gone to play something they come back on.
            if (before ?? now) == .hours { if game == nil { house.senses.lights(now == nil) } } else if now != nil || !busy { house.senses.paper(now != nil) }
        }
        .onChange(of: still, initial: true) {
            house.museum.still = still
            house.senses.breeze.calm = still
            if still { house.senses.tilt.stop() } else if phase != .background { house.senses.tilt.start() }
        }
        .onChange(of: dimmed, initial: true) { house.museum.dimmed = dimmed }
        .onOpenURL(perform: come)
        .task(id: phase == .background) {
            if phase == .background { return house.close() }
            // He asks whether you've been rung before he opens the door, or there'd be a card up for somebody with somewhere to be.
            house.lobby.exchange.picked = come
            await house.open(still: still)
        }
        .task(id: phase == .background) { if phase != .background { await house.greet() } }
        .task(id: phase == .background) { if phase != .background { await house.watchTheCalendar() } }
        .task(id: phase == .background) { if phase != .background { await house.mindTheLights() } }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification)) { _ in house.settleSound() }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.silenceSecondaryAudioHintNotification)) { _ in house.settleSound() }
        .animation(still ? .easeInOut(duration: 0.4) : .smooth(duration: 0.46), value: next)
        .onChange(of: next) {
            film = false
            Doorman.indoors = next != nil && next != .films // the films can lie down
        }
        .onChange(of: watching) { if !watching { channel = .walls } }
    }

    /// Doing something that wants the phone the right way up.
    private var busy: Bool { game != nil || shopping || issue != nil }

    /// Not looking at the room, whatever it is you're looking at.
    private var elsewhere: Bool { busy || watching || lying || holding != nil || next != nil || desk || house.lobby.arrival != nil || house.ages.up }

    /// The gift shop and the magazine are in the same building. A film, a game and the television have sounds of their own.
    private var earshot: Earshot {
        if let next { return next == .films && film ? .nothing : .air }
        if game != nil { return .nothing }
        if busy { return .air }
        return watching ? .nothing : .all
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
            }, postcards: { holding = .cards }, magazine: { read(1) }, shop: { start(nil); shopping = true }, help: { open("https://officenoun.xyz/support/") }, privacy: { open("https://officenoun.xyz/privacy/#app") })
        case .you: Pass(roster: house.library.roster)
        case .cards: Postcards(library: house.library)
        case .hours: Hours(folder: house.folder, roster: house.library.roster, sounding: house.sounding, onSound: house.flipSound) { start($0) }
        case .news: Newspaper(wire: house.lobby.wire, roster: house.library.roster, channels: house.lobby.channels, now: house.lobby.now, go: follow)
        }
    }

    private func start(_ next: Game?) {
        house.doors.through = nil // wherever you're off to, it isn't through one of those
        holding = nil
        (upright, shopping, issue) = (false, false, nil)
        game = next
    }

    /// If it's already in your hand, it only has to find the page.
    private func read(_ page: Int) {
        if let issue, !issue.putBack { return issue.wanted = page }
        start(nil)
        house.tookOne()
        issue = Issue(folder: house.folder, roster: house.library.roster, page: page)
    }

    private func open(_ page: String) { URL(string: page).map { UIApplication.shared.open($0) } }

    /// Links from the widget, and from anybody else who knows the address. A link to a game plays it, and any other puts it away.
    private func visit(_ link: URL) {
        guard link.scheme == "officenoun" else { return }
        // If it's in your hand already it stays there, so this comes before everything's put away.
        if link.host() == "magazine" { invitation = nil; return read(Int(link.lastPathComponent) ?? 1) }
        #if OFFICE_COIN
        let asked = Invitation(link)
        start(asked != nil ? .up : link.host().flatMap(Game.init))
        // Pointing the camera at the same one again means have another go.
        if asked != nil, asked == invitation { invitation = nil; Task { invitation = asked } } else { invitation = asked }
        #else
        start(link.host().flatMap(Game.init))
        #endif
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

    // MARK: The room, the desk, and what's off it

    /// The room you're in, the desk if you step back from it, and your card on the way in.
    /// Nobody listening is told about a room that's behind a card, or on a screen the size of a stamp.
    private var inside: some View {
        let arrival = house.lobby.arrival, set: (() -> Void)? = telly ? { television() } : nil
        return StepBack(back: $desk, still: still, type: type, special: Brief.specials(house.lobby.bulletin, at: house.lobby.now, most: 1).first != nil, walked: { house.doors.through != nil }, onStep: { house.senses.footfall(mine: true) }) { pull, letGo in
            Room(museum: house.museum, senses: house.senses, day: house.day, here: !desk && arrival == nil, onSound: house.flipSound, onTelevision: set, onHours: { holding = .hours }, onMap: { holding = .map }, onYou: { holding = .you }, onPull: pull, onLetGo: letGo, onDesk: { desk = true })
                .accessibilityHidden(desk || arrival != nil)
        } desk: { counter in
            FrontDesk(house: house, counter: counter, there: desk, go: go)
        }
        .overlay {
            if let arrival {
                ClockIn(arrival: arrival, roster: house.library.roster, still: still, line: { house.greeting }, onStamp: house.senses.stamp, onLanding: { house.museum.held = false }, onDone: house.lobby.seen)
                    .transition(.opacity)
            }
        }
    }

    /// The rooms off the desk all have the same lamp in the same corner, and it's always the desk you're back at.
    @ViewBuilder private func room(_ door: NextDoor) -> some View {
        let out = {
            if house.doors.scrolled { house.doors.been = true }
            (next, desk) = (nil, true)
            // It shuts behind you. If it didn't, you'd leave for the television through it.
            shutting?.cancel()
            shutting = Task {
                // You can't hear anything out here until you're through it.
                try? await Task.sleep(for: .seconds(0.05))
                guard !Task.isCancelled else { return }
                house.senses.doorway(back: true)
                try? await Task.sleep(for: .seconds(0.95))
                if !Task.isCancelled { house.doors.through = nil }
            }
        }
        switch door {
        case .colleagues: Colleagues(roster: house.library.roster, today: house.day, onClose: out)
        case .lecture: Lecture(library: house.library, clock: { [museum = house.museum] in museum.time }, onClose: out)
        case .films: Screening(folder: URL.cachesDirectory.appendingPathComponent("Films", isDirectory: true), sounding: house.sounding, onSound: house.flipSound, onFilm: { film = $0 }, onClose: out)
        case .track: Trackside(roster: house.library.roster, today: house.day, lobby: house.lobby, clock: { [museum = house.museum] in museum.time }, onClose: out)
        }
    }

    /// From the desk.
    private func go(_ way: FrontDesk.Way) {
        switch way {
        case .watch(let wanted):
            channel = wanted
            television()
        case .owl:
            house.museum.join()
            desk = false
        case .visit(let door):
            guard next == nil else { return }
            house.senses.doorway()
            shutting?.cancel()
            house.doors.through = desk ? door : nil
            next = door
        case .you: holding = .you
        case .paper: holding = .news
        }
    }

    /// You've read about it, so go and see. When you've seen it you're back where you were reading.
    private func follow(_ errand: Errand) {
        holding = nil
        switch errand {
        case .watch(let channel): go(.watch(channel))
        case .visit(let door): go(.visit(door))
        case .desk, .paper: break
        }
    }

    /// Somebody's sent you, or he's rung and you've picked up. You've got somewhere to be, so there's no card, and whatever was out is put away.
    private func come(_ link: URL) {
        guard link.scheme == "officenoun" else { return }
        withAnimation(.easeOut(duration: 0.25)) { house.lobby.sent() }
        let errand = Errand(link, channels: house.lobby.channels)
        house.doors.through = nil
        (next, desk) = (nil, errand == .desk)
        visit(link)
        switch errand {
        case .paper: holding = .news
        case .watch(let wanted):
            channel = wanted
            if !upright { television() }
        case .visit(let door): next = door
        case .desk, nil: break
        }
    }

    // MARK: Turning it on its side

    private var scene: UIWindowScene? { UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first { $0.activationState != .background } }

    private func television() {
        guard telly else { return }
        house.doors.through = nil
        (Doorman.upright, Doorman.indoors) = (false, false) // wherever you were, you're not in there now
        upright = true // and it stays on if the phone won't turn
        scene?.requestGeometryUpdate(.iOS(interfaceOrientations: .landscapeRight)) { @Sendable _ in }
    }
    private func roomAgain() {
        upright = false
        floating = false
        if sideways { scene?.requestGeometryUpdate(.iOS(interfaceOrientations: .portrait)) { @Sendable _ in } }
    }
}
