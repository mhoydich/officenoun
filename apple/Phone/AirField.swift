import SwiftUI

/// Air hockey in the dark. Put the phone down flat between two people. There's one lamp, and you hit it.
struct AirField: View {
    private let onDone: () -> Void
    @State private var umpire: Umpire
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.scenePhase) private var phase

    init(folder: URL, roster: Roster, onDone: @escaping () -> Void) {
        self.onDone = onDone
        _umpire = State(initialValue: Umpire(folder: folder, roster: roster))
    }

    var body: some View {
        GeometryReader { space in
            let glass = space.glass, clear = space.clear, ground = Ground(glass, clear: clear)
            ZStack {
                Light(umpire: umpire)
                Fingers(umpire: umpire)
                    .accessibilityElement()
                    .accessibilityLabel("Air field")
                    .accessibilityValue(umpire.said)
                    .accessibilityHint("Keep a finger on your half and hit the puck. You can hear where it is.")
                    .accessibilityDirectTouch(true, options: [.silentOnTouch, .requiresActivation])
                if umpire.alone {
                    leave.position(ground.out).transition(.opacity)
                }
            }
            .frame(width: ground.size.width, height: ground.size.height)
            .position(x: clear.midX, y: glass.height / 2)
            .frame(width: glass.width, height: glass.height)
            .clipped()
            .ignoresSafeArea()
            .onChange(of: ground, initial: true) { umpire.lay(ground) }
        }
        .background(Color(rgb: 0x030409), ignoresSafeAreaEdges: .all)
        .animation(.easeOut(duration: umpire.alone ? 0.5 : 0.12), value: umpire.alone)
        .statusBarHidden()
        // The bar at the foot has to stay. Without it, one push up from your own goal sends you both home.
        .defersSystemGestures(on: .all)
        .accessibilityAction(.escape, onDone)
        .onChange(of: still, initial: true) { umpire.calm = still }
        .onChange(of: phase, initial: true) { if phase == .active { umpire.open() } else { umpire.close() } }
        .onDisappear { umpire.close() }
    }

    /// Only there when nobody's playing.
    private var leave: some View {
        Button(action: onDone) {
            Image(systemName: "xmark").font(.system(size: 13, weight: .semibold)).foregroundStyle(Look.cream.opacity(0.55)).frame(width: 44, height: 44).contentShape(.rect)
        }
        .buttonStyle(Pressed())
        .accessibilityLabel("Back to the museum")
    }
}

extension AirField {
    /// Where the field is on this phone. It's always 400 across, with nought in the middle.
    struct Ground: Equatable {
        /// Everything the lamp can fall on, with the middle of the field in the middle of it.
        let size: CGSize
        /// How much of that there is to play on. On a phone that folds, the clock and the camera have a strip down one side.
        let clear: CGSize
        init(size: CGSize, clear: CGSize? = nil) { (self.size, self.clear) = (size, clear ?? size) }
        /// The middle of the field is the middle of what's clear, and there's as much dark round it as it takes to get to both sides of the glass.
        init(_ glass: CGSize, clear: CGRect) { self.init(size: CGSize(width: 2 * max(clear.midX, glass.width - clear.midX), height: glass.height), clear: clear.size) }
        /// How many points one of those is.
        var unit: Double { max(0.1, min(clear.width / 400, clear.height / 702)) }
        /// Tall phones get a longer field, and room behind the goals.
        var end: Double { clear.height / unit > 800 ? Rink.Size.long : Rink.Size.short }

        func spot(_ point: CGPoint) -> Rink.Spot { Rink.Spot((point.x - size.width / 2) / unit, (point.y - size.height / 2) / unit) }
        func point(_ spot: Rink.Spot) -> CGPoint { CGPoint(x: size.width / 2 + spot.x * unit, y: size.height / 2 + spot.y * unit) }
        /// Where the way out is.
        var out: CGPoint { CGPoint(x: size.width / 2 + Rink.Size.half * unit - 26, y: size.height / 2) }
    }
}
