import SwiftUI

/// A drawing cut out of squares, as many across and down as it needs. The Nouns are thirty-two by thirty-two, and whatever they're holding isn't always.
struct Lino {
    let wide: Int, high: Int
    private var cells: [UInt32?]

    init(_ wide: Int, _ high: Int) {
        (self.wide, self.high) = (wide, high)
        cells = Array(repeating: nil, count: wide * high)
    }

    /// A row of letters is a row of squares. Each letter's an ink, and a dot is nothing at all.
    init(_ rows: [String]) {
        self.init(rows.map(\.count).max() ?? 0, rows.count)
        for (y, row) in rows.enumerated() { for (x, letter) in row.enumerated() { self[x, y] = Self.inks[letter] } }
    }

    /// Somebody, whole.
    @MainActor init?(_ noun: CGImage?) {
        guard let squares = noun.flatMap(Squares.init) else { return nil }
        self.init(32, 32)
        for i in 0..<1024 { cells[i] = squares[i / 32, i % 32] }
    }

    /// The paper edition's eight, then black and white, the desk, and what the owl and the cat are made of.
    private static let inks: [Character: UInt32] = [
        "n": 0x13204d, "y": 0xffb81f, "r": 0xc92c12, "m": 0x79d3bd, "p": 0xff9fb0, "C": 0xffeecb, "W": 0xfbf8f0, "s": 0xc3ccef,
        "k": 0x000000, "w": 0xffffff, "h": 0xa3522f, "H": 0xb8673a,
        "a": 0xf39d44, "b": 0xeeb78c, "c": 0xf9f5e9, "d": 0x5d3500, "e": 0xdb8323, "f": 0xd19a54, "i": 0x5648ed, "j": 0xeab118,
        "K": 0x1f1d29, "o": 0xf98f30, "g": 0x807f7e, "l": 0xa3baed
    ]

    subscript(x: Int, y: Int) -> UInt32? {
        get { (0..<wide).contains(x) && (0..<high).contains(y) ? cells[y * wide + x] : nil }
        set { if (0..<wide).contains(x), (0..<high).contains(y) { cells[y * wide + x] = newValue } }
    }

    mutating func lay(_ other: Lino, _ x: Int, _ y: Int) {
        for down in 0..<other.high { for across in 0..<other.wide { if let ink = other[across, down] { self[x + across, y + down] = ink } } }
    }
    mutating func lay(_ rows: [String], _ x: Int, _ y: Int) { lay(Lino(rows), x, y) }

    func cut(_ x: Range<Int>, _ y: Range<Int>) -> Lino {
        var piece = Lino(x.count, y.count)
        for down in y { for across in x { piece[across - x.lowerBound, down - y.lowerBound] = self[across, down] } }
        return piece
    }

    /// The part of it that isn't empty. `like` is another drawing the same size, to cut them both to the same edges.
    func trimmed(like: Lino? = nil) -> Lino {
        let all = (like ?? self).cells, used = all.indices.filter { all[$0] != nil }, columns = used.map { $0 % wide }
        guard let first = used.first, let last = used.last, let left = columns.min(), let right = columns.max() else { return self }
        return cut(left..<right + 1, first / wide..<last / wide + 1)
    }

    /// The other way up.
    var turned: Lino {
        var over = self
        over.cells = cells.reversed()
        return over
    }

    /// The other way round.
    var mirrored: Lino {
        var over = self
        for y in 0..<high { for x in 0..<wide { over[x, y] = self[wide - 1 - x, y] } }
        return over
    }

    /// The colours of every square that's got nothing on one side of it.
    var edge: [UInt32] {
        cells.indices.compactMap { i in
            let x = i % wide, y = i / wide
            return self[x - 1, y] == nil || self[x + 1, y] == nil || self[x, y - 1] == nil ? cells[i] : nil
        }
    }

    /// The same drawing with one ink run out, and another one in its place.
    func inked(_ old: UInt32, _ new: UInt32) -> Lino {
        var again = self
        for i in cells.indices where cells[i] == old { again.cells[i] = new }
        return again
    }

    /// Everybody's eyes are in the same place: four squares by four, twice. `x` and `y` are where the whole of him was put.
    mutating func look(_ eye: [String], _ x: Int = 0, _ y: Int = 0) { for left in [11, 18] { lay(eye, x + left, y + 12) } }
    static let ahead = ["wkkw", "wkkw", "wkkw", "wkkw"], left = ["kkww", "kkww", "kkww", "kkww"], right = ["wwkk", "wwkk", "wwkk", "wwkk"]

    /// The same, with his eyes shut. A lid's the colour of his glasses.
    func shut(_ x: Int = 0, _ y: Int = 0) -> Lino {
        var asleep = self
        let rim = self[x + 12, y + 11] ?? 0x888888
        for left in [11, 18] { for down in 0..<4 { for across in 0..<4 { asleep[x + left + across, y + 12 + down] = down == 2 ? Squares.darker(rim) : rim } } }
        return asleep
    }

