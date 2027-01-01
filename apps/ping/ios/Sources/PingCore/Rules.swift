import Foundation

/// Ping's rules, with no screen in them. The web page (public/ping/core.js) and the Android app follow the same
/// ones, and public/ping/vectors.json is how all three are checked against each other.
///
/// Text is handled a code point at a time, the way the page does it, so a name is cut in the same place everywhere.
public enum Ping {
    public static let version = "1"
    public static let maxFrom = 14
    public static let maxSay = 24
    public static let maxLamp = 12
    public static let unitMs = 240
    public static let home = "https://officenoun.xyz/ping/"

    private static let space: Unicode.Scalar = " "

    // MARK: Tidying what people type

    /// Control characters and angle brackets turn into spaces, runs of spaces into one, and it's cut at `limit` code points.
    public static func clean(_ text: String, _ limit: Int) -> String {
        var flat: [Unicode.Scalar] = []
        flat.reserveCapacity(text.unicodeScalars.count)
        var lastWasSpace = false
        for scalar in text.unicodeScalars {
            let value = scalar.value
            let turned: Unicode.Scalar = (value <= 0x1f || value == 0x7f || value == 0x3c || value == 0x3e) ? space : scalar
            if turned == space {
                if lastWasSpace { continue }
                lastWasSpace = true
            } else {
                lastWasSpace = false
            }
            flat.append(turned)
        }
        if flat.first == space { flat.removeFirst() }
        if flat.last == space { flat.removeLast() }
        var cut = Array(flat.prefix(Swift.max(0, limit)))
        if cut.last == space { cut.removeLast() }
        return string(of: cut)
    }

    private static func string(of scalars: [Unicode.Scalar]) -> String {
        var view = String.UnicodeScalarView()
        view.append(contentsOf: scalars)
        return String(view)
    }

    // MARK: The lamp

    private static let table: [(String, String)] = [
        ("A", ".-"), ("B", "-..."), ("C", "-.-."), ("D", "-.."), ("E", "."), ("F", "..-."), ("G", "--."), ("H", "...."), ("I", ".."),
        ("J", ".---"), ("K", "-.-"), ("L", ".-.."), ("M", "--"), ("N", "-."), ("O", "---"), ("P", ".--."), ("Q", "--.-"), ("R", ".-."),
        ("S", "..."), ("T", "-"), ("U", "..-"), ("V", "...-"), ("W", ".--"), ("X", "-..-"), ("Y", "-.--"), ("Z", "--.."),
        ("0", "-----"), ("1", ".----"), ("2", "..---"), ("3", "...--"), ("4", "....-"), ("5", "....."), ("6", "-...."), ("7", "--..."),
        ("8", "---.."), ("9", "----.")
    ]

    private static let code: [Unicode.Scalar: String] = {
        var out: [Unicode.Scalar: String] = [:]
        for (letter, marks) in table {
            if let scalar = letter.unicodeScalars.first { out[scalar] = marks }
        }
        return out
    }()

    /// What the lamp can send: A to Z, 0 to 9 and spaces. Small letters go up, and the rest is left out.
    public static func lampText(_ text: String) -> String {
        var out: [Unicode.Scalar] = []
        for scalar in clean(text, 64).unicodeScalars {
            var up = scalar
            if scalar.value >= 97 && scalar.value <= 122, let capital = Unicode.Scalar(scalar.value - 32) { up = capital }
            if up == space || code[up] != nil { out.append(up) }
        }
        return clean(string(of: out), maxLamp)
    }

    /// One stretch of light or dark. A dot is one unit on and a dash three.
    public struct Mark: Equatable, Sendable {
        public let on: Bool
        public let units: Int
        public init(on: Bool, units: Int) {
            self.on = on
            self.units = units
        }
    }

    private static func words(_ text: String) -> [[Unicode.Scalar]] {
        lampText(text).unicodeScalars.split(separator: space, omittingEmptySubsequences: true).map { Array($0) }
    }

    /// Morse as a run of marks. One unit off inside a letter, three between letters, seven between words.
    public static func morse(_ text: String) -> [Mark] {
        var out: [Mark] = []
        for (w, word) in words(text).enumerated() {
            if w > 0 { out.append(Mark(on: false, units: 7)) }
            for (c, letter) in word.enumerated() {
                if c > 0 { out.append(Mark(on: false, units: 3)) }
                for (m, mark) in (code[letter] ?? "").unicodeScalars.enumerated() {
                    if m > 0 { out.append(Mark(on: false, units: 1)) }
                    out.append(Mark(on: true, units: mark == "." ? 1 : 3))
                }
            }
        }
        return out
    }

    public static func units(_ run: [Mark]) -> Int {
        run.reduce(0) { $0 + $1.units }
    }

