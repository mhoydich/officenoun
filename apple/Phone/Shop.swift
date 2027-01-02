import AVFoundation
import ImageIO
import SwiftUI
import UIKit

/// The way out is through the gift shop. There's one thing in it, and it's not for sale.
struct Shop: View {
    let folder: URL
    let breeze: Breeze
    let onDone: () -> Void
    @State private var flip: Flip
    @State private var kit: CoinPainter.Kit?
    @State private var said = 0
    @State private var hand: Double?
    @GestureState private var holding = false
    @State private var tosses = 0
    @State private var flick = 0.0
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.scenePhase) private var phase
    @Environment(\.dynamicTypeSize) private var typeSize

    init(folder: URL, breeze: Breeze, onDone: @escaping () -> Void) {
        self.folder = folder
        self.breeze = breeze
        self.onDone = onDone
        _flip = State(initialValue: Flip(band: Band(folder: folder.appendingPathComponent("Sounds", isDirectory: true))))
    }

    private static let wall = SIMD3<Double>(0x1f, 0x5b, 0x4c) / 255
    private static let hello = ["the gift shop. there’s one thing in it.", "it’s not for sale. flick it."]

    var body: some View {
        GeometryReader { space in
            let spot = Flip.Spot(size: space.glass, top: max(Look.ceiling, space.safeAreaInsets.top), bottom: space.safeAreaInsets.bottom, clear: space.clear)
            ZStack(alignment: .topLeading) {
                room(spot)
                CoinView(flip: flip, spot: spot, breeze: breeze, still: still, kit: kit).frame(width: spot.stage.width, height: spot.stage.height).accessibilityHidden(true)
                Spoken(text: line, size: 24, still: still).id(line).transition(.opacity)
                    .frame(width: spot.words.width, height: spot.words.height, alignment: .topLeading)
                    .offset(x: spot.words.minX, y: spot.words.minY)
                    .allowsHitTesting(false)
                touchable(spot)
                Button(action: onDone) {
                    Image(systemName: "xmark").font(.system(size: 18, weight: .semibold)).foregroundStyle(Look.cream.opacity(0.75)).frame(width: 48, height: 48).contentShape(Rectangle())
                }
                .buttonStyle(Pressed())
                .accessibilityLabel("Back to the museum")
                .position(spot.cross)
            }
            .frame(width: spot.size.width, height: spot.size.height, alignment: .topLeading)
            .animation(.easeInOut(duration: 0.3), value: line)
            .ignoresSafeArea()
        }
        .background(Color.black)
        .task {
            guard let front = Self.heads(folder), let back = Look.sprite(folder.appendingPathComponent("Glasses.png")) else { return }
            kit = await CoinPainter.kit(heads: Die(top: Self.name, bottom: "EL SEGUNDO 2026", art: front, fills: Self.fills), tails: Die(top: "GOOD FOR ONE", bottom: "DECISION", art: back, fills: 2.95))
        }
        .task { await flip.open() }
        .task(id: tosses) { if tosses > 0 { await flip.toss(flick, still: still) } }
        .task(id: flip.dark) {
            // He says his piece once, and then it's over to you.
            guard !flip.dark, said == 0 else { return }
            try? await Task.sleep(for: .seconds(3.4))
            if !Task.isCancelled { said = 1 }
        }
        .onChange(of: flip.run) { if flip.run > 0 { UIAccessibility.post(notification: .announcement, argument: line) } }
        .onChange(of: phase) { if phase == .background { flip.close() } else if phase == .active { Task { await flip.open() } } }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification)) { _ in flip.carryOn() }
        // If the phone takes the touch away halfway, that's letting go.
        .onChange(of: holding) { if !holding, hand != nil { flip.letGo(0); hand = nil } }
        .onDisappear { flip.close() }
    }

    /// The owl's on the till.
    private var line: String {
        if flip.flying, !still { return " " }
        let side = flip.headsUp ? "heads" : "tails"
        switch flip.run {
        case 0: return Self.hello[said]
        case 1: return "\(side)."
        case 2: return "\(side) again."
        case 3: return "\(side), three times running."
        default: return "\(side). that’s \(flip.run) in a row. i’m not doing it."
        }
    }

    // MARK: Your hand

    private func touchable(_ spot: Flip.Spot) -> some View {
        Color.clear
            .frame(width: spot.size.width, height: spot.counter - spot.words.minY)
            .contentShape(Rectangle())
            .gesture(
                DragGesture(minimumDistance: 0)
                    .updating($holding) { _, on, _ in on = true }
                    .onChanged { move in
                        let x = move.translation.width
                        if hand == nil, abs(x) > 9, abs(x) > abs(move.translation.height) { hand = x }
                        guard let from = hand else { return }
                        flip.drag((x - from) / spot.radius * 1.15)
                        hand = x
                    }
                    .onEnded { move in
                        if hand != nil {
                            flip.letGo(move.velocity.width / spot.radius * 0.5)
                        } else if min(move.velocity.height, move.predictedEndTranslation.height * 4) < -160 || hypot(move.translation.width, move.translation.height) < 12 {
                            flick = min(1, max(0.12, -move.velocity.height / 2600))
                            tosses += 1
                        }
                        hand = nil
                    }
            )
            .offset(y: spot.words.minY)
            .accessibilityElement()
            .accessibilityAddTraits(.isButton)
            .accessibilityLabel("A coin, \(flip.headsUp ? "heads" : "tails") up")
            .accessibilityHint("Tosses it")
            .accessibilityAction { flick = 0.4; tosses += 1 }
    }

    // MARK: The shop

    private func room(_ spot: Flip.Spot) -> some View {
        let plan = Plan(size: spot.size, top: spot.top, bottom: spot.bottom, type: 1, clear: spot.clear), light = flip.dark ? 0.0 : 1.0, bar = (spot.clear.width * 0.4).rounded()
        return ZStack(alignment: .topLeading) {
            Paint(wall: Self.wall, plan: plan)
            Lamplight(wall: Self.wall * 1.08, box: CGRect(x: spot.clear.minX, y: spot.bulb.y + 10, width: spot.clear.width, height: spot.radius * 2.4), plan: plan).opacity(light)
            counter(spot)
            VStack(spacing: 0) {
                Rectangle().fill(Look.brass.opacity(0.75)).frame(width: 5, height: 18)
                RoundedRectangle(cornerRadius: 2.5).fill(LinearGradient(colors: [Look.gilt, Look.brass, Color(rgb: 0x8a6a34)], startPoint: .top, endPoint: .bottom)).frame(width: bar, height: 14)
                Rectangle().fill(Look.bulb).frame(width: bar - 14, height: 4).opacity(light).shadow(color: Look.bulb.opacity(0.9 * light), radius: 12, y: 4)
            }
            .position(x: spot.bulb.x, y: spot.bulb.y - 18)
            Color(rgb: 0x030409).opacity(0.88 * (1 - light))
        }
        .frame(width: spot.size.width, height: spot.size.height, alignment: .topLeading)
        .animation(still ? .easeInOut(duration: 0.3) : .lamp(!flip.dark), value: flip.dark)
        .accessibilityElement(children: .contain)
    }

    private func counter(_ spot: Flip.Spot) -> some View {
        VStack(spacing: 0) {
            // The top of it, polished by a lot of elbows, and then the lip.
            LinearGradient(colors: [Color(rgb: 0x3a2618), Color(rgb: 0x8a5d38)], startPoint: .top, endPoint: .bottom).frame(height: Flip.Spot.ledge)
                .overlay { EllipticalGradient(colors: [Color(rgb: 0xffd9a0).opacity(0.55), .clear], center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5) }
            Rectangle().fill(Color(rgb: 0xb98453)).frame(height: 1.5)
            Rectangle().fill(Color(rgb: 0x5a3922)).frame(height: 7)
            LinearGradient(colors: [Color(rgb: 0x150d08), Color(rgb: 0x2b1b12), Color(rgb: 0x1a110c)], startPoint: .top, endPoint: .bottom)
                .overlay {
                    // Boards, side by side.
                    HStack(spacing: 0) { ForEach(0..<8, id: \.self) { _ in Rectangle().fill(.clear).overlay(alignment: .trailing) { Rectangle().fill(.black.opacity(0.45)).frame(width: 1.5) }.overlay(alignment: .leading) { Rectangle().fill(.white.opacity(0.05)).frame(width: 1) } } }
                }
                .overlay(alignment: .top) { card(spot).padding(.top, spot.size.height > 700 ? 18 : 14) }
        }
        .frame(width: spot.size.width, height: spot.size.height - spot.counter)
        .offset(y: spot.counter)
    }

    /// The label on the front of the counter, like the ones in the museum.
    private func card(_ spot: Flip.Spot) -> some View {
        ViewThatFits(in: .vertical) {
            words(1)
            words(0.88) // a small phone
            ScrollView { words(1).padding(.bottom, Indoors.hem - 16) }.hemmed()
        }
        .frame(maxWidth: 420)
        .background { Look.paper.shadow(color: .black.opacity(0.5), radius: 7, y: 4) }
        .frame(width: spot.inner.width)
        .offset(x: spot.clear.midX - spot.size.width / 2)
        .padding(.bottom, max(spot.bottom, 12) + 4)
        .environment(\.colorScheme, .light)
    }

    private func words(_ size: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 7 * size) {
            Text(Self.title).font(Look.bold(20 * size, .title3)).foregroundStyle(Look.ink)
            ForEach(Self.story, id: \.self) { Text($0).font(Look.medium(15.5 * size, .subheadline)).foregroundStyle(Look.ink.opacity(0.86)) }
            #if OFFICE_COIN
            Address()
            #endif
        }
        .fixedSize(horizontal: false, vertical: true)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 16)
        .padding(.vertical, 16 * size * size)
    }

    #if OFFICE_COIN
    /// The office's own coin. Only the builds for our own phones have it, and none of this is in the one for the store.
    private static func heads(_ folder: URL) -> CGImage? {
        Data(base64Encoded: "iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABgElEQVR4nGNgGAWjYIABIyEF5w+t/k8NiwztQrHaxcQwwICFGEWa0qwo/OtPf6OIgfjtbU449VdW7aPMAdef/mYYdCFwHc1R+HxJsQOuYwkB9CggxKfIAZrSrAxLrnOgiJ39BKGN+T4znP3EC+dDAAeYD5KjYghwMCR7u4P5jIyQHDVnyw6w40CW4ZJD6CfDAXO27PiP6jNMgB4ymA7HD5gIKQAFo1leIE75GM0fOOVAIYCegMmKgr8LFjEwfMIfPbjlqFAU2/TVMExMmYhVPn9OPl45EDhS1IKzKMYJopzs/4MwyAHcAer/nf5vANMwjIuPTMPY+OoTJgYSgPn6TjBG5lMKmEhRfDKwHKujKAGMuCRAwQ+iSxtyGEBpgBKALw2w4NK0bN9BsIbShpz/p4R5KHLAL0qz4a/4CgZaAUZiFJ0+uAcjFUupKDFISyuB2U+f3mN4ducehj5TexeC5jMxDDBgIkUxMT6iqQNoAZhoYuqoA0gATKQopgUYcAcAAN8nqxpDvyM7AAAAAElFTkSuQmCC").flatMap { CGImageSourceCreateWithData($0 as CFData, nil) }.flatMap { CGImageSourceCreateImageAtIndex($0, 0, nil) }
    }
    private static let name = "OFFICE NOUN", fills = 1.36
    private static let title = "office noun"
    private static let story = ["brass and enamel in here. out there it’s a coin on solana.", "we made it on november 12, 2026. we hold some, some of the trades are ours, and we get a small fee when it’s traded. it promises nothing, and you could lose everything you put in."]
    #else
    private static func heads(_ folder: URL) -> CGImage? { Look.sprite(folder.appendingPathComponent("Guard.png")) }
    private static let name = "THE NIGHT GUARD", fills = 1.30
    private static let title = "a coin"
    private static let story = ["brass and enamel. el\u{a0}segundo, 2026.", "it’s good for one decision, and then another one. it isn’t for sale."]
    #endif
}

