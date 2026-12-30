import Combine
import SwiftUI

/// Drives all four living-room games, synchronizes authenticated phone controllers over Bonjour,
/// and tells `StationSynth` what the engine had to say, who did it, and when it was due.
@MainActor
final class ArcadeCoordinator: ObservableObject {
    let library: StationLibrary
    @Published var room: PartyRoom
    @Published var activeGame: ArcadeGameID?
    @Published var selectedGame: ArcadeGameID = .derby
    @Published private(set) var world: ArcadeWorldSnapshot
    @Published var showJoinSheet = false
    @Published var showAvatarSheet = false
    /// Whether the games are what's on. If somebody puts a channel on, or goes to look at the guide, everything stays where it was until they're back.
    /// Nobody wants to win a race the room couldn't see.
    var isUp = true { didSet { if isUp != oldValue { startClockIfNeeded() } } }

    /// For phones that haven't got the app.
    let sideDoor: SideDoor

    private var engine: ArcadeEngine
    private var today: Int
    private var clockTask: Task<Void, Never>?
    private var ticking: ArcadeGameID?
    private var roomCancellable: AnyCancellable?
    private var doorCancellables: Set<AnyCancellable> = []
    private var botCounter = 0
    private let awake = Awake()

    private static let botNames = ["Milo", "Sora", "Hana", "Bucky", "Pip", "Cleo", "Toby"]

    init(library: StationLibrary, today: Int) {
        self.library = library
        self.today = max(1, today)
        let party = PartyRoom(nounDay: max(1, today))
        self.sideDoor = SideDoor(library: library, room: party)
        self.room = party
        // A new evening gets its own races, tunes and questions. The pictures and the tests keep the one they've always had.
        #if STATION_RENDER
        let eng = ArcadeEngine(lessons: library.lessons, today: max(1, today))
        #else
        let eng = ProcessInfo.processInfo.environment["OFFICE_OFFLINE_TEST"] == "1"
            ? ArcadeEngine(lessons: library.lessons, today: max(1, today))
            : ArcadeEngine(lessons: library.lessons, today: max(1, today), seed: .random(in: 1...UInt64.max))
        #endif
        self.engine = eng
        let info = RoomInfo(code: party.roomCode, pin: party.pairingPIN, hostName: party.hostName,
                            activeGame: .derby, players: party.players)
        self.world = eng.snapshot(room: info)
        StationSynth.shared.follow(party)

        party.onHostReceiveAction = { [weak self] playerID, action in
            self?.handleHostAction(playerID: playerID, action: action)
        }
        party.currentSnapshotProvider = { [weak self] in
            self?.currentHostSnapshot() ?? eng.snapshot(room: info)
        }
        roomCancellable = party.objectWillChange.sink { [weak self] _ in
            guard let self else { return }
            self.syncFromRoomChange()
            self.objectWillChange.send()
        }
        // It's open exactly as long as the room is, and the square changes when it does.
        party.$role.removeDuplicates().sink { [sideDoor] in $0 == .host ? sideDoor.open() : sideDoor.shut() }.store(in: &doorCancellables)
        sideDoor.objectWillChange.sink { [weak self] _ in self?.objectWillChange.send() }.store(in: &doorCancellables)
        // The picture stays on from when somebody comes in until they've all gone.
        party.$players.combineLatest(party.$role).map { players, role in role == .host ? players.filter { !$0.isHost && !$0.isBot }.count : 0 }
            .removeDuplicates().sink { [awake] in $0 > 0 ? awake.stay() : awake.rest() }.store(in: &doorCancellables)
    }

    var isControllerMode: Bool { room.role == .controller }

    var displayedWorld: ArcadeWorldSnapshot {
        if isControllerMode, let remote = room.remoteSnapshot {
            return remote
        }
        return world
    }

    var displayedPlayers: [PlayerIdentity] {
        displayedWorld.room.players.isEmpty ? room.players : displayedWorld.room.players
    }

    var displayedGame: ArcadeGameID? {
        if isControllerMode {
            if room.remoteSnapshot != nil {
                return displayedWorld.room.activeGame
            }
            return nil
        }
        return activeGame
    }

    /// Any phone can come in by the side door. If there isn't one, it's only the ones with the app.
    var pairingURLString: String {
        sideDoor.place.map { "http://\($0)/#\(room.roomCode)\(room.pairingPIN)" }
            ?? "officenoun://join/\(room.roomCode)/\(room.pairingPIN)"
    }

    func updateToday(_ day: Int) {
        today = max(1, day)
    }

