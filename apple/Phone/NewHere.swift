import AVFoundation
import SwiftUI

/// A loud room and one phone. You hold it to your forehead, everybody else can see who's just started at the office, and they act them out until you guess.
struct NewHere: View {
    @State private var desk: Reception
    private let onDone: () -> Void
    @Environment(\.scenePhase) private var scene
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.displayScale) private var dots
    @Environment(\.verticalSizeClass) private var height

    init(folder: URL, roster: Roster, onDone: @escaping () -> Void) {
        _desk = State(initialValue: Reception(folder: folder, roster: roster))
        self.onDone = onDone
    }

    var body: some View {
        GeometryReader { space in
            let edges = space.safeAreaInsets, screen = space.glass
            // Tip a phone over and it can think it's been turned on its side. It's still the tall way up on somebody's forehead. One that unfolds is only wide.
            let turned = screen.width > screen.height && height == .compact
            let spot = turned ? Spot(size: CGSize(width: screen.height, height: screen.width), top: max(edges.leading, edges.trailing), bottom: 0, dots: max(1, dots)) : Spot(space, dots: max(1, dots))
            ZStack(alignment: .topLeading) {
                ZStack(alignment: .topLeading) {
                    if desk.phase == .over {
                        Lineup(met: desk.met, shown: desk.shown, asked: desk.asked, who: desk.newcomer, spot: spot, still: still).transition(.opacity).zIndex(1)
                    } else {
                        Group {
                            Parade(turn: Double(desk.turn), steps: Double(desk.steps), desk: desk, spot: spot, still: still)
                            Dip(beat: desk.last, still: still).across(spot)
                            Swell(desk: desk, spot: spot).across(spot)
                            plate(spot)
                        }
                        // When the shelves go, the next one's already standing there in the dark.
                        .transition(.asymmetric(insertion: .identity, removal: .opacity))
                    }
                }
                Flare(spot: spot, flares: desk.flares, still: still).across(spot)
                // At the end there's a button instead.
                Palms(spare: leaving ? spot.way.offsetBy(dx: -spot.glass.minX, dy: 0) : .null) { desk.touched(top: $0.y < spot.size.height / 2) }.accessibilityHidden(true).allowsHitTesting(desk.phase != .over).across(spot)
                Aside(says: desk.says, said: desk.said, up: desk.phase == .over, shows: desk.phase == .waiting || desk.phase == .paused, nods: desk.nods, done: desk.done, spot: spot, still: still, pass: desk.pass)
                    .opacity(desk.sideways ? 0 : 1).animation(.easeOut(duration: 0.2).delay(desk.sideways ? 0 : 0.16), value: desk.sideways)
                spoken(spot)
                way(spot)
            }
            .laid(spot)
            .clipped()
            .rotationEffect(turned ? Self.upright : .zero)
            .position(x: screen.width / 2, y: screen.height / 2)
            .ignoresSafeArea()
            .onChange(of: spot, initial: true) { desk.feet = CGPoint(x: spot.lamp.x - spot.glass.minX, y: spot.floor) }
        }
        .background(Color.black)
        .statusBarHidden()
        .persistentSystemOverlays(.hidden)
        .defersSystemGestures(on: .all)
        .preferredColorScheme(.dark)
        .onChange(of: still, initial: true) { desk.breeze.calm = still }
        .task(id: scene) { if scene == .active { await desk.open() } else { desk.hold(gone: scene == .background) } }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification).receive(on: DispatchQueue.main)) { news in
            let over = news.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt == AVAudioSession.InterruptionType.ended.rawValue
            if over { desk.carryOn() } else { desk.wait() }
        }
        .onDisappear { desk.close() }
    }

    /// How far round to draw it, if the screen's gone over on its side.
    private static var upright: Angle {
        let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        return .degrees(scene?.effectiveGeometry.interfaceOrientation == .landscapeLeft ? 90 : -90)
    }

    // MARK: The name

    private func plate(_ spot: Spot) -> some View {
        let name = desk.line.indices.contains(desk.turn) ? desk.line[desk.turn].name : ""
        let paper = CGRect(x: spot.glass.minX, y: spot.floor, width: spot.glass.width, height: spot.size.height - spot.floor)
        let words = CGRect(x: 20 - paper.minX, y: paper.minY + 20, width: spot.size.width - 40, height: paper.height - 20 - max(18, spot.bottom))
        return ZStack(alignment: .topLeading) {
            Group {
                Rectangle().fill(LinearGradient(colors: [Color(rgb: 0xfdf3dd), Color(rgb: 0xf0e2c8)], startPoint: .top, endPoint: .bottom))
                Rectangle().fill(.white.opacity(0.75)).frame(height: 1.5)
                Nameplate(text: name).fill(Look.ink).frame(width: words.width, height: words.height).offset(x: words.minX, y: words.minY - paper.minY)
                    .id(name).transition(.opacity)
            }
            .opacity(desk.lit ? 1 : 0)
            .animation(still ? .easeOut(duration: 0.3) : .lamp(desk.lit), value: desk.lit)
            // It's under the same lamp as everything else.
            .colorMultiply(desk.light)
            .animation(.easeInOut(duration: 0.8), value: desk.warmth)
            // What everybody else needs to know, while there's nobody to look at. It's gone the moment there is.
            ForEach([(says: "act it out. not a word.", now: desk.phase == .counting), (says: "this way up", now: desk.sideways)], id: \.says) { says, now in
                Nameplate(text: says).fill(Look.cream).frame(width: words.width, height: words.height)
                    .offset(x: words.minX, y: words.minY - paper.minY)
                    .opacity(now ? 0.92 : 0)
                    .animation(desk.phase == .playing ? nil : .easeOut(duration: 0.2).delay(now ? 0.16 : 0), value: now)
            }
        }
        .frame(width: paper.width, height: paper.height, alignment: .topLeading)
        .background(Color(rgb: 0x07070b))
        .offset(x: paper.minX, y: paper.minY)
        .accessibilityHidden(true)
    }

    // MARK: The way out, for whoever's looking at the screen. While it's on a forehead there isn't one to press by mistake.

    private var leaving: Bool { desk.phase == .waiting || desk.phase == .paused || desk.phase == .over }

    private func way(_ spot: Spot) -> some View {
        ZStack {
            // If it were only invisible, iOS would still read it out.
            if leaving {
                Button { onDone() } label: { Image(systemName: "xmark").frame(width: spot.way.width, height: spot.way.height).contentShape(Rectangle()) }
                    .buttonStyle(Pressed())
                    .font(.system(size: 18, weight: .semibold))
                    .foregroundStyle(Look.cream.opacity(0.6))
                    .accessibilityLabel("Back to the museum")
                    .transition(.opacity)
            }
        }
        .frame(width: spot.way.width, height: spot.way.height)
        .offset(x: spot.way.minX, y: spot.way.minY)
        .allowsHitTesting(leaving)
        .animation(.easeOut(duration: 0.3), value: leaving)
    }

    // MARK: For VoiceOver, which has to keep a secret

    @ViewBuilder private func spoken(_ spot: Spot) -> some View {
        let half = CGSize(width: spot.size.width, height: spot.size.height / 2)
        switch desk.phase {
        case .waiting:
            press(half, y: spot.size.height / 4, "Start", "Three taps, and somebody new walks in. Or hold the phone to your forehead.") { desk.touched(top: false) }
        case .paused:
            press(half, y: spot.size.height / 4, "Carry on", "Three taps, and whoever it was walks back in. Or hold the phone to your forehead.") { desk.touched(top: false) }
        case .playing:
            press(half, y: 0, "No idea", "Goes on to the next one") { desk.touched(top: true) }
            press(half, y: half.height, "Got it", "Goes on to the next one") { desk.touched(top: false) }
        case .counting, .over: EmptyView()
        }
    }

    private func press(_ size: CGSize, y: CGFloat, _ name: String, _ hint: String, _ act: @escaping () -> Void) -> some View {
        Color.clear.frame(width: size.width, height: size.height)
            .accessibilityElement()
            .accessibilityLabel(name)
            .accessibilityHint(hint)
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { act() }
            .offset(y: y)
            .allowsHitTesting(false)
    }
}
