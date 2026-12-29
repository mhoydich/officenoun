#if os(iOS)
import Metal
import SwiftUI
import UIKit

/// The coin, over the counter. Like the light in the museum, it's painted straight onto the screen and never takes a touch.
struct CoinView: UIViewRepresentable {
    let flip: Flip
    let spot: Flip.Spot
    let breeze: Breeze
    let still: Bool
    let kit: CoinPainter.Kit?
    func makeUIView(context: Context) -> CoinCase { CoinCase() }
    func updateUIView(_ view: CoinCase, context: Context) { view.coin = self }
    static func dismantleUIView(_ view: CoinCase, coordinator: ()) { view.stop() }
}

final class CoinCase: UIView {
    override class var layerClass: AnyClass { CAMetalLayer.self }
    var coin: CoinView? { didSet { if painter == nil, let kit = coin?.kit { begin(kit) } } }
    private var painter: CoinPainter?
    private var link: CADisplayLink?
    private var metal: CAMetalLayer? { layer as? CAMetalLayer }

    init() {
        super.init(frame: .zero)
        isUserInteractionEnabled = false
        isOpaque = false
    }
    @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }

    private func begin(_ kit: CoinPainter.Kit) {
        metal?.device = kit.device
        metal?.pixelFormat = CoinPainter.format
        metal?.colorspace = CGColorSpace(name: CGColorSpace.extendedSRGB)
        metal?.isOpaque = false
        metal?.framebufferOnly = true
        metal?.maximumDrawableCount = 2
        painter = CoinPainter(kit: kit)
    }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        stop()
        guard window != nil else { return }
        let link = CADisplayLink(target: Weakly(self), selector: #selector(Weakly.tick))
        link.add(to: .main, forMode: .common)
        self.link = link
    }

    func stop() {
        link?.invalidate()
        link = nil
    }

    /// Unlike light, a coin has lettering on it.
    override func layoutSubviews() {
        super.layoutSubviews()
        let scale = window?.screen.scale ?? 2
        metal?.contentsScale = scale
        metal?.drawableSize = CGSize(width: bounds.width * scale, height: bounds.height * scale)
    }

    fileprivate func tick(_ link: CADisplayLink) {
        guard let coin, let painter, let metal, bounds.width > 0, let drawable = metal.nextDrawable() else { return }
        let saving = ProcessInfo.processInfo.isLowPowerModeEnabled
        if metal.wantsExtendedDynamicRangeContent == saving { metal.wantsExtendedDynamicRangeContent = !saving }
        let headroom = saving ? 1 : min(2.4, window?.screen.currentEDRHeadroom ?? 1), step = max(1 / 120, link.targetTimestamp - link.timestamp)
        let scene = coin.flip.scene(coin.spot, at: link.targetTimestamp, shutter: step / 2, tilt: coin.breeze.tilt, still: coin.still)
        painter.paint(scene, headroom: headroom, onto: drawable.texture, at: link.targetTimestamp) { buffer in
            buffer.present(drawable)
            buffer.commit()
        }
        // Standing there, it only sways.
        let pace: CAFrameRateRange = saving ? .init(minimum: 24, maximum: 60, preferred: 30) : coin.flip.lively ? .init(minimum: 60, maximum: 120, preferred: 120) : .init(minimum: 30, maximum: 60, preferred: 60)
        if link.preferredFrameRateRange != pace { link.preferredFrameRateRange = pace }
    }

    /// A display link holds on to whatever it calls. This lets go.
    private final class Weakly: NSObject {
        weak var view: CoinCase?
        init(_ view: CoinCase) { self.view = view }
        @MainActor @objc func tick(_ link: CADisplayLink) { view?.tick(link) }
    }
}
#endif
