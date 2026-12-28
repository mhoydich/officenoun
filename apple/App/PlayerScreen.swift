import SwiftUI
import AVKit

struct PlayerScreen: View {
    let channel: Channel
    let close: () -> Void
    @StateObject private var playback: Playback
    @State private var attempt = 0
    @Environment(\.scenePhase) private var scenePhase

    init(channel: Channel, service: BroadcastService, close: @escaping () -> Void) {
        self.channel = channel
        self.close = close
        _playback = StateObject(wrappedValue: Playback(channel: channel, service: service))
    }

    var body: some View {
        VStack(spacing: 0) {
            #if !os(tvOS)
            toolbar
            #endif
            ZStack {
                if playback.phase == .suspended {
                    Button("Resume live TV") { retry() }.buttonStyle(StationButton(prominent: true))
                } else if playback.phase == .failed || playback.phase == .stalled {
                    failure
                } else {
                    #if os(tvOS)
                    TelevisionPlayer(playback: playback, channel: channel)
                        .accessibilityIdentifier("station-player")
                    #else
                    VideoPlayer(player: playback.player)
                        .accessibilityIdentifier("station-player")
                    #endif
                    if playback.phase == .tuning {
                        ProgressView("Tuning in to \(channel.name)…")
                            .padding(20).background(.black.opacity(0.7), in: RoundedRectangle(cornerRadius: 15))
                            .allowsHitTesting(false)
                    }
                }
            }.frame(maxWidth: .infinity, maxHeight: .infinity)
            #if !os(tvOS)
            if playback.credit != .hidden {
                creditPanel
            }
            #endif
        }
        .background(Color.black.ignoresSafeArea())
        .foregroundStyle(Color.paper)
        .tint(.gold)
        .task(id: attempt) {
            if scenePhase == .active, playback.phase == .tuning { await playback.monitor() }
        }
        .onChange(of: scenePhase) { _, phase in
            if phase == .background {
                playback.suspend()
            } else if phase == .active && playback.phase == .tuning && playback.player.currentItem == nil {
                attempt += 1
            }
        }
        .onDisappear { playback.stop() }
        #if os(tvOS)
        .ignoresSafeArea()
        .onExitCommand(perform: dismiss)
        #elseif os(macOS)
        .onExitCommand(perform: dismiss)
        #endif
    }

    private func retry() {
        playback.prepareRetry()
        attempt += 1
    }

    private func dismiss() {
        playback.stop()
        close()
    }

    private var failure: some View {
        VStack(spacing: 24) {
            Image(systemName: "tv.slash").font(.largeTitle)
            Text(playback.phase == .stalled ? "The broadcast is taking a while." : "We couldn’t tune in to \(channel.name).")
                .font(.title2.bold()).multilineTextAlignment(.center)
            HStack(spacing: 22) {
                Button("Try again", action: retry).buttonStyle(StationButton(prominent: true))
                Button("Channels", action: dismiss).buttonStyle(StationButton())
            }
        }
        .padding(26)
    }

    #if !os(tvOS)
    private var toolbar: some View {
        HStack(spacing: 6) {
            Button(action: dismiss) {
                Image(systemName: "chevron.down").frame(width: 44, height: 44)
            }
            .accessibilityLabel("Close player")
            .accessibilityIdentifier("close-player")
            Text(channel.name).font(.headline).lineLimit(1).minimumScaleFactor(0.8)
            Spacer()
            if channel == .walls {
                Button(action: playback.lookup) {
                    ViewThatFits(in: .horizontal) {
                        Label("Artist", systemImage: "person.crop.square").fixedSize()
                        Image(systemName: "person.crop.square")
                    }
                    .frame(minWidth: 44, minHeight: 44)
                }
                .disabled(playback.phase != .ready)
                .accessibilityLabel("Identify the artwork at this moment")
                .help("Who made this?")
            }
            ShareLink(item: channel.webpage) {
                Image(systemName: "square.and.arrow.up").frame(width: 44, height: 44)
            }
            .accessibilityLabel("Share \(channel.name)")
        }
        .buttonStyle(.plain)
        .padding(.horizontal, 8)
    }

    private var creditPanel: some View {
        HStack(alignment: .top, spacing: 16) {
            CreditDetails(playback: playback)
            Spacer()
            Button(action: playback.clearCredit) { Image(systemName: "xmark").frame(width: 44, height: 44) }
                .buttonStyle(.plain).accessibilityLabel("Close credit")
        }
        .padding().background(Color.night)
    }
    #endif
}

private struct CreditDetails: View {
    @ObservedObject var playback: Playback
    var body: some View {
        switch playback.credit {
        case .selection(let moment):
            VStack(alignment: .leading, spacing: 5) {
                if let piece = moment.now {
                    Kicker("Your selection", tint: .surf)
                    Text(piece.name).font(.headline)
                    Text("By " + piece.by)
                    #if !os(tvOS)
                    if let page = piece.page { Link("See the artwork", destination: page) }
                    #endif
                } else {
                    Kicker("Between works", tint: .surf)
                    if let next = moment.next {
                        Text("Up next • \(next.name) by \(next.by)")
                    }
                    #if !os(tvOS)
                    Button("Check this frame", action: playback.lookup)
                    #endif
                }
            }
        case .loading:
            ProgressView("Finding the artist…")
        case .missingTimestamp:
            Text("The broadcast time is missing. Try another frame.")
        case .unavailable:
            Text("Couldn’t reach the artist credits. Please try again.")
        case .hidden:
            EmptyView()
        }
    }
}

#if os(tvOS)
/// The system controls keep remote navigation, audio tracks and accessibility intact.
struct TelevisionPlayer: UIViewControllerRepresentable {
    @ObservedObject var playback: Playback
    let channel: Channel

    func makeUIViewController(context: Context) -> AVPlayerViewController {
        makePlayerController()
    }

    func makePlayerController() -> AVPlayerViewController {
        let controller = AVPlayerViewController()
        controller.player = playback.player
        if channel == .walls {
            let artist = UIHostingController(rootView: TelevisionCredit(playback: playback))
            artist.title = "Artist"
            artist.preferredContentSize = CGSize(width: 1440, height: 250)
            artist.view.backgroundColor = .clear
            controller.customInfoViewControllers = [artist]
        }
        return controller
    }

    func updateUIViewController(_ controller: AVPlayerViewController, context: Context) {
        if controller.player !== playback.player { controller.player = playback.player }
    }

    static func dismantleUIViewController(_ controller: AVPlayerViewController, coordinator: ()) {
        controller.player = nil
        controller.customInfoViewControllers = []
    }
}

private struct TelevisionCredit: View {
    @ObservedObject var playback: Playback
    var body: some View {
        HStack(spacing: 40) {
            if playback.credit == .hidden {
                Text("Find the artist behind the work on screen. You can pause to pick a frame.")
            } else {
                CreditDetails(playback: playback).lineLimit(3)
            }
            Spacer()
            Button("Identify this frame", action: playback.lookup)
                .disabled(playback.phase != .ready || playback.credit == .loading)
                .accessibilityIdentifier("identify-frame")
        }
        .foregroundStyle(Color.paper)
        .padding(36)
        .onDisappear { playback.clearCredit() }
    }
}
#endif
