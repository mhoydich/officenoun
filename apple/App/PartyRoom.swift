import Foundation
import Network
import Combine
import SwiftUI

@MainActor
final class PartyRoom: ObservableObject {
    enum Role: Equatable { case solo, host, controller }
    enum ConnectionState: Equatable {
        case idle, hosting, discovering, connecting, authenticated(hostName: String), failed(String)
    }

    @Published private(set) var role: Role = .solo
    @Published private(set) var state: ConnectionState = .idle
    @Published private(set) var roomCode = RoomAuth.generateRoomCode()
    @Published private(set) var pairingPIN = RoomAuth.generatePIN()
    @Published private(set) var hostName: String
    @Published private(set) var localPlayer: PlayerIdentity
    @Published private(set) var players: [PlayerIdentity] = []
    @Published private(set) var discoveredHosts: [DiscoveredHost] = []
    @Published private(set) var remoteSnapshot: ArcadeWorldSnapshot?
    @Published private(set) var statusNote = ""

    var onHostReceiveAction: ((UUID, ArcadeAction) -> Void)?
    var currentSnapshotProvider: (() -> ArcadeWorldSnapshot)?

    /// Only for finding out.
    static var seen: [String] = []
    static var from = Date.now
    static func saw(_ what: String) { seen.append(String(format: "%.3f ", Date.now.timeIntervalSince(from)) + what) }

    private static let capacity = 8
    private static let serviceType = "_officenoun._tcp"
    private var latest: ArcadeWorldSnapshot?
    /// What colour everybody's been tonight, so somebody who comes back is still themselves.
    private var colors: [UUID: UInt32] = [:]

    #if !STATION_RENDER
    private var listener: NWListener?
    private var browser: NWBrowser?
    private var endpoints: [String: NWEndpoint] = [:]
    private var pendingJoin: (code: String, pin: String)?
    private var discoveryTimeout: Task<Void, Never>?
    /// Reading the note on the table, which only a test has.
    private var reading: Task<Void, Never>?
    private var peers: [UUID: Peer] = [:]
    private var server: Peer?
    private var brake = Brake()
    /// Asks everybody now and then whether they're still there.
    private var roll: Task<Void, Never>?
    /// How many times in a row it's stopped listening.
    private var deaf = 0
    /// When everybody was last told what's happening, and whether they're about to be.
    private var told = ContinuousClock.now
    private var telling: Task<Void, Never>?

    deinit {
        roll?.cancel()
        discoveryTimeout?.cancel()
        browser?.cancel()
        listener?.cancel()
        server?.connection.cancel()
        for peer in peers.values { peer.connection.cancel() }
    }
    #endif

    nonisolated static func defaultDeviceName() -> String {
        switch DeviceKind.current {
        case .tv: "Apple TV"
        case .mac: "Mac"
        case .phone: "iPhone"
        case .pad: "iPad"
        }
    }

    init(localName: String = defaultDeviceName(), nounDay: Int = 1) {
        let name = PlayerIdentity.sanitizedName(localName)
        hostName = name
        localPlayer = PlayerIdentity(id: UUID(), name: name, nounDay: max(1, nounDay),
                                     colorHex: PlayerIdentity.palette[0], device: .current,
                                     isHost: true, isBot: false, isVerified: true, isReady: true)
        players = [localPlayer]
    }

    func startHosting(activeGame: ArcadeGameID, initialSnapshot: ArcadeWorldSnapshot) {
        disconnect()
        role = .host
        var initial = initialSnapshot
        initial.room = publicRoom(game: activeGame)
        latest = initial
        #if !STATION_RENDER
        listen()
        callRoll()
        #else
        state = .hosting
        #endif
    }

