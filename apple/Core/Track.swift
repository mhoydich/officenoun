import Foundation

/// Five minutes at Sunset Downs. Keep the race and ask for a new moment on each tick.
/// Horse numbers index names. Positions and finish times are in stall order, starting at zero.
struct Track: Sendable {
    static let names = ["true copper", "second coffee", "reply all", "casual friday", "out of office", "paper jam",
                        "per my last email", "lost badge", "fire drill", "the other monday", "snack drawer", "quick question",
                        "thousand oaks sun", "東京ゴジラ", "gbabysl1me", "unagi", "back in five", "nearly friday", "stewball", "refinery blues"]
    static let guests = [877: [12, 13, 14, 2, 4, 6, 8, 9], 2893: [12, 13, 14, 15, 16, 17, 18, 19]]
    private static let epoch = 1_798_149_600.0
    private static let genesis = 1_692_803_367
    static let off = 115.0

    static func number(at date: Date) -> Int { max(1, Int(floor((date.timeIntervalSince1970 - epoch) / 300)) + 1) }
    static func start(_ n: Int) -> Date { Date(timeIntervalSince1970: epoch + (Double(n) - 1) * 300) }
    static func round(_ n: Int) -> Int { Int(ceil((start(n).timeIntervalSince1970 + 113 - Double(genesis)) / 3)) + 1 }
    static func release(_ n: Int) -> Date { Date(timeIntervalSince1970: Double(genesis + (round(n) - 1) * 3)) }
    static func valid(_ hex: String) -> Bool {
        hex.utf8.count == 64 && hex.utf8.allSatisfy { (48...57).contains($0) || (97...102).contains($0) }
    }

    /// The running order is stalls. The result is horse numbers, and only appears when the first one gets home.
    struct Moment: Codable, Equatable, Sendable {
        let number, round: Int
        let runs, rests: [Int]
        let scene: String
        let known: Bool
        let positions: [Double]
        let order: [Int]
        let result: [Int]?
        let times: [Double]?
        let next, home, photo, board, five: Double
    }

    let number: Int
    let runs, rests: [Int]
    private let race: Run
    private let loose: Run?
    private let late, over, far, back: Double

    init(number: Int, hex: String? = nil, seen: Date? = nil) {
        let n = max(1, number)
        self.number = n
        (runs, rests) = Self.field(n)
        let x = Run(n, hex.flatMap { Self.valid($0) ? $0 : nil })
        race = x
        let arrival = (seen?.timeIntervalSince(Self.start(n)) ?? 0) - Self.off
        late = arrival
        if x.times != nil && arrival > 2 && arrival < x.first - 12 {
            let other = Run(n, nil)
            loose = other
            let gaps = (0..<8).map { abs(x.position($0, arrival) - other.position($0, arrival)) }
            over = max(3, 0.65 * (gaps.max() ?? 0))
        } else {
            loose = nil
            over = 1
        }
        func mark(_ distance: Double) -> Double {
            var t = 0.0
            while t < 90 && !(0..<8).contains(where: { x.position($0, t) >= distance }) { t += 0.1 }
            return Self.off + t
        }
        far = mark(128)
        back = mark(262)
    }

    func moment(at date: Date) -> Moment {
        let t = date.timeIntervalSince(Self.start(number)), u = t - Self.off
        let known = race.times != nil && date >= Self.release(number)
        let home = Self.off + race.first, photo = Self.off + race.last + 1.1
        let board = photo + 10, five = photo + 46
        let scene: String = if t < 70 { "card" } else if t < 100 { "parade" } else if t < far { "ground" }
            else if t < back { "wide" } else if t < photo { "ground" } else if t >= five { "five" }
            else if !known { "nobody" } else if t < board { "photo" } else { "result" }
        let positions = (0..<8).map { i -> Double in
            let real = race.position(i, u)
            guard let loose else { return real }
            let early = loose.position(i, u)
            return early + (real - early) * Self.ease((u - late) / over)
        }
        let order = known && u > race.last ? race.order : (0..<8).sorted { positions[$0] > positions[$1] }
        let homeNow = known && t >= home
        return Moment(number: number, round: Self.round(number), runs: runs, rests: rests, scene: scene, known: known,
                      positions: positions, order: order, result: homeNow ? race.order.map { runs[$0] } : nil,
                      times: homeNow ? race.times : nil, next: u < 0 ? -u : 300 - t + Self.off,
                      home: home, photo: photo, board: board, five: five)
    }