    func openGame(_ game: ArcadeGameID) {
        selectedGame = game
        if isControllerMode {
            room.sendAction(.selectGame(game))
        } else {
            activeGame = game
            publishHostSnapshot()
            startClockIfNeeded()
        }
    }

    func leaveGame() {
        stopClock()
        StationSynth.shared.stopAll()
        if isControllerMode {
            room.disconnect()
        } else {
            activeGame = nil
            publishHostSnapshot()
        }
    }

    func startHosting() {
        let snap = currentHostSnapshot()
        room.startHosting(activeGame: activeGame ?? selectedGame, initialSnapshot: snap)
        publishHostSnapshot()
    }

    func stopHosting() {
        room.stopHosting()
        publishHostSnapshot()
    }

    func join(code: String, pin: String) {
        stopClock()
        activeGame = nil
        room.join(roomCode: code, pin: pin)
    }

    func join(host: DiscoveredHost, pin: String) {
        stopClock()
        activeGame = nil
        room.join(host: host, pin: pin)
    }

    func addBot() {
        let name = Self.botNames[botCounter % Self.botNames.count]
        botCounter += 1
        let day = 1 + ((today + botCounter * 17) % max(1, today))
        room.addCouchBot(name: name, nounDay: day)
        publishHostSnapshot()
    }

    func send(_ action: ArcadeAction) {
        room.sendAction(action)
    }

    #if STATION_RENDER
    func previewHostRace() {
        addBot()
        addBot()
        addBot()
        startHosting()
        selectedGame = .derby
        activeGame = .derby
        let runners = engine.derby.runners
        for (i, player) in room.players.enumerated() where i < runners.count {
            _ = engine.apply(.derbyPickHorse(runners[i].id), from: player.id, players: room.players, lessons: library.lessons, today: today)
        }
        _ = engine.apply(.derbyStartRace, from: room.localPlayer.id, players: room.players, lessons: library.lessons, today: today)
        for _ in 0..<240 {
            _ = engine.tickDerby(dt: 0.033, players: room.players)
        }
        publishHostSnapshot()
    }

    func previewJam() {
        selectedGame = .jam
        activeGame = .jam
        for _ in 0..<5 { _ = engine.tickJamStep() }
        publishHostSnapshot()
    }

    func previewBells() {
        selectedGame = .bells
        activeGame = .bells
        _ = engine.apply(.bellStart, from: room.localPlayer.id, players: room.players, lessons: library.lessons, today: today)
        _ = engine.tickBellPlayback()
        publishHostSnapshot()
    }

    func previewQuiz() {
        selectedGame = .quiz
        activeGame = .quiz
        _ = engine.apply(.quizStart, from: room.localPlayer.id, players: room.players, lessons: library.lessons, today: today)
        publishHostSnapshot()
    }
    #endif

    // MARK: - Host Engine & Clocks

    private func handleHostAction(playerID: UUID, action: ArcadeAction) {
        if playerID != room.localPlayer.id { awake.stay() }
        if case .selectGame(let game) = action {
            selectedGame = game
            activeGame = game
            publishHostSnapshot()
            startClockIfNeeded()
            return
        }
        // Whoever's got the remote has gone back to the wall, or put a channel on, and there are people still drumming. It doesn't count, and it doesn't bring
        // the race back. Nobody answers them either, so before long their phones say that the television's stopped, and offer to carry on.
        if action.plays, activeGame == nil || !isUp { return }
        // Somebody's phone has started without the television, so that's what's on.
        if activeGame == nil, let game = action.game { (selectedGame, activeGame) = (game, game) }
        let cues = engine.apply(action, from: playerID, players: room.players, lessons: library.lessons, today: today)
        publishHostSnapshot(cues, by: playerID)
        startClockIfNeeded()
    }

    private func syncFromRoomChange() {
        if isControllerMode {
            stopClock()
            if let remote = room.remoteSnapshot {
                selectedGame = remote.room.activeGame
            }
        } else {
            world.room = currentRoomInfo()
        }
    }

    private func currentRoomInfo() -> RoomInfo {
        RoomInfo(
            code: room.roomCode,
            pin: room.pairingPIN,
            hostName: room.hostName,
            activeGame: activeGame ?? selectedGame,
            players: room.players
        )
    }

    private func currentHostSnapshot() -> ArcadeWorldSnapshot {
        engine.snapshot(room: currentRoomInfo())
    }

