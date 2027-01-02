#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import CryptoKit
import Foundation

/// How to talk to a phone's browser: what it's asking for, what to say back, and the frames a conversation comes in.
/// There's no network in here, so every rude thing anybody could say can be tried without one.
enum DoorTalk {
    /// The most anybody can say before they've said what they want, and the most a guest can say in one go.
    static let mostAsked = 8_192, mostSaid = 4_096

    // MARK: Asking

    struct Request: Equatable, Sendable {
        let method: String, path: String, host: String
        /// The page that sent it, if it was a page.
        let origin: String?
        /// There's one of these if they'd like to stay and talk.
        let key: String?
    }

    /// What somebody at the door has said so far. They haven't finished until there's an empty line.
    struct Asking: Sendable {
        enum Heard: Equatable, Sendable { case more, nonsense, all(Request) }
        private var said: [UInt8] = [], looked = 0

        mutating func hear(_ more: Data) -> Heard {
            said += more
            // Some browsers try whispering first. That never starts with a letter, and the sooner it's a no the sooner they speak up.
            guard let first = said.first else { return .more }
            guard (65...90).contains(first) else { return .nonsense }
            while looked + 4 <= min(said.count, mostAsked) {
                if said[looked] == 13, said[looked + 1] == 10, said[looked + 2] == 13, said[looked + 3] == 10 {
                    // Nobody has any more to say until they've had an answer.
                    return said.count == looked + 4 ? DoorTalk.read(said[..<looked]).map(Heard.all) ?? .nonsense : .nonsense
                }
                looked += 1
            }
            return said.count < mostAsked ? .more : .nonsense
        }
    }

    private static func read(_ head: ArraySlice<UInt8>) -> Request? {
        var lines: [ArraySlice<UInt8>] = [], from = head.startIndex
        for at in head.indices where head[at] == 10 {
            guard at > from, head[at - 1] == 13 else { return nil }
            lines.append(head[from..<at - 1])
            from = at + 1
        }
        lines.append(head[from...])
        guard lines.allSatisfy({ $0.allSatisfy { $0 >= 32 && $0 != 127 || $0 == 9 } }) else { return nil }

        let asked = lines[0].split(separator: 32, omittingEmptySubsequences: false).map { String(decoding: $0, as: UTF8.self) }
        guard asked.count == 3, asked[0].utf8.allSatisfy({ (65...90).contains($0) }), asked[1].hasPrefix("/"), ["HTTP/1.1", "HTTP/1.0"].contains(asked[2]) else { return nil }
        var told: [String: String] = [:]
        for line in lines.dropFirst() {
            guard let colon = line.firstIndex(of: 58), colon > line.startIndex, line[..<colon].allSatisfy({ $0 > 32 && $0 < 127 }) else { return nil }
            let name = String(decoding: line[..<colon], as: UTF8.self).lowercased()
            // Two answers to a question that only has one is somebody being clever.
            guard told[name] == nil || !["host", "origin", "sec-websocket-key", "sec-websocket-version"].contains(name) else { return nil }
            told[name] = String(decoding: line[line.index(after: colon)...], as: UTF8.self).trimmingCharacters(in: .whitespaces)
        }
        func says(_ name: String, _ word: String) -> Bool { told[name]?.lowercased().split(separator: ",").contains { $0.trimmingCharacters(in: .whitespaces) == word } ?? false }
        let stays = says("upgrade", "websocket") && says("connection", "upgrade") && told["sec-websocket-version"] == "13"
        let key = told["sec-websocket-key"].flatMap { Data(base64Encoded: $0)?.count == 16 ? $0 : nil }
        return Request(method: asked[0], path: asked[1], host: told["host"] ?? "", origin: told["origin"], key: stays ? key : nil)
    }

    /// Everything there is behind the door. If it isn't one of these, it isn't here.
    enum Thing: Hashable, Sendable {
        case file(String)
        case lettering(String)
        case plaster, people, owl(blinking: Bool)
        case face(Int), up(Int)
        /// Nought for a rider is nobody, and no frame is standing still.
        case horse(Int, frame: Int?, rider: Int)
        case room
    }