    #if !STATION_RENDER
    private func listen() {
        listener?.cancel()
        do {
            let parameters = Self.tcp(), testing = TestTable.note != nil
            if testing { parameters.requiredLocalEndpoint = .hostPort(host: .ipv4(.loopback), port: .any) }
            let listener = try NWListener(using: parameters)
            self.listener = listener
            if !testing { listener.service = advertisement }
            listener.stateUpdateHandler = { @Sendable [weak self, weak listener] state in
                Task { @MainActor [weak self, weak listener] in
                    guard let self, let listener, self.listener === listener else { return }
                    Self.saw("door \(state) \(listener.port.map { "\($0)" } ?? "none")")
                    switch state {
                    case .ready:
                        self.deaf = 0
                        self.state = .hosting
                        self.statusNote = "Room open on the local network."
                        if testing, let port = listener.port { TestTable.leave(TestTable.Note(code: self.roomCode, name: self.hostName, port: port.rawValue)) }
                    case .waiting(let error):
                        self.statusNote = "Waiting for the local network. \(error.localizedDescription)"
                    case .failed(let error):
                        self.stoppedListening(error)
                    default: break
                    }
                }
            }
            listener.newConnectionHandler = { @Sendable [weak self, weak listener] connection in
                Task { @MainActor [weak self, weak listener] in
                    Self.saw("somebody at the door, \(connection.state) \(connection.endpoint)")
                    guard let self, let listener, self.listener === listener else {
                        Self.saw("turned away, it isn't our door any more")
                        connection.cancel()
                        return
                    }
                    self.meet(Peer(connection))
                }
            }
            listener.start(queue: .main)
        } catch {
            fail("Couldn’t open the room. \(error.localizedDescription)")
        }
    }
    #endif

    func stopHosting() {
        if role == .host { disconnect() }
    }

    #if !STATION_RENDER
    /// Somebody's phone, by the side door. They've still got to know the number.
    func welcome(_ connection: NWConnection) {
        let peer = Peer(connection)
        peer.frames = DoorTalk.Frames()
        meet(peer)
    }

    /// It's been asleep, and nobody can get through any more.
    func wake() {
        if listener != nil { listen() }
    }
    #endif

    func startDiscovery() {
        guard role == .solo, state != .connecting else { return }
        stopDiscovery()
        state = .discovering
        statusNote = "Looking for rooms on the local network…"
        #if !STATION_RENDER
        if TestTable.note != nil {
            lookOnTheTable()
            return
        }
        let browser = NWBrowser(for: .bonjourWithTXTRecord(type: Self.serviceType, domain: "local."), using: .tcp)
        self.browser = browser
        browser.stateUpdateHandler = { @Sendable [weak self, weak browser] state in
            Task { @MainActor [weak self, weak browser] in
                guard let self, let browser, self.browser === browser else { return }
                switch state {
                case .waiting(let error):
                    self.statusNote = "Waiting for local network access. \(error.localizedDescription)"
                case .failed(let error):
                    self.fail("Discovery unavailable. \(error.localizedDescription)")
                default: break
                }
            }
        }
        browser.browseResultsChangedHandler = { @Sendable [weak self, weak browser] results, _ in
            Task { @MainActor [weak self, weak browser] in
                guard let self, let browser, self.browser === browser else { return }
                self.found(results)
            }
        }
        browser.start(queue: .main)
        #endif
    }

    func stopDiscovery() {
        #if !STATION_RENDER
        discoveryTimeout?.cancel()
        discoveryTimeout = nil
        reading?.cancel()
        reading = nil
        pendingJoin = nil
        browser?.cancel()
        browser = nil
        endpoints.removeAll()
        #endif
        discoveredHosts.removeAll()
        if state == .discovering {
            state = .idle
            statusNote = ""
        }
    }

    func join(host: DiscoveredHost, pin: String) {
        guard role == .solo, state != .connecting else { return }
        let code = host.roomCode.uppercased()
        guard RoomAuth.isValidRoomCode(code), RoomAuth.isValidPIN(pin) else {
            statusNote = "Use the four-character room code and six-digit PIN."
            return
        }
        #if !STATION_RENDER
        let endpoint = endpoints[host.id] ?? .service(name: host.serviceName, type: Self.serviceType,
                                                       domain: "local.", interface: nil)
        stopDiscovery()
        let peer = Peer(NWConnection(to: endpoint, using: Self.tcp()))
        server = peer
        roomCode = code
        pairingPIN = pin
        state = .connecting
        statusNote = "Connecting to \(host.hostName)…"
        start(peer)
        #endif
    }

