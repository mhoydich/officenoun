import Foundation
import Network

/// Only for finding out: the real room at both ends, a wrong number and then the right one, and everything they saw.
@main enum Try {
    @MainActor static func main() async {
        print(ProcessInfo.processInfo.operatingSystemVersionString)
        let table = FileManager.default.temporaryDirectory.appendingPathComponent("try-\(UUID().uuidString)", isDirectory: true)
        try! FileManager.default.createDirectory(at: table, withIntermediateDirectories: true)
        setenv("OFFICE_TABLE", table.path, 1)
        PartyRoom.from = .now
        let tv = PartyRoom(localName: "tv")
        let engine = ArcadeEngine(lessons: [], today: 127)
        func world() -> ArcadeWorldSnapshot { engine.snapshot(room: RoomInfo(code: tv.roomCode, pin: "", hostName: "tv", activeGame: .derby, players: tv.players)) }
        tv.currentSnapshotProvider = { world() }
        tv.startHosting(activeGame: .derby, initialSnapshot: world())
        let began = Date.now
        while tv.state != .hosting, Date.now.timeIntervalSince(began) < 10 { try? await Task.sleep(for: .milliseconds(5)) }
        for right in [false, true, false, true] {
            print("== \(right ? "the right number" : "a wrong number")")
            (PartyRoom.seen, PartyRoom.from) = (PartyRoom.seen.filter { $0.contains("door") && !$0.contains("somebody") }, .now)
            let phone = PartyRoom(localName: "zoe", nounDay: 3), began = Date.now
            phone.join(roomCode: tv.roomCode, pin: right ? tv.pairingPIN : tv.pairingPIN == "000000" ? "111111" : "000000")
            while Date.now.timeIntervalSince(began) < 15 {
                if case .failed = phone.state { break }
                if phone.role == .controller { break }
                try? await Task.sleep(for: .milliseconds(5))
            }
            try? await Task.sleep(for: .milliseconds(400))
            print("  the phone: \(phone.role) \(phone.state)")
            for line in PartyRoom.seen { print("  " + line) }
            phone.disconnect()
            try? await Task.sleep(for: .milliseconds(300))
        }
        exit(0)
    }
}