    /// There's a drawing of everybody up to today, which is `last`. Only somebody who's been in the room tonight has been on a horse.
    static func thing(at path: String, last: Int, here: Set<Int>) -> Thing? {
        switch path {
        case "/": return .file("index.html")
        case "/door.css", "/door.js", "/part.js", "/icon.png": return .file(String(path.dropFirst()))
        case "/jost-bold.ttf": return .lettering("Jost-Bold.ttf")
        case "/jost-medium.ttf": return .lettering("Jost-Medium.ttf")
        case "/plaster.png": return .plaster
        case "/people.json": return .people
        case "/owl.png": return .owl(blinking: false)
        case "/owl-blink.png": return .owl(blinking: true)
        case "/room": return .room
        default: break
        }
        guard path.hasSuffix(".png") else { return nil }
        let parts = path.dropFirst().dropLast(4).split(separator: "/", omittingEmptySubsequences: false)
        func number(_ part: Substring) -> Int? {
            guard (1...9).contains(part.utf8.count), part.utf8.allSatisfy({ (48...57).contains($0) }), part == "0" || part.first != "0" else { return nil }
            return Int(part)
        }
        if parts.count == 2, parts[0] == "face" || parts[0] == "up", let day = number(parts[1]), day > 0, day <= last || here.contains(day) { return parts[0] == "up" ? .up(day) : .face(day) }
        if parts.count == 4, parts[0] == "horse", let horse = number(parts[1]), RaceHorse.catalog.indices.contains(horse), let day = number(parts[3]), day == 0 || here.contains(day) {
            if parts[2] == "still" { return .horse(horse, frame: nil, rider: day) }
            if let frame = number(parts[2]), (0...3).contains(frame) { return .horse(horse, frame: frame, rider: day) }
        }
        return nil
    }

    /// Two dozen people you might be, going round the departments so there are never two from the same one together.
    /// Nobody who's here already, and nobody with the same name as somebody who is.
    static func people(upTo last: Int, days: Set<Int>, names: Set<String>, using dice: inout some RandomNumberGenerator) -> [Badge] {
        let free = (1...last).filter { !days.contains($0) }.map { Badge(day: $0) }, new = free.filter { !names.contains($0.name) }
        var departments = Dictionary(grouping: new.isEmpty ? free : new, by: \.department).values.map { $0.shuffled(using: &dice) }.shuffled(using: &dice)
        var people: [Badge] = []
        while people.count < 24, !departments.isEmpty {
            people += departments.compactMap(\.last)
            departments = departments.map { $0.dropLast() }.filter { !$0.isEmpty }
        }
        return Array(people.prefix(24))
    }

    /// Which of its addresses a television should give out: one on a private network, on whatever it's really using if there's a choice.
    static func home(among all: [(name: String, address: [UInt8])], liking liked: [String]) -> String? {
        let ours = all.filter { one in
            switch (one.address.first, one.address.dropFirst().first) {
            case (10, _), (192, 168): true
            case (172, let next?): (16...31).contains(next)
            default: false
            }
        }
        let best = liked.lazy.compactMap { name in ours.first { $0.name == name } }.first ?? ours.filter { $0.name.hasPrefix("en") }.min { $0.name < $1.name }
        return best?.address.map(String.init).joined(separator: ".")
    }

    // MARK: Answering

    /// Something to give somebody. If it's worth keeping, they needn't ask again until tomorrow.
    struct Answer: Sendable {
        let kind: String, body: Data
        var keeps = true
    }

