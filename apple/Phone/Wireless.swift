import Combine
import UIKit

/// The real one. It's all on your own Wi-Fi, and nothing goes any further than the television.
@MainActor final class Wireless: Cable {
    private var room: PartyRoom
    private var badge: Badge
    private(set) var heard = 0
    private var listening: Set<AnyCancellable> = []
    /// Where every room was when it was last seen, so a second try at the number goes straight there.
    private var known: [String: DiscoveredHost] = [:]
    private var wanted: Invitation?
    /// The television thinks we're still there from before. We've been back as somebody new, and that's only worth doing once.
    private var renewed = false
    private var refusal = Refusal()

    init(_ badge: Badge) {
        self.badge = badge
        room = PartyRoom(localName: badge.name, nounDay: badge.day)
        listen()
    }

    var line: Line {
        switch room.state {
        case .idle, .hosting: .quiet
        case .discovering: refusal.sure(room.statusNote, again: startAgain) ? .off(.notAllowed) : wanted == nil ? .looking : .joining
        case .connecting: .joining
        case .authenticated: .on
        case .failed(let reason): Snag(reason) == .twice && !renewed ? .joining : .off(Snag(reason))
        }
    }
    var rooms: [DiscoveredHost] { room.discoveredHosts }
    var me: PlayerIdentity { room.localPlayer }
    var world: ArcadeWorldSnapshot? { room.remoteSnapshot }

    func look() {
        (wanted, refusal) = (nil, Refusal())
        room.startDiscovery()
    }

    func join(_ invitation: Invitation) {
        for host in room.discoveredHosts { known[host.roomCode] = host }
        // Halfway into one room, and then they pointed the camera at another.
        if room.state == .connecting, invitation != wanted { room.disconnect() }
        (wanted, renewed, refusal) = (invitation, false, Refusal())
        go(invitation)
    }

    func called(_ badge: Badge) {
        self.badge = badge
        room.updateLocalAvatar(name: badge.name, nounDay: badge.day)
    }

    func send(_ action: ArcadeAction) { room.sendAction(action) }

    func leave() {
        wanted = nil
        room.disconnect()
    }

    private func go(_ invitation: Invitation) {
        // The one it was found at might not be there any more, so that's only good for one go.
        if let host = known.removeValue(forKey: invitation.code) { room.join(host: host, pin: invitation.number) } else { room.join(roomCode: invitation.code, pin: invitation.number) }
    }

    private func listen() {
        listening = []
        room.$remoteSnapshot.sink { [weak self] world in if world != nil { self?.heard += 1 } }.store(in: &listening)
        room.$state.sink { [weak self] state in
            guard let self, case .failed(let reason) = state, Snag(reason) == .twice, !renewed, let wanted else { return }
            // It has to finish failing before it can be let go.
            Task {
                self.renewed = true
                self.room = PartyRoom(localName: self.badge.name, nounDay: self.badge.day)
                self.listen()
                self.go(wanted)
            }
        }.store(in: &listening)
    }

    private func startAgain() {
        room.stopDiscovery()
        if let wanted { room.join(roomCode: wanted.code, pin: wanted.number) } else { room.startDiscovery() }
    }

    /// iOS says no in the same breath as it asks, and then doesn't say when somebody's said yes.
    /// So once the question's gone from the screen, ask again. If it's still no after that, it's no.
    @MainActor private struct Refusal {
        private var since: Date?, asked = false

        mutating func sure(_ note: String, again: () -> Void) -> Bool {
            guard Snag(note) == .notAllowed, UIApplication.shared.applicationState == .active else { since = nil; return false }
            guard let since else { self.since = .now; return false }
            guard since.timeIntervalSinceNow < -1.2 else { return false }
            guard !asked else { return true }
            (asked, self.since) = (true, nil)
            again()
            return false
        }
    }
}
