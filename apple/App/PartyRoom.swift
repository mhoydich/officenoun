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

    private static let capacity = 8
    private static let serviceType = "_officenoun._tcp"
    private var latest: ArcadeWorldSnapshot?

    #if !STATION_RENDER
    private var listener: NWListener?
    private var browser: NWBrowser?
    private var endpoints: [String: NWEndpoint] = [:]
    private var pendingJoin: (code: String, pin: String)?
    private var discoveryTimeout: Task<Void, Never>?
    private var peers: [UUID: Peer] = [:]
    private var server: Peer?

    deinit {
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
        do {
            let parameters = Self.tcp()
            parameters.acceptLocalOnly = true
            let listener = try NWListener(using: parameters)
            self.listener = listener
            listener.service = advertisement
            listener.stateUpdateHandler = { @Sendable [weak self, weak listener] state in
                Task { @MainActor [weak self, weak listener] in
                    guard let self, let listener, self.listener === listener else { return }
                    switch state {
                    case .ready:
                        self.state = .hosting
                        self.statusNote = "Room open on the local network."
                    case .waiting(let error):
                        self.statusNote = "Waiting for the local network. \(error.localizedDescription)"
                    case .failed(let error):
                        self.fail("Couldn’t open the room. \(error.localizedDescription)")
                    default: break
                    }
                }
            }
            listener.newConnectionHandler = { @Sendable [weak self, weak listener] connection in
                Task { @MainActor [weak self, weak listener] in
                    guard let self, let listener, self.listener === listener, self.peers.count < 16 else {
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
        #else
        state = .hosting
        #endif
    }

    func stopHosting() {
        if role == .host { disconnect() }
    }

    #if !STATION_RENDER
    /// Somebody's phone, by the side door. They've still got to know the number.
    func welcome(_ connection: NWConnection) {
        guard role == .host else {
            connection.cancel()
            return
        }
        let peer = Peer(connection)
        peer.frames = DoorTalk.Frames()
        meet(peer)
    }
    #endif

    func startDiscovery() {
        guard role == .solo, state != .connecting else { return }
        stopDiscovery()
        state = .discovering
        statusNote = "Looking for rooms on the local network…"
        #if !STATION_RENDER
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
        listener?.cancel()
        listener = nil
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
        let recipients = peers.values.filter { $0.token != nil }
        guard !recipients.isEmpty else { return }
        guard let frame = try? RoomCodec.encode(.worldSnapshot(outgoing)) else {
            statusNote = "Couldn’t encode the game update."
            return
        }
        for peer in recipients { push(frame, to: peer) }
        #endif
    }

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
            if role == .host { listener?.service = advertisement }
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
        PlayerIdentity.palette.first { color in !players.contains { $0.colorHex == color } } ?? 0xffc446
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
private extension PartyRoom {
    @MainActor
    final class Peer {
        let id = UUID()
        let connection: NWConnection
        /// A browser came in by the side door. It says what the app says, in frames instead of lines.
        var frames: DoorTalk.Frames?
        var leaving = false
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
            connection.cancel()
        }

        func finish(_ message: RoomWireMessage?) {
            timeout?.cancel()
            guard let message, let frame = try? RoomCodec.encode(message) else {
                connection.cancel()
                return
            }
            connection.send(content: worded(frame), contentContext: .finalMessage, isComplete: true,
                            completion: .contentProcessed { [connection] _ in connection.cancel() })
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
        NWListener.Service(name: "OfficeNoun-\(roomCode)", type: Self.serviceType,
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

    func drop(_ peer: Peer, reason: String = "The room disconnected.", reject: Bool = false) {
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

    func meet(_ peer: Peer) {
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
            guard case .failed(let error) = state else { return }
            Task { @MainActor [weak self, weak peer] in
                guard let self, let peer else { return }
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
                guard let self, let peer, self.active(peer) else { return }
                if let data {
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
        peer.connection.send(content: peer.worded(data), completion: .contentProcessed { [weak self, weak peer] error in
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
            guard case .authRequest(let player, let proof) = message, let nonce = peer.nonce,
                  RoomAuth.verifyProof(proof, roomCode: roomCode, pin: pairingPIN, nonce: nonce,
                                       playerID: player.id, playerName: player.name) else {
                drop(peer, reason: "Pairing failed. Check the PIN.", reject: true)
                return
            }
            guard players.count < Self.capacity else {
                drop(peer, reason: "The room is full.", reject: true)
                return
            }
            guard !players.contains(where: { $0.id == player.id }) else {
                drop(peer, reason: "This player is already in the room.", reject: true)
                return
            }
            accept(player, on: peer)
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
        case .leave(let leaving) where leaving == id: drop(peer)
        default: drop(peer, reason: "Invalid session.")
        }
    }

    func accept(_ request: PlayerIdentity, on peer: Peer) {
        let player = PlayerIdentity(id: request.id, name: PlayerIdentity.sanitizedName(request.name),
                                    nounDay: max(1, request.nounDay), colorHex: nextColor, device: request.device,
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
