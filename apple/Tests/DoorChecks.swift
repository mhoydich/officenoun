import Foundation
import Network

/// The side door, with nobody at it: what it makes of everything a browser could say, and everything a browser never would.
enum DoorChecks {
    static func run() throws {
        try asking()
        try nonsense()
        try things()
        try people()
        try home()
        try neighbours()
        try answers()
        try frames()
        try rude()
        try rubbish()
        try brake()
        print("Door • every way to ask, in every number of bits, every rude frame, twenty thousand handfuls of rubbish, and what a wrong number costs")
    }

    private static let place = "192.168.1.23:8127"
    private static func request(_ lines: [String]) -> Data { Data((lines + ["", ""]).joined(separator: "\r\n").utf8) }
    private static func heard(_ data: Data) -> DoorTalk.Asking.Heard { var asking = DoorTalk.Asking(); return asking.hear(data) }

    // MARK: Asking

    private static let staying = ["GET /room HTTP/1.1", "Host: \(place)", "Upgrade: websocket", "Connection: keep-alive, Upgrade", "Origin: http://\(place)", "Sec-WebSocket-Version: 13", "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ=="]

    private static func asking() throws {
        let stay = DoorTalk.Request(method: "GET", path: "/room", host: place, origin: "http://\(place)", key: "dGhlIHNhbXBsZSBub25jZQ=="), words = request(staying)
        try check(heard(words) == .all(stay), "somebody who'd like to stay")
        try check(heard(request(["GET / HTTP/1.1", "hOsT:  \(place) ", "Accept: text/html;q=0.9, */*", "X-Name: José"])) == .all(.init(method: "GET", path: "/", host: place, origin: nil, key: nil)), "somebody who only wants the page")
        // However it's cut up on the way, it's the same question.
        for cut in 1..<words.count {
            var asking = DoorTalk.Asking()
            try check(asking.hear(words.prefix(cut)) == .more, "it isn't finished after \(cut)")
            try check(asking.hear(words.dropFirst(cut)) == .all(stay), "in two, at \(cut)")
        }
        var asking = DoorTalk.Asking()
        try check(words.dropLast().allSatisfy { asking.hear(Data([$0])) == .more } && asking.hear(words.suffix(1)) == .all(stay), "a letter at a time")
        try check(heard(Data()) == .more, "nothing yet")
        // You can only stay if you ask for it properly, but you can still have an answer.
        for (from, to) in [("Upgrade: websocket", "Upgrade: h2c"), ("Connection: keep-alive, Upgrade", "Connection: keep-alive"), ("Version: 13", "Version: 8"), ("Key: dGhlIHNhbXBsZSBub25jZQ==", "Key: aGVsbG8="), ("Key: dGhlIHNhbXBsZSBub25jZQ==", "Key: !")] {
            guard case .all(let said) = heard(request(staying.map { $0.replacingOccurrences(of: from, with: to) })) else { throw Failure("it's still a question: \(to)") }
            try check(said.key == nil && said.path == "/room", "not with \(to)")
        }
    }

    private static func nonsense() throws {
        let most = DoorTalk.mostAsked, short = request(["GET / HTTP/1.1", "X: "]).count
        try check(heard(request(["GET / HTTP/1.1", "X: " + String(repeating: "a", count: most - short)])) != .nonsense, "as long as a question can be")
        try check(heard(request(["GET / HTTP/1.1", "X: " + String(repeating: "a", count: most - short + 1)])) == .nonsense, "one letter too long")
        var endless = DoorTalk.Asking(), said = 0, answer = endless.hear(Data("GET / HTTP/1.1\r\nX: ".utf8))
        while answer == .more, said < 100_000 { answer = endless.hear(Data(repeating: 97, count: 100)); said += 100 }
        try check(answer == .nonsense && said <= most + 100, "one that never ends is cut off after \(said)")
        // A browser that whispers first starts with this.
        try check(heard(Data([22, 3, 1])) == .nonsense && heard(Data([128])) == .nonsense && heard(Data("get / HTTP/1.1\r\n".utf8)) == .nonsense, "no is no, straight away")
        let rude = [["GET /"], ["GET / HTTP/2.0"], ["GET  / HTTP/1.1"], ["GET / HTTP/1.1 "], ["GET http://\(place)/ HTTP/1.1"], ["GET * HTTP/1.1"], ["G3T / HTTP/1.1"], ["GET / HTTP/1.1", "Host"], ["GET / HTTP/1.1", ": x"], ["GET / HTTP/1.1", "Host : x"], ["GET / HTTP/1.1", " Host: x"],
                    ["GET / HTTP/1.1", "Host: x", " y"], ["GET / HTTP/1.1", "Host: x", "Host: x"], ["GET / HTTP/1.1", "Origin: a", "origin: b"], ["GET / HTTP/1.1", "X: a\0b"], ["GET / HTTP/1.1", "X: a\rb"], ["GET / HTTP/1.1", "X: a\nY: b"], ["GET /\t HTTP/1.1\t"], [""], ["", "GET / HTTP/1.1"]]
        for lines in rude { try check(heard(request(lines)) == .nonsense, "\(lines)") }
        try check(heard(request(["GET / HTTP/1.1"]) + Data("x".utf8)) == .nonsense, "nobody has any more to say than that")
        try check(heard(request(["GET / HTTP/1.1"]) + request(["GET / HTTP/1.1"])) == .nonsense, "one at a time")
    }

