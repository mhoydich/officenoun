#if os(iOS)
import AVFoundation
import SwiftUI
import UIKit

/// A picture that moves, going round and round with no sound.
struct Moving: UIViewRepresentable {
    let film: URL
    func makeUIView(context: Context) -> Reel { Reel(film: film) }
    func updateUIView(_ reel: Reel, context: Context) { reel.show(film) }
    static func dismantleUIView(_ reel: Reel, coordinator: ()) { reel.stop() }
}

final class Reel: UIView {
    override class var layerClass: AnyClass { AVPlayerLayer.self }
    private let player = AVQueuePlayer()
    private var looper: AVPlayerLooper?
    private var film: URL?
    private var back: Task<Void, Never>?

    init(film: URL) {
        super.init(frame: .zero)
        isUserInteractionEnabled = false
        player.isMuted = true
        player.allowsExternalPlayback = false // AirPlay is for the television, not for one picture
        player.preventsDisplaySleepDuringVideoPlayback = false
        let screen = layer as? AVPlayerLayer
        screen?.player = player
        screen?.videoGravity = .resizeAspect
        show(film)
        back = Task { [weak self] in
            for await _ in NotificationCenter.default.notifications(named: UIApplication.didBecomeActiveNotification).map({ _ in () }) { self?.player.play() }
        }
    }
    @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }

    func show(_ film: URL) {
        guard film != self.film else { return }
        self.film = film
        looper?.disableLooping()
        player.removeAllItems()
        looper = AVPlayerLooper(player: player, templateItem: AVPlayerItem(url: film))
        player.play()
    }

    func stop() {
        back?.cancel()
        looper?.disableLooping()
        looper = nil
        player.pause()
        player.removeAllItems()
    }
}
#endif