    /// How things are now goes to the sound, the wall and the phones, in that order. A sound that's late is worse than a picture that is.
    private func publishHostSnapshot(_ cues: [ArcadeSoundCue] = [], by who: UUID? = nil, due: ContinuousClock.Instant? = nil) {
        let snap = currentHostSnapshot()
        StationSynth.shared.hear(cues, by: who, due: due, in: snap, game: activeGame)
        world = snap
        if room.role == .host {
            room.broadcast(snap)
        }
    }

    private func stopClock() {
        clockTask?.cancel()
        clockTask = nil
    }

    /// Everything anybody does comes through here, so a clock that's already going is left alone. Winding it up again would tick it:
    /// every note a phone played would push the beat on, and four people drumming would make the race go faster.
    private func startClockIfNeeded() {
        #if !STATION_RENDER
        guard isUp, !isControllerMode, let game = activeGame else { return stopClock() }
        guard clockTask == nil || ticking != game, ProcessInfo.processInfo.environment["OFFICE_OFFLINE_TEST"] != "1" else { return }
        stopClock()
        ticking = game
        clockTask = Task { [weak self] in
            let clock = ContinuousClock()
            var due = clock.now
            while !Task.isCancelled, let wait = self?.tick(game, due) {
                // From when the last one was due, not from when it was done, or a tune would always run a little slow.
                due = max(due + wait, clock.now)
                do { try await clock.sleep(until: due, tolerance: .zero) } catch { return }
            }
            if !Task.isCancelled { self?.clockTask = nil }
        }
        #endif
    }

    /// Moves whatever's running on by one, and says how long it is until the next. If it's waiting for somebody, there isn't one.
    private func tick(_ game: ArcadeGameID, _ due: ContinuousClock.Instant) -> Duration? {
        guard activeGame == game, !isControllerMode else { return nil }
        let cues: [ArcadeSoundCue], wait: Double
        switch game {
        case .derby:
            guard engine.derby.phase == .countdown || engine.derby.phase == .racing else { return nil }
            (cues, wait) = (engine.tickDerby(dt: 1 / 30, players: room.players), 1 / 30)
        case .jam:
            guard engine.jam.isPlaying else { return nil }
            cues = engine.tickJamStep()
            wait = 15 / Double(max(60, engine.jam.bpm))
        case .bells:
            guard engine.bells.phase != .idle, engine.bells.phase != .playing else { return nil }
            (cues, wait) = (engine.tickBellPlayback(), 0.52)
        case .quiz:
            guard engine.quiz.phase == .question || engine.quiz.phase == .reveal else { return nil }
            (cues, wait) = (engine.tickQuizSecond(players: room.players), 1)
        }
        publishHostSnapshot(cues, due: due)
        return .seconds(wait)
    }
}

// MARK: - Arcade Hub Screen

struct ArcadeHubScreen: View {
    @ObservedObject var coordinator: ArcadeCoordinator
    @ObservedObject var model: StationModel
    let layout: Layout
    @ObservedObject private var synth = StationSynth.shared
    #if os(tvOS)
    @Namespace private var arcadeFocus
    #endif

    var body: some View {
        Group {
            if let game = coordinator.displayedGame {
                activeGameView(game)
            } else {
                lobbyView
            }
        }
        .sheet(isPresented: $coordinator.showJoinSheet) {
            JoinRoomSheet(coordinator: coordinator, library: model.library) {
                coordinator.showJoinSheet = false
            }
        }
        .sheet(isPresented: $coordinator.showAvatarSheet) {
            AvatarEditorSheet(coordinator: coordinator, library: model.library, today: model.today) {
                coordinator.showAvatarSheet = false
            }
        }
    }

    @ViewBuilder private func activeGameView(_ game: ArcadeGameID) -> some View {
        let snap = coordinator.displayedWorld
        let players = coordinator.displayedPlayers
        let local = coordinator.room.localPlayer
        let controller = coordinator.isControllerMode
        VStack(spacing: 0) {
            if coordinator.room.role != .solo && !layout.television {
                connectedBanner
            }
            switch game {
            case .derby:
                DerbyScreen(
                    snapshot: snap.derby,
                    players: players,
                    localPlayer: local,
                    isControllerMode: controller,
                    library: model.library,
                    layout: layout,
                    onAction: coordinator.send,
                    onExit: coordinator.leaveGame
                )
            case .jam:
                JamScreen(
                    snapshot: snap.jam,
                    players: players,
                    localPlayer: local,
                    isControllerMode: controller,
                    library: model.library,
                    layout: layout,
                    onAction: coordinator.send,
                    onExit: coordinator.leaveGame
                )
            case .bells:
                BellChoirScreen(
                    snapshot: snap.bells,
                    players: players,
                    localPlayer: local,
                    isControllerMode: controller,
                    library: model.library,
                    layout: layout,
                    onAction: coordinator.send,
                    onExit: coordinator.leaveGame
                )
            case .quiz:
                QuizScreen(
                    snapshot: snap.quiz,
                    players: players,
                    localPlayer: local,
                    isControllerMode: controller,
                    library: model.library,
                    layout: layout,
                    onAction: coordinator.send,
                    onExit: coordinator.leaveGame
                )
            }
        }
    }

