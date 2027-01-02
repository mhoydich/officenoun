import CoreGraphics
import Foundation
#if canImport(MediaPlayer) && !STATION_RENDER
import MediaPlayer
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

/// Publishes live broadcast details to Control Center, Lock Screen and media keys.
@MainActor
final class NowPlayingBridge {
    private var commandTargets: [(MPRemoteCommand, Any)] = []
    private(set) var isActive = false

    func configure(
        onPlay: @escaping @MainActor () -> Void,
        onPause: @escaping @MainActor () -> Void,
        onToggle: @escaping @MainActor () -> Void,
        onSwitchChannel: @escaping @MainActor () -> Void
    ) {
        teardown()
        let center = MPRemoteCommandCenter.shared()
        let commands: [(MPRemoteCommand, @MainActor () -> Void)] = [
            (center.playCommand, onPlay),
            (center.pauseCommand, onPause),
            (center.togglePlayPauseCommand, onToggle),
            (center.nextTrackCommand, onSwitchChannel),
            (center.previousTrackCommand, onSwitchChannel),
        ]
        for (command, action) in commands {
            command.isEnabled = true
            let token = command.addTarget { @Sendable _ in
                Task { @MainActor in action() }
                return .success
            }
            commandTargets.append((command, token))
        }
        isActive = true
    }

    func update(
        channel: Channel,
        programme: Programme?,
        piece: Piece?,
        isPlaying: Bool,
        artwork: CGImage?
    ) {
        guard isActive else { return }
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: piece?.name ?? programme?.title ?? channel.name,
            MPMediaItemPropertyArtist: piece.map { "\($0.by) · \(channel.name)" } ?? "\(channel.name) · Office Noun",
            MPMediaItemPropertyAlbumTitle: "Office Noun · Channel \(channel.number)",
            MPNowPlayingInfoPropertyIsLiveStream: true,
            MPNowPlayingInfoPropertyPlaybackRate: isPlaying ? 1.0 : 0.0,
            MPNowPlayingInfoPropertyDefaultPlaybackRate: 1.0,
        ]
        if let artwork {
            let size = CGSize(width: artwork.width, height: artwork.height)
            #if canImport(UIKit)
            let image = UIImage(cgImage: artwork)
            info[MPMediaItemPropertyArtwork] = MPMediaItemArtwork(boundsSize: size) { @Sendable _ in image }
            #elseif canImport(AppKit)
            let image = NSImage(cgImage: artwork, size: size)
            info[MPMediaItemPropertyArtwork] = MPMediaItemArtwork(boundsSize: size) { @Sendable _ in image }
            #endif
        }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
        #if os(macOS)
        MPNowPlayingInfoCenter.default().playbackState = isPlaying ? .playing : .paused
        #endif
    }

    func teardown() {
        for (command, token) in commandTargets {
            command.removeTarget(token)
        }
        commandTargets.removeAll()
        if isActive {
            MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
            #if os(macOS)
            MPNowPlayingInfoCenter.default().playbackState = .stopped
            #endif
            isActive = false
        }
    }
}
#else
@MainActor
final class NowPlayingBridge {
    let isActive = false
    func configure(
        onPlay: @escaping @MainActor () -> Void,
        onPause: @escaping @MainActor () -> Void,
        onToggle: @escaping @MainActor () -> Void,
        onSwitchChannel: @escaping @MainActor () -> Void
    ) {}

    func update(
        channel: Channel,
        programme: Programme?,
        piece: Piece?,
        isPlaying: Bool,
        artwork: CGImage?
    ) {}

    func teardown() {}
}
#endif