    // Keep the same wrapping arithmetic, warm-up and draw order as public/track/race.js.
    private struct Dice {
        var a, b, c, d: UInt32
        init(_ a: Int, _ b: Int, _ c: Int, _ d: Int) {
            self.a = UInt32(truncatingIfNeeded: a)
            self.b = UInt32(truncatingIfNeeded: b)
            self.c = UInt32(truncatingIfNeeded: c)
            self.d = UInt32(truncatingIfNeeded: d)
            for _ in 0..<16 { _ = next() }
        }
        init(_ n: Int, _ hex: String) {
            let words = stride(from: 0, to: 64, by: 8).map { Int(hex.dropFirst($0).prefix(8), radix: 16)! }
            self.init(words[0] ^ words[4], words[1] ^ words[5], words[2] ^ words[6], (words[3] ^ words[7]) &+ (n &* 0x9e3779b1))
        }
        mutating func next() -> Double {
            let t = a &+ b &+ d
            d &+= 1
            a = b ^ (b >> 9)
            b = c &+ (c << 3)
            c = ((c << 21) | (c >> 11)) &+ t
            return Double(t) / 4294967296
        }
        mutating func shuffle(_ values: [Int]) -> [Int] {
            var result = values
            for i in (1..<values.count).reversed() { result.swapAt(i, Int(next() * Double(i + 1))) }
            return result
        }
    }

    private static func field(_ n: Int) -> ([Int], [Int]) {
        let stable = Array(0..<12)
        if let guest = guests[n] { return (guest, stable.filter { !guest.contains($0) }) }
        var pick = Dice((n - 1) / 3, 1224, 12, 8), stalls = Dice(n, 1224, 8, 1)
        let all = pick.shuffle(stable), k = (n - 1) % 3 * 4
        let rests = Array(all[k..<(k + 4)])
        return (stalls.shuffle(all.filter { !rests.contains($0) }), rests)
    }