#if OFFICE_COIN
/// Other coins have the same name, and a few of those are ours too. This is the one on the card.
private struct Address: View {
    private static let ours = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu"
    /// In two even halves, or the phone breaks it with a hyphen that isn't in it.
    private static let halves = "\(ours.prefix(22))\n\(ours.suffix(22))"
    @State private var copied = false

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            Text("other coins use the same name. this one is").font(Look.medium(13, .caption)).foregroundStyle(Look.pencil)
            Button {
                UIPasteboard.general.string = Self.ours
                copied = true
            } label: {
                Text(Self.halves).font(.system(.footnote, design: .monospaced).weight(.medium)).lineLimit(2).minimumScaleFactor(0.4)
                    .opacity(copied ? 0 : 1)
                    .overlay(alignment: .leading) { if copied { Text("copied. check all of it, not just the ends.").font(Look.medium(15.5, .subheadline)).minimumScaleFactor(0.5) } }
                    .foregroundStyle(Look.ink)
                    .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading).contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel(copied ? "Copied" : "The coin's address")
            .accessibilityHint("Copies it")
        }
        .padding(.top, 2)
        .sensoryFeedback(.success, trigger: copied) { _, now in now }
        .task(id: copied) {
            guard copied else { return }
            try? await Task.sleep(for: .seconds(2.6))
            copied = false
        }
    }
}
#endif