    func join(roomCode raw: String, pin: String) {
        guard role == .solo, state != .connecting else { return }
        let code = raw.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
        guard RoomAuth.isValidRoomCode(code), RoomAuth.isValidPIN(pin) else {
            statusNote = "Use the four-character room code and six-digit PIN."
            return
        }
        if let host = discoveredHosts.first(where: { $0.roomCode.uppercased() == code }) {
            join(host: host, pin: pin)
            return
        }
        #if !STATION_RENDER
        // A QR deep link can arrive before the first Bonjour result.
        if browser == nil { startDiscovery() }
        pendingJoin = (code, pin)
        statusNote = "Looking for room \(code)…"
        discoveryTimeout?.cancel()
        discoveryTimeout = Task { [weak self] in
            do { try await Task.sleep(for: .seconds(12)) } catch { return }
            self?.fail("Couldn’t find room \(code). Check the code and Wi-Fi network.")
        }
        #endif
    }

    func disconnect() {
        stopDiscovery()
        #if !STATION_RENDER
        roll?.cancel()
        telling?.cancel()
        listener?.cancel()
        (roll, telling, listener, deaf) = (nil, nil, nil, 0)
        for peer in peers.values { peer.cancel() }
        peers.removeAll()
        if let server {
            server.finish(role == .controller ? .leave(localPlayer.id) : nil)
            self.server = nil
        }
        #endif
        let bots = role == .controller ? [] : players.filter(\.isBot)
        role = .solo
        state = .idle
        latest = nil
        colors = [:]
        remoteSnapshot = nil
        statusNote = ""
        localPlayer.isHost = true
        localPlayer.isVerified = true
        localPlayer.isReady = true
        localPlayer.colorHex = PlayerIdentity.palette[0]
        hostName = localPlayer.name
        players = [localPlayer] + bots
        roomCode = RoomAuth.generateRoomCode()
        pairingPIN = RoomAuth.generatePIN()
    }

    func broadcast(_ snapshot: ArcadeWorldSnapshot) {
        guard role == .host else { return }
        var outgoing = snapshot
        outgoing.room = publicRoom(game: snapshot.room.activeGame)
        latest = outgoing
        #if !STATION_RENDER
        // Seven people drumming would be ninety of these a second, and thirty's as many as anybody can use. What happens in between goes in the next one.
        guard telling == nil else { return }
        let wait = told + .milliseconds(30) - .now
        guard wait > .zero else {
            tell()
            return
        }
        telling = Task { [weak self] in
            do { try await Task.sleep(for: wait) } catch { return }
            self?.telling = nil
            self?.tell()
        }
        #endif
    }

    #if !STATION_RENDER
    private func tell() {
        guard let outgoing = latest else { return }
        told = .now
        let recipients = peers.values.filter { $0.token != nil }
        guard !recipients.isEmpty else { return }
        guard let frame = try? RoomCodec.encode(.worldSnapshot(outgoing)) else {
            statusNote = "Couldn’t encode the game update."
            return
        }
        for peer in recipients { push(frame, to: peer) }
    }
    #endif

    func sendAction(_ action: ArcadeAction) {
        if role == .controller {
            #if !STATION_RENDER
            if let server, let token = server.token { send(.action(token: token, action: action), to: server) }
            #endif
        } else {
            if case .setReady(let ready) = action {
                localPlayer.isReady = ready
                replaceLocalPlayer()
            }
            onHostReceiveAction?(localPlayer.id, action)
        }
    }

