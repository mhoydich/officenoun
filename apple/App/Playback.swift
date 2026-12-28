import AVFoundation
import Combine
import Foundation

/// One item per viewing session. A guide outage must never gate tuning in.
@MainActor
final class Playback: ObservableObject {
    enum Phase: Equatable { case tuning, ready, suspended, stalled, failed }
    @Published private(set) var player = AVPlayer()
    @Published private(set) var phase: Phase = .tuning
    @Published private(set) var credit: Piece?
    @Published private(set) var lookingUp = false
    @Published private(set) var missingCredit = false
    private var creditTask: Task<Void, Never>?
    #if os(iOS) || os(tvOS)
    private var ownsAudioSession = false
    #endif
    private let service: BroadcastService
    private let channel: Channel

    init(channel: Channel, service: BroadcastService) {
        self.channel = channel
        self.service = service
    }

    private func start() {
        stop()
        phase = .tuning
        // Replacing the item cannot recover a player which has itself failed.
        if player.status == .failed { player = AVPlayer() }
        player.allowsExternalPlayback = true
        #if os(iOS) || os(tvOS)
        do {
            let audio = AVAudioSession.sharedInstance()
            try audio.setCategory(.playback, mode: .moviePlayback)
            try audio.setActive(true)
            ownsAudioSession = true
        } catch {
            phase = .failed
            return
        }
        #endif
        let item = AVPlayerItem(url: channel.stream)
        #if os(tvOS)
        let title = AVMutableMetadataItem()
        title.identifier = .commonIdentifierTitle
        title.value = channel.name as NSString
        title.extendedLanguageTag = "en"
        let information = AVMutableMetadataItem()
        information.identifier = .commonIdentifierDescription
        information.value = channel.description as NSString
        information.extendedLanguageTag = "en"
        item.externalMetadata = [title, information]
        #endif
        player.replaceCurrentItem(with: item)
        player.play()
    }

    func monitor() async {
        guard !Task.isCancelled else { return }
        start()
        guard let item = player.currentItem else { return }
        var waitingSince = ContinuousClock.now
        var hasPlayed = false
        while !Task.isCancelled && item === player.currentItem {
            if item.status == .failed || player.status == .failed {
                stop()
                phase = .failed
                return
            }
            if player.timeControlStatus == .playing {
                hasPlayed = true
                waitingSince = .now
                if phase != .ready { phase = .ready }
            } else if player.timeControlStatus == .paused && hasPlayed {
                // Pausing with the system controls isn't a network failure.
                waitingSince = .now
            } else if waitingSince.duration(to: .now) > .seconds(25) {
                stop()
                phase = .stalled
                return
            }
            do { try await Task.sleep(for: .milliseconds(400)) } catch { return }
        }
    }

    func lookup() {
        clearCredit()
        // An HLS player can be minutes behind the schedule. Never attribute by wall clock.
        guard let date = player.currentItem?.currentDate() else {
            missingCredit = true
            return
        }
        lookingUp = true
        creditTask = Task { [weak self, service] in
            let piece = try? await service.piece(at: date)
            guard !Task.isCancelled, let self else { return }
            self.lookingUp = false
            self.credit = piece
            self.missingCredit = piece == nil
        }
    }

    func clearCredit() {
        creditTask?.cancel()
        creditTask = nil
        credit = nil
        lookingUp = false
        missingCredit = false
    }

    func suspend() {
        guard player.currentItem != nil else { return }
        // Don't start audio on a return to the app if the viewer had paused.
        phase = phase == .ready && player.timeControlStatus == .paused ? .suspended : .tuning
        stop()
    }

    func prepareRetry() {
        guard player.currentItem == nil else { return }
        phase = .tuning
    }

    func stop() {
        clearCredit()
        player.pause()
        player.replaceCurrentItem(with: nil)
        #if os(iOS) || os(tvOS)
        guard ownsAudioSession else { return }
        ownsAudioSession = false
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        #endif
    }
}
