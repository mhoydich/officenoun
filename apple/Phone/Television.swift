import AVKit
import SwiftUI

/// The channel, held a minute behind the clock, so it always shows the picture you were just standing in front of.
@MainActor @Observable
final class Broadcast {
    static let stream = URL(string: "https://walls-tv.officenoun.pages.dev/walls.m3u8")!
    let player = AVPlayer()
    /// What time it is for everybody, which isn't always what this phone says.
    @ObservationIgnored var clock: () -> Date = Date.init
    private(set) var on = false
    private(set) var trouble = false

    /// Stays with it until the task is cancelled, and tunes in again if the picture goes.
    func stayTuned() async {
        var tries = 0
        while !Task.isCancelled {
            on = false
            let item = AVPlayerItem(url: Self.stream)
            player.replaceCurrentItem(with: item)
            if await ready(item) {
                await catchUp(item)
                if await watch(item) { tries = 0 }
            }
            guard !Task.isCancelled else { break }
            tries += 1
            trouble = tries > 1
            try? await Task.sleep(for: .seconds(min(10, 1 << tries)))
        }
        player.pause()
        player.replaceCurrentItem(with: nil)
        on = false
    }

    /// The phone stops the picture by itself, for a lock, a call or a pulled headphone, and there's no play button here.
    /// Come back or touch it and it's going again, a minute behind the clock.
    func carryOn() async {
        guard let item = player.currentItem, item.status == .readyToPlay, player.timeControlStatus == .paused else { return }
        await catchUp(item)
    }

    private func catchUp(_ item: AVPlayerItem) async {
        _ = await item.seek(to: clock().addingTimeInterval(-Round.delay))
        player.play()
    }

    private func ready(_ item: AVPlayerItem) async -> Bool {
        for _ in 0..<150 where item.status == .unknown && !Task.isCancelled { try? await Task.sleep(for: .milliseconds(100)) }
        return item.status == .readyToPlay && !Task.isCancelled
    }

    /// True if there was a picture at all. Waiting is fine for a while; paused is somebody's choice.
    private func watch(_ item: AVPlayerItem) async -> Bool {
        var waiting = 0.0, seen = false
        while !Task.isCancelled, item.status != .failed, player.status != .failed, waiting < 15 {
            switch player.timeControlStatus {
            case .playing:
                waiting = 0
                seen = true
                trouble = false
                if !on { on = true }
            case .paused: waiting = 0
            default: waiting += 0.3
            }
            try? await Task.sleep(for: .milliseconds(300))
        }
        return seen
    }
}

#if os(iOS)
struct Television: View {
    let museum: Museum
    let senses: Senses
    let sounding: Bool
    let onSound: () -> Void
    let onClose: () -> Void
    @Binding var floating: Bool
    @State private var channel = Broadcast()
    @State private var controls = true
    @State private var hiding: Task<Void, Never>?

    var body: some View {
        ZStack {
            Color.black
            Warming(museum: museum, senses: senses).opacity(channel.on ? 0 : 1)
            Screen(player: channel.player, floating: $floating).opacity(channel.on ? 1 : 0)
            if channel.trouble {
                Text("no picture. i’ll keep trying.").font(Look.medium(20)).foregroundStyle(Look.cream).padding(20).background(.black.opacity(0.6))
            }
            buttons.opacity(controls ? 1 : 0).allowsHitTesting(controls)
        }
        .ignoresSafeArea()
        .contentShape(Rectangle())
        .onTapGesture {
            show(!controls)
            Task { await channel.carryOn() }
        }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.didBecomeActiveNotification)) { _ in Task { await channel.carryOn() } }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification)) { note in
            guard note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt == AVAudioSession.InterruptionType.ended.rawValue else { return }
            Task { await channel.carryOn() }
        }
        .animation(.easeOut(duration: 0.5), value: channel.on)
        .persistentSystemOverlays(controls ? .automatic : .hidden)
        .statusBarHidden()
        .task {
            show(true)
            channel.clock = { [museum] in museum.time }
            channel.player.isMuted = !sounding
            channel.player.allowsExternalPlayback = true
            try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback, options: sounding ? [] : .mixWithOthers)
            await channel.stayTuned()
        }
        .onChange(of: sounding) {
            channel.player.isMuted = !sounding
            try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback, options: sounding ? [] : .mixWithOthers)
            show(true)
            Task { await channel.carryOn() } // it was stopped if you put some music on, and there's no need to stay stopped
        }
    }

    private var buttons: some View {
        HStack(spacing: 6) {
            Button(action: onClose) { Image(systemName: "xmark").frame(width: 48, height: 48) }.accessibilityLabel("Back to the room")
            Spacer()
            Button(action: onSound) { Image(systemName: sounding ? "speaker.wave.2.fill" : "speaker.slash.fill").frame(width: 48, height: 48) }
                .accessibilityLabel(sounding ? "Turn the sound off" : "Turn the sound on")
            AirPlay().frame(width: 48, height: 48).accessibilityLabel("AirPlay")
        }
        .buttonStyle(.plain)
        .font(.system(size: 18, weight: .semibold))
        .foregroundStyle(Look.cream)
        .padding(.horizontal, 24)
        .padding(.top, 14)
        .safeAreaPadding(.horizontal)
        .frame(maxHeight: .infinity, alignment: .top)
        .background(alignment: .top) { LinearGradient(colors: [.black.opacity(0.65), .clear], startPoint: .top, endPoint: .bottom).frame(height: 110).allowsHitTesting(false) }
    }

    private func show(_ on: Bool) {
        withAnimation(.easeOut(duration: 0.25)) { controls = on }
        hiding?.cancel()
        guard on, !UIAccessibility.isVoiceOverRunning else { return }
        hiding = Task {
            try? await Task.sleep(for: .seconds(3.5))
            guard !Task.isCancelled else { return }
            withAnimation(.easeOut(duration: 0.5)) { controls = false }
        }
    }
}

