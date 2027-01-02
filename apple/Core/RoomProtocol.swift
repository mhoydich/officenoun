#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation
import CryptoKit

enum RoomAuth {
    private static let alphabet = Array("ABCDEFGHJKMNPQRSTUVWXYZ23456789".utf8)
    private static let hexDigits = Array("0123456789abcdef".utf8)

    static func generateRoomCode() -> String {
        String(decoding: (0..<4).map { _ in alphabet.randomElement()! }, as: UTF8.self)
    }

    static func generatePIN() -> String {
        String(decoding: (0..<6).map { _ in UInt8.random(in: 48...57) }, as: UTF8.self)
    }

    static func generateNonce() -> String {
        var generator = SystemRandomNumberGenerator()
        return hex((0..<16).map { _ in UInt8.random(in: .min ... .max, using: &generator) })
    }

    static func isValidRoomCode(_ raw: String) -> Bool {
        raw.utf8.count == 4 && raw.utf8.allSatisfy { (65...90).contains($0) || (48...57).contains($0) }
    }

    static func isValidPIN(_ raw: String) -> Bool {
        raw.utf8.count == 6 && raw.utf8.allSatisfy { (48...57).contains($0) }
    }

    static func makeProof(roomCode: String, pin: String, nonce: String, playerID: UUID, playerName: String) -> String {
        authenticate("\(nonce):\(playerID.uuidString):\(playerName)", roomCode: roomCode, pin: pin)
    }

    static func verifyProof(_ proof: String, roomCode: String, pin: String, nonce: String,
                            playerID: UUID, playerName: String) -> Bool {
        let expected = makeProof(roomCode: roomCode, pin: pin, nonce: nonce, playerID: playerID, playerName: playerName)
        return matches(proof, expected)
    }

    static func makeSessionToken(roomCode: String, pin: String, playerID: UUID) -> String {
        // Rejoining with the same identity must never reuse a previous connection's token.
        authenticate("session:\(playerID.uuidString):\(generateNonce())", roomCode: roomCode, pin: pin)
    }

    static func matches(_ supplied: String, _ expected: String) -> Bool {
        let lhs = Data(supplied.utf8), rhs = Data(expected.utf8)
        guard lhs.count == rhs.count else { return false }
        var difference: UInt8 = 0
        for index in lhs.indices { difference |= lhs[index] ^ rhs[index] }
        return difference == 0
    }

    private static func authenticate(_ message: String, roomCode: String, pin: String) -> String {
        let digest = SHA256.hash(data: Data("\(roomCode.uppercased()):\(pin)".utf8))
        let key = SymmetricKey(data: digest)
        return hex(HMAC<SHA256>.authenticationCode(for: Data(message.utf8), using: key))
    }

    private static func hex(_ bytes: some Sequence<UInt8>) -> String {
        var output: [UInt8] = []
        output.reserveCapacity(bytes.underestimatedCount * 2)
        for byte in bytes {
            output.append(hexDigits[Int(byte >> 4)])
            output.append(hexDigits[Int(byte & 15)])
        }
        return String(decoding: output, as: UTF8.self)
    }
}

enum RoomWireMessage: Codable, Equatable, Sendable {
    case challenge(nonce: String, roomCode: String, hostName: String)
    case authRequest(player: PlayerIdentity, proof: String)
    case authAccepted(sessionToken: String, player: PlayerIdentity, snapshot: ArcadeWorldSnapshot)
    case authRejected(reason: String)
    case action(token: String, action: ArcadeAction)
    case worldSnapshot(ArcadeWorldSnapshot)
    case ping(Double)
    case pong(Double)
    case leave(UUID)
}

enum RoomCodec {
    static let maxMessageBytes = 65_536
    private static let newline: UInt8 = 0x0a
    private static let discarding: UInt8 = 0xff // Never a valid UTF-8 prefix.

    enum FrameError: Error { case tooLarge }

    static func encode(_ message: RoomWireMessage) throws -> Data {
        var data = try JSONEncoder().encode(message)
        guard data.count <= maxMessageBytes else { throw FrameError.tooLarge }
        data.append(newline)
        return data
    }

    static func decodeFrames(from buffer: inout Data) -> [RoomWireMessage] {
        var messages: [RoomWireMessage] = []
        let decoder = JSONDecoder()
        var start = buffer.startIndex
        while let end = buffer[start...].firstIndex(of: newline) {
            let line = buffer[start..<end]
            if !line.isEmpty, line.count <= maxMessageBytes, line.first != discarding,
               let message = try? decoder.decode(RoomWireMessage.self, from: line) {
                messages.append(message)
            }
            start = buffer.index(after: end)
        }
        // Retain a single marker until LF so a later chunk can't turn an oversized line's
        // suffix into a separate valid frame. Copy short tails out of large backing stores.
        if buffer.endIndex - start > maxMessageBytes || buffer[start...].first == discarding {
            buffer = Data([discarding])
        } else if start != buffer.startIndex {
            buffer = Data(buffer[start...])
        }
        return messages
    }
}
#endif
