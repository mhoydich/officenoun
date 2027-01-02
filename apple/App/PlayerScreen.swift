import SwiftUI
import AVKit
#if canImport(AppKit)
import AppKit
#elseif canImport(UIKit)
import UIKit
#endif

struct PlayerScreen: View {
    @ObservedObject var model: StationModel
    let close: () -> Void
    @StateObject private var playback: Playback
    @State private var nowPlaying = NowPlayingBridge()
    @State private var copiedCredit = false
    @Environment(\.scenePhase) private var scenePhase
    @AppStorage(StationPreferenceKey.autoIdentifyWalls) private var autoIdentifyPref = false
    @AppStorage(StationPreferenceKey.autoReconnect) private var autoReconnectPref = true
    @AppStorage(StationPreferenceKey.floatOnTop) private var floatOnTop = false

    private var channel: Channel { playback.channel }
    private var currentShow: Programme? { model.guide.current(channel, at: model.now) }
    private var nextShow: Programme? { model.guide.next(channel, at: model.now) }

    init(channel: Channel, model: StationModel, close: @escaping () -> Void) {
        self.model = model
        self.close = close
        _playback = StateObject(wrappedValue: Playback(channel: channel, service: model.service))
    }

    private var screen: some View {
        VStack(spacing: 0) {
            #if !os(tvOS)
            toolbar
            #endif
            ZStack {
                if playback.phase == .suspended {
                    VStack(spacing: 18) {
                        Image(systemName: playback.sleptNotice != nil ? "moon.zzz.fill" : "pause.circle")
                            .font(.system(size: 52))
                            .foregroundStyle(playback.sleptNotice != nil ? Color.gold : Color.silver)
                        Text(playback.sleptNotice ?? "Playback paused while away.")
                            .font(.title3.bold())
                            .multilineTextAlignment(.center)
                        HStack(spacing: 14) {
                            Button("Resume live TV") { retry() }.buttonStyle(StationButton(prominent: true))
                            Button("Channels", action: dismiss).buttonStyle(StationButton())
                        }
                    }
                    .padding(26)
                } else if playback.phase == .failed || playback.phase == .stalled {
                    failure
                } else {
                    #if os(tvOS)
                    TelevisionPlayer(playback: playback, model: model, onSwitchChannel: switchChannel)
                        .accessibilityIdentifier("station-player")
                    #elseif os(iOS)
                    MobileVideoPlayer(playback: playback)
                        .accessibilityIdentifier("station-player")
                    #else
                    VideoPlayer(player: playback.player)
                        .accessibilityIdentifier("station-player")
                    #endif
                    if case .tuning = playback.phase {
                        tuningOverlay("Tuning in to \(channel.name)…")
                    } else if case .reconnecting(let n) = playback.phase {
                        tuningOverlay("Reconnecting to \(channel.name) (\(n)/3)…")
                    }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            #if !os(tvOS)
            if let currentShow {
                nowStrip(currentShow)
            }
            if playback.credit != .hidden {
                creditPanel
            }
            #endif
        }
        .background(Color.black.ignoresSafeArea())
        .foregroundStyle(Color.paper)
        .tint(.gold)
    }

    var body: some View {
        screen
        .onAppear {
            playback.autoReconnect = autoReconnectPref
            playback.setAutoIdentify(autoIdentifyPref && channel == .walls)
            playback.onSleepTriggered = {
                updateNowPlaying()
            }
            configureNowPlaying()
            if scenePhase == .active, playback.phase == .tuning { playback.tune() }
        }
        .onChange(of: model.playing) { _, target in
            // A link, reminder or shortcut can pick the other channel, or close the player, while it is open.
            guard let target else { return shutDown() }
            switchChannel(to: target)
        }
        .onChange(of: autoReconnectPref) { _, value in playback.autoReconnect = value }
        .onChange(of: playback.phase) { _, _ in syncNowPlaying() }
        .onChange(of: playback.isPaused) { _, _ in updateNowPlaying() }
        .onChange(of: playback.credit) { _, _ in updateNowPlaying() }
        .onChange(of: model.now) { _, _ in
            updateNowPlaying()
            #if os(tvOS)
            playback.updateExternalMetadata(programme: currentShow)
            #endif
        }
        .onChange(of: model.activeCommand) { _, command in
            guard let command else { return }
            switch command {
            case .togglePlayPause:
                playback.togglePlayPause()
                model.activeCommand = nil
            case .toggleMute:
                playback.toggleMute()
                model.activeCommand = nil
            case .identifyArtwork:
                if channel == .walls { playback.lookup() }
                model.activeCommand = nil
            case .switchChannel:
                switchChannel(to: channel.other)
                model.activeCommand = nil
            case .setSleep(let option):
                playback.setSleepTimer(option)
                model.activeCommand = nil
            }
        }
        .onChange(of: scenePhase) { _, phase in moved(to: phase) }
        .onDisappear {
            #if !os(macOS)
            // AVKit's full screen covers this view without closing it. Keep playing.
            guard model.playing == nil else { return }
            #endif
            shutDown()
        }
        #if os(tvOS)
        .ignoresSafeArea()
        .onExitCommand(perform: dismiss)
        #elseif os(macOS)
        .onExitCommand(perform: dismiss)
        .background(WindowFloatController(floating: floatOnTop))
        #endif
    }

    private func tuningOverlay(_ message: String) -> some View {
        HStack(spacing: 12) {
            ProgressView().controlSize(.small)
            Text(message).font(.system(.subheadline, design: .rounded, weight: .semibold))
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 14)
        .background(.black.opacity(0.76), in: Capsule())
        .allowsHitTesting(false)
    }

    private func switchChannel(to target: Channel) {
        guard target != channel else { return }
        playback.switchChannel(to: target)
        model.playing = target
        if model.rememberLastChannel { model.lastChannel = target.rawValue }
        playback.setAutoIdentify(autoIdentifyPref && target == .walls)
        playback.tune()
        updateNowPlaying()
    }

    private func configureNowPlaying() {
        nowPlaying.configure(
            onPlay: { playback.play(); updateNowPlaying() },
            onPause: { playback.pause(); updateNowPlaying() },
            onToggle: { playback.togglePlayPause(); updateNowPlaying() },
            onSwitchChannel: { switchChannel(to: playback.channel.other) }
        )
        updateNowPlaying()
    }

    private func moved(to phase: ScenePhase) {
        playback.isInFront = phase == .active
        if phase == .background {
            playback.suspend()
        } else if phase == .active && playback.phase == .tuning && playback.player.currentItem == nil {
            playback.tune()
        }
        syncNowPlaying()
    }

    /// Lock-screen buttons only while there is a stream for them to control.
    private func syncNowPlaying() {
        guard playback.isLiveOrRecovering, scenePhase == .active || playback.player.currentItem != nil else {
            return nowPlaying.teardown()
        }
        if nowPlaying.isActive { updateNowPlaying() } else { configureNowPlaying() }
    }

    private func shutDown() {
        nowPlaying.teardown()
        playback.close()
    }

    private func updateNowPlaying() {
        let art = model.library.art(channel == .office ? "Office.png" : "Owl.png", maxPixels: 512)
        nowPlaying.update(
            channel: channel,
            programme: currentShow,
            piece: channel == .walls ? playback.activePiece : nil,
            isPlaying: playback.phase == .ready && !playback.isPaused,
            artwork: art
        )
    }

    private func retry() {
        playback.prepareRetry()
        playback.tune()
    }

    private func dismiss() {
        shutDown()
        close()
    }

    private var failure: some View {
        ViewThatFits(in: .vertical) {
            failureMessage
            ScrollView { failureMessage }
        }
    }

    @ViewBuilder private var failureActions: some View {
        Button("Try again", action: retry).buttonStyle(StationButton(prominent: true))
        Button("Watch \(channel.other.shortName)") { switchChannel(to: channel.other) }
            .buttonStyle(StationButton())
        Button("Channels", action: dismiss).buttonStyle(StationButton())
    }

    private var failureMessage: some View {
        VStack(spacing: 22) {
            Image(systemName: "tv.slash").font(.system(size: 46)).foregroundStyle(Color.coral)
            Text(playback.phase == .stalled ? "The broadcast is taking a while." : "We couldn’t tune in to \(channel.name).")
                .font(.title2.bold()).multilineTextAlignment(.center)
            Text("Check your connection and try again, or switch to \(channel.other.name).")
                .font(.subheadline).foregroundStyle(Color.silver).multilineTextAlignment(.center)
            ViewThatFits(in: .horizontal) {
                HStack(spacing: 14) { failureActions }
                VStack(spacing: 12) { failureActions }
            }
        }
        .padding(26)
        .frame(maxWidth: .infinity)
    }

    #if !os(tvOS)
    private var toolbar: some View {
        // In one row this needs 436 pt on The Office and up to 596 on The Walls. An upright iPhone has 375 to 440.
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 8) {
                closeButton
                channelSwitcher
                liveStatus
                Spacer(minLength: 4)
                toolbarActions
            }
            VStack(spacing: 0) {
                HStack(spacing: 8) {
                    closeButton
                    channelSwitcher
                    Spacer(minLength: 0)
                }
                HStack(spacing: 8) {
                    liveStatus
                    Spacer(minLength: 4)
                    toolbarActions
                }
            }
        }
        .dynamicTypeSize(...DynamicTypeSize.xxLarge)
        .buttonStyle(.plain)
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .background(Color.night.opacity(0.92))
    }