private struct AirPlay: UIViewRepresentable {
    func makeUIView(context: Context) -> AVRoutePickerView {
        let view = AVRoutePickerView()
        view.tintColor = UIColor(Look.cream)
        view.activeTintColor = UIColor(Look.gilt)
        view.prioritizesVideoDevices = true
        return view
    }
    func updateUIView(_ view: AVRoutePickerView, context: Context) {}
}

/// The system's own player with its buttons put away. It brings Picture in Picture and AirPlay with it.
private struct Screen: UIViewControllerRepresentable {
    let player: AVPlayer
    @Binding var floating: Bool

    func makeCoordinator() -> Coordinator { Coordinator(floating: $floating) }
    func makeUIViewController(context: Context) -> AVPlayerViewController {
        let screen = AVPlayerViewController()
        screen.player = player
        screen.showsPlaybackControls = false
        screen.allowsPictureInPicturePlayback = true
        screen.canStartPictureInPictureAutomaticallyFromInline = true
        screen.videoGravity = .resizeAspect
        screen.view.backgroundColor = .clear
        screen.view.isUserInteractionEnabled = false
        screen.delegate = context.coordinator
        return screen
    }
    func updateUIViewController(_ screen: AVPlayerViewController, context: Context) {}
    static func dismantleUIViewController(_ screen: AVPlayerViewController, coordinator: Coordinator) { screen.player = nil }

    final class Coordinator: NSObject, AVPlayerViewControllerDelegate {
        @Binding var floating: Bool
        init(floating: Binding<Bool>) { _floating = floating }
        func playerViewControllerWillStartPictureInPicture(_ screen: AVPlayerViewController) { floating = true }
        func playerViewControllerDidStopPictureInPicture(_ screen: AVPlayerViewController) { floating = false }
        func playerViewController(_ screen: AVPlayerViewController, failedToStartPictureInPictureWithError error: any Error) { floating = false }
        func playerViewController(_ screen: AVPlayerViewController, restoreUserInterfaceForPictureInPictureStopWithCompletionHandler done: @escaping (Bool) -> Void) { done(true) }
    }
}
#endif

/// The film's own room, drawn while the film is on its way, with the picture already hanging in exactly the right place.
struct Warming: View {
    let museum: Museum
    let senses: Senses
    var body: some View {
        GeometryReader { space in
            let scale = min(space.size.width / 1280, space.size.height / 720)
            let left = (space.size.width - 1280 * scale) / 2, top = (space.size.height - 720 * scale) / 2
            if let picture = museum.gallery?.picture(at: museum.owlStop) {
                let box = Self.box(picture)
                ZStack(alignment: .topLeading) {
                    Look.color(Look.wall(picture.kind) * 0.34)
                    Rectangle().fill(Look.boards).frame(height: 136 * scale).offset(y: 584 * scale)
                    Frame(picture: picture, museum: museum, senses: senses, lit: false, size: CGSize(width: box.width * scale, height: box.height * scale))
                        .frame(width: (box.width + 28) * scale, height: (box.height + 28) * scale)
                        .offset(x: (box.minX - 14) * scale, y: (box.minY - 14) * scale)
                }
                .frame(width: 1280 * scale, height: 720 * scale, alignment: .topLeading)
                .clipped()
                .offset(x: left, y: top)
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    /// Where the film hangs a picture in its 1280 by 720 frame, worked out the way renderer/wall.py does.
    static func box(_ picture: Picture) -> CGRect {
        let w = Double(picture.width), h = Double(picture.height), k = min(640 / w, 452 / h)
        let wide = (w * k / 2).rounded() * 2, tall = (h * k / 2).rounded() * 2
        return CGRect(x: 402 - (wide / 2).rounded(.down), y: 300 - (tall / 2).rounded(.down), width: wide, height: tall)
    }
}