    private var connectedBanner: some View {
        HStack(spacing: 10) {
            LiveBadge(
                label: coordinator.isControllerMode ? "Authed Controller" : "Room \(coordinator.room.roomCode)",
                color: .surf,
                pulsing: false
            )
            if coordinator.room.role == .host {
                Text("PIN \(coordinator.room.pairingPIN)")
                    .font(.system(.caption, design: .monospaced, weight: .bold))
                    .foregroundStyle(Color.gold)
            }
            Spacer(minLength: 4)
            HStack(spacing: -6) {
                ForEach(coordinator.displayedPlayers.prefix(5)) { player in
                    ArcadeAvatar(player: player, library: model.library, size: 24, ring: true)
                }
            }
            Button {
                synth.isMuted.toggle()
            } label: {
                Image(systemName: synth.isMuted ? "speaker.slash.fill" : "speaker.wave.2.fill")
                    .font(.caption.bold())
                    .foregroundStyle(synth.isMuted ? Color.coral : Color.paper)
                    .frame(width: 32, height: 32)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(synth.isMuted ? "Unmute game sound" : "Mute game sound")
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 6)
        .background(Color.surface)
        .overlay(alignment: .bottom) { Rule() }
    }

    private var lobbyView: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: layout.gap) {
                lobbyHeader
                partyRoomCard
                Rule()
                VStack(alignment: .leading, spacing: 14 * layout.scale) {
                    Kicker("Pick a game  ·  Solo, couch bots or paired phones", tint: .gold)
                    let columns = layout.wide
                        ? [GridItem(.flexible(), spacing: layout.gap), GridItem(.flexible(), spacing: layout.gap)]
                        : [GridItem(.flexible())]
                    LazyVGrid(columns: columns, spacing: layout.gap) {
                        ForEach(ArcadeGameID.allCases) { game in
                            gameCard(game)
                        }
                    }
                }
            }
            .frame(width: layout.width)
            .padding(.vertical, layout.television ? 36 : 20)
            .frame(maxWidth: .infinity)
        }
        #if os(tvOS)
        .focusScope(arcadeFocus)
        #endif
    }

    private var lobbyHeader: some View {
        HStack(alignment: .center, spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Kicker("El Segundo Living Room", tint: .surf)
                Text("Office Arcade")
                    .font(layout.television ? .system(size: 52, weight: .black, design: .rounded) : .system(.largeTitle, design: .rounded, weight: .black))
                    .accessibilityAddTraits(.isHeader)
            }
            Spacer(minLength: 8)
            Button {
                coordinator.showAvatarSheet = true
            } label: {
                HStack(spacing: 8) {
                    ArcadeAvatar(player: coordinator.room.localPlayer, library: model.library, size: layout.television ? 46 : 32)
                    if layout.wide || layout.size.width >= 360 {
                        Text(coordinator.room.localPlayer.name)
                            .font(layout.television ? .system(size: 26, weight: .bold, design: .rounded) : .system(.subheadline, design: .rounded, weight: .bold))
                            .lineLimit(1)
                    }
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .background(Color.well, in: Capsule())
            }
            .buttonStyle(PosterButton(radius: 24))
            .accessibilityLabel("Edit your arcade name and Noun avatar")

            Button {
                synth.isMuted.toggle()
            } label: {
                Image(systemName: synth.isMuted ? "speaker.slash.fill" : "speaker.wave.2.fill")
            }
            .buttonStyle(StationButton(active: !synth.isMuted, compact: true))
            .accessibilityLabel(synth.isMuted ? "Unmute arcade sound" : "Mute arcade sound")
        }
    }

    private var partyRoomCard: some View {
        let hosting = coordinator.room.role == .host
        let controller = coordinator.room.role == .controller
        return VStack(alignment: .leading, spacing: 16 * layout.scale) {
            let flow = layout.wide ? AnyLayout(HStackLayout(alignment: .center, spacing: 24 * layout.scale))
                                   : AnyLayout(VStackLayout(alignment: .leading, spacing: 16))
            flow {
                VStack(alignment: .leading, spacing: 10 * layout.scale) {
                    HStack(spacing: 8) {
                        LiveBadge(
                            label: hosting ? "Authed Room Live" : (controller ? "Paired to TV" : "Phone + TV Party"),
                            color: hosting || controller ? .surf : .gold,
                            pulsing: hosting
                        )
                        if hosting {
                            Text("\(coordinator.displayedPlayers.count)/8 in room")
                                .font(layout.television ? .system(size: 22, weight: .bold, design: .monospaced) : .caption.monospacedDigit())
                                .foregroundStyle(Color.silver)
                        }
                    }

                    Text(hosting
                         ? "Scan with any iPhone on Wi-Fi to play together"
                         : (controller ? "Authenticated with \(coordinator.room.hostName)"
                            : "Pair phones with your Apple TV or Mac — or jump right in solo."))
                        .font(layout.television ? .system(size: 32, weight: .bold, design: .rounded) : .system(.headline, design: .rounded, weight: .bold))
                        .fixedSize(horizontal: false, vertical: true)

                    if !coordinator.room.statusNote.isEmpty {
                        Text(coordinator.room.statusNote)
                            .font(layout.television ? .system(size: 23) : .caption)
                            .foregroundStyle(Color.silver)
                    }

                    // Connected & Authed Players Roster
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 10 * layout.scale) {
                            ForEach(coordinator.displayedPlayers) { player in
                                HStack(spacing: 7) {
                                    ArcadeAvatar(player: player, library: model.library, size: layout.television ? 40 : 28)
                                    VStack(alignment: .leading, spacing: 1) {
                                        Text(player.name)
                                            .font(layout.television ? .system(size: 22, weight: .bold, design: .rounded) : .caption.bold())
                                        Text(player.isBot ? "Rival bot" : (player.isHost ? "Host" : "Authed"))
                                            .font(layout.television ? .system(size: 16, design: .monospaced) : .system(size: 10, design: .monospaced))
                                            .foregroundStyle(player.isBot ? Color.silver : Color.surf)
                                    }
                                }
                                .padding(.horizontal, 10)
                                .padding(.vertical, 6)
                                .background(Color.well, in: Capsule())
                            }
                        }
                    }

                    // Action Buttons
                    HStack(spacing: 10 * layout.scale) {
                        if hosting {
                            Button("Close room") { coordinator.stopHosting() }
                                .buttonStyle(StationButton(compact: !layout.wide))
                            Button {
                                coordinator.addBot()
                            } label: {
                                Label("Add rival", systemImage: "plus")
                            }
                            .buttonStyle(StationButton(compact: !layout.wide))
                            .disabled(coordinator.room.players.count >= 8)
                        } else if controller {
                            Button("Leave room") { coordinator.room.disconnect() }
                                .buttonStyle(StationButton(compact: !layout.wide))
                        } else {
                            let narrow = layout.size.width < 370
                            Button {
                                coordinator.startHosting()
                            } label: {
                                Label(layout.television ? "Open room for phones" : (narrow ? "Host" : "Host room"),
                                      systemImage: "antenna.radiowaves.left.and.right")
                                    .lineLimit(1)
                            }
                            .buttonStyle(StationButton(prominent: true, compact: !layout.wide))
                            if !layout.television {
                                Button {
                                    coordinator.showJoinSheet = true
                                } label: {
                                    Label(narrow ? "Join" : "Join TV", systemImage: "iphone.radiowaves.left.and.right")
                                        .lineLimit(1)
                                }
                                .buttonStyle(StationButton(compact: !layout.wide))
                            }
                            Button {
                                coordinator.addBot()
                            } label: {
                                Label(narrow ? "Rival" : "Add rival", systemImage: "person.badge.plus")
                                    .lineLimit(1)
                            }
                            .buttonStyle(StationButton(compact: !layout.wide))
                            .disabled(coordinator.room.players.count >= 8)
                        }
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)

                if hosting {
                    VStack(spacing: 10) {
                        QRCodeView(text: coordinator.pairingURLString, foreground: .night, background: .paper)
                            .frame(width: layout.television ? 220 : 148, height: layout.television ? 220 : 148)
                            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        HStack(spacing: 12) {
                            VStack(spacing: 2) {
                                Kicker("Room", tint: .silver)
                                Text(coordinator.room.roomCode)
                                    .font(layout.television ? .system(size: 32, weight: .black, design: .monospaced) : .system(.title3, design: .monospaced, weight: .black))
                                    .foregroundStyle(Color.gold)
                            }
                            Rectangle().fill(Color.rule).frame(width: 1, height: 28)
                            VStack(spacing: 2) {
                                Kicker("PIN", tint: .silver)
                                Text(coordinator.room.pairingPIN)
                                    .font(layout.television ? .system(size: 32, weight: .black, design: .monospaced) : .system(.title3, design: .monospaced, weight: .black))
                                    .foregroundStyle(Color.surf)
                            }
                        }
                    }
                    .padding(14)
                    .background(Color.night.opacity(0.65), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                }
            }
        }
        .arcadePanel(tint: hosting || controller ? .surf : .gold, padding: layout.television ? 28 : 18)
    }

    private func gameCard(_ game: ArcadeGameID) -> some View {
        let accent = Color(rgb: game.accentHex)
        let radius: CGFloat = layout.television ? 24 : 18
        return Button {
            coordinator.openGame(game)
        } label: {
            VStack(alignment: .leading, spacing: 0) {
                gamePoster(game, accent: accent)
                    .frame(height: layout.television ? 210 : 124)
                    .clipShape(RoundedRectangle(cornerRadius: radius - 4, style: .continuous))
                    .padding(.bottom, 12 * layout.scale)

                HStack(alignment: .center) {
                    Kicker(game.badge, tint: accent)
                    Spacer()
                    Image(systemName: "play.circle.fill")
                        .font(layout.television ? .system(size: 34) : .title3)
                        .foregroundStyle(accent)
                }
                Text(game.title)
                    .font(layout.television ? .system(size: 38, weight: .black, design: .rounded) : .system(.title2, design: .rounded, weight: .black))
                    .foregroundStyle(Color.paper)
                    .padding(.top, 4)
                Text(game.subtitle)
                    .font(layout.television ? .system(size: 24) : .subheadline)
                    .foregroundStyle(Color.silver)
                    .lineLimit(2)
                    .padding(.top, 2)
            }
            .padding(layout.television ? 22 : 14)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.surface, in: RoundedRectangle(cornerRadius: radius, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: radius, style: .continuous).strokeBorder(accent.opacity(0.32), lineWidth: 1))
        }
        .buttonStyle(PosterButton(radius: radius))
        #if os(tvOS)
        .prefersDefaultFocus(game == .derby, in: arcadeFocus)
        #endif
        .accessibilityLabel("Play \(game.title), \(game.subtitle)")
        .accessibilityIdentifier("arcade-" + game.id)
    }

    private func gamePoster(_ game: ArcadeGameID, accent: Color) -> some View {
        ZStack {
            Canvas { ctx, size in
                let w = size.width, h = size.height
                switch game {
                case .derby:
                    ctx.fill(Path(CGRect(x: 0, y: 0, width: w, height: h)), with: .linearGradient(
                        Gradient(colors: [Color(rgb: 0xff8d52), Color(rgb: 0xffc446)]),
                        startPoint: .zero, endPoint: CGPoint(x: 0, y: h * 0.65)
                    ))
                    ctx.fill(Path(CGRect(x: 0, y: h * 0.52, width: w, height: h * 0.48)), with: .color(Color(rgb: 0x1d6c53)))
                    ctx.fill(Path(CGRect(x: 0, y: h * 0.50, width: w, height: 4)), with: .color(.paper))
                    for i in 0..<8 {
                        let rx = CGFloat(i) * (w / 7)
                        ctx.fill(Path(CGRect(x: rx, y: h * 0.50, width: 3, height: 10)), with: .color(.paper))
                    }
                    // Checkered finish post
                    for row in 0..<6 {
                        for col in 0..<2 {
                            let c: Color = (row + col).isMultiple(of: 2) ? .paper : .ink
                            ctx.fill(Path(CGRect(x: w - 26 + CGFloat(col * 7), y: h * 0.52 + CGFloat(row * 7), width: 7, height: 7)), with: .color(c))
                        }
                    }
                case .jam:
                    ctx.fill(Path(CGRect(x: 0, y: 0, width: w, height: h)), with: .color(Color(rgb: 0x122247)))
                    let colors: [Color] = [.coral, .gold, .surf, Color(rgb: 0xb8b8ef), Color(rgb: 0xff9fb0)]
                    let cols = 12, rows = 5
                    let padX = w / CGFloat(cols + 1), padY = h / CGFloat(rows + 1)
                    for r in 0..<rows {
                        for c in 0..<cols {
                            let on = (c * 3 + r * 5) % 4 == 0 || c == 4
                            let rect = CGRect(x: padX * 0.5 + CGFloat(c) * padX, y: padY * 0.5 + CGFloat(r) * padY, width: padX * 0.72, height: padY * 0.68)
                            ctx.fill(Path(roundedRect: rect, cornerRadius: 4), with: .color(on ? colors[r] : Color.well))
                        }
                    }
                case .bells:
                    ctx.fill(Path(CGRect(x: 0, y: 0, width: w, height: h)), with: .color(Color(rgb: 0x221b42)))
                    let tints: [Color] = [.coral, .gold, .surf, Color(rgb: 0xb8b8ef), Color(rgb: 0xff9fb0), Color(rgb: 0x9de07c)]
                    let spacing = w / 7
                    for i in 0..<6 {
                        let cx = spacing * CGFloat(i + 1)
                        let r = min(spacing * 0.34, h * 0.28)
                        ctx.fill(Path(ellipseIn: CGRect(x: cx - r, y: h * 0.42 - r, width: r * 2, height: r * 2)), with: .color(tints[i]))
                        ctx.fill(Path(CGRect(x: cx - r * 1.15, y: h * 0.42 + r * 0.65, width: r * 2.3, height: 5)), with: .color(.paper.opacity(0.85)))
                    }
                    ctx.fill(Path(CGRect(x: 0, y: h * 0.78, width: w, height: h * 0.22)), with: .color(Color.ink))
                case .quiz:
                    ctx.fill(Path(CGRect(x: 0, y: 0, width: w, height: h)), with: .linearGradient(
                        Gradient(colors: [Color(rgb: 0x1b2758), Color(rgb: 0x2d245e)]),
                        startPoint: .zero, endPoint: CGPoint(x: w, y: h)
                    ))
                    let tiles: [Color] = [.coral, .gold, .surf, Color(rgb: 0xb8b8ef)]
                    for i in 0..<4 {
                        let col = i % 2, row = i / 2
                        let tw = w * 0.38, th = h * 0.32
                        let rect = CGRect(x: w * 0.1 + CGFloat(col) * (tw + 12), y: h * 0.14 + CGFloat(row) * (th + 10), width: tw, height: th)
                        ctx.fill(Path(roundedRect: rect, cornerRadius: 8), with: .color(tiles[i].opacity(0.85)))
                    }
                }
            }
            HStack {
                Spacer()
                if game == .derby {
                    PixelArt(image: model.library.roster.portrait(model.library.roster.noun(on: 1), side: 128))
                        .frame(width: layout.television ? 92 : 58, height: layout.television ? 92 : 58)
                        .padding(.trailing, 34)
                } else if game == .quiz {
                    PixelArt(image: model.library.roster.portrait(model.library.roster.noun(on: model.today), side: 128))
                        .frame(width: layout.television ? 88 : 54, height: layout.television ? 88 : 54)
                        .padding(.trailing, 14)
                }
            }
        }
    }
}