    /// The same word as dots and dashes, for reading.
    public static func dots(_ text: String) -> String {
        words(text).map { word in word.map { code[$0] ?? "" }.joined(separator: " ") }.joined(separator: " / ")
    }

    // MARK: A ping that travels in a link

    private static func enc(_ text: String) -> String {
        var out = ""
        for unit in Data(text.utf8).base64EncodedString().unicodeScalars {
            switch unit {
            case "+": out.unicodeScalars.append("-")
            case "/": out.unicodeScalars.append("_")
            case "=": break
            default: out.unicodeScalars.append(unit)
            }
        }
        return out
    }

    /// The page's decoder is forgiving about padding and strict about the words: bytes that aren't UTF-8 are no ping at all.
    private static func dec(_ bytes: ArraySlice<UInt8>) -> String? {
        if bytes.count % 4 == 1 { return nil }
        var out: [UInt8] = []
        var held: UInt32 = 0
        var bits = 0
        for byte in bytes {
            let six: UInt32
            switch byte {
            case 65...90: six = UInt32(byte) - 65
            case 97...122: six = UInt32(byte) - 97 + 26
            case 48...57: six = UInt32(byte) - 48 + 52
            case 45: six = 62
            case 95: six = 63
            default: return nil
            }
            held = ((held << 6) | six) & 0xffff
            bits += 6
            if bits >= 8 {
                bits -= 8
                out.append(UInt8((held >> UInt32(bits)) & 0xff))
            }
        }
        guard wellFormed(out) else { return nil }
        if out.count >= 3 && out[0] == 0xef && out[1] == 0xbb && out[2] == 0xbf { out.removeFirst(3) }
        return String(decoding: out, as: UTF8.self)
    }

    /// UTF-8 the strict way: no overlong forms, no halves of a surrogate pair, nothing cut short.
    private static func wellFormed(_ bytes: [UInt8]) -> Bool {
        var i = 0
        while i < bytes.count {
            let lead = bytes[i]
            if lead < 0x80 { i += 1; continue }
            var more = 0
            var low: UInt8 = 0x80
            var high: UInt8 = 0xbf
            switch lead {
            case 0xc2...0xdf: more = 1
            case 0xe0: more = 2; low = 0xa0
            case 0xe1...0xec, 0xee...0xef: more = 2
            case 0xed: more = 2; high = 0x9f
            case 0xf0: more = 3; low = 0x90
            case 0xf1...0xf3: more = 3
            case 0xf4: more = 3; high = 0x8f
            default: return false
            }
            guard i + more < bytes.count else { return false }
            guard bytes[i + 1] >= low && bytes[i + 1] <= high else { return false }
            if more >= 2 {
                for k in 2...more where bytes[i + k] < 0x80 || bytes[i + k] > 0xbf { return false }
            }
            i += more + 1
        }
        return true
    }

    /// Who it's from and a few words, as the end of a link. Nothing is kept anywhere else.
    public static func pack(from: String, say: String) -> String {
        "\(version).\(enc(clean(from, maxFrom))).\(enc(clean(say, maxSay)))"
    }

    public static func link(from: String, say: String) -> String {
        "\(home)#p=\(pack(from: from, say: say))"
    }

    public struct Arrived: Equatable, Sendable {
        public let from: String
        public let say: String
        public init(from: String, say: String) {
            self.from = from
            self.say = say
        }
    }

    /// Takes "#p=…" or "p=…". Anything that isn't a ping comes back as nil.
    public static func unpack(_ hash: String) -> Arrived? {
        var bytes = ArraySlice(Array(hash.utf8))
        if bytes.first == 35 { bytes = bytes.dropFirst() }
        guard bytes.count >= 2, bytes[bytes.startIndex] == 112, bytes[bytes.startIndex + 1] == 61 else { return nil }
        bytes = bytes.dropFirst(2)
        for byte in bytes {
            let fine = (byte >= 48 && byte <= 57) || (byte >= 65 && byte <= 90) || (byte >= 97 && byte <= 122) || byte == 95 || byte == 46 || byte == 45
            if !fine { return nil }
        }
        let parts = bytes.split(separator: 46, omittingEmptySubsequences: false)
        guard parts.count == 3, Array(parts[0]) == Array(version.utf8) else { return nil }
        guard let from = dec(parts[1]), let say = dec(parts[2]) else { return nil }
        return Arrived(from: clean(from, maxFrom), say: clean(say, maxSay))
    }

    // MARK: Later

    public struct Choice: Identifiable, Equatable, Sendable {
        public let key: String
        public let label: String
        public let minutes: Int
        public var id: String { key }
    }

    public static let later: [Choice] = [
        Choice(key: "5", label: "in 5 minutes", minutes: 5),
        Choice(key: "20", label: "in 20 minutes", minutes: 20),
        Choice(key: "60", label: "in an hour", minutes: 60),
        Choice(key: "9", label: "tomorrow at 9", minutes: 0)
    ]

