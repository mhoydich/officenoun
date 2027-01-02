import SwiftUI

/// The owl in his corner, and whatever he's got to say.
struct Aside: View {
    let says: [String]
    /// How many of them he's said. The rest keep their places.
    let said: Int
    /// The lamps are on, so you can see him.
    let up: Bool
    /// He's got a phone on his forehead, because that's where they go. And while he's telling you about nodding, he nods.
    let shows: Bool, nods: Bool
    /// He's said his piece, so it's somebody else's turn.
    let done: Bool
    let spot: Spot
    let still: Bool
    let pass: () -> Void
    @ScaledMetric(relativeTo: .body) private var type: CGFloat = 1
    @Environment(\.dynamicTypeSize) private var letters
    private static let goes = Animation.easeOut(duration: 0.14)

    var body: some View {
        // If the words need all the room, he goes and stands somewhere else. If they need more than that, they all get smaller together.
        ViewThatFits(in: .vertical) {
            VStack(alignment: .leading, spacing: 8) {
                words(1)
                HStack(alignment: .bottom, spacing: 0) {
                    Example(side: spot.whole(spot.size.height > 780 ? 128 : 88), lit: up, shows: shows, nods: nods, still: still).offset(x: -14).padding(.top, 4)
                    Spacer(minLength: 0)
                    if up { button }
                }
            }
            ForEach([1, 0.92, 0.84, 0.76, 0.68], id: \.self) { much in
                VStack(alignment: .leading, spacing: 8) {
                    words(much)
                    if up { button.frame(maxWidth: .infinity, alignment: .trailing) }
                }
                .padding(.bottom, up ? 0 : max(spot.margin, spot.bottom))
            }
        }
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
        .frame(width: spot.size.width - spot.margin * 2, height: up ? spot.size.height - spot.split(type) + 14 : spot.size.height * 0.52, alignment: .bottomLeading)
        .frame(height: spot.size.height, alignment: .bottom)
        .offset(x: spot.margin)
        .opacity(says.isEmpty ? 0 : 1)
        // He waits for whatever was there before to go.
        .animation(says.isEmpty ? Self.goes : .easeInOut(duration: 0.3).delay(0.16), value: says)
    }

    private func words(_ much: CGFloat) -> some View {
        ForEach(Array(says.enumerated()), id: \.element) { i, line in
            let size = (i == 0 ? 25 : 19) * much
            ZStack(alignment: .topLeading) {
                Text(Spoken.set(line, big: letters.isAccessibilitySize)).font(Look.medium(size)).lineSpacing(1).minimumScaleFactor(0.6).hidden()
                if i < said { Spoken(text: line, size: size, still: still).opacity(i == 0 ? 1 : 0.72).transition(.opacity) }
            }
            .transition(.asymmetric(insertion: .opacity, removal: .opacity.animation(Self.goes)))
        }
        .allowsHitTesting(false)
    }

    /// People take it off their forehead by the glass, so touching it anywhere wouldn't do.
    private var button: some View {
        Button(action: pass) {
            Text("your turn").font(Look.bold(20, .body)).foregroundStyle(Look.ink).fixedSize().padding(.horizontal, 26).frame(minHeight: 54).background(Look.cream, in: Capsule())
        }
        .buttonStyle(Pressed())
        .accessibilityLabel("Your turn")
        .accessibilityHint("Starts again for somebody else")
        .padding(.bottom, max(spot.bottom, 16) + 15)
        .opacity(done ? 1 : 0)
        .animation(.easeOut(duration: 0.3), value: done)
        .allowsHitTesting(done)
        .accessibilityHidden(!done)
        .transition(.opacity.animation(Self.goes))
    }
}

/// Him, and in the dark, what to do with it.
private struct Example: View {
    let side: CGFloat
    let lit: Bool, shows: Bool, nods: Bool, still: Bool
    /// How many squares his head's gone down.
    @State private var nod: CGFloat = 0

    var body: some View {
        ZStack {
            Figure(poses: Cast.owl, side: side, walking: false, lit: lit, asleep: true, still: still, hops: true)
            if shows, let phone = Self.phone {
                Image(decorative: phone, scale: 1).resizable().interpolation(.none).frame(width: side, height: side)
                    .shadow(color: Look.cream.opacity(0.5), radius: side / 9)
                    .transition(.opacity)
            }
        }
        .offset(y: nod * side / 32)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
        .task(id: nods) {
            nod = 0
            while nods, !still, !Task.isCancelled {
                for (wait, down) in Self.moves {
                    guard (try? await Task.sleep(for: .seconds(wait))) != nil else { return }
                    nod = down
                }
            }
        }
    }

    /// Two at the floor and a good look at the ceiling, about when he says so.
    private static let moves: [(wait: Double, down: CGFloat)] = [
        (0.36, 2), (0.05, 3), (0.17, 1), (0.05, 0), (0.15, 2), (0.05, 3), (0.17, 1), (0.05, 0),
        (0.42, -2), (0.06, -3), (0.75, -1), (0.06, 0), (3, 0)
    ]

    /// What everybody else sees on it: somebody, and what they're called. It goes just over his glasses.
    private static let phone: CGImage? = {
        let colors: [Character: UInt32] = ["#": 0x2c2937, "w": 0xd98f5c, "h": 0xf5c33b, "g": 0xd6322c, "b": 0x3f7fd6, "c": 0xfdf3dd, "i": 0x1b1a22]
        let rows = ["#######", "#wwwww#", "#whhhw#", "#ggggg#", "#whhhw#", "#wbbbw#", "#ccccc#", "#ciiic#", "#ccccc#", "#######"].map(Array.init)
        return Squares((0..<1024).map { i in
            let row = i / 32, column = i % 32 - 13
            return rows.indices.contains(row) && rows[row].indices.contains(column) ? colors[rows[row][column]] : nil
        }).image()
    }()
}