    /// `place` is where the door is, and it's the only place the page is allowed to talk to.
    static func say(_ answer: Answer?, at place: String) -> Data {
        let body = answer?.body ?? Data("not here".utf8)
        let head = [
            "HTTP/1.1 " + (answer == nil ? "404 Not Found" : "200 OK"),
            "Content-Type: " + (answer?.kind ?? "text/plain; charset=utf-8"),
            "Content-Length: \(body.count)",
            "Cache-Control: " + (answer?.keeps == true ? "public, max-age=86400" : "no-store"),
            "Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self' ws://\(place); base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
            "Cross-Origin-Resource-Policy: same-origin",
            "X-Content-Type-Options: nosniff",
            "Referrer-Policy: no-referrer",
            "Connection: close"
        ]
        return Data((head.joined(separator: "\r\n") + "\r\n\r\n").utf8) + body
    }

    /// Somebody's staying. This is how a browser knows we understood the question.
    static func welcome(_ key: String) -> Data {
        let understood = Data(Insecure.SHA1.hash(data: Data((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").utf8))).base64EncodedString()
        return Data("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: \(understood)\r\n\r\n".utf8)
    }

    // MARK: Talking

    /// One thing said to a browser, in a frame.
    static func frame(_ words: Data, _ code: UInt8 = 1) -> Data {
        var frame = Data([0x80 | code])
        switch words.count {
        case ...125: frame.append(UInt8(words.count))
        case ...65_535: frame += [126, UInt8(words.count >> 8), UInt8(words.count & 255)]
        default: frame += [127] + (0..<8).map { UInt8(truncatingIfNeeded: words.count >> (56 - 8 * $0)) }
        }
        return frame + words
    }
    static func pong(_ words: Data) -> Data { frame(words, 10) }
    static let goodbye = frame(Data([3, 232]), 8)

    /// What a browser's saying, a bit at a time, the way it arrives.
    struct Frames: Sendable {
        enum Heard: Equatable, Sendable { case words(Data), ping(Data), bye }
        private var bytes: [UInt8] = []
        /// Something they haven't finished saying.
        private var part: Data?
        /// It comes back faster than anybody's thumbs can use it up.
        private var breath = 480.0, before: ContinuousClock.Instant?

        /// Nothing at all if it isn't talking the way a browser talks, or it won't stop, and there's no making up after that.
        mutating func hear(_ more: Data, at now: ContinuousClock.Instant = .now) -> [Heard]? {
            breath = min(480, breath + (before.map { (now - $0) / .seconds(1) } ?? 0) * 120) - 1
            before = now
            guard breath >= 0 else { return nil }
            bytes += more
            var heard: [Heard] = [], at = 0
            defer { bytes.removeFirst(at) }
            while bytes.count - at >= 2 {
                let last = bytes[at] & 0x80 != 0, code = bytes[at] & 0x0f, short = Int(bytes[at + 1] & 0x7f)
                // They always come with a mask on. The eight-byte size is for things sixteen times as long as anybody can say here.
                guard bytes[at] & 0x70 == 0, bytes[at + 1] & 0x80 != 0, short != 127 else { return nil }
                guard code < 8 || last && short <= 125 else { return nil }
                let head = short == 126 ? 8 : 6
                guard bytes.count - at >= head else { break }
                let long = short == 126 ? Int(bytes[at + 2]) << 8 | Int(bytes[at + 3]) : short
                guard short != 126 || long > 125, long + (code < 8 ? part?.count ?? 0 : 0) <= mostSaid else { return nil }
                guard bytes.count - at >= head + long else { break }
                let mask = bytes[(at + head - 4)..<(at + head)], from = at + head
                let words = Data((0..<long).map { bytes[from + $0] ^ mask[mask.startIndex + $0 & 3] })
                at = from + long
                breath -= 1
                guard breath >= 0 else { return nil }
                switch code {
                case 0, 1:
                    // A new one can't start in the middle of another, and there's no carrying on with one that hasn't started.
                    guard (code == 1) == (part == nil) else { return nil }
                    part = (part ?? Data()) + words
                    if last, let all = part { heard.append(.words(all)); part = nil }
                case 8: return heard + [.bye]
                case 9: heard.append(.ping(words))
                case 10: break
                default: return nil
                }
            }
            return heard
        }
    }
}
#endif
