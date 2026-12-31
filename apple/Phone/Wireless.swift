#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import Combine
import UIKit

/// The real one. It's all on your own Wi-Fi, and nothing goes any further than the television.
@MainActor final class Wireless: Cable {
    private var room: PartyRoom
    private var badge: Badge
    private(set) var heard = 0
    private var listening: Set<AnyCancellable> = []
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
        // Halfway into one room, and then they pointed the camera at another.
        if room.state == .connecting, invitation != wanted { room.disconnect() }
        (wanted, renewed, refusal) = (invitation, false, Refusal())
        room.join(roomCode: invitation.code, pin: invitation.number)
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

    private func listen() {
        listening = []
        room.$remoteSnapshot.sink { [weak self] world in if world != nil { self?.heard += 1 } }.store(in: &listening)
        room.$state.sink { [weak self] state in
            // It has to finish failing before it can be let go.
            if case .failed(let reason) = state, Snag(reason) == .twice { Task { self?.renew() } }
        }.store(in: &listening)
    }

    /// Back in as somebody new, unless they've given up in the meantime.
    private func renew() {
        guard !renewed, let wanted else { return }
        renewed = true
        room = PartyRoom(localName: badge.name, nounDay: badge.day)
        listen()
        room.join(roomCode: wanted.code, pin: wanted.number)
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
#endif
