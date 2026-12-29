#if os(iOS)
import Metal
import UIKit

/// A sheet of glass over the table that the paper and the light get painted on. When everything's flat there's a hole in it, and that's the real page you're looking at.
final class PaperView: UIView {
    override class var layerClass: AnyClass { CAMetalLayer.self }
    private let painter: PaperPainter
    private var metal: CAMetalLayer? { layer as? CAMetalLayer }
    /// A lot of pages going past at once don't need to be sharp, and an old phone would rather they weren't.
    var rough = false { didSet { if rough != oldValue { sharpen() } } }
    /// How often it's had to wait for the graphics chip lately. If that's a lot it's an old phone, and it gets fewer dots to paint from then on.
    private var behind = 0.0
    private var tired: Bool { behind >= 3 }

    init(painter: PaperPainter) {
        self.painter = painter
        super.init(frame: .zero)
        isUserInteractionEnabled = false
        isOpaque = false
        metal?.device = painter.kit.device
        metal?.pixelFormat = PaperPainter.format
        metal?.colorspace = CGColorSpace(name: CGColorSpace.sRGB)
        metal?.isOpaque = false
        metal?.framebufferOnly = true
    }
    @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }

    override func layoutSubviews() {
        super.layoutSubviews()
        sharpen()
    }

    private func sharpen() {
        let scale = min(traitCollection.displayScale, rough || tired ? 2 : 3)
        guard bounds.width > 0, let metal else { return }
        metal.contentsScale = scale
        metal.drawableSize = CGSize(width: bounds.width * scale, height: bounds.height * scale)
    }

    /// Whether it got as far as the screen. Now and then there's nothing free to paint on.
    func paint(_ scene: PaperScene, picture: (Int) -> MTLTexture?) -> Bool {
        let asked = CACurrentMediaTime()
        guard bounds.width > 0, let drawable = metal?.nextDrawable() else { return false }
        if !tired {
            behind = CACurrentMediaTime() - asked > 0.004 ? behind + 1 : max(0, behind - 0.1)
            if tired { sharpen() }
        }
        painter.paint(scene, picture: picture, onto: drawable.texture) { buffer in
            buffer.present(drawable)
            buffer.commit()
        }
        return true
    }
}
#endif