// MARK: - Join TV Sheet (Bonjour Discovery + Manual Code/PIN Auth)

private struct JoinRoomSheet: View {
    @ObservedObject var coordinator: ArcadeCoordinator
    let library: StationLibrary
    let close: () -> Void
    @State private var code = ""
    @State private var pin = ""

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                HStack {
                    VStack(alignment: .leading, spacing: 4) {
                        Kicker("Authed together", tint: .surf)
                        Text("Join a Living Room TV").font(.title.bold())
                    }
                    Spacer()
                    Button("Done", action: close).buttonStyle(StationButton(active: true, compact: true))
                }

                if !coordinator.room.statusNote.isEmpty {
                    Text(coordinator.room.statusNote)
                        .font(.subheadline)
                        .foregroundStyle(Color.gold)
                }

                VStack(alignment: .leading, spacing: 12) {
                    Kicker("Nearby TVs & Macs on Wi-Fi", tint: .gold)
                    if coordinator.room.discoveredHosts.isEmpty {
                        HStack(spacing: 10) {
                            ProgressView().controlSize(.small)
                            Text("Searching for _officenoun._tcp rooms…")
                                .font(.subheadline)
                                .foregroundStyle(Color.silver)
                        }
                    } else {
                        ForEach(coordinator.room.discoveredHosts) { host in
                            HStack {
                                Image(systemName: "appletv.fill").foregroundStyle(Color.gold)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(host.hostName).font(.headline)
                                    Text("Room \(host.roomCode)").font(.caption.monospaced()).foregroundStyle(Color.surf)
                                }
                                Spacer()
                                Button("Use") {
                                    code = host.roomCode
                                }
                                .buttonStyle(ChipButton(active: code.uppercased() == host.roomCode.uppercased(), tint: .surf))
                            }
                            .padding(12)
                            .background(Color.well, in: RoundedRectangle(cornerRadius: 12))
                        }
                    }
                }
                .arcadePanel(tint: .surf)

                VStack(alignment: .leading, spacing: 12) {
                    Kicker("Enter Room Code & 6-Digit PIN", tint: .gold)
                    TextField("4-letter room code (e.g. K7NP)", text: $code)
                        .textFieldStyle(.plain)
                        .font(.system(.title3, design: .monospaced, weight: .bold))
                        .padding(12)
                        .background(Color.well, in: RoundedRectangle(cornerRadius: 10))
                    TextField("6-digit pairing PIN", text: $pin)
                        .textFieldStyle(.plain)
                        .font(.system(.title3, design: .monospaced, weight: .bold))
                        .padding(12)
                        .background(Color.well, in: RoundedRectangle(cornerRadius: 10))

                    Button {
                        coordinator.join(code: code, pin: pin)
                    } label: {
                        Label("Authenticate & Join", systemImage: "checkmark.shield.fill")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(StationButton(prominent: true))
                    .disabled(!RoomAuth.isValidRoomCode(code.trimmingCharacters(in: .whitespaces).uppercased()) || !RoomAuth.isValidPIN(pin.trimmingCharacters(in: .whitespaces)))
                }
                .arcadePanel(tint: .gold)

                Text("Or point your iPhone Camera directly at the QR code shown on your Apple TV or Mac to authenticate automatically.")
                    .font(.caption)
                    .foregroundStyle(Color.silver)
            }
            .padding(24)
            .frame(maxWidth: 560)
            .frame(maxWidth: .infinity)
        }
        .background(Color.night.ignoresSafeArea())
        .foregroundStyle(Color.paper)
        .onAppear { coordinator.room.startDiscovery() }
        .onDisappear { coordinator.room.stopDiscovery() }
        .onChange(of: coordinator.room.role) { _, role in
            if role == .controller { close() }
        }
        #if os(macOS)
        .frame(minWidth: 460, idealWidth: 520, minHeight: 520, idealHeight: 580)
        #endif
    }
}

