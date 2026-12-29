#if os(iOS)
import Metal
import SwiftUI
import UIKit

extension AirField {
    /// The field, as light. It keeps the time as well, so what you see is always the latest.
    struct Light: UIViewRepresentable {
        let umpire: Umpire
        func makeUIView(context: Context) -> Glass { Glass(umpire: umpire) }
        func updateUIView(_ view: Glass, context: Context) {}
        static func dismantleUIView(_ view: Glass, coordinator: ()) { view.stop() }
    }

    final class Glass: UIView {
        override class var layerClass: AnyClass { CAMetalLayer.self }
        private let umpire: Umpire
        private var painter: Painter?
        private var link: CADisplayLink?
        private var metal: CAMetalLayer? { layer as? CAMetalLayer }

        init(umpire: Umpire) {
            self.umpire = umpire
            super.init(frame: .zero)
            isUserInteractionEnabled = false
            isOpaque = true
            Task { [weak self] in
                guard let kit = await Painter.kit.value, let self else { return }
                metal?.device = kit.device
                metal?.pixelFormat = Painter.format
                metal?.colorspace = CGColorSpace(name: CGColorSpace.extendedSRGB)
                metal?.isOpaque = true
                metal?.framebufferOnly = true
                painter = Painter(kit: kit)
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

        /// Every dot there is. If the phone's hot, two will do.
        private func fit() {
            let scale = min(window?.screen.scale ?? 2, ProcessInfo.processInfo.thermalState.rawValue > 1 || ProcessInfo.processInfo.isLowPowerModeEnabled ? 2 : 3)
            let size = CGSize(width: (bounds.width * scale).rounded(), height: (bounds.height * scale).rounded())
            guard let metal, metal.drawableSize != size else { return }
            metal.contentsScale = scale
            metal.drawableSize = size
        }

        fileprivate func tick(_ link: CADisplayLink) {
            // As quick as the phone goes, unless there's nobody here.
            let quick: Float = umpire.alone && umpire.won == nil ? 60 : 120
            if link.preferredFrameRateRange.preferred != quick { link.preferredFrameRateRange = .init(minimum: 60, maximum: quick, preferred: quick) }
            umpire.run(to: link.targetTimestamp)
            fit()
            guard let painter, let metal, bounds.width > 0, let drawable = metal.nextDrawable() else { return }
            let saving = ProcessInfo.processInfo.isLowPowerModeEnabled
            if metal.wantsExtendedDynamicRangeContent == saving { metal.wantsExtendedDynamicRangeContent = !saving }
            let headroom = saving ? 1 : min(2.4, window?.screen.currentEDRHeadroom ?? 1)
            painter.paint(umpire, headroom: headroom, onto: drawable.texture, at: link.targetTimestamp) { buffer in
                buffer.present(drawable)
                buffer.commit()
            }
        }

        /// A display link holds on to whatever it calls. This lets go.
        private final class Weakly: NSObject {
            weak var view: Glass?
            init(_ view: Glass) { self.view = view }
            @MainActor @objc func tick(_ link: CADisplayLink) { view?.tick(link) }
        }
    }
}
#endif
