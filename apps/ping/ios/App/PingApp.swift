import SwiftUI
import UserNotifications
import PingCore

@main
struct PingApp: App {
    @StateObject private var desk = Desk.shared
    @Environment(\.scenePhase) private var phase
    private let ringer = Ringer()

    init() {
        UNUserNotificationCenter.current().delegate = ringer
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(desk)
                .preferredColorScheme(.light)
                .onOpenURL { desk.open($0) }
                .task { await desk.refresh() }
                .onChange(of: phase) { _, now in
                    guard now == .active else { return }
                    Task { await desk.refresh() }
                    // Where a law wants it, as in California, the phone is asked once for an age range and the answer is dropped.
                    AgeSignal.onThisPhone?.look(calm: { AgeSignal.clear })
                }
        }
    }
}

/// Four plates, and the four inks along the bottom to get between them.
struct RootView: View {
    @EnvironmentObject private var desk: Desk
    @Environment(\.accessibilityReduceMotion) private var calm

    private let names = ["Ping", "Later", "Lamp", "Send"]
    private let inks = [Ink.black, Ink.cyan, Ink.teal, Ink.pink]

    private var flooded: Bool { desk.lit && desk.wholeScreen && !calm }

    var body: some View {
        VStack(spacing: 0) {
            HStack(alignment: .firstTextBaseline) {
                Text("OFFICE NOUN")
                Spacer(minLength: 12)
                Text("PLATE 0\(desk.plate + 1)")
            }
            .font(Face.plate)
            .tracking(3)
            .lineLimit(1)
            .minimumScaleFactor(0.5)
            // A corner label on a print. It's hidden from VoiceOver and doesn't need to grow with the reading text.
            .dynamicTypeSize(...DynamicTypeSize.xxLarge)
            .foregroundStyle(Ink.soft)
            .padding(.horizontal, 16)
            .padding(.top, 6)
            .padding(.bottom, 4)
            .accessibilityHidden(true)

            TabView(selection: $desk.plate) {
                SignalScreen().tag(0)
                LaterScreen().tag(1)
                LampScreen().tag(2)
                SendScreen().tag(3)
            }
            .tabViewStyle(.page(indexDisplayMode: .never))

            chips
        }
        .foregroundStyle(Ink.black)
        .tint(Ink.teal)
        .background((flooded ? Ink.pink : Ink.paper).ignoresSafeArea())
    }

    private var chips: some View {
        HStack(spacing: 0) {
            ForEach(0..<4, id: \.self) { i in
                Button {
                    desk.plate = i
                } label: {
                    VStack(spacing: 5) {
                        Rectangle().fill(inks[i]).frame(width: 26, height: 26)
                        Text(names[i].uppercased()).font(Face.plate).tracking(1.5).lineLimit(1).minimumScaleFactor(0.6)
                        Rectangle().fill(desk.plate == i ? Ink.black : Color.clear).frame(width: 26, height: 3)
                    }
                    .frame(maxWidth: .infinity, minHeight: 58)
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityLabel(names[i])
                .accessibilityAddTraits(desk.plate == i ? [.isSelected] : [])
                // Like a tab bar, the four names stop growing and show large when held instead.
                .accessibilityShowsLargeContentViewer {
                    VStack(spacing: 8) {
                        Rectangle().fill(inks[i]).frame(width: 44, height: 44)
                        Text(names[i])
                    }
                }
            }
        }
        .dynamicTypeSize(...DynamicTypeSize.xxLarge)
        .padding(.horizontal, 8)
        .padding(.top, 6)
        .overlay(alignment: .top) { Rectangle().fill(Ink.rule).frame(height: 1) }
    }
}