    // MARK: What's there

    private static func things() throws {
        func thing(_ path: String) -> DoorTalk.Thing? { DoorTalk.thing(at: path, last: 128, here: [71, 400]) }
        for (path, there) in [("/", DoorTalk.Thing.file("index.html")), ("/door.css", .file("door.css")), ("/door.js", .file("door.js")), ("/part.js", .file("part.js")), ("/icon.png", .file("icon.png")), ("/jost-bold.ttf", .lettering("Jost-Bold.ttf")), ("/jost-medium.ttf", .lettering("Jost-Medium.ttf")),
                           ("/plaster.png", .plaster), ("/people.json", .people), ("/owl.png", .owl(blinking: false)), ("/owl-blink.png", .owl(blinking: true)), ("/room", .room), ("/face/1.png", .face(1)), ("/face/128.png", .face(128)), ("/up/71.png", .up(71)), ("/face/400.png", .face(400)),
                           ("/horse/0/0/0.png", .horse(0, frame: 0, rider: 0)), ("/horse/11/3/71.png", .horse(11, frame: 3, rider: 71)), ("/horse/3/still/71.png", .horse(3, frame: nil, rider: 71)), ("/horse/3/still/0.png", .horse(3, frame: nil, rider: 0))] {
            try check(thing(path) == there, path)
        }
        for path in ["", "//", "/index.html", "/Door/index.html", "/door.js/", "/door.js?x", "/DOOR.JS", "/%64oor.js", "/door%2ejs", "/../door.js", "/face/../door.js", "/face/../../", "/room/", "/room?", "/Phone/Heads.json", "/Station/Roster.json",
                     "/face/0.png", "/face/129.png", "/face/399.png", "/face/-1.png", "/face/+1.png", "/face/01.png", "/face/1.0.png", "/face/1e2.png", "/face/٣.png", "/face/½.png", "/face/ 1.png", "/face/.png", "/face/1.PNG", "/face/1", "/face/1.png.png", "/face//1.png", "/face/1/1.png", "/face/9999999999.png", "/face/18446744073709551617.png", "/up/0.png",
                     "/horse/12/0/0.png", "/horse/-1/0/0.png", "/horse/0/4/0.png", "/horse/0/still/70.png", "/horse/0/still/00.png", "/horse/0/Still/0.png", "/horse/0//0.png", "/horse/0/0.png", "/horse/0/0/0/0.png"] {
            try check(thing(path) == nil, "there's nothing at \(path)")
        }
    }

    private static func people() throws {
        var dice = ArcadeRandom(seed: 3), seen: Set<[Int]> = []
        for round in 0..<200 {
            // As many people here as there can be, all from different places.
            let here = (0..<(round % 8)).map { Badge(day: $0 * 11 + 1) }
            let some = DoorTalk.people(upTo: 128, days: Set(here.map(\.day)), names: Set(here.map(\.name)), using: &dice)
            try check(some.count == 24 && Set(some.map(\.day)).count == 24, "two dozen, and nobody twice")
            try check(some.allSatisfy { one in (1...128).contains(one.day) && !here.contains { $0.day == one.day || $0.name == one.name } }, "nobody who's here already")
            try check(zip(some, some.dropFirst()).allSatisfy { $0.name != $1.name }, "never two from one department together")
            seen.insert(some.map(\.day))
        }
        try check(seen.count == 200, "a different handful every time")
        try check(DoorTalk.people(upTo: 10, days: [1, 2], names: [], using: &dice).count == 8, "on the tenth day there aren't many people")
        try check(DoorTalk.people(upTo: 10, days: [1], names: Set(Roster.departments), using: &dice).count == 9, "even if every name's taken")
        try check(DoorTalk.people(upTo: 1, days: [1], names: [], using: &dice).isEmpty, "or everybody's here")
    }

