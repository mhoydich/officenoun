import AVKit
import SwiftUI

/// Whichever channel's on. The Walls is held a minute behind the clock, so it always shows the picture you were just standing in front of. The Office is whatever they're showing.
@MainActor @Observable
final class Broadcast {
    /// Nobody's got one until they turn it on.
    @ObservationIgnored private(set) lazy var player = AVPlayer()
    /// What time it is for everybody, which isn't always what this phone says.
    @ObservationIgnored var clock: () -> Date = Date.init
    private(set) var on = false
    private(set) var trouble = false
    @ObservationIgnored private var channel = Channel.walls

    /// Stays with it until the task is cancelled, and tunes in again if the picture goes.
    func stayTuned(to channel: Channel = .walls) async {
        self.channel = channel
        trouble = false
        var tries = 0, item: AVPlayerItem?
        while !Task.isCancelled {
            on = false
            let next = AVPlayerItem(url: channel.stream)
            item = next
            player.replaceCurrentItem(with: next)
            if await ready(next) {
                await start(next)
                if await watch(next) { tries = 0 }
            }
            guard !Task.isCancelled else { break }
            tries += 1
            trouble = tries > 1
            try? await Task.sleep(for: .seconds(min(10, 1 << tries)))
        }
        // Somebody may have turned over already, and then it's not ours to switch off.
        guard player.currentItem === item else { return }
        player.pause()
        player.replaceCurrentItem(with: nil)
        on = false
    }

    /// The phone stops the picture by itself, for a lock, a call or a pulled headphone, and there's no play button here.
    /// Come back or touch it and it's going again, where everybody else has got to.
    func carryOn() async {
        guard let item = player.currentItem, item.status == .readyToPlay, player.timeControlStatus == .paused else { return }
        if channel == .office { _ = await item.seek(to: .positiveInfinity) }
        await start(item)
    }

    private func start(_ item: AVPlayerItem) async {
        if channel == .walls { _ = await item.seek(to: clock().addingTimeInterval(-Round.delay)) }
        guard player.currentItem === item else { return }
        player.play()
    }

    private func ready(_ item: AVPlayerItem) async -> Bool {
        for _ in 0..<150 where item.status == .unknown && !Task.isCancelled { try? await Task.sleep(for: .milliseconds(100)) }
        return item.status == .readyToPlay && !Task.isCancelled
    }

