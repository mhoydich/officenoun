#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import SwiftUI

extension LookUp {
    /// The televisions he's found. When you've settled on one it comes along to the keys with you, and the rest of them go.
    struct Sets: View {
        let usher: Usher
        let spot: Spot
        let still: Bool
        @ScaledMetric(relativeTo: .body) private var type: CGFloat = 1

        private var settled: Bool { usher.page == .number }
        /// When there's only the one, there's nothing to press it for.
        private var pressable: Bool { usher.page == .pick || settled && usher.rooms.count > 1 }

        var body: some View {
            // On a small phone there's no room for it over the keys.
            let sets = settled && Keys.small(spot) ? [] : usher.sets, square = settled ? Self.settled : Self.square(sets.count, spot, type)
            ZStack(alignment: .topLeading) {
                ForEach(Array(zip(sets, Self.places(sets.count, spot, type))), id: \.0.id) { room, place in
                    Button { settled ? usher.another() : usher.go(room) } label: { Telly(name: room.hostName, code: room.roomCode, square: square, wide: sets.count < 2 ? Self.wide : square * 38, crowded: sets.count > 2) }
                        .buttonStyle(Pressed())
                        .allowsHitTesting(pressable)
                        .accessibilityLabel(Self.said(room))
                        .accessibilityHint(settled && pressable ? Self.others : "")
                        .accessibilityRemoveTraits(pressable ? [] : .isButton)
                        .frame(width: spot.size.width)
                        .offset(x: settled ? 0 : place.x - spot.size.width / 2, y: settled ? Keys.top(spot) : place.y - square * 14 - Self.words * type / 2)
                        .id(still && settled)
                        .transition(settled ? .page : .asymmetric(insertion: .opacity.animation(.easeOut(duration: 0.5).delay(0.35)), removal: .opacity.animation(.easeOut(duration: 0.15))))
                }
            }
            .animation(.easeOut(duration: 0.4), value: usher.sets)
            .animation(.spring(response: 0.36, dampingFraction: 0.9), value: settled)
        }

        /// Read out, the code goes a letter at a time. One that came in by the square hasn't got a name.
        static func said(_ room: DiscoveredHost) -> String {
            let code = room.roomCode.map(String.init).joined(separator: " ")
            return room.hostName.isEmpty ? "Room \(code)" : "\(room.hostName), room \(code)"
        }
        static let others = "Goes back to the other ones"

        /// How big one of its squares is once it's over the keys, how wide its name can be, and how tall that and the code are.
        static let settled: CGFloat = 2.5, wide: CGFloat = 210
        private static let words: CGFloat = 51

        private static func square(_ many: Int, _ spot: Spot, _ type: CGFloat) -> CGFloat {
            // When there are two shelves of them, they get what the lettering doesn't need.
            let left = (spot.size.height * 0.5 - spot.way.maxY - 8) / 2 - words * type
            return spot.whole(many < 2 ? 150 : many < 3 ? 118 : max(40, min(118, left * 32 / 28))) / 32
        }

        /// Side by side, and after that there's another shelf.
        static func places(_ many: Int, _ spot: Spot, _ type: CGFloat) -> [CGPoint] {
            let middle = max(spot.way.maxY + 74, spot.size.height * 0.27), wide = spot.size.width, shelf = square(many, spot, type) * 28 + words * type + 11, top = spot.way.maxY + shelf * 0.5 - 6
            switch min(4, many) {
            case 0: return []
            case 1: return [CGPoint(x: wide * 0.5, y: middle)]
            case 2: return [0.27, 0.73].map { CGPoint(x: wide * $0, y: middle) }
            default: return [(0.27, 0), (0.73, 0), (0.27, 1), (0.73, 1)].prefix(many).map { CGPoint(x: wide * $0.0, y: top + shelf * $0.1) }
            }
        }
    }

    /// Somebody's television, with the show's own four bars on it.
    struct Telly: View {
        let name: String, code: String
        let square: CGFloat
        /// How much room there is for its name, and whether it's got neighbours.
        var wide = Sets.wide
        var crowded = false

        var body: some View {
            VStack(spacing: 5) {
                if let set = Self.drawn { Image(decorative: set, scale: 1).resizable().interpolation(.none).frame(width: square * 32, height: square * 28) }
                if !name.isEmpty { Text(name.lowercased()).font(Look.bold(18, .body)).foregroundStyle(Look.cream).lineLimit(crowded ? 1 : 2).minimumScaleFactor(0.55).multilineTextAlignment(.center) }
                Text(code).font(Look.medium(14, .footnote)).tracking(2).foregroundStyle(Look.cream.opacity(0.7)).lineLimit(1).minimumScaleFactor(0.6)
            }
            .shadow(color: .black.opacity(0.7), radius: 5)
            .dynamicTypeSize(...DynamicTypeSize.accessibility1)
            .frame(maxWidth: max(wide, 110))
            .contentShape(Rectangle())
        }

        static let drawn: CGImage? = Sheet([
            "........b..............b........",
            ".........b............b.........",
            "..........b..........b..........",
            "...........b........b...........",
            "............b......b............",
            ".............BBBBBB.............",
            ".ddddddddddddddddddddddddddddddd",
            ".dwwwwwwwwwwwwwwwwwwwwwwwwwwwwwd",
            ".dwkkkkkkkkkkkkkkkkkkkkkwwwwwwwd",
            ".dwkkkkkkkkkkkkkkkkkkkkkwwBBwwwd",
            ".dwkkkkkkkgggkkkkkkkkkkkwwBBwwwd",
            ".dwkkkkkkkgggkkkkkkkkkkkwwwwwwwd",
            ".dwkkkkkkkgggkssskkkkkkkwwBBwwwd",
            ".dwkkkccckgggkssskkkkkkkwwBBwwwd",
            ".dwkkkccckgggkssskkkkkkkwwwwwwwd",
            ".dwkkkccckgggkssskkkkkkkwdddddwd",
            ".dwkkkccckgggkssskpppkkkwwwwwwwd",
            ".dwkkkccckgggkssskpppkkkwdddddwd",
            ".dwkkkccckgggkssskpppkkkwwwwwwwd",
            ".dwkkkccckgggkssskpppkkkwdddddwd",
            ".dwkkkkkkkkkkkkkkkkkkkkkwwwwwwwd",
            ".dwwwwwwwwwwwwwwwwwwwwwwwwwwwwwd",
            ".ddddddddddddddddddddddddddddddd",
            ".....dd..................dd.....",
            "....dd....................dd....",
            "....dd....................dd....",
            "...dd......................dd...",
            "...dd......................dd..."
        ], ["b": 0x8a6a34, "B": 0xd4b06e, "d": 0x4b2c18, "w": 0x8a5230, "k": 0x101938, "c": 0xff704e, "g": 0xffc446, "s": 0x81ddc7, "p": 0xfff0d6]).image()
    }
}
#endif