// MARK: - Player Avatar Sheet

private struct AvatarEditorSheet: View {
    @ObservedObject var coordinator: ArcadeCoordinator
    let library: StationLibrary
    let today: Int
    let close: () -> Void
    @State private var name = ""
    @State private var nounDay = 1

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                HStack {
                    Text("Your Arcade Badge").font(.title2.bold())
                    Spacer()
                    Button("Save") {
                        coordinator.room.updateLocalAvatar(name: name, nounDay: nounDay)
                        close()
                    }
                    .buttonStyle(StationButton(active: true, compact: true))
                }
                HStack(spacing: 16) {
                    PixelArt(image: library.roster.portrait(library.roster.noun(on: nounDay), side: 256))
                        .frame(width: 84, height: 84)
                        .background(Color.gold, in: RoundedRectangle(cornerRadius: 14))
                    VStack(alignment: .leading, spacing: 6) {
                        Kicker("Display Name", tint: .gold)
                        TextField("Your name", text: $name)
                            .textFieldStyle(.plain)
                            .font(.headline)
                            .padding(10)
                            .background(Color.well, in: RoundedRectangle(cornerRadius: 10))
                    }
                }
                Kicker("Pick your Noun avatar", tint: .surf)
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 68), spacing: 10)], spacing: 10) {
                    ForEach(Array(1...min(today, 30)), id: \.self) { day in
                        Button {
                            nounDay = day
                        } label: {
                            VStack(spacing: 4) {
                                PixelArt(image: library.roster.portrait(library.roster.noun(on: day), side: 128))
                                    .frame(width: 56, height: 56)
                                    .background(day == nounDay ? Color.gold : Color(rgb: 0xd5d7e1), in: RoundedRectangle(cornerRadius: 10))
                                Text("#\(day)").font(.caption2.bold())
                                    .foregroundStyle(day == nounDay ? Color.gold : Color.silver)
                            }
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
            .padding(24)
            .frame(maxWidth: 540)
            .frame(maxWidth: .infinity)
        }
        .background(Color.night.ignoresSafeArea())
        .foregroundStyle(Color.paper)
        .onAppear {
            name = coordinator.room.localPlayer.name
            nounDay = coordinator.room.localPlayer.nounDay
        }
        #if os(macOS)
        .frame(minWidth: 440, idealWidth: 500, minHeight: 460, idealHeight: 540)
        #endif
    }
}