    func updateLocalAvatar(name: String, nounDay: Int) {
        localPlayer.name = PlayerIdentity.sanitizedName(name)
        localPlayer.nounDay = max(1, nounDay)
        if role == .controller {
            sendAction(.updateAvatar(name: localPlayer.name, nounDay: localPlayer.nounDay))
        } else {
            hostName = localPlayer.name
            #if !STATION_RENDER
            if role == .host, TestTable.note == nil { listener?.service = advertisement }
            #endif
            replaceLocalPlayer()
        }
    }

    func addCouchBot(name: String, nounDay: Int) {
        guard role != .controller, players.count < Self.capacity else { return }
        let bot = PlayerIdentity(id: UUID(), name: PlayerIdentity.sanitizedName(name, fallback: "Rival"),
                                 nounDay: max(1, nounDay), colorHex: nextColor, device: .current,
                                 isHost: false, isBot: true, isVerified: true, isReady: true)
        players.append(bot)
        refreshRoster()
    }

    func removeBots() {
        guard role != .controller else { return }
        players.removeAll(where: \.isBot)
        refreshRoster()
    }

    private var nextColor: UInt32 {
        let free = PlayerIdentity.palette.filter { color in !players.contains { $0.colorHex == color } }
        // One nobody's had yet, if there is one. Whoever had the others might be back.
        return free.first { !colors.values.contains($0) } ?? free.first ?? 0xffc446
    }

    private func color(for id: UUID) -> UInt32 {
        let theirs = colors[id].flatMap { color in players.contains { $0.colorHex == color } ? nil : color } ?? nextColor
        colors[id] = theirs
        return theirs
    }

    private func replaceLocalPlayer() {
        if let index = players.firstIndex(where: { $0.id == localPlayer.id }) {
            players[index] = localPlayer
        }
        refreshRoster()
    }

    private func publicRoom(game: ArcadeGameID) -> RoomInfo {
        // The host's QR/PIN is private, even when the provider includes it in RoomInfo.
        RoomInfo(code: roomCode, pin: "", hostName: hostName, activeGame: game, players: players)
    }

    private func refreshRoster() {
        guard role == .host, let snapshot = currentSnapshotProvider?() ?? latest else { return }
        broadcast(snapshot)
    }
}

#if !STATION_RENDER
extension NWConnection {
    /// Where they're calling from.
    var caller: NWEndpoint.Host? { if case .hostPort(let host, _) = endpoint { host } else { nil } }
}

private extension PartyRoom {
    @MainActor
    final class Peer {
        let id = UUID()
        let connection: NWConnection
        /// A browser came in by the side door. It says what the app says, in frames instead of lines.
        var frames: DoorTalk.Frames?
        /// It's on purpose, and there's no need to come back.
        var leaving = false
        /// How many times they've been asked if they're still there, and haven't said.
        var silent = 0
        var buffer = Data()
        var timeout: Task<Void, Never>?
        var nonce: String?
        var playerID: UUID?
        var token: String?
        var sendingSnapshot = false
        var pendingSnapshot: Data?

        init(_ connection: NWConnection) { self.connection = connection }

        func cancel() {
            timeout?.cancel()
            guard frames != nil else {
                connection.cancel()
                return
            }
            // A browser's told properly, or it would think it was the Wi-Fi and keep trying.
            connection.send(content: DoorTalk.goodbye, contentContext: .finalMessage, isComplete: true,
                            completion: .contentProcessed { [connection] _ in connection.cancel() })
        }

        func finish(_ message: RoomWireMessage?) {
            timeout?.cancel()
            guard let message, let frame = try? RoomCodec.encode(message) else {
                if leaving { cancel() } else { connection.cancel() }
                return
            }
            // Being said isn't being heard. They hang up when they've got it, and if they don't, we do.
            connection.send(content: worded(frame) + (frames == nil ? Data() : DoorTalk.goodbye), contentContext: .finalMessage, isComplete: true,
                            completion: .contentProcessed { [connection] _ in
                connection.receive(minimumIncompleteLength: 1, maximumLength: 16_384) { _, _, _, _ in connection.cancel() }
                DispatchQueue.main.asyncAfter(deadline: .now() + 2) { connection.cancel() }
            })
        }