    private var closeButton: some View {
        Button(action: dismiss) {
            Image(systemName: "chevron.down").frame(width: 40, height: 40)
        }
        .accessibilityLabel("Close player")
        .accessibilityIdentifier("close-player")
    }

    // Instant in-player channel switcher
    private var channelSwitcher: some View {
            HStack(spacing: 2) {
                ForEach(Channel.allCases) { target in
                    let active = target == channel
                    Button {
                        switchChannel(to: target)
                    } label: {
                        Text("\(target.number) \(target.shortName)")
                            .font(.system(.caption, design: .rounded, weight: .bold))
                            .lineLimit(1).fixedSize()
                            .padding(.horizontal, 10)
                            .padding(.vertical, 6)
                            .background(active ? (target == .office ? Color.gold : Color.surf) : .clear, in: Capsule())
                            .foregroundStyle(active ? Color.night : Color.silver)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Switch to \(target.name)")
                    .accessibilityAddTraits(active ? [.isSelected] : [])
                }
            }
            .padding(3)
            .background(Color.well, in: Capsule())
    }

    @ViewBuilder private var liveStatus: some View {
        let playing = playback.phase == .ready && !playback.isPaused
                if playing, let lag = playback.lagSeconds, lag > 45 {
                    Button {
                        playback.jumpToLive()
                    } label: {
                        Text("\(lag)s behind")
                            .font(.system(size: 11, weight: .bold, design: .monospaced))
                            .lineLimit(1).fixedSize()
                            .foregroundStyle(Color.gold)
                            .padding(.horizontal, 8).padding(.vertical, 4)
                            .background(Color.gold.opacity(0.14), in: Capsule())
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel("\(lag) seconds behind. Go to live")
                    .help("Catch up to live edge")
                } else {
                    // Keeps its space while tuning, so the toolbar doesn't jump when the picture starts.
                    LiveBadge(label: "LIVE", color: .coral).fixedSize()
                        .opacity(playing ? 1 : 0).accessibilityHidden(!playing)
                }
    }

    @ViewBuilder private var toolbarActions: some View {
            if channel == .walls {
                Menu {
                    Button {
                        playback.lookup()
                    } label: {
                        Label("Identify this frame", systemImage: "viewfinder")
                    }
                    Toggle(isOn: Binding(
                        get: { playback.autoIdentify },
                        set: { value in
                            autoIdentifyPref = value
                            playback.setAutoIdentify(value)
                        }
                    )) {
                        Label("Auto-identify as art changes", systemImage: "sparkles")
                    }
                } label: {
                    ViewThatFits(in: .horizontal) {
                        Label(playback.autoIdentify ? "Auto ID" : "Artist", systemImage: "person.crop.square")
                            .font(.system(.caption, design: .rounded, weight: .bold))
                            .foregroundStyle(playback.autoIdentify ? Color.surf : Color.paper)
                            .padding(.horizontal, 8).padding(.vertical, 6)
                            .background(playback.autoIdentify ? Color.surf.opacity(0.16) : Color.well, in: Capsule())
                        Image(systemName: "person.crop.square").frame(width: 36, height: 36)
                    }
                } primaryAction: {
                    playback.lookup()
                }
                .disabled(playback.phase != .ready)
                .accessibilityLabel("Identify the artwork at this moment")
                .help("Who made this? (⌘I)")
            }

            sleepMenu

            Button(action: playback.toggleMute) {
                Image(systemName: playback.isMuted ? "speaker.slash.fill" : "speaker.wave.2.fill")
                    .frame(width: 36, height: 36)
                    .foregroundStyle(playback.isMuted ? Color.coral : Color.paper)
            }
            .accessibilityLabel(playback.isMuted ? "Unmute" : "Mute")
            .help("Mute or unmute (M)")

            #if os(macOS)
            Button {
                floatOnTop.toggle()
            } label: {
                Image(systemName: floatOnTop ? "pin.fill" : "pin")
                    .frame(width: 36, height: 36)
                    .foregroundStyle(floatOnTop ? Color.gold : Color.paper)
            }
            .accessibilityLabel(floatOnTop ? "Stop floating window on top" : "Float window on top")
            .help("Keep Office Noun above other windows")
            #endif

            ShareLink(item: channel.shareSummary(current: currentShow)) {
                Image(systemName: "square.and.arrow.up").frame(width: 36, height: 36)
            }
            .accessibilityLabel("Share \(channel.name)")
    }

    private var sleepMenu: some View {
        Menu {
            Section("Sleep timer") {
                Button("Off") { playback.setSleepTimer(.off) }
                Button("15 minutes") { playback.setSleepTimer(.minutes(15)) }
                Button("30 minutes") { playback.setSleepTimer(.minutes(30)) }
                Button("60 minutes") { playback.setSleepTimer(.minutes(60)) }
                if let end = currentShow?.end, end > model.now {
                    Button("End of \(currentShow?.title ?? "programme")") {
                        playback.setSleepTimer(.endOfProgramme(end))
                    }
                }
            }
        } label: {
            HStack(spacing: 4) {
                Image(systemName: playback.sleepRemaining == nil ? "moon.zzz" : "moon.zzz.fill")
                if let text = playback.sleepBadgeText {
                    Text(text).font(.system(size: 11, weight: .bold, design: .monospaced)).monospacedDigit()
                        .lineLimit(1).fixedSize()
                }
            }
            .foregroundStyle(playback.sleepRemaining == nil ? Color.paper : Color.gold)
            .padding(.horizontal, playback.sleepRemaining == nil ? 8 : 10)
            .frame(minWidth: 36, minHeight: 36)
        }
        .accessibilityLabel(playback.sleepBadgeText.map { "Sleep timer, \($0) remaining" } ?? "Sleep timer")
        .help("Set sleep timer")
    }

    private func nowStrip(_ show: Programme) -> some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: 6) {
                    Kicker("Now", tint: channel == .office ? .gold : .surf)
                    Text(show.title)
                        .font(.system(.caption, design: .rounded, weight: .bold))
                        .lineLimit(1)
                }
                ProgressTrack(fraction: show.progress(at: model.now), tint: channel == .office ? .gold : .surf)
            }
            if let next = nextShow {
                Text("Next: \(next.title)")
                    .font(.caption2)
                    .foregroundStyle(Color.silver)
                    .lineLimit(1)
                    .frame(maxWidth: 220, alignment: .trailing)
            }
            Text(show.remainingLabel(at: model.now))
                .font(.system(size: 11, weight: .semibold, design: .monospaced))
                .foregroundStyle(Color.silver)
                .fixedSize()
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 8)
        .background(Color.night.opacity(0.95))
    }

    private var creditPanel: some View {
        HStack(alignment: .top, spacing: 16) {
            CreditDetails(playback: playback, copied: $copiedCredit)
            Spacer()
            Button(action: playback.clearCredit) {
                Image(systemName: "xmark").frame(width: 40, height: 40)
            }
            .buttonStyle(.plain).accessibilityLabel("Close credit")
        }
        .padding()
        .background(Color.night)
        .overlay(alignment: .top) { Rule() }
    }
    #endif
}

