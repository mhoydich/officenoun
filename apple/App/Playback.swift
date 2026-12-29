import AVFoundation
import Combine
import Foundation

/// One item per viewing session. A guide outage must never gate tuning in.
@MainActor
final class Playback: ObservableObject {
    enum Phase: Equatable {
        case tuning
        case ready
        case reconnecting(Int)
        case suspended
        case stalled
        case failed
    }

    enum Credit: Equatable {
        case hidden, loading, selection(WallMoment), missingTimestamp, unavailable
    }

    @Published private(set) var player = AVPlayer()
    @Published private(set) var phase: Phase = .tuning
    @Published private(set) var credit: Credit = .hidden
    @Published private(set) var channel: Channel
    @Published private(set) var isMuted = false
    @Published private(set) var isPaused = false
    @Published private(set) var isExternalPlaybackActive = false
    @Published private(set) var lagSeconds: Int?
    @Published private(set) var autoIdentify = false
    @Published private(set) var sleepOption: SleepOption = .off
    @Published private(set) var sleepRemaining: Int?
    @Published private(set) var sleptNotice: String?

    var isPiPActive = false
    var autoReconnect = true
    var onSleepTriggered: (() -> Void)?

    /// iOS pauses the player by itself when the phone is locked or a call comes in. Only the viewer's own pause should last.
    private var viewerPaused = false
    private var pausedAt: ContinuousClock.Instant?
    private var interrupted = false
    var isInFront = true { didSet { if !isInFront { forgiveRecentPause() } } }
    #if os(iOS)
    private var interruptionObserver: NSObjectProtocol?
    #endif

    private var monitorTask: Task<Void, Never>?
    private var creditTask: Task<Void, Never>?
    private var sleepTask: Task<Void, Never>?
    private var sleepDeadline: Date?
    private var lastAutoCreditSecond: Int?
    private var stallObserver: NSObjectProtocol?
    private var failObserver: NSObjectProtocol?
    private var stalledFlag = false
    private var failedFlag = false
    private var maxReconnectAttempts = 3

    #if os(iOS) || os(tvOS)
    private var ownsAudioSession = false
    #endif
    private let service: BroadcastService

    init(channel: Channel, service: BroadcastService) {
        self.channel = channel
        self.service = service
    }

    var activePiece: Piece? {
        if case .selection(let moment) = credit { return moment.now }
        return nil
    }

    var isLiveOrRecovering: Bool {
        switch phase {
        case .tuning, .ready, .reconnecting: true
        case .suspended, .stalled, .failed: false
        }
    }

    var sleepBadgeText: String? {
        guard let remaining = sleepRemaining, remaining > 0 else { return nil }
        let mins = remaining / 60
        let secs = remaining % 60
        if mins >= 60 {
            return String(format: "%dh %02dm", mins / 60, mins % 60)
        }
        return String(format: "%d:%02d", mins, secs)
    }

    private func clearItemObservers() {
        if let stallObserver { NotificationCenter.default.removeObserver(stallObserver) }
        if let failObserver { NotificationCenter.default.removeObserver(failObserver) }
        stallObserver = nil
        failObserver = nil
        stalledFlag = false
        failedFlag = false
    }