    private static func home() throws {
        func home(_ all: [(String, [UInt8])], _ liked: [String] = []) -> String? { DoorTalk.home(among: all.map { (name: $0.0, address: $0.1) }, liking: liked) }
        try check(home([("en0", [192, 168, 1, 23])]) == "192.168.1.23", "an ordinary home")
        try check(home([("en1", [10, 0, 0, 9]), ("en0", [172, 16, 0, 4])], ["en1", "en0"]) == "10.0.0.9", "the one it's really using")
        try check(home([("en1", [10, 0, 0, 9]), ("en0", [172, 31, 0, 4])]) == "172.31.0.4", "or the first")
        try check(home([("bridge100", [192, 168, 64, 1])]) == nil && home([("bridge100", [192, 168, 64, 1]), ("en0", [10, 1, 1, 1])], ["en5"]) == "10.1.1.1", "not one that nobody's phone is on")
        for address in [[8, 8, 8, 8], [172, 15, 0, 1], [172, 32, 0, 1], [192, 167, 1, 1], [169, 254, 3, 4], [100, 64, 0, 1], [127, 0, 0, 1], [0, 0, 0, 0], [11, 0, 0, 1]] as [[UInt8]] { try check(home([("en0", address)], ["en0"]) == nil, "\(address) isn't at home") }
        try check(home([]) == nil && home([], ["en0"]) == nil, "no network at all")
    }

    private static func answers() throws {
        let page = String(decoding: DoorTalk.say(.init(kind: "text/html; charset=utf-8", body: Data("<p>hello".utf8), keeps: false), at: place), as: UTF8.self)
        try check(page.hasPrefix("HTTP/1.1 200 OK\r\n") && page.hasSuffix("\r\n\r\n<p>hello") && page.contains("Content-Length: 8\r\n") && page.contains("Cache-Control: no-store\r\n"), "the page, and nobody keeps it")
        let face = String(decoding: DoorTalk.say(.init(kind: "image/png", body: Data([1, 2, 3])), at: place), as: UTF8.self), none = String(decoding: DoorTalk.say(nil, at: place), as: UTF8.self)
        try check(face.contains("Cache-Control: public, max-age=86400\r\n") && none.hasPrefix("HTTP/1.1 404 Not Found\r\n") && none.contains("Cache-Control: no-store\r\n") && none.hasSuffix("\r\n\r\nnot here"), "a drawing's good until tomorrow, and nothing isn't")
        for said in [page, face, none] {
            for line in ["Content-Security-Policy: default-src 'none'; ", "connect-src 'self' ws://\(place);", "frame-ancestors 'none'\r\n", "\r\nX-Content-Type-Options: nosniff\r\n", "\r\nReferrer-Policy: no-referrer\r\n", "\r\nCross-Origin-Resource-Policy: same-origin\r\n", "\r\nConnection: close\r\n"] { try check(said.contains(line), "every answer says \(line)") }
        }
        // The example everybody uses.
        try check(String(decoding: DoorTalk.welcome("dGhlIHNhbXBsZSBub25jZQ=="), as: UTF8.self).contains("\r\nSec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=\r\n"), "we understood the question")
    }

