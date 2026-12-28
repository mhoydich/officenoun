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
                    VideoPlayer(player: playback.player)
                        .accessibilityIdentifier("station-player")
                    if playback.phase == .tuning {
                        ProgressView("Tuning in to \(channel.name)…")
                            .padding(20).background(.black.opacity(0.7), in: RoundedRectangle(cornerRadius: 15))
                            .allowsHitTesting(false)
                    }
                }
            }.frame(maxWidth: .infinity, maxHeight: .infinity)
            #if !os(tvOS)
            if playback.lookingUp || playback.missingCredit || playback.credit != nil {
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
            if let piece = playback.credit {
                VStack(alignment: .leading, spacing: 5) {
                    Kicker("Your selection", tint: .surf)
                    Text(piece.name).font(.headline)
                    Text("By " + piece.by)
                    if let page = piece.page { Link("See the artwork", destination: page) }
                }
            } else if playback.lookingUp {
                ProgressView("Finding the artist…")
            } else {
                Text("No credit for that moment. Try another frame.")
            }
            Spacer()
            Button(action: playback.clearCredit) { Image(systemName: "xmark").frame(width: 44, height: 44) }
                .buttonStyle(.plain).accessibilityLabel("Close credit")
        }
        .padding().background(Color.night)
    }
    #endif
}