        func worded(_ line: Data) -> Data { frames == nil ? line : DoorTalk.frame(line.dropLast()) }

        /// What they've said, or nil if it's nonsense.
        func hear(_ data: Data) -> [RoomWireMessage]? {
            guard frames != nil else {
                buffer.append(data)
                return RoomCodec.decodeFrames(from: &buffer)
            }
            guard let heard = frames?.hear(data) else { return nil }
            var messages: [RoomWireMessage] = []
            for one in heard {
                switch one {
                case .words(let words):
                    guard let message = try? JSONDecoder().decode(RoomWireMessage.self, from: words) else { return nil }
                    messages.append(message)
                case .ping(let words): connection.send(content: DoorTalk.pong(words), completion: .idempotent)
                case .bye: leaving = true
                }
            }
            return messages
        }
    }

    static func tcp() -> NWParameters {
        let options = NWProtocolTCP.Options()
        options.noDelay = true
        options.enableKeepalive = true
        options.keepaliveIdle = 15
        options.keepaliveInterval = 5
        options.keepaliveCount = 3
        return NWParameters(tls: nil, tcp: options)
    }

    var advertisement: NWListener.Service {
        NWListener.Service(name: "OfficeNoun-\(roomCode)", type: Self.serviceType, domain: "local.",
                           txtRecord: NWTXTRecord(["code": roomCode, "host": hostName]))
    }

    func found(_ results: Set<NWBrowser.Result>) {
        var hosts: [DiscoveredHost] = []
        endpoints.removeAll()
        for result in results {
            guard case .service(let name, _, let domain, _) = result.endpoint,
                  case .bonjour(let txt) = result.metadata,
                  let code = txt["code"]?.uppercased(), RoomAuth.isValidRoomCode(code),
                  let displayName = txt["host"] else { continue }
            let id = "\(name).\(domain)"
            guard endpoints[id] == nil else { continue }
            endpoints[id] = result.endpoint
            hosts.append(DiscoveredHost(id: id, serviceName: name, roomCode: code,
                                        hostName: PlayerIdentity.sanitizedName(displayName)))
        }
        found(hosts)
    }

    /// For the tests. There's a note on the table that says where the television is.
    func lookOnTheTable() {
        reading = Task { [weak self] in
            while let self, !Task.isCancelled {
                if let note = TestTable.read(), let port = NWEndpoint.Port(rawValue: note.port) {
                    self.endpoints = ["table": .hostPort(host: .ipv4(.loopback), port: port)]
                    self.found([DiscoveredHost(id: "table", serviceName: "table", roomCode: note.code, hostName: note.name)])
                }
                try? await Task.sleep(for: .milliseconds(200))
            }
        }
    }

    func found(_ hosts: [DiscoveredHost]) {
        discoveredHosts = hosts.sorted { ($0.hostName, $0.id) < ($1.hostName, $1.id) }
        if let pendingJoin {
            if let host = hosts.first(where: { $0.roomCode == pendingJoin.code }) {
                join(host: host, pin: pendingJoin.pin)
            }
        } else {
            statusNote = hosts.isEmpty ? "Looking for rooms on the local network…" : "Choose a nearby room."
        }
    }

    func fail(_ reason: String) {
        disconnect()
        state = .failed(reason)
        statusNote = reason
    }

    func active(_ peer: Peer) -> Bool { server === peer || peers[peer.id] === peer }

    func drop(_ peer: Peer, reason: String = "The room disconnected.", reject: Bool = false, line: Int = #line) {
        Self.saw("\(server === peer ? "phone" : "tv") drops it at \(line): \(reason)")
        if server === peer {
            server = nil
            peer.cancel()
            fail(reason)
        } else if peers.removeValue(forKey: peer.id) != nil {
            peer.finish(reject ? .authRejected(reason: reason) : nil)
            if let id = peer.playerID {
                players.removeAll { $0.id == id }
                refreshRoster()
            }
        }
    }