    /// True if there was a picture at all. Waiting is fine for a while; paused is somebody's choice.
    private func watch(_ item: AVPlayerItem) async -> Bool {
        var waiting = 0.0, seen = false
        while !Task.isCancelled, player.currentItem === item, item.status != .failed, player.status != .failed, waiting < 15 {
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
/// Both channels, if this copy's got both. Push the picture sideways and there's the other one behind it, or there's a dial at the top.
struct Television: View {
    let museum: Museum
    let senses: Senses
    let lobby: Lobby
    let sounding: Bool
    let onSound: () -> Void
    let onClose: () -> Void
    @Binding var channel: Channel
    @Binding var floating: Bool
    @State private var broadcast = Broadcast()
    @State private var controls = true
    @State private var hiding: Task<Void, Never>?
    /// How far you've pushed it, and whether it's between channels.
    @State private var push: CGFloat = 0
    @GestureState private var pushing = false
    @State private var snowing = false
    @State private var turning: Task<Void, Never>?

    var body: some View {
        // The picture goes right to the edges, so somebody outside it has to say where the camera is.
        GeometryReader { phone in set(under: phone.safeAreaInsets.top, beside: phone.safeAreaInsets.trailing) }
    }

    private func set(under camera: CGFloat, beside: CGFloat) -> some View {
        GeometryReader { space in
            ZStack {
                Color.black
                if !museum.still, snowing || push != 0 { Snow() }
                ZStack {
                    Group { if channel == .walls { Warming(museum: museum, senses: senses) } else { Bars() } }.opacity(broadcast.on ? 0 : 1)
                    Screen(player: broadcast.player, floating: $floating).opacity(broadcast.on ? 1 : 0)
                }
                .offset(x: push)
                .opacity(snowing ? 0 : 1)
                if broadcast.trouble {
                    Text("no picture. i’ll keep trying.").font(Look.medium(20)).foregroundStyle(Look.cream).padding(20).background(.black.opacity(0.6))
                }
                Group {
                    listing
                    buttons(space.size.width > space.size.height, camera).padding(.trailing, space.size.width > space.size.height ? 0 : beside)
                }
                .opacity(controls ? 1 : 0)
                .allowsHitTesting(controls)
            }
            .contentShape(Rectangle())
            .onTapGesture {
                show(!controls)
                Task { await broadcast.carryOn() }
            }
            .gesture(DragGesture(minimumDistance: 18).updating($pushing) { _, on, _ in on = true }.onChanged { shove($0.translation.width) }.onEnded { letGo($0, space.size.width) })
        }
        .ignoresSafeArea()
        .onChange(of: pushing) { if !pushing, push != 0, turning == nil { withAnimation(.spring(response: 0.36, dampingFraction: 0.86)) { push = 0 } } }
        .onReceive(NotificationCenter.default.publisher(for: UIApplication.didBecomeActiveNotification)) { _ in Task { await broadcast.carryOn() } }
        .onReceive(NotificationCenter.default.publisher(for: AVAudioSession.interruptionNotification)) { note in
            guard note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt == AVAudioSession.InterruptionType.ended.rawValue else { return }
            Task { await broadcast.carryOn() }
        }
        .animation(.easeOut(duration: 0.5), value: broadcast.on)
        .persistentSystemOverlays(controls ? .automatic : .hidden)
        .statusBarHidden()
        .task {
            show(true)
            broadcast.clock = { [museum] in museum.time }
            broadcast.player.isMuted = !sounding
            broadcast.player.allowsExternalPlayback = true
            try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback, options: sounding ? [] : .mixWithOthers)
            await lobby.keepUp() // so it's right about what's on
        }
        .task(id: channel) { await broadcast.stayTuned(to: channel) }
        .onChange(of: sounding) {
            broadcast.player.isMuted = !sounding
            try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .moviePlayback, options: sounding ? [] : .mixWithOthers)
            show(true)
            Task { await broadcast.carryOn() } // it was stopped if you put some music on, and there's no need to stay stopped
        }
    }

    // MARK: Turning over

    private var both: Bool { lobby.channels.count > 1 }

    private func shove(_ by: CGFloat) {
        guard both, !museum.still, !snowing else { return }
        push = by
    }

    /// There are only two, so either way's the other one.
    private func letGo(_ move: DragGesture.Value, _ wide: CGFloat) {
        let thrown = move.predictedEndTranslation.width
        guard both, abs(thrown) > max(120, wide * 0.3), abs(thrown) > abs(move.predictedEndTranslation.height) else {
            return withAnimation(.spring(response: 0.36, dampingFraction: 0.86)) { push = 0 }
        }
        turn(to: channel.other, off: thrown < 0 ? -wide : wide)
    }

    private func turn(to next: Channel, off: CGFloat = 0) {
        show(true)
        guard next != channel else { return }
        senses.dial()
        turning?.cancel()
        turning = Task {
            guard !museum.still else { turning = nil; return withAnimation(.easeInOut(duration: 0.3)) { channel = next } }
            if off != 0 {
                withAnimation(.easeOut(duration: 0.18)) { push = off }
                try? await Task.sleep(for: .seconds(0.16))
            }
            (snowing, push, channel) = (true, 0, next)
            try? await Task.sleep(for: .seconds(0.3))
            guard !Task.isCancelled else { return }
            withAnimation(.easeOut(duration: 0.25)) { snowing = false }
            turning = nil
        }
    }

    // MARK: What's round the edge

    /// On its side, the dial's at the end of the wall where they never hang anything, because nothing goes over a picture. Upright the picture's a long way down, so it's in the middle, under the camera.
    private func buttons(_ sideways: Bool, _ camera: CGFloat) -> some View {
        let top = sideways && !Doorman.big ? 14 : max(14, camera)
        return HStack(spacing: 6) {
            Button(action: onClose) { Image(systemName: "xmark").frame(width: 48, height: 48).contentShape(Rectangle()) }.accessibilityLabel("Back to the room")
            Spacer(minLength: 0)
            if both, sideways { dial(true).padding(.trailing, 8) }
            Button(action: onSound) { Image(systemName: sounding ? "speaker.wave.2.fill" : "speaker.slash.fill").frame(width: 48, height: 48).contentShape(Rectangle()) }
                .accessibilityLabel(sounding ? "Turn the sound off" : "Turn the sound on")
            AirPlay().frame(width: 48, height: 48).accessibilityLabel("AirPlay")
        }
        .overlay {
            // The names go if there isn't the room for them.
            if both, !sideways { ViewThatFits(in: .horizontal) { dial(true); dial(false) }.padding(.leading, 54).padding(.trailing, 108) }
        }
        .buttonStyle(.plain)
        .font(.system(size: 18, weight: .semibold))
        .foregroundStyle(Look.cream)
        .padding(.horizontal, 24)
        .padding(.top, top)
        .safeAreaPadding(.horizontal)
        .frame(maxHeight: .infinity, alignment: .top)
        .background(alignment: .top) { LinearGradient(colors: [.black.opacity(0.65), .clear], startPoint: .top, endPoint: .bottom).frame(height: top + 96).allowsHitTesting(false) }
    }

    private func dial(_ named: Bool) -> some View {
        HStack(spacing: 2) {
            ForEach(lobby.channels) { each in
                let on = each == channel
                Button { turn(to: each) } label: {
                    HStack(spacing: 6) {
                        Text(each.number).font(.custom("Jost-Bold", fixedSize: 15)).monospacedDigit()
                        if named { Text(each.name.lowercased()).font(.custom("Jost-Medium", fixedSize: 15)) }
                    }
                    .foregroundStyle(on ? Look.ink : Look.cream)
                    .padding(.horizontal, 12)
                    .frame(height: 32)
                    .background { if on { Capsule(style: .circular).fill(Look.cream) } }
                    .frame(minWidth: 44, minHeight: 48)
                    .contentShape(Rectangle())
                }
                .fixedSize()
                .accessibilityLabel("Channel \(each == .office ? "one" : "two"), \(each.name)")
                .accessibilityAddTraits(on ? .isSelected : [])
            }
        }
        .padding(.horizontal, 3)
        .background { Capsule(style: .circular).fill(.black.opacity(0.45)).overlay { Capsule(style: .circular).strokeBorder(Look.cream.opacity(0.18), lineWidth: 1) }.frame(height: 38) }
        .animation(museum.still ? nil : .spring(response: 0.3, dampingFraction: 0.8), value: channel)
    }

    /// What's on, and what's after it. The Walls has a label of its own by every picture, and there's no need to say it twice.
    private var listing: some View {
        TimelineView(.periodic(from: .now, by: 1)) { _ in
            let showing = lobby.showing(channel, at: lobby.now)
            if channel == .office, let title = showing.title {
                VStack(alignment: .leading, spacing: 1) {
                    Text(title).font(Look.bold(22)).lineLimit(2)
                    if let next = showing.next { Text("then " + next + (showing.nextAt.map { ", at " + TimeCard.time($0) } ?? "")).font(Look.medium(15, .subheadline)).foregroundStyle(Look.cream.opacity(0.8)).lineLimit(2) }
                }
                .dynamicTypeSize(...DynamicTypeSize.accessibility1)
                .frame(maxWidth: 560, alignment: .leading)
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityElement(children: .combine)
                .padding(.horizontal, 34)
                .padding(.bottom, 26)
                .safeAreaPadding(.horizontal)
                .background(alignment: .bottom) { LinearGradient(colors: [.clear, .black.opacity(0.75)], startPoint: .top, endPoint: .bottom).frame(height: 170).allowsHitTesting(false) }
            }
        }
        .foregroundStyle(Look.cream)
        .frame(maxHeight: .infinity, alignment: .bottom)
        .allowsHitTesting(false)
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

/// Between one channel and the other.
private struct Snow: View {
    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 24)) { time in
            let beat = Int(time.date.timeIntervalSinceReferenceDate * 24)
            if let plaster = Look.plaster {
                Image(decorative: plaster, scale: 0.5).resizable(resizingMode: .tile).interpolation(.none)
                    .padding(-320)
                    .offset(x: CGFloat(beat * 137 % 320) - 160, y: CGFloat(beat * 211 % 320) - 160)
                    .contrast(1.9).brightness(-0.12)
            }
        }
        .clipped()
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// While channel one's warming up. It's the same shape the film will be.
private struct Bars: View {
    var body: some View { TestCard().aspectRatio(16 / 9, contentMode: .fit).frame(maxWidth: .infinity, maxHeight: .infinity).allowsHitTesting(false).accessibilityHidden(true) }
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
                    Look.color(Look.wall(picture) * 0.34)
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