    private static func ease(_ x: Double) -> Double { x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x) }
    private static func bump(_ x: Double) -> Double { abs(x) >= 1 ? 0 : (1 - x * x) * (1 - x * x) }

    private struct Run: Sendable {
        var paths = [[Double]]()
        let times: [Double]?
        let order: [Int]
        let first, last: Double

        func position(_ i: Int, _ t: Double) -> Double {
            guard t > 0 else { return 0 }
            let p = paths[i], k = Int(min(1039, t / 0.1))
            return p[k] + (p[k + 1] - p[k]) * min(1, t / 0.1 - Double(k))
        }

        init(_ n: Int, _ hex: String?) {
            var rag = Dice(n, 3, 1, 4)
            var dice = hex.map { Dice(n, $0) } ?? Dice(n, 7, 7, 7)
            let pace = hex == nil ? 1 : 1 + (dice.next() - 0.5) * 0.1
            var finishes = [Double]()
            for _ in 0..<8 {
                let stagger = (rag.next() - 0.5) * 1.7
                var x = 0.0, home = 0.0, path = [0.0]
                path.reserveCapacity(1041)
                if hex == nil {
                    // Without the number they go round together. Nobody gets a place.
                    let p = dice.next(), q = dice.next(), r = dice.next()
                    for k in 1...1040 {
                        let t = (Double(k) - 0.5) * 0.1
                        x += 5.93 * ease(t / 2.4) * (x > 405 ? 1 - 0.62 * ease((x - 405) / 26) : 1) * 0.1
                        let wave = (p - 0.5) * 1.8 * bump((t - 22) / 20) + (q - 0.5) * 1.8 * bump((t - 40) / 18)
                            + (r - 0.5) * bump((t - 54) / 12)
                        path.append(x + stagger * bump((Double(k) * 0.1 - 5.7) / 4.7) + ease((t - 2) / 4) * wave)
                    }
                } else {
                    let base = (dice.next() - dice.next()) * 0.0082, foot = (dice.next() - dice.next()) * 0.042
                    var surges = [(Double, Double, Double)]()
                    for k in 0..<3 {
                        let at = Double(10 + k * 18) + dice.next() * 16, wide = 5 + dice.next() * 5
                        let much = 0.014 + dice.next() * 0.042, yes = dice.next()
                        if k != 1 || yes < 0.55 { surges.append((at, wide, much)) }
                    }
                    surges.append((14 + dice.next() * 42, 5 + dice.next() * 6, -0.011 - dice.next() * 0.027))
                    let spent = surges.reduce(0.0) { $0 + $1.1 * $1.2 }
                    let tire = 0.012 + dice.next() * 0.069 + max(0, spent) * 0.035 + max(0, foot) * 0.3
                    let furlong = 400.0 / 6
                    for k in 1...1040 {
                        let t = (Double(k) - 0.5) * 0.1, own = ease((t - 2) / 3)
                        var v = 1 + own * base + own * foot * (1 - ease((t - 5) / 7))
                        for (at, wide, much) in surges { v += own * much * bump((t - at) / wide) }
                        v *= 1 - tire * ease((x - (405 - furlong * 1.05)) / (furlong * 0.9))
                        if x > 405 { v *= 1 - 0.62 * ease((x - 405) / 26) }
                        let go = 5.93 * pace * ease(t / 2.4) * v * 0.1
                        if home == 0 && x + go >= 405 { home = Double(k - 1) * 0.1 + (405 - x) / go * 0.1 }
                        x += go
                        path.append(x + stagger * bump((Double(k) * 0.1 - 5.7) / 4.7))
                    }
                    finishes.append(home)
                }
                paths.append(path)
            }
            times = hex == nil ? nil : finishes
            order = finishes.indices.sorted { finishes[$0] < finishes[$1] }
            first = finishes.min() ?? 69.6
            last = finishes.max() ?? 69.6
        }
    }
}

/// Ask on each tick. Only the first tick after release makes a request, then retries back off.
/// Keep using the last returned race while the number is on its way.
actor TrackStore {
    private let session: URLSession
    private var current: Track?
    private var asking = Set<Int>()
    private var again = Date.distantPast
    private var tries = 0
    private static let chain = "52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971"
    private static let doors = ["api.drand.sh", "api2.drand.sh", "api3.drand.sh", "drand.cloudflare.com"]

    init(session: URLSession? = nil) {
        self.session = session ?? URLSession(configuration: .ephemeral)
    }

    func race(at date: Date = Date()) async -> Track {
        let n = Track.number(at: date)
        let opening = current == nil && date.timeIntervalSince(Track.release(n)) > 0.2
        if let current, current.number == n {
            guard !current.moment(at: date).known, date >= again else { return current }
        } else {
            current = Track(number: n)
            tries = 0
            again = .distantPast
        }
        let pending = current!
        guard date.timeIntervalSince(Track.release(n)) > 0.15, asking.insert(n).inserted else { return pending }
        defer { asking.remove(n) }
        let began = Date()
        let hex = await ask(n)
        guard current?.number == n else { return pending }
        let seen = date.addingTimeInterval(Date().timeIntervalSince(began))
        if let hex {
            // When opening mid-race there was no previous picture to blend from.
            let race = Track(number: n, hex: hex, seen: opening ? nil : seen)
            current = race
            return race
        }
        tries += 1
        again = seen.addingTimeInterval(min(15, 0.35 * pow(1.7, Double(tries))))
        return pending
    }

    private func ask(_ n: Int) async -> String? {
        let round = Track.round(n)
        for host in Self.doors {
            guard !Task.isCancelled else { return nil }
            let url = URL(string: "https://\(host)/\(Self.chain)/public/\(round)")!
            let request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 3)
            guard let (data, response) = try? await session.data(for: request),
                  let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode),
                  let answer = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                  let value = answer["round"], Int(String(describing: value)) == round,
                  let hex = answer["randomness"] as? String, Track.valid(hex) else { continue }
            return hex
        }
        return nil
    }
}