    /// It's the same room with the same number, so if it was listening before, it just starts again. A television that's been asleep wakes up like this.
    func stoppedListening(_ error: NWError) {
        guard state == .hosting, deaf < 10 else {
            fail("Couldn’t open the room. \(error.localizedDescription)")
            return
        }
        let wait = deaf
        (listener, deaf) = (nil, deaf + 1)
        Task { [weak self] in
            try? await Task.sleep(for: .seconds(min(1, wait)))
            guard let self, self.role == .host, self.listener == nil else { return }
            self.listen()
        }
    }

    /// A phone in somebody's pocket doesn't say goodbye. If it's been asked four times and hasn't said anything, somebody else can sit there.
    func callRoll() {
        roll = Task { [weak self] in
            while !Task.isCancelled {
                do { try await Task.sleep(for: .seconds(5)) } catch { return }
                guard let self else { return }
                for peer in self.peers.values where peer.token != nil {
                    if peer.silent < 4 { self.ask(peer) } else { self.drop(peer) }
                }
            }
        }
    }

    func ask(_ peer: Peer) {
        peer.silent += 1
        send(.ping(Double(peer.silent)), to: peer)
    }

    func meet(_ peer: Peer) {
        // There's only so much room on the step, and nobody can have more than half of it.
        guard role == .host, Neighbours.have(peer.connection.caller), peers.count < 16, peers.values.filter({ $0.token == nil && $0.connection.caller == peer.connection.caller }).count < 8 else {
            Self.saw("turned away, role \(role) peers \(peers.count) neighbour \(Neighbours.have(peer.connection.caller))")
            peer.connection.cancel()
            return
        }
        peers[peer.id] = peer
        start(peer)
        let nonce = RoomAuth.generateNonce()
        peer.nonce = nonce
        send(.challenge(nonce: nonce, roomCode: roomCode, hostName: hostName), to: peer)
    }

    func start(_ peer: Peer) {
        peer.timeout = Task { [weak self, weak peer] in
            do { try await Task.sleep(for: .seconds(12)) } catch { return }
            guard let self, let peer, peer.token == nil else { return }
            self.drop(peer, reason: "Pairing timed out. Check Wi-Fi and try again.")
        }
        peer.connection.stateUpdateHandler = { @Sendable [weak self, weak peer] state in
            Task { @MainActor [weak self, weak peer] in Self.saw("\(self?.role == .host ? "tv" : "phone") line \(state) \(peer?.connection.currentPath.map { "\($0)" } ?? "no path")") }
            guard case .failed(let error) = state else { return }
            Task { @MainActor [weak self, weak peer] in
                // We've told them the number, and they've gone. If they said why, it's on its way in.
                if let peer, self?.server === peer, peer.nonce != nil { try? await Task.sleep(for: .milliseconds(300)) }
                guard let self, let peer, self.active(peer) else { return }
                self.drop(peer, reason: error.localizedDescription)
            }
        }
        // One from the side door's been talking already.
        if peer.connection.state == .setup { peer.connection.start(queue: .main) }
        receive(peer)
    }

    func receive(_ peer: Peer) {
        peer.connection.receive(minimumIncompleteLength: 1, maximumLength: 16_384) {
            @Sendable [weak self, weak peer] data, _, complete, error in
            Task { @MainActor [weak self, weak peer] in
                Self.saw("\(self?.role == .host ? "tv" : "phone") hears \(data.map { "\($0.count)" } ?? "nothing") done \(complete) error \(error.map { "\($0)" } ?? "none") active \(peer.map { self?.active($0) ?? false } ?? false)")
                guard let self, let peer, self.active(peer) else { return }
                if let data {
                    peer.silent = 0
                    guard let messages = peer.hear(data) else {
                        self.drop(peer)
                        return
                    }
                    for message in messages {
                        if self.server === peer {
                            self.controllerReceived(message, from: peer)
                        } else {
                            self.hostReceived(message, from: peer)
                        }
                        guard self.active(peer) else { return }
                    }
                }
                if complete || error != nil || peer.leaving {
                    self.drop(peer)
                } else {
                    self.receive(peer)
                }
            }
        }
    }

