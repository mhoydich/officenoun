import SwiftUI

/// One of us. They look at each other, they look at their shoes, and with no light on them there's only their glasses.
struct BigPerson: View, Equatable {
    let day: Int
    var square: CGFloat = 8
    var eyes = Horse.Eyes.ahead
    /// They're all drawn looking to their left, which is our right. This is the other way.
    var turned = false
    /// How much light there is on them.
    var light = 1.0
    /// What colour it is, if it isn't only light.
    var tint: UInt32 = 0xffffff
    /// Change it and they hop, this many squares.
    var hops = 0
    var high = 2.0
    /// How far down they've sunk, in squares.
    var sunk = 0
    /// How much more of them there is under the drawing, in squares. It's for standing behind things.
    var longer = 0
    var still = false
    @State private var blinking = false

    nonisolated static func == (a: Self, b: Self) -> Bool {
        a.day == b.day && a.square == b.square && a.eyes == b.eyes && a.turned == b.turned && a.light == b.light && a.tint == b.tint && a.hops == b.hops && a.high == b.high && a.sunk == b.sunk && a.longer == b.longer && a.still == b.still
    }

    var body: some View {
        let side = square * 32, size = CGSize(width: side, height: side), shade = Horse.mix(0x08080c, tint, tint == 0xffffff ? 0 : 0.12), under = CGFloat(longer) * square
        BigHop(hops: hops, square: square, high: high, still: still) {
            ZStack {
                if longer > 0 { BigShaded(image: BigGlasses.foot(day), size: CGSize(width: side, height: under + square), light: light, shade: shade).offset(y: (side + under - square) / 2) }
                BigShaded(image: Horse.noun(day, eyes: blinking && light > 0.3 ? .shut : eyes), size: size, light: light, shade: shade)
                BigHung(image: BigGlasses.only(day, eyes), size: size).opacity(max(0, 1 - light * 2.4))
            }
            // They're facing one way and then they're facing the other. There isn't a halfway, in squares.
            .scaleEffect(x: turned ? -1 : 1, y: 1).animation(nil, value: turned)
        }
        .offset(y: Double(sunk) * square)
        .frame(width: side, height: side)
        .blinks($blinking, still: still)
        .accessibilityHidden(true)
    }
}

/// What shows of somebody when the lights are out, looking wherever they're looking.
@MainActor
enum BigGlasses {
    private struct Key: Hashable { let day: Int, eyes: Horse.Eyes }
    private static var drawn: [Key: CGImage] = [:], feet: [Int: CGImage] = [:]

    /// The last row of somebody, which is all coat, so there can be as much more of it as you like.
    static func foot(_ day: Int) -> CGImage? {
        if let known = feet[day] { return known }
        if feet.count > 24 { feet = [:] }
        feet[day] = Horse.noun(day, eyes: .ahead).flatMap { $0.cropping(to: CGRect(x: 0, y: $0.height - $0.height / 32, width: $0.width, height: $0.height / 32)) }
        return feet[day]
    }

    static func only(_ day: Int, _ eyes: Horse.Eyes) -> CGImage? {
        let key = Key(day: day, eyes: eyes)
        if let known = drawn[key] { return known }
        if drawn.count > 48 { drawn = [:] }
        drawn[key] = paint(day, eyes)
        return drawn[key]
    }

    private static func paint(_ day: Int, _ eyes: Horse.Eyes) -> CGImage? {
        guard let roster = Cast.roster else { return nil }
        let worn = roster.glasses(on: day), whole = roster.noun(on: day).pixels
        // The first ten were drawn in one piece, so it's whatever's where glasses go.
        var cells = (0..<1024).map { i -> UInt32? in
            let row = i / 32, column = i % 32, index = worn?[i] ?? ((11...16).contains(row) && (10...22).contains(column) && column != 16 ? whole[i] : 0)
            return index == 0 ? nil : roster.palette[Int(index)]
        }
        let rim = cells[11 * 32 + 12] ?? 0x888888
        for i in cells.indices {
            let row = i / 32, column = i % 32, eye = (12...15).contains(row) && ((11...14).contains(column) || (18...21).contains(column))
            guard let color = cells[i] else { continue }
            if !eye { cells[i] = Squares.darker(color); continue }
            let left = column < 16 ? 11 : 18, white = whole[12 * 32 + left], black = whole[12 * 32 + left + 3]
            switch eyes {
            case .ahead: break
            case .shut: cells[i] = row == 14 ? Squares.darker(Squares.darker(rim)) : Squares.darker(rim)
            case .up, .down: cells[i] = roster.palette[Int((row < 14) == (eyes == .up) ? black : white)]
            }
        }
        return Squares(cells).image()
    }
}

