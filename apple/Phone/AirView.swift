#if os(iOS)
import Metal
import SwiftUI
import UIKit

/// The light, laid over the room. It never takes a touch, and it slows right down when nothing's going on.
struct Air: UIViewRepresentable {
    let scene: AirScene
    let breeze: Breeze
    func makeUIView(context: Context) -> AirView { AirView(breeze: breeze) }
    func updateUIView(_ view: AirView, context: Context) { view.scene = scene }
    static func dismantleUIView(_ view: AirView, coordinator: ()) { view.stop() }
}

final class AirView: UIView {
    override class var layerClass: AnyClass { CAMetalLayer.self }
    var scene: AirScene?
    private let breeze: Breeze
    private var painter: AirPainter?
    private var link: CADisplayLink?
    private var metal: CAMetalLayer? { layer as? CAMetalLayer }

    init(breeze: Breeze) {
        self.breeze = breeze
        super.init(frame: .zero)
        isUserInteractionEnabled = false
        isOpaque = false
        Task { [weak self] in
            guard let kit = await AirPainter.kit.value, let self else { return }
            metal?.device = kit.device
            metal?.pixelFormat = AirPainter.format
            metal?.colorspace = CGColorSpace(name: CGColorSpace.extendedSRGB)
            metal?.isOpaque = false
            metal?.framebufferOnly = true
            metal?.maximumDrawableCount = 2
            painter = AirPainter(kit: kit)
        }
    }
    @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }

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

    /// Light is soft. It doesn't need every dot on the screen.
    override func layoutSubviews() {
        super.layoutSubviews()
        let scale = min(2, window?.screen.scale ?? 2)
        metal?.contentsScale = scale
        metal?.drawableSize = CGSize(width: bounds.width * scale, height: bounds.height * scale)
    }

    fileprivate func tick(_ link: CADisplayLink) {
        guard let scene, let painter, let metal, bounds.width > 0, let drawable = metal.nextDrawable() else { return }
        let saving = ProcessInfo.processInfo.isLowPowerModeEnabled
        if metal.wantsExtendedDynamicRangeContent == saving { metal.wantsExtendedDynamicRangeContent = !saving }
        let headroom = saving ? 1 : min(2.4, window?.screen.currentEDRHeadroom ?? 1)
        painter.paint(scene, breeze, headroom: headroom, onto: drawable.texture, at: link.targetTimestamp) { buffer in
            buffer.present(drawable)
            buffer.commit()
        }
        let pace: CAFrameRateRange = saving ? (painter.busy ? .init(minimum: 24, maximum: 60, preferred: 30) : .init(minimum: 15, maximum: 24, preferred: 20)) : painter.busy ? .init(minimum: 60, maximum: 120, preferred: 120) : .init(minimum: 24, maximum: 40, preferred: 30)
        if link.preferredFrameRateRange != pace { link.preferredFrameRateRange = pace }
    }

    /// A display link holds on to whatever it calls. This lets go.
    private final class Weakly: NSObject {
        weak var view: AirView?
        init(_ view: AirView) { self.view = view }
        @MainActor @objc func tick(_ link: CADisplayLink) { view?.tick(link) }
    }
}
#endif