    func send(_ message: RoomWireMessage, to peer: Peer) {
        guard let data = try? RoomCodec.encode(message) else {
            drop(peer, reason: "Couldn’t encode a room message.")
            return
        }
        let whose = server === peer ? "phone" : "tv"
        Self.saw("\(whose) says \(data.count)")
        peer.connection.send(content: peer.worded(data), completion: .contentProcessed { [weak self, weak peer] error in
            Task { @MainActor in Self.saw("\(whose) said \(data.count) error \(error.map { "\($0)" } ?? "none")") }
            guard error != nil else { return }
            Task { @MainActor [weak self, weak peer] in
                guard let self, let peer else { return }
                self.drop(peer)
            }
        })
    }

    // Keep at most one in-flight frame and the newest unsent frame per phone.
    func push(_ data: Data, to peer: Peer) {
        if peer.sendingSnapshot {
            peer.pendingSnapshot = data
            return
        }
        peer.sendingSnapshot = true
        peer.connection.send(content: peer.worded(data), completion: .contentProcessed { [weak self, weak peer] error in
            Task { @MainActor [weak self, weak peer] in
                guard let self, let peer, self.active(peer) else { return }
                guard error == nil else { self.drop(peer); return }
                peer.sendingSnapshot = false
                if let next = peer.pendingSnapshot {
                    peer.pendingSnapshot = nil
                    self.push(next, to: peer)
                }
            }
        })
    }

    func hostReceived(_ message: RoomWireMessage, from peer: Peer) {
        guard let id = peer.playerID, let token = peer.token else {
            guard case .authRequest(let player, let proof) = message, let nonce = peer.nonce else {
                drop(peer, reason: "Pairing failed. Check the PIN.", reject: true)
                return
            }
            // One go each, and it's answered when the brake says so.
            peer.nonce = nil
            let right = RoomAuth.verifyProof(proof, roomCode: roomCode, pin: pairingPIN, nonce: nonce,
                                             playerID: player.id, playerName: player.name)
            // Somebody who's been in tonight isn't guessing, and there might be a race on.
            let wait = right && colors[player.id] != nil ? .zero : brake.wait(right: right)
            peer.timeout?.cancel()
            peer.timeout = Task { [weak self, weak peer] in
                do { try await Task.sleep(for: wait) } catch { return }
                guard let self, let peer, self.active(peer) else { return }
                if right {
                    await self.seat(player, on: peer)
                } else {
                    self.drop(peer, reason: "Pairing failed. Check the PIN.", reject: true)
                }
            }
            return
        }

        switch message {
        case .action(let supplied, let action) where RoomAuth.matches(supplied, token):
            guard let index = players.firstIndex(where: { $0.id == id }) else { return }
            var verified = action
            switch action {
            case .updateAvatar(let name, let day):
                let name = PlayerIdentity.sanitizedName(name)
                players[index].name = name
                players[index].nounDay = max(1, day)
                verified = .updateAvatar(name: name, nounDay: max(1, day))
                refreshRoster()
            case .setReady(let ready):
                players[index].isReady = ready
                refreshRoster()
            default: break
            }
            onHostReceiveAction?(id, verified)
        case .ping(let time): send(.pong(time), to: peer)
        case .pong: break
        case .leave(let leaving) where leaving == id:
            peer.leaving = true
            drop(peer)
        default: drop(peer, reason: "Invalid session.")
        }
    }

    /// They know the number. If they've been in before, their old seat's theirs, as long as nobody's in it.
    func seat(_ player: PlayerIdentity, on peer: Peer) async {
        if let old = peers.values.first(where: { $0.playerID == player.id }) {
            // A line can be dead without anybody knowing, so it gets asked, unless it's missed two already.
            if old.silent < 2 {
                ask(old)
                for _ in 0..<12 where old.silent > 0 && active(old) { try? await Task.sleep(for: .milliseconds(100)) }
            }
            guard active(peer) else { return }
            if old.silent > 0 {
                old.leaving = true
                drop(old)
            }
        }
        guard !players.contains(where: { $0.id == player.id }) else {
            drop(peer, reason: "This player is already in the room.", reject: true)
            return
        }
        guard players.count < Self.capacity else {
            drop(peer, reason: "The room is full.", reject: true)
            return
        }
        accept(player, on: peer)
    }