private struct CreditDetails: View {
    @ObservedObject var playback: Playback
    @Binding var copied: Bool

    var body: some View {
        switch playback.credit {
        case .selection(let moment):
            VStack(alignment: .leading, spacing: 6) {
                if let piece = moment.now {
                    Kicker("On screen now", tint: .surf)
                    Text(piece.name).font(.headline)
                    Text("By " + piece.by).foregroundStyle(Color.silver)
                    #if !os(tvOS)
                    HStack(spacing: 14) {
                        if let page = piece.page {
                            Link(destination: page) {
                                Label("See the artwork", systemImage: "arrow.up.right.square")
                                    .font(.caption.weight(.semibold))
                            }
                        }
                        Button {
                            StationClipboard.copy(piece.page.map { "\(piece.creditText) — \($0.absoluteString)" } ?? piece.creditText)
                            copied = true
                            Task {
                                try? await Task.sleep(for: .seconds(2))
                                copied = false
                            }
                        } label: {
                            Label(copied ? "Copied" : "Copy credit", systemImage: copied ? "checkmark" : "doc.on.doc")
                                .font(.caption.weight(.semibold))
                        }
                        .buttonStyle(.plain)
                        .foregroundStyle(copied ? Color.surf : Color.gold)
                        if let page = piece.page {
                            ShareLink(item: page) {
                                Label("Share", systemImage: "square.and.arrow.up")
                                    .font(.caption.weight(.semibold))
                            }
                            .buttonStyle(.plain)
                            .foregroundStyle(Color.silver)
                        }
                    }
                    .padding(.top, 2)
                    #endif
                } else {
                    Kicker("Between works", tint: .surf)
                    if let next = moment.next {
                        Text("Up next · \(next.name) by \(next.by)")
                    }
                    #if !os(tvOS)
                    Button("Check this frame") { playback.lookup() }
                        .buttonStyle(StationButton(compact: true))
                        .padding(.top, 2)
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

#if os(iOS)
/// Uses AVPlayerViewController directly so Picture in Picture and AirPlay work natively.
private struct MobileVideoPlayer: UIViewControllerRepresentable {
    @ObservedObject var playback: Playback

    final class Coordinator: NSObject, AVPlayerViewControllerDelegate {
        let playback: Playback
        init(playback: Playback) { self.playback = playback }

        func playerViewControllerWillStartPictureInPicture(_ playerViewController: AVPlayerViewController) {
            let playback = self.playback
            Task { @MainActor in playback.isPiPActive = true }
        }
        func playerViewController(_ playerViewController: AVPlayerViewController,
                                  failedToStartPictureInPictureWithError error: any Error) {
            let playback = self.playback
            Task { @MainActor in playback.isPiPActive = false }
        }
        func playerViewControllerShouldAutomaticallyDismissAtPictureInPictureStart(_ playerViewController: AVPlayerViewController) -> Bool {
            false
        }
        func playerViewControllerDidStopPictureInPicture(_ playerViewController: AVPlayerViewController) {
            let playback = self.playback
            Task { @MainActor in playback.isPiPActive = false }
        }
        func playerViewController(
            _ playerViewController: AVPlayerViewController,
            restoreUserInterfaceForPictureInPictureStopWithCompletionHandler completionHandler: @escaping (Bool) -> Void
        ) {
            completionHandler(true)
        }
    }

    func makeCoordinator() -> Coordinator { Coordinator(playback: playback) }

    func makeUIViewController(context: Context) -> AVPlayerViewController {
        let controller = AVPlayerViewController()
        controller.player = playback.player
        controller.delegate = context.coordinator
        controller.allowsPictureInPicturePlayback = true
        controller.canStartPictureInPictureAutomaticallyFromInline = true
        controller.entersFullScreenWhenPlaybackBegins = false
        controller.updatesNowPlayingInfoCenter = false
        controller.showsPlaybackControls = true
        return controller
    }

    func updateUIViewController(_ controller: AVPlayerViewController, context: Context) {
        if controller.player !== playback.player {
            controller.player = playback.player
        }
    }

    static func dismantleUIViewController(_ controller: AVPlayerViewController, coordinator: Coordinator) {
        controller.delegate = nil
        controller.player = nil
    }
}
#endif

#if os(macOS)
private struct WindowFloatController: NSViewRepresentable {
    let floating: Bool
    func makeNSView(context: Context) -> NSView {
        let view = NSView()
        Task { @MainActor in
            view.window?.level = floating ? .floating : .normal
        }
        return view
    }
    func updateNSView(_ nsView: NSView, context: Context) {
        Task { @MainActor in
            nsView.window?.level = floating ? .floating : .normal
        }
    }
}
#endif

#if os(tvOS)
/// The system controls keep remote navigation, audio tracks and accessibility intact.
struct TelevisionPlayer: UIViewControllerRepresentable {
    @ObservedObject var playback: Playback
    @ObservedObject var model: StationModel
    var onSwitchChannel: ((Channel) -> Void)?

    final class Coordinator {
        var channel: Channel
        init(channel: Channel) { self.channel = channel }
    }

    func makeCoordinator() -> Coordinator {
        Coordinator(channel: playback.channel)
    }

    func makeUIViewController(context: Context) -> AVPlayerViewController {
        makePlayerController()
    }

    func makePlayerController() -> AVPlayerViewController {
        let controller = AVPlayerViewController()
        controller.player = playback.player
        configureTabs(on: controller)
        return controller
    }

    private func configureTabs(on controller: AVPlayerViewController) {
        playback.updateExternalMetadata(programme: model.guide.current(playback.channel, at: model.now))
        var tabs: [UIViewController] = []
        if playback.channel == .walls {
            let artist = UIHostingController(rootView: TelevisionCredit(playback: playback))
            artist.title = "Artist"
            artist.preferredContentSize = CGSize(width: 1440, height: 280)
            artist.view.backgroundColor = .clear
            tabs.append(artist)
        }
        let schedule = UIHostingController(
            rootView: TelevisionScheduleTab(playback: playback, model: model, onSwitchChannel: onSwitchChannel)
        )
        schedule.title = "Up Next"
        schedule.preferredContentSize = CGSize(width: 1440, height: 260)
        schedule.view.backgroundColor = .clear
        tabs.append(schedule)
        controller.customInfoViewControllers = tabs
    }

    func updateUIViewController(_ controller: AVPlayerViewController, context: Context) {
        if controller.player !== playback.player { controller.player = playback.player }
        if context.coordinator.channel != playback.channel {
            context.coordinator.channel = playback.channel
            configureTabs(on: controller)
        }
    }

    static func dismantleUIViewController(_ controller: AVPlayerViewController, coordinator: Coordinator) {
        controller.player = nil
        controller.customInfoViewControllers = []
    }
}

private struct TelevisionCredit: View {
    @ObservedObject var playback: Playback
    @State private var copied = false
    var body: some View {
        HStack(spacing: 40) {
            if playback.credit == .hidden {
                Text("Find the artist behind the work on screen. You can pause to pick a frame.")
            } else {
                CreditDetails(playback: playback, copied: $copied).lineLimit(3)
            }
            Spacer()
            VStack(spacing: 14) {
                Button("Identify this frame") { playback.lookup() }
                    .disabled(playback.phase != .ready || playback.credit == .loading)
                    .accessibilityIdentifier("identify-frame")
                Button(playback.autoIdentify ? "Auto-ID: On" : "Auto-ID: Off") {
                    playback.setAutoIdentify(!playback.autoIdentify)
                }
            }
        }
        .foregroundStyle(Color.paper)
        .padding(36)
        .onDisappear { playback.clearCredit() }
    }
}

private struct TelevisionScheduleTab: View {
    @ObservedObject var playback: Playback
    @ObservedObject var model: StationModel
    var onSwitchChannel: ((Channel) -> Void)?

    var body: some View {
        HStack(spacing: 40) {
            VStack(alignment: .leading, spacing: 10) {
                Kicker("On now · \(playback.channel.name)", tint: playback.channel == .office ? .gold : .surf)
                Text(model.guide.current(playback.channel, at: model.now)?.title ?? playback.channel.description)
                    .font(.title3.bold())
                if let next = model.guide.next(playback.channel, at: model.now) {
                    Text("Next at \(next.start.formatted(date: .omitted, time: .shortened)): \(next.title)")
                        .foregroundStyle(Color.silver)
                }
            }
            Spacer()
            HStack(spacing: 18) {
                if let onSwitchChannel {
                    Button("Switch to \(playback.channel.other.shortName)") {
                        onSwitchChannel(playback.channel.other)
                    }
                }
                Menu("Sleep: \(playback.sleepOption.label)") {
                    Button("Off") { playback.setSleepTimer(.off) }
                    Button("15 min") { playback.setSleepTimer(.minutes(15)) }
                    Button("30 min") { playback.setSleepTimer(.minutes(30)) }
                    Button("60 min") { playback.setSleepTimer(.minutes(60)) }
                }
            }
        }
        .foregroundStyle(Color.paper)
        .padding(36)
    }
}
#endif