    /// Somebody in the same building can come in, and somebody who isn't can't, however their address is written.
    private static func neighbours() throws {
        func lets(_ them: String, _ streets: [Neighbours.Street] = []) -> Bool { Neighbours.have(NWEndpoint.Host(them), on: streets) }
        for them in ["192.168.1.20", "10.0.0.7", "10.255.255.254", "172.16.0.9", "172.20.10.3", "172.31.255.1", "169.254.7.7", "127.0.0.1", "::ffff:192.168.1.20", "::ffff:10.1.2.3", "::1", "fe80::1c2b:3a4d:5e6f:7081", "fe80::1%lo0", "febf::1", "fd12:3456:789a::1", "fc00::1"] { try check(lets(them), "\(them) is in the building") }
        for them in ["8.8.8.8", "172.15.0.1", "172.32.0.1", "192.167.1.1", "192.169.1.1", "11.0.0.1", "169.253.1.1", "126.0.0.1", "128.0.0.1", "0.0.0.0", "255.255.255.255", "100.64.0.1", "::ffff:8.8.8.8", "::", "::2", "::1:1", "1::1", "::10.0.0.1", "::192.168.1.20", "2001:db8::10.0.0.1", "fec0::1", "ff02::1", "fe7f::1", "fb00::1", "2600:1700:abcd:12::5", "office.example", "localhost", ""] { try check(!lets(them), "\(them) isn't") }
        try check(!Neighbours.have(nil, on: []), "nobody at all")
        // Where everybody's address would work from anywhere, it's the ones on our own network.
        func street(_ address: String, _ bits: Int) -> Neighbours.Street {
            let bytes = IPv4Address(address).map { Array($0.rawValue) } ?? Array(IPv6Address(address)!.rawValue)
            return .init(address: bytes, mask: bytes.indices.map { i in UInt8(truncatingIfNeeded: 0xff00 >> min(8, max(0, bits - i * 8))) })
        }
        try check(street("1.2.3.4", 26).mask == [255, 255, 255, 192] && street("1.2.3.4", 0).mask == [0, 0, 0, 0], "masks")
        let campus = [street("18.62.4.9", 22), street("2600:1700:abcd:12::9", 64)]
        for them in ["18.62.4.200", "18.62.7.1", "::ffff:18.62.5.5", "2600:1700:abcd:12::5", "2600:1700:abcd:12:ffff:1:2:3"] { try check(lets(them, campus), "\(them) is on our network") }
        for them in ["18.62.8.1", "18.62.3.255", "18.63.4.9", "2600:1700:abcd:13::5", "2600:1700:abce:12::5", "8.8.8.8"] { try check(!lets(them, campus), "\(them) is on somebody else's") }
        for wide in [street("18.62.4.9", 0), street("18.62.4.9", 7), street("2600:1700:abcd:12::9", 0), street("2600:1700:abcd:12::9", 47)] { try check(!lets("18.62.4.10", [wide]) && !lets("2600:1700:abcd:12::a", [wide]), "that's not a street, it's a country") }
        try check(!lets("8.8.8.8", [street("2600:1700:abcd:12::9", 64)]) && !lets("2600:1700:abcd:12::9", [street("18.62.4.9", 22)]), "one kind of address isn't the other")
    }

    // MARK: Talking

    /// The way a browser would say it, or nearly.
    private static func said(_ words: Data, _ code: UInt8 = 1, last: Bool = true, mask: [UInt8]? = [0x37, 0xfa, 0x21, 0x3d], first: UInt8 = 0, size: Int? = nil) -> Data {
        let size = size ?? words.count, on: UInt8 = mask == nil ? 0 : 0x80
        var frame = Data([(last ? 0x80 : 0) | first | code])
        if size < 126 { frame.append(on | UInt8(size)) } else if size < 65_536 { frame += [on | 126, UInt8(size >> 8), UInt8(size & 255)] } else { frame += [on | 127] + (0..<8).map { UInt8(truncatingIfNeeded: size >> (56 - 8 * $0)) } }
        guard let mask else { return frame + words }
        return frame + mask + words.enumerated().map { $1 ^ mask[$0 & 3] }
    }
    private static func heard(_ data: Data) -> [DoorTalk.Frames.Heard]? { var frames = DoorTalk.Frames(); return frames.hear(data) }

    private static func frames() throws {
        let hello = Data("Hello".utf8)
        try check(DoorTalk.frame(hello) == Data([0x81, 5]) + hello && heard(Data([0x81, 0x85, 0x37, 0xfa, 0x21, 0x3d, 0x7f, 0x9f, 0x4d, 0x51, 0x58])) == [.words(hello)], "the examples everybody uses")
        for size in [0, 1, 125, 126, 127, 4095, 4096] { let words = Data((0..<size).map { UInt8($0 % 251) }); try check(heard(said(words)) == [.words(words)], "\(size) long") }
        for (size, head) in [(125, [0x81, 125]), (126, [0x81, 126, 0, 126]), (65_535, [0x81, 126, 255, 255]), (65_536, [0x81, 127, 0, 0, 0, 0, 0, 1, 0, 0])] as [(Int, [UInt8])] {
            let frame = DoorTalk.frame(Data(repeating: 7, count: size))
            try check(Array(frame.prefix(head.count)) == head && frame.count == head.count + size, "what we say can be \(size) long")
        }
        try check(DoorTalk.goodbye == Data([0x88, 2, 3, 232]) && DoorTalk.pong(hello) == Data([0x8a, 5]) + hello, "goodbye, and still here")
        // A message in three bits with a ping in the middle, then another, and goodbye. Cut anywhere, and it's all still there.
        let long = Data(String(repeating: "abcdefghij", count: 30).utf8)
        let talk = said(long.prefix(100), last: false) + said(hello, 9) + said(Data(), 0, last: false) + said(long.dropFirst(100), 0) + said(hello, 10) + said(hello) + said(Data([3, 232]), 8)
        let all: [DoorTalk.Frames.Heard] = [.ping(hello), .words(long), .words(hello), .bye]
        for cut in 0...talk.count {
            var frames = DoorTalk.Frames()
            let one = frames.hear(talk.prefix(cut)), two = one?.last == .bye ? [] : frames.hear(talk.dropFirst(cut))
            try check((one ?? []) + (two ?? []) == all, "in two, at \(cut)")
        }
        var slow = DoorTalk.Frames(), heard: [DoorTalk.Frames.Heard] = [], clock = ContinuousClock.now
        for byte in talk { clock += .milliseconds(10); heard += slow.hear(Data([byte]), at: clock) ?? [] }
        try check(heard == all, "a letter at a time")
    }