    /// When a ping asked for now is due. "9" is nine o'clock tomorrow morning, by the clock on the wall.
    public static func due(_ key: String, now: Date, calendar: Calendar = .current) -> Date? {
        guard let row = later.first(where: { $0.key == key }) else { return nil }
        if key != "9" { return now.addingTimeInterval(Double(row.minutes) * 60) }
        guard let tomorrow = calendar.date(byAdding: .day, value: 1, to: now) else { return nil }
        var parts = calendar.dateComponents([.year, .month, .day], from: tomorrow)
        parts.hour = 9
        parts.minute = 0
        parts.second = 0
        parts.nanosecond = 0
        return calendar.date(from: parts)
    }

    // MARK: A calendar file

    private static func two(_ n: Int) -> String { n < 10 ? "0\(n)" : "\(n)" }

    private static func four(_ n: Int) -> String {
        let digits = "\(n)"
        return String(repeating: "0", count: Swift.max(0, 4 - digits.count)) + digits
    }

    private static func stamp(_ ms: Int64) -> String {
        var utc = Calendar(identifier: .gregorian)
        utc.timeZone = TimeZone(secondsFromGMT: 0) ?? utc.timeZone
        let seconds = Double(ms / 1000)
        let c = utc.dateComponents([.year, .month, .day, .hour, .minute, .second], from: Date(timeIntervalSince1970: seconds))
        return "\(four(c.year ?? 0))\(two(c.month ?? 0))\(two(c.day ?? 0))T\(two(c.hour ?? 0))\(two(c.minute ?? 0))\(two(c.second ?? 0))Z"
    }

    private static func esc(_ text: String) -> String {
        var out = String.UnicodeScalarView()
        for scalar in text.unicodeScalars {
            if scalar == "\\" || scalar == ";" || scalar == "," { out.append("\\") }
            out.append(scalar)
        }
        return String(out)
    }

    /// Calendar lines are 75 bytes at most. A longer one carries on underneath, after a space.
    public static func fold(_ line: String) -> [String] {
        var out: [String] = []
        var current = String.UnicodeScalarView()
        var room = 75
        for scalar in line.unicodeScalars {
            let wide = scalar.value < 0x80 ? 1 : scalar.value < 0x800 ? 2 : scalar.value < 0x10000 ? 3 : 4
            if wide > room {
                out.append(String(current))
                current = String.UnicodeScalarView()
                current.append(space)
                room = 74
            }
            current.append(scalar)
            room -= wide
        }
        out.append(String(current))
        return out
    }

    /// One event with an alarm at its own time. The calendar does the pinging.
    public static func ics(atMs: Int64, say: String, nowMs: Int64) -> String {
        let label = clean(say, maxSay)
        let name = label.isEmpty ? "Ping" : "Ping: \(esc(label))"
        let lines = [
            "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Office Noun//Ping 1//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
            "UID:ping-\(atMs)@officenoun.xyz", "DTSTAMP:\(stamp(nowMs))", "DTSTART:\(stamp(atMs))", "DTEND:\(stamp(atMs + 60000))",
            "SUMMARY:\(name)", "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:\(name)", "TRIGGER:PT0S", "END:VALARM",
            "END:VEVENT", "END:VCALENDAR"
        ]
        return lines.flatMap { fold($0) }.joined(separator: "\r\n") + "\r\n"
    }

    // MARK: The desk

    public static let lines = [
        "received.", "noted.", "it rang.", "copy that.", "the desk heard it.", "logged. nobody panic.", "that went out.",
        "somebody looked up.", "message is: ping.", "we'll circle back."
    ]

    /// What the desk says to the nth ping of the day.
    public static func line(_ n: Int) -> String {
        if n <= 1 { return "that's one." }
        if n == 100 { return "that's a hundred. are you alright." }
        return lines[(n - 2) % lines.count]
    }

    public struct Tally: Equatable, Sendable {
        public let day: Int
        public let n: Int
        public init(day: Int, n: Int) {
            self.day = day
            self.n = n
        }
    }

    public static func dayOf(_ date: Date, calendar: Calendar = .current) -> Int {
        let c = calendar.dateComponents([.year, .month, .day], from: date)
        return (c.year ?? 0) * 10000 + (c.month ?? 0) * 100 + (c.day ?? 0)
    }

    /// Today's count, one higher. A new day starts at one.
    public static func bump(_ tally: Tally?, now: Date, calendar: Calendar = .current) -> Tally {
        let day = dayOf(now, calendar: calendar)
        if let tally, tally.day == day, tally.n > 0 { return Tally(day: day, n: tally.n + 1) }
        return Tally(day: day, n: 1)
    }
}
