import SwiftUI

private typealias Dots = BigRoomDots

/// Everybody who's in, along the foot of the wall, with their names on the floor.
struct BigRoomPeople: View {
    @ObservedObject var floor: BigRoomFloor
    /// Before the lamps come on there's only glasses and phones.
    let lit: Bool
    let still: Bool

    var body: some View {
        let square = BigRoomFloor.square, names = names, fade = AnyTransition.opacity.animation(.easeOut(duration: 0.25))
        ZStack {
            // The light from their phones falls on the wall and the boards, and it goes behind everybody.
            ForEach(floor.guests) { guest in
                let held = guest.phone == .up, side: CGFloat = guest.turned ? -1 : 1
                BigRoomGlow(kind: .phone, color: guest.who.colorHex, size: CGSize(width: square * (held ? 46 : 38), height: square * (held ? 46 : 38)), lit: guest.phone != .off)
                    .position(x: (CGFloat(guest.x) + side * (held ? 10 : -10)) * square, y: 944 - square * (held ? 10 : 6))
                    .transition(still ? .opacity.animation(.easeInOut(duration: 0.4)) : .identity)
            }
            ForEach(floor.guests) { guest in
                BigRoomGuest(guest: guest, lit: lit, still: still).equatable()
                    .position(x: CGFloat(guest.x) * square, y: 944 - square * 16)
                    .zIndex(guest.leaving ? -1 : 0)
                    .transition(still ? .opacity.animation(.easeInOut(duration: 0.4)) : .identity)
            }
            ForEach(names, id: \.id) { _, sign in
                Text(sign.text).font(Big.bold(BigNames.size)).foregroundStyle(Look.cream.opacity(lit ? 1 : 0.4)).lineLimit(1).truncationMode(.tail)
                    .frame(width: sign.room, height: BigNames.high)
                    .position(x: sign.x, y: BigNames.down(sign))
                    // It goes out with their phone, because everybody else's is about to be where it was.
                    .transition(.asymmetric(insertion: fade, removal: still ? fade : .identity))
                    .accessibilityHidden(true)
            }
        }
        .task(id: floor.restless) {
            while floor.restless, !Task.isCancelled {
                floor.step(ProcessInfo.processInfo.systemUptime)
                try? await Task.sleep(for: .milliseconds(33))
            }
        }
    }

    /// The furthest along is always in the first row, so nobody's changes when somebody comes in behind them.
    private var names: [(id: UUID, sign: BigNames.Sign)] {
        let square = BigRoomFloor.square, here = floor.guests.filter { $0.named && !$0.leaving }.sorted { $0.x > $1.x }
        let signs = BigNames.set(here.map { ($0.id, $0.name, CGFloat($0.x) * square) }, from: 856, to: Big.size.width - Big.side, apart: CGFloat(BigRoomFloor.gap(here.count, still: still)) * square)
        return here.compactMap { guest in signs[guest.id].map { (guest.id, $0) } }
    }
}

/// One of them, with the phone that's lit in the colour of the one in their real hand.
struct BigRoomGuest: View, Equatable {
    let guest: BigRoomFloor.Guest
    let lit: Bool
    let still: Bool
    @State private var blinking = false

    nonisolated static func == (a: Self, b: Self) -> Bool { a.guest == b.guest && a.lit == b.lit && a.still == b.still }

    var body: some View {
        let square = BigRoomFloor.square
        BigRoomHung(image: BigRoomFigure.image(.init(day: guest.who.nounDay, eyes: blinking && guest.eyes != .down ? .shut : guest.eyes, leg: guest.leg, phone: guest.phone, tint: guest.who.colorHex, lit: lit)))
        .frame(width: square * 32, height: square * 32)
        .scaleEffect(x: guest.turned ? -1 : 1, y: 1)
        .offset(y: CGFloat(-guest.up) * square)
        .task(id: still) {
            while !still, !Task.isCancelled {
                try? await Task.sleep(for: .seconds(.random(in: 2.4...6)))
                blinking = true
                try? await Task.sleep(for: .milliseconds(120))
                blinking = false
            }
        }
        .accessibilityElement()
        .accessibilityLabel(guest.who.name)
        .accessibilityHidden(guest.leaving)
    }
}

/// How everybody's drawn in here: standing or in the middle of a step, looking wherever they're looking, with their phone in their hand.
@MainActor
enum BigRoomFigure {
    struct Key: Hashable { let day: Int, eyes: Horse.Eyes, leg: Int, phone: BigRoomFloor.Guest.Phone, tint: UInt32, lit: Bool }
    private static var kept: [Key: CGImage] = [:]

    static func image(_ key: Key) -> CGImage? {
        if let known = kept[key] { return known }
        guard let roster = Cast.roster else { return nil }
        // Somebody's going to swipe through everybody there is.
        if kept.count > 120 { kept = [:] }
        let drawn = Squares(roster.noun(on: key.day).pixels.map { $0 == 0 ? nil : roster.palette[Int($0)] }), rim = drawn[11, 12] ?? 0x888888
        let them = drawn.looking(key.eyes, lid: rim, line: Squares.darker(rim)), feet = (0..<32).filter { them[31, $0] != nil }, middle = ((feet.first ?? 9) + (feet.last ?? 22)) / 2
        var page = Dots(32, 32)
        page.lay(them, 0, 0) { row, column, color in
            guard row < 29 || key.leg == 0 || (column > middle) == (key.leg == 1) else { return nil }
            guard key.lit else { return Horse.mix(0x100f18, color, (11...16).contains(row) && (11...21).contains(column) ? 0.4 : 0.07) }
            // It lights up whatever part of them's looking at it.
            let far = Double((column - 24) * (column - 24) + (row - 19) * (row - 19))
            return key.phone == .up ? Horse.mix(color, key.tint, 0.4 * exp(-far / 60)) : color
        }
        switch key.phone {
        case .side:
            page.fill(3, 21, 6, 10, 0x0b0b10)
            page.fill(4, 22, 4, 8, Horse.mix(key.tint, 0xffffff, 0.25))
        case .up:
            // It's facing them, so all we get's the back of it, and the light coming round the edge.
            page.fill(25, 17, 3, 10, 0x0b0b10)
            page.fill(24, 17, 1, 10, Horse.mix(key.tint, 0xffffff, 0.35))
            page.fill(19, 23, 5, 3, Horse.mix(them[23, 14] ?? 0x4a4a55, key.tint, 0.3))
        case .off:
            page.fill(3, 21, 6, 10, 0x0b0b10)
            page.fill(4, 22, 4, 8, 0x1c1c26)
        }
        kept[key] = page.image(Int(BigRoomFloor.square))
        return kept[key]
    }
}

extension Squares {
    /// The same two eyes everybody has, turned up, or down, or shut.
    func looking(_ eyes: Horse.Eyes, lid: UInt32, line: UInt32) -> Squares {
        guard eyes != .ahead else { return self }
        return changed { row, column, color in
            guard (12...15).contains(row), let left = [11, 18].first(where: { ($0..<$0 + 4).contains(column) }) else { return color }
            if eyes == .shut { return row == 14 ? line : lid }
            return self[12, (row < 14) == (eyes == .up) ? left + 3 : left] ?? color
        }
    }
}
