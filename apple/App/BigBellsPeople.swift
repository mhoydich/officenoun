import SwiftUI

/// One of us with more to do than stand there. They look at each other, they look at their shoes, and they walk to wherever they're wanted.
/// The bells use them and so do the questions.
struct BigBellsPerson: View, Equatable {
    let day: Int
    var square: CGFloat = 8
    var eyes = Horse.Eyes.ahead
    /// They're all drawn looking to their left, which is our right. This is the other way.
    var turned = false
    /// How much light there is on them. With none, there's only glasses.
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
    @State private var hopped: Date?

    nonisolated static func == (a: Self, b: Self) -> Bool {
        a.day == b.day && a.square == b.square && a.eyes == b.eyes && a.turned == b.turned && a.light == b.light && a.tint == b.tint && a.hops == b.hops && a.high == b.high && a.sunk == b.sunk && a.longer == b.longer && a.still == b.still
    }

    var body: some View {
        let side = square * 32, seen = blinking && light > 0.3 ? .shut : eyes, shade = Horse.mix(0x08080c, tint, tint == 0xffffff ? 0 : 0.12), under = CGFloat(longer) * square
        TimelineView(.animation(minimumInterval: 1 / 60, paused: hopped == nil)) { time in
            ZStack {
                if longer > 0 { BigBellsShaded(image: BigBellsGlasses.foot(day), size: CGSize(width: side, height: under + square), light: light, shade: shade).offset(y: (side + under - square) / 2) }
                BigBellsShaded(image: Horse.noun(day, eyes: seen), size: CGSize(width: side, height: side), light: light, shade: shade)
                if let glasses = BigBellsGlasses.only(day, eyes) { Image(decorative: glasses, scale: 1).resizable().interpolation(.none).contentTransition(.identity).frame(width: side, height: side).opacity(max(0, 1 - light * 2.4)) }
            }
            // They're facing one way and then they're facing the other. There isn't a halfway, in squares.
            .scaleEffect(x: turned ? -1 : 1, y: 1).animation(nil, value: turned)
            .offset(y: (Double(sunk) - up(time.date)) * square)
        }
        .frame(width: side, height: side)
        .onChange(of: hops) { if !still { hopped = .now } }
        .task(id: still) {
            while !still, !Task.isCancelled {
                try? await Task.sleep(for: .seconds(.random(in: 2.2...5.6)))
                blinking = true
                try? await Task.sleep(for: .milliseconds(120))
                blinking = false
            }
        }
        .task(id: hopped) {
            guard hopped != nil else { return }
            try? await Task.sleep(for: .seconds(0.5))
            if !Task.isCancelled { hopped = nil }
        }
        .accessibilityHidden(true)
    }

    /// Up and down, in whole squares. A higher one takes a little longer.
    private func up(_ time: Date) -> Double {
        guard let hopped else { return 0 }
        let age = time.timeIntervalSince(hopped) / (0.22 + 0.04 * high)
        return age > 0 && age < 1 ? (high * sin(age * .pi)).rounded() : 0
    }
}

/// Something in squares, with only so much light on it. Its shadow's always there, and it comes up out of that, which is less work for an old television than changing its colours.
struct BigBellsShaded: View {
    let image: CGImage?
    let size: CGSize
    let light: Double
    var shade: UInt32 = 0x08080c

    var body: some View {
        if let image {
            let one = Image(decorative: image, scale: 1).resizable().interpolation(.none)
            ZStack {
                // Always, even in full light, or for a moment on the way up to it you could see the wall through them.
                one.renderingMode(.template).foregroundStyle(Color(rgb: shade)).contentTransition(.identity)
                one.contentTransition(.identity).opacity(min(1, max(0, light)))
            }
            .frame(width: size.width, height: size.height)
        }
    }
}

/// What shows of somebody when the lights are out, looking wherever they're looking.
@MainActor
enum BigBellsGlasses {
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

/// Gets somebody from one place to another the way anybody in squares would: one foot and then the other, and never half a square.
/// The first time they're seen they come in from wherever `from` is.
struct BigBellsWalk<Inside: View>: View {
    let to: CGFloat
    let square: CGFloat
    var from: CGFloat?
    /// How long the longest walk there is takes.
    var most = 1.5
    var still = false
    /// What's walking, and which way, if it's going anywhere.
    @ViewBuilder let inside: (_ going: Int) -> Inside
    @State private var trip: Trip?

    struct Trip: Equatable { let from: CGFloat, to: CGFloat, since: Date, lasts: Double }

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 60, paused: trip == nil)) { time in
            let (x, step, going) = here(time.date)
            inside(going).offset(x: x, y: step)
        }
        .onAppear { if let from, !still { set(from) } }
        .onChange(of: to) { old, _ in if !still { set(trip == nil ? old : here(.now).x) } }
        .task(id: trip) {
            guard let trip else { return }
            try? await Task.sleep(for: .seconds(trip.lasts - Date.now.timeIntervalSince(trip.since) + 0.02))
            if !Task.isCancelled { self.trip = nil }
        }
    }

    private func set(_ x: CGFloat) {
        guard abs(x - to) >= square else { return }
        trip = Trip(from: x, to: to, since: .now, lasts: min(most, max(0.3, abs(x - to) / 760)))
    }

    private func here(_ time: Date) -> (x: CGFloat, y: CGFloat, going: Int) {
        guard let trip else { return (to, 0, 0) }
        let age = max(0, time.timeIntervalSince(trip.since)), part = min(1, age / trip.lasts), eased = part * part * (3 - 2 * part), way = trip.to - trip.from
        guard part < 1 else { return (to, 0, 0) }
        // Whole squares, counted back from where they're going.
        let left = (way * (1 - eased) / square).rounded() * square
        return (trip.to - left, Int(age * 11) % 2 == 0 ? 0 : -square, way > 0 ? 1 : -1)
    }
}

/// Draws something for as long as it's moving, and leaves it alone once it's stopped. It's told how long ago it started, and when it's over that's forever ago.
struct BigBellsMoving<Inside: View>: View {
    let since: Date?
    let lasts: Double
    @ViewBuilder let inside: (_ age: Double) -> Inside
    @State private var over: Date?

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 60, paused: since == nil || over == since)) { time in
            inside(since.map { over == $0 ? .infinity : max(0, time.date.timeIntervalSince($0)) } ?? .infinity)
        }
        .task(id: since) {
            guard let since else { return }
            try? await Task.sleep(for: .seconds(max(0, lasts - Date.now.timeIntervalSince(since))))
            if !Task.isCancelled { over = since }
        }
    }
}
