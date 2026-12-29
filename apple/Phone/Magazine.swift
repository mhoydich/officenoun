import AVFoundation
import SwiftUI

/// The winter issue, picked up off the rack and put down in the light. You turn it like paper.
struct Magazine: View {
    let issue: Issue
    let breeze: Breeze
    let onDone: () -> Void
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.scenePhase) private var phase

    var body: some View {
        GeometryReader { space in
            let whole = CGSize(width: space.size.width, height: space.size.height + space.safeAreaInsets.top + space.safeAreaInsets.bottom)
            let table = Tabletop(size: whole, top: max(Look.ceiling, space.safeAreaInsets.top), bottom: space.safeAreaInsets.bottom)
            ZStack(alignment: .topLeading) {
                Pages(issue: issue, breeze: breeze, table: table, still: still, onGone: onDone)
                Button { issue.putBack = true } label: {
                    Image(systemName: "xmark").font(.system(size: 18, weight: .semibold)).foregroundStyle(Look.cream.opacity(0.75)).frame(width: 48, height: 48).contentShape(Rectangle())
                }
                .buttonStyle(Pressed())
                .accessibilityLabel("Back to the museum")
                .position(table.cross)
            }
            .frame(width: whole.width, height: whole.height, alignment: .topLeading)
            .ignoresSafeArea()
        }
        .background(Color.black)
        // It comes and goes in one piece. Otherwise the page shows through the table on the way.
        .compositingGroup()
        .onAppear(perform: open)
        .onChange(of: phase) { if phase == .background { issue.band.stop() } else if phase == .active { open() } }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification)) { _ in issue.band.carryOn() }
        .onDisappear { issue.band.stop() }
        .accessibilityAction(.escape) { issue.putBack = true }
    }

    private func open() {
        issue.band.start()
        issue.band.warm(["slide", "pat", "leaf", "page", "away"])
    }
}