    private func attachItemObservers(to item: AVPlayerItem) {
        clearItemObservers()
        stallObserver = NotificationCenter.default.addObserver(
            forName: AVPlayerItem.playbackStalledNotification,
            object: item,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in self?.stalledFlag = true }
        }
        failObserver = NotificationCenter.default.addObserver(
            forName: AVPlayerItem.failedToPlayToEndTimeNotification,
            object: item,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in self?.failedFlag = true }
        }
    }

    /// Owned here instead of by a view's `.task`, which ends whenever AVKit's full screen covers the view.
    /// Starts at once: one hop later, AVKit opens with its controls over the picture.
    func tune() {
        monitorTask?.cancel()
        #if os(iOS)
        watchInterruptions()
        #endif
        if let sleepDeadline, sleepDeadline <= Date() { return suspendForSleep() }
        start()
        monitorTask = Task { [weak self] in await self?.monitor(started: true) }
    }

    func close() {
        monitorTask?.cancel()
        monitorTask = nil
        #if os(iOS)
        if let interruptionObserver { NotificationCenter.default.removeObserver(interruptionObserver) }
        interruptionObserver = nil
        #endif
        stop()
    }

    private func forgetPause() {
        viewerPaused = false
        pausedAt = nil
        interrupted = false
    }

    /// iOS pauses the player a moment before it says why, so a pause from the last second was its own.
    private func forgiveRecentPause() {
        if let pausedAt, pausedAt.duration(to: .now) < .seconds(1) { viewerPaused = false }
    }

    #if os(iOS)
    private func watchInterruptions() {
        guard interruptionObserver == nil else { return }
        interruptionObserver = NotificationCenter.default.addObserver(
            forName: AVAudioSession.interruptionNotification,
            object: nil,
            queue: .main
        ) { [weak self] note in
            let type = (note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt).flatMap(AVAudioSession.InterruptionType.init(rawValue:))
            let options = AVAudioSession.InterruptionOptions(rawValue: note.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt ?? 0)
            Task { @MainActor in self?.interruption(type, mayResume: options.contains(.shouldResume)) }
        }
    }

    private func interruption(_ type: AVAudioSession.InterruptionType?, mayResume: Bool) {
        if type == .began {
            interrupted = true
            forgiveRecentPause()
        } else if type == .ended, interrupted {
            interrupted = false
            guard mayResume, !viewerPaused else { return viewerPaused = true }
            try? AVAudioSession.sharedInstance().setActive(true)
            play()
        }
    }
    #endif

    private func start(reconnectingAttempt: Int? = nil) {
        stop(preserveSleep: true, releaseAudio: false)
        sleptNotice = nil
        phase = reconnectingAttempt.map { .reconnecting($0) } ?? .tuning
        isPaused = false
        forgetPause()
        lagSeconds = nil
        // Replacing the item cannot recover a player which has itself failed.
        if player.status == .failed { player = AVPlayer() }
        player.allowsExternalPlayback = true
        player.isMuted = isMuted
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
        item.preferredForwardBufferDuration = 0
        #if os(tvOS)
        updateExternalMetadata(on: item, programme: nil)
        #endif
        attachItemObservers(to: item)
        player.replaceCurrentItem(with: item)
        player.play()
    }

    #if os(tvOS)
    func updateExternalMetadata(on target: AVPlayerItem? = nil, programme: Programme?) {
        guard let item = target ?? player.currentItem else { return }
        let title = AVMutableMetadataItem()
        title.identifier = .commonIdentifierTitle
        title.value = (programme?.title ?? channel.name) as NSString
        title.extendedLanguageTag = "en"
        let info = AVMutableMetadataItem()
        info.identifier = .commonIdentifierDescription
        info.value = (programme?.summaryText.isEmpty == false ? programme!.summaryText : channel.description) as NSString
        info.extendedLanguageTag = "en"
        item.externalMetadata = [title, info]
    }
    #endif

    func monitor(started: Bool = false) async {
        guard !Task.isCancelled else { return }
        var attempt = 0
        var running = started
        while !Task.isCancelled {
            if !running { start(reconnectingAttempt: attempt == 0 ? nil : attempt) }
            running = false
            guard let item = player.currentItem else { return }
            var waitingSince = ContinuousClock.now
            var hasPlayed = false
            var needsReconnect = false
            var failurePhase: Phase = .failed

            while !Task.isCancelled && item === player.currentItem {
                if item.status == .failed || player.status == .failed || failedFlag {
                    needsReconnect = true
                    failurePhase = .failed
                    break
                }
                isExternalPlaybackActive = player.isExternalPlaybackActive
                if player.timeControlStatus == .playing {
                    hasPlayed = true
                    attempt = 0
                    stalledFlag = false
                    waitingSince = .now
                    if phase != .ready { phase = .ready }
                    if isPaused { isPaused = false; forgetPause() }
                    refreshPlayheadMetrics(for: item)
                } else if player.timeControlStatus == .paused && hasPlayed {
                    // Pausing with the system controls isn't a network failure.
                    waitingSince = .now
                    if !isPaused {
                        isPaused = true
                        pausedAt = .now
                        viewerPaused = isInFront && !interrupted
                    }
                    refreshPlayheadMetrics(for: item)
                } else {
                    let threshold: Duration = stalledFlag ? .seconds(12) : .seconds(25)
                    if waitingSince.duration(to: .now) > threshold {
                        needsReconnect = true
                        failurePhase = .stalled
                        break
                    }
                }
                do { try await Task.sleep(for: .milliseconds(400)) } catch { return }
            }

            if Task.isCancelled || item !== player.currentItem { return }
            if !needsReconnect { return }

            if autoReconnect && attempt < maxReconnectAttempts {
                attempt += 1
                let delaySeconds = min(6, 1 << (attempt - 1))
                phase = .reconnecting(attempt)
                clearItemObservers()
                player.pause()
                player.replaceCurrentItem(with: nil)
                do { try await Task.sleep(for: .seconds(delaySeconds)) } catch { return }
                continue
            } else {
                stop(preserveSleep: true)
                phase = failurePhase
                return
            }
        }
    }

    private func refreshPlayheadMetrics(for item: AVPlayerItem) {
        if let playDate = item.currentDate() {
            // Playing a few segments back is normal: 18 s on The Office, 90 s on The Walls. Count only what is beyond that.
            let normal = item.recommendedTimeOffsetFromLive
            let expected = normal.isNumeric ? normal.seconds : 0
            let delta = max(0, Int((Date().timeIntervalSince(playDate) - expected).rounded()))
            lagSeconds = delta
            if autoIdentify && channel == .walls && phase == .ready && !isPaused {
                let bucket = Int(floor(playDate.timeIntervalSince1970)) / 8
                if lastAutoCreditSecond != bucket {
                    lastAutoCreditSecond = bucket
                    lookup(silentUpdate: true)
                }
            }
        } else {
            lagSeconds = nil
        }
    }

    func switchChannel(to target: Channel) {
        guard target != channel else { return }
        channel = target
        lastAutoCreditSecond = nil
        clearCredit()
        lagSeconds = nil
        phase = .tuning
    }

    func setAutoIdentify(_ enabled: Bool) {
        autoIdentify = enabled
        lastAutoCreditSecond = nil
        if enabled && channel == .walls && phase == .ready {
            lookup()
        } else if !enabled && credit == .loading {
            clearCredit()
        }
    }

    func toggleMute() {
        isMuted.toggle()
        player.isMuted = isMuted
    }

    func togglePlayPause() {
        if player.timeControlStatus == .playing { pause() } else { play() }
    }

    func play() {
        guard player.currentItem != nil else { return }
        forgetPause()
        player.play()
        isPaused = false
    }

    func pause() {
        guard player.currentItem != nil else { return }
        player.pause()
        isPaused = true
        viewerPaused = true
        pausedAt = nil
    }

    func jumpToLive() {
        guard let item = player.currentItem,
              let range = item.seekableTimeRanges.last?.timeRangeValue else { return }
        let liveEdge = CMTimeAdd(range.start, range.duration)
        guard liveEdge.isValid && liveEdge.isNumeric else { return }
        item.seek(to: liveEdge, completionHandler: nil)
        player.play()
    }

    func setSleepTimer(_ option: SleepOption) {
        sleepTask?.cancel()
        sleepTask = nil
        sleepOption = option
        sleptNotice = nil
        let now = Date()
        switch option {
        case .off:
            sleepDeadline = nil
            sleepRemaining = nil
            return
        case .minutes(let mins):
            sleepDeadline = now.addingTimeInterval(Double(max(1, mins) * 60))
        case .endOfProgramme(let end):
            guard end > now else {
                sleepDeadline = nil
                sleepRemaining = nil
                sleepOption = .off
                return
            }
            sleepDeadline = end
        }
        sleepRemaining = max(1, Int(ceil((sleepDeadline ?? now).timeIntervalSince(now))))
        sleepTask = Task { [weak self] in
            while !Task.isCancelled {
                do { try await Task.sleep(for: .seconds(1)) } catch { return }
                guard let self, let deadline = self.sleepDeadline else { return }
                let left = Int(ceil(deadline.timeIntervalSinceNow))
                if left <= 0 {
                    self.suspendForSleep()
                    return
                }
                self.sleepRemaining = left
            }
        }
    }

    func lookup(silentUpdate: Bool = false) {
        if !silentUpdate { clearCredit() }
        guard channel == .walls else { return }
        // An HLS player can be minutes behind the schedule. Never attribute by wall clock.
        guard let date = player.currentItem?.currentDate() else {
            if !silentUpdate { credit = .missingTimestamp }
            return
        }
        if !silentUpdate { credit = .loading }
        creditTask?.cancel()
        creditTask = Task { [weak self, service] in
            let moment = try? await service.moment(at: date)
            guard !Task.isCancelled, let self else { return }
            if let moment {
                self.credit = .selection(moment)
            } else if !silentUpdate {
                self.credit = .unavailable
            }
        }
    }

    func clearCredit() {
        creditTask?.cancel()
        creditTask = nil
        credit = .hidden
        lastAutoCreditSecond = nil
    }

    func suspendForSleep() {
        stop(preserveSleep: false)
        phase = .suspended
        sleptNotice = "Sleep timer ended playback."
        onSleepTriggered?()
    }

    func suspend() {
        // Keep streaming when the viewer popped into Picture in Picture or AirPlay.
        if isPiPActive || player.isExternalPlaybackActive { return }
        guard player.currentItem != nil else { return }
        // Don't start audio on a return to the app if the viewer had paused, or if a call is still going.
        // Don't ask the player: AVKit has already paused it when the phone is locked.
        phase = phase == .ready && (viewerPaused || interrupted) ? .suspended : .tuning
        stop(preserveSleep: true)
    }

    func prepareRetry() {
        guard player.currentItem == nil else { return }
        sleptNotice = nil
        phase = .tuning
    }

    func stop(preserveSleep: Bool = false, releaseAudio: Bool = true) {
        clearCredit()
        clearItemObservers()
        if !preserveSleep {
            sleepTask?.cancel()
            sleepTask = nil
            sleepDeadline = nil
            sleepRemaining = nil
            sleepOption = .off
        }
        player.pause()
        player.replaceCurrentItem(with: nil)
        lagSeconds = nil
        isPaused = false
        isExternalPlaybackActive = false
        #if os(iOS) || os(tvOS)
        guard releaseAudio, ownsAudioSession else { return }
        ownsAudioSession = false
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        #endif
    }
}