    /// One dot a square. It's made bigger when it's printed, and never any softer.
    var image: CGImage? {
        var bytes = [UInt8](repeating: 0, count: cells.count * 4)
        for (i, ink) in cells.enumerated() {
            guard let ink else { continue }
            bytes[i * 4] = UInt8((ink >> 16) & 255)
            bytes[i * 4 + 1] = UInt8((ink >> 8) & 255)
            bytes[i * 4 + 2] = UInt8(ink & 255)
            bytes[i * 4 + 3] = 255
        }
        guard let space = CGColorSpace(name: CGColorSpace.sRGB), let data = CGDataProvider(data: Data(bytes) as CFData) else { return nil }
        return CGImage(width: wide, height: high, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: wide * 4, space: space,
                       bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue), provider: data, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
    }
}

/// A drawing, ready to print, with its eyes open and with them shut.
struct Linocut {
    let wide: Int, high: Int
    let open: CGImage, shut: CGImage

    /// `whole` leaves the empty squares round it alone, for something that's drawn more than one way and has to stay put.
    init?(_ open: Lino, shut: Lino, whole: Bool = false) {
        let cut = whole ? open : open.trimmed(), same = whole ? shut : shut.trimmed(like: open)
        guard let image = cut.image, let other = same.image else { return nil }
        (wide, high, self.open, self.shut) = (cut.wide, cut.high, image, other)
    }

    /// How big a square can be and still leave room for all of it. Always a whole number of dots, or some of them come out fatter than others.
    func square(in room: CGSize, dots: CGFloat) -> CGFloat {
        max(1, (min(room.width / CGFloat(wide), room.height / CGFloat(high)) * dots).rounded(.down)) / dots
    }

    /// They're drawn once, and then they're just there. Every drawing needs a name of its own.
    @MainActor private static var drawn: [String: Linocut] = [:]
    @MainActor static func once(_ name: String, _ draw: () -> Linocut?) -> Linocut? {
        if let known = drawn[name] { return known }
        let made = draw()
        drawn[name] = made
        return made
    }
}

/// Somebody standing on the bottom of whatever room there is, as big as he'll go. He blinks, and if you touch him he hops.
struct Standing: View {
    let who: Linocut?
    /// How big his squares are, if he's got to match somebody.
    var square: CGFloat?
    /// How far up in the air he is, in squares, or how far down behind something.
    var up = 0
    var hops = true
    @State private var shut = false
    @State private var hopped: Date?
    @Environment(\.onTop) private var onTop
    @Environment(\.displayScale) private var dots
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        GeometryReader { room in
            if let who {
                let square = square ?? who.square(in: room.size, dots: dots), width = square * CGFloat(who.wide), height = square * CGFloat(who.high)
                After(hopped, 0.3) { time in
                    Printing(image: shut ? who.shut : who.open).frame(width: width, height: height).offset(y: -Self.hop(hopped, at: time) * square)
                }
                .contentShape(Rectangle())
                .onTapGesture { if !still { hopped = .now } }
                .allowsHitTesting(hops)
                .offset(x: ((room.size.width - width) / 2 * dots).rounded() / dots, y: room.size.height - height - CGFloat(up) * square)
            }
        }
        .accessibilityHidden(true)
        .task(id: onTop) { if onTop { await blinking { shut = $0 } } }
    }

    /// Two squares, up and down, in three tenths of a second, like everybody else.
    private static func hop(_ hopped: Date?, at time: Date) -> Double {
        let age = hopped.map { time.timeIntervalSince($0) / 0.3 } ?? 0
        return age > 0 && age < 1 ? (2 * sin(age * .pi)).rounded() : 0
    }
}

/// Something that moves for a while after it's been touched. It watches the clock for that long and no longer.
struct After<Moving: View>: View {
    let since: Date?
    let lasts: Double
    let moving: (Date) -> Moving
    @State private var going = false

    init(_ since: Date?, _ lasts: Double, @ViewBuilder moving: @escaping (Date) -> Moving) { (self.since, self.lasts, self.moving) = (since, lasts, moving) }

    var body: some View {
        TimelineView(.animation(paused: !going)) { moving($0.date) }
            .task(id: since) {
                let left = since.map { lasts - Date.now.timeIntervalSince($0) } ?? 0
                going = left > 0
                guard left > 0 else { return }
                try? await Task.sleep(for: .seconds(left + 0.05))
                if !Task.isCancelled { going = false }
            }
    }
}

/// Ink on paper, with hard edges.
struct Printing: View {
    let image: CGImage
    var body: some View { Image(decorative: image, scale: 1).resizable().interpolation(.none) }
}

/// Now and then, for as long as somebody's looking.
@MainActor func blinking(_ shut: (Bool) -> Void) async {
    while !Task.isCancelled {
        try? await Task.sleep(for: .seconds(.random(in: 2.2...5.6)))
        for _ in 0..<(Int.random(in: 0..<4) == 0 ? 2 : 1) where !Task.isCancelled {
            shut(true)
            try? await Task.sleep(for: .milliseconds(120))
            shut(false)
            try? await Task.sleep(for: .milliseconds(150))
        }
    }
}