    private static func rude() throws {
        let words = Data("{}".utf8), big = Data(repeating: 97, count: 1000)
        let rude: [(String, Data)] = [
            ("four gigabytes", said(Data(), size: 4_294_967_296)), ("as big as there is", Data([0x81, 0xff] + Array(repeating: 0xff, count: 8))), ("one over", said(Data(repeating: 1, count: 4097))), ("only the size of it", Data([0x81, 0xfe, 0x10, 0x01, 0, 0, 0, 0])),
            ("no mask", said(words, mask: nil)), ("a bit that means nothing", said(words, first: 0x40)), ("another", said(words, first: 0x10)), ("not words", said(words, 2)), ("no such thing", said(words, 3)), ("nor that", said(words, 11)),
            ("a long ping", said(Data(repeating: 1, count: 126), 9)), ("half a ping", said(words, 9, last: false)), ("half a goodbye", said(words, 8, last: false)), ("the end of nothing", said(words, 0)), ("starting twice", said(words, last: false) + said(words)),
            ("bits that add up", said(big, last: false) + (0..<4).reduce(into: Data()) { data, _ in data += said(big, 0, last: false) }), ("a short one written the long way", Data([0x81, 0xfe, 0, 2, 0, 0, 0, 0]) + words)]
        for (what, data) in rude { try check(heard(data) == nil, what) }
        // Two thumbs and a finger, for ten minutes.
        var player = DoorTalk.Frames(), now = ContinuousClock.now
        for beat in 0..<30_000 { now += .milliseconds(20); try check(player.hear(said(words), at: now) == [.words(words)], "beat \(beat)") }
        // And somebody who won't stop, however they do it.
        var shouter = DoorTalk.Frames(), shouts = 0
        while shouts < 5000, shouter.hear(said(words), at: now) != nil { shouts += 1 }
        try check((200...300).contains(shouts), "that's enough, after \(shouts)")
        var crumbs = DoorTalk.Frames()
        try check(crumbs.hear((0..<4000).reduce(into: said(Data(), last: false)) { data, _ in data += said(Data(), 0, last: false) }, at: now) == nil, "four thousand bits with nothing in them")
    }

    /// It's never clever enough to matter, as long as nothing breaks and nothing piles up.
    private static func rubbish() throws {
        var dice = ArcadeRandom(seed: 11)
        for _ in 0..<20_000 {
            let some = Data((0..<Int.random(in: 1...60, using: &dice)).map { _ in UInt8.random(in: 0...255, using: &dice) })
            var frames = DoorTalk.Frames(), asking = DoorTalk.Asking()
            _ = asking.hear(Data("GET / HTTP/1.1\r\n".utf8) + some)
            _ = asking.hear(some)
            guard frames.hear(some) != nil else { continue }
            _ = frames.hear(said(some))
            _ = frames.hear(some)
        }
    }

    // MARK: Guessing

    private static func brake() throws {
        let began = ContinuousClock.now
        func at(_ seconds: Double) -> ContinuousClock.Instant { began + .seconds(seconds) }
        var brake = Brake()
        try check((0..<12).map { brake.wait(right: false, at: at(Double($0) / 10)) } == [0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 5, 5].map { .seconds($0) }, "five for nothing, and then it goes up to five seconds and stays there")
        try check(brake.wait(right: true, at: at(2)) == .seconds(5) && brake.wait(right: true, at: at(3)) == .seconds(5), "the right one waits as long as a wrong one would")
        try check(brake.wait(right: true, at: at(61.5)) == .zero, "a minute later it's forgotten")
        var calm = Brake()
        for minute in 0..<50 { try check(calm.wait(right: false, at: at(Double(minute) * 15)) == .zero, "somebody with big thumbs, four times a minute") }
        // However hard somebody tries, everybody else is only ever five seconds from an answer.
        var busy = Brake()
        for i in 0..<10_000 { _ = busy.wait(right: false, at: at(Double(i) / 100)) }
        try check(busy.wait(right: true, at: at(100)) == .seconds(5), "ten thousand wrong ones")
    }
}