    func accept(_ request: PlayerIdentity, on peer: Peer) {
        let player = PlayerIdentity(id: request.id, name: PlayerIdentity.sanitizedName(request.name),
                                    nounDay: max(1, request.nounDay), colorHex: color(for: request.id), device: request.device,
                                    isHost: false, isBot: false, isVerified: true, isReady: false)
        let token = RoomAuth.makeSessionToken(roomCode: roomCode, pin: pairingPIN, playerID: player.id)
        peer.timeout?.cancel()
        peer.nonce = nil
        peer.playerID = player.id
        players.append(player)
        guard var snapshot = currentSnapshotProvider?() ?? latest else {
            drop(peer, reason: "Game unavailable.", reject: true)
            return
        }
        snapshot.room = publicRoom(game: snapshot.room.activeGame)
        send(.authAccepted(sessionToken: token, player: player, snapshot: snapshot), to: peer)
        // Existing peers need the joined roster. The new peer already has this exact frame.
        broadcast(snapshot)
        peer.token = token
    }

    func controllerReceived(_ message: RoomWireMessage, from peer: Peer) {
        switch message {
        case .challenge(let nonce, let code, let name) where peer.nonce == nil && peer.token == nil:
            guard code == roomCode, nonce.utf8.count == 32, nonce.allSatisfy(\.isHexDigit) else {
                drop(peer, reason: "Invalid room challenge.")
                return
            }
            hostName = PlayerIdentity.sanitizedName(name)
            peer.nonce = nonce
            var request = localPlayer
            request.isHost = false
            request.isVerified = false
            request.isReady = false
            let proof = RoomAuth.makeProof(roomCode: code, pin: pairingPIN, nonce: nonce,
                                           playerID: request.id, playerName: request.name)
            send(.authRequest(player: request, proof: proof), to: peer)
        case .authRejected(let reason) where peer.token == nil:
            drop(peer, reason: String(reason.prefix(120)))
        case .authAccepted(let token, let player, let snapshot) where peer.nonce != nil && peer.token == nil:
            guard player.id == localPlayer.id, player.isVerified, !player.isHost, !player.isBot,
                  !token.isEmpty, snapshot.room.players.contains(player) else {
                drop(peer, reason: "Invalid player confirmation.")
                return
            }
            peer.timeout?.cancel()
            peer.nonce = nil
            peer.token = token
            role = .controller
            apply(snapshot, from: peer)
        case .worldSnapshot(let snapshot) where peer.token != nil:
            apply(snapshot, from: peer)
        case .ping(let time) where peer.token != nil: send(.pong(time), to: peer)
        case .pong where peer.token != nil: break
        default: drop(peer, reason: "Unexpected room message.")
        }
    }

    func apply(_ snapshot: ArcadeWorldSnapshot, from peer: Peer) {
        let roster = snapshot.room.players
        guard snapshot.room.code == roomCode, roster.count <= Self.capacity,
              Set(roster.map(\.id)).count == roster.count,
              let player = roster.first(where: { $0.id == localPlayer.id }),
              player.isVerified, !player.isBot, !player.isHost else {
            drop(peer, reason: "Invalid room roster.")
            return
        }
        if localPlayer != player { localPlayer = player }
        if players != roster { players = roster }
        let name = PlayerIdentity.sanitizedName(snapshot.room.hostName)
        if hostName != name { hostName = name }
        if state != .authenticated(hostName: name) {
            state = .authenticated(hostName: name)
            statusNote = "Connected to \(name)."
        }
        remoteSnapshot = snapshot
    }
}
#endif