/// What they're holding, and the light that comes off it. It's lit in the colour the television gave it, and so's the real one in their real hand, so it's how they find themselves.
/// Whoever's got the remote has got the remote.
struct BigPhone: View {
    /// Nothing, if it's the remote.
    let tint: UInt32?
    let square: CGFloat
    /// How much light there is in it.
    var light = 1.0
    /// Whoever's won, theirs is up as far as it'll go.
    var bright = false

    var body: some View {
        let glow = tint.map { Horse.mix($0, 0xffffff, bright ? 0.25 : 0) } ?? Big.remote, dim = 0.35 + 0.65 * light
        ZStack {
            BigGlow(size: CGSize(width: square * 32, height: square * 32), color: glow, much: (tint == nil ? 0.25 : 0.7) * light)
            if let tint {
                Color(rgb: 0x0b0b10).frame(width: square * 6, height: square * 10)
                Color(rgb: Horse.mix(tint, 0xffffff, bright ? 0.45 : 0.25)).frame(width: square * 4, height: square * 8).opacity(dim)
                if bright { Color(rgb: Horse.mix(tint, 0xffffff, 0.94)).frame(width: square * 2, height: square * 6) }
            } else {
                Color(rgb: 0x0b0b10).frame(width: square * 4, height: square * 11)
                Look.cream.frame(width: square * 2, height: square * 2).offset(y: square * -3.5).opacity(dim)
            }
        }
        .accessibilityHidden(true)
    }
    /// Where their hand is, from the middle of them.
    static func hand(_ square: CGFloat, turned: Bool = false) -> CGSize { CGSize(width: square * (turned ? 10 : -10), height: square * 10) }
}

/// Somebody who's come in, with their phone in their hand.
struct BigGuest: View {
    let player: PlayerIdentity
    let evening: Evening
    var square: CGFloat = 6
    /// When it's off, there's their glasses and there's their phone.
    var lit = true
    /// Change it and they hop.
    var hops = 0

    var body: some View {
        ZStack {
            BigPerson(day: player.nounDay, square: square, light: lit ? 1 : 0, hops: hops, still: evening.still).equatable().animation(.lamp(lit), value: lit)
            BigPhone(tint: player.id == evening.me.id ? nil : player.colorHex, square: square).offset(BigPhone.hand(square))
        }
        .accessibilityElement()
        .accessibilityLabel(evening.name(player.id))
    }
}

/// The owl, and whatever he's got in his hand. In the dark there's only his glasses.
struct BigOwl: View, Equatable {
    /// What it is, and where it goes on him, in squares.
    struct Held: Equatable {
        let image: CGImage?, place: CGRect
        static func == (a: Self, b: Self) -> Bool { a.image === b.image && a.place == b.place }
    }
    let held: Held
    var square: CGFloat = 8
    var light = 1.0
    /// Change it and he hops.
    var hops = 0
    var still = false
    @State private var blinking = false

    nonisolated static func == (a: Self, b: Self) -> Bool { a.held == b.held && a.square == b.square && a.light == b.light && a.hops == b.hops && a.still == b.still }

    var body: some View {
        let size = CGSize(width: square * 32, height: square * 32), place = held.place
        BigHop(hops: hops, square: square, still: still) {
            ZStack {
                BigShaded(image: Cast.owl?.standing, size: size, light: light)
                if blinking, light > 0.3 { BigShaded(image: Cast.owl?.lids, size: size, light: light) }
                BigHung(image: Cast.owl?.glasses, size: size).opacity(max(0, 1 - light * 2.4))
                BigShaded(image: held.image, size: CGSize(width: place.width * square, height: place.height * square), light: light).offset(x: (place.midX - 16) * square, y: (place.midY - 16) * square)
            }
        }
        .frame(width: size.width, height: size.height)
        .animation(.lamp(light > 0.5), value: light)
        .blinks($blinking, still: still)
        .accessibilityElement()
        .accessibilityLabel("The owl")
    }
}
