import Metal
import UIKit

/// Where the pages get printed: a picture of each one, for when it's on its way over and can't be the real thing.
/// The one you're looking at is printed the moment you take hold of it, so it looks the way it did. The rest are done beforehand, the nearest first.
@MainActor
final class Press {
    private struct Print { let art: MTLTexture, sharp: Bool }
    /// Somewhere to draw before it goes to the graphics chip.
    private struct Blank: @unchecked Sendable { let buffer: MTLBuffer }
    private let kit: PaperPainter.Kit
    private var prints: [Int: Print] = [:]
    private var spare: [Blank] = []

    init(kit: PaperPainter.Kit) { self.kit = kit }

    func picture(_ page: Int) -> MTLTexture? { prints[page]?.art }
    func has(_ page: Int, sharp: Bool) -> Bool { prints[page].map { $0.sharp || !sharp } ?? false }

    /// How far either side of the one you're looking at the pictures are as sharp as the page. Past that they're half as big, which is plenty for something that's flying by.
    static let near = 2

    /// Prints a page as it is this instant, and says whether it could. `fresh` is for one that's never been on the screen, and it takes longer.
    @discardableResult func print(_ page: Int, from view: UIView, fresh: Bool, sharp: Bool = true) -> Bool {
        // Once it's off the screen there's nothing to print, and asking for one stops the app.
        guard view.window != nil else { return false }
        let scale = view.traitCollection.displayScale * (sharp ? 1 : 0.5)
        let wide = Int((view.bounds.width * scale).rounded()), high = Int((view.bounds.height * scale).rounded()), row = (wide * 4 + 255) & ~255
        guard wide > 0, high > 0, let paper = blank(row * high),
              let ink = CGContext(data: paper.buffer.contents(), width: wide, height: high, bitsPerComponent: 8, bytesPerRow: row, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue) else { return false }
        ink.translateBy(x: 0, y: CGFloat(high))
        ink.scaleBy(x: scale, y: -scale)
        UIGraphicsPushContext(ink)
        view.drawHierarchy(in: view.bounds, afterScreenUpdates: fresh)
        UIGraphicsPopContext()
        guard let art = texture(wide, high), let buffer = kit.queue.makeCommandBuffer(), let blit = buffer.makeBlitCommandEncoder() else { return false }
        blit.copy(from: paper.buffer, sourceOffset: 0, sourceBytesPerRow: row, sourceBytesPerImage: row * high, sourceSize: MTLSize(width: wide, height: high, depth: 1), to: art, destinationSlice: 0, destinationLevel: 0, destinationOrigin: MTLOrigin())
        blit.generateMipmaps(for: art)
        blit.endEncoding()
        buffer.addCompletedHandler { [weak self] _ in Task { @MainActor in self?.spare.append(paper) } }
        buffer.commit()
        prints[page] = Print(art: art, sharp: sharp)
        return true
    }

    /// They're big. The ones that aren't near this page any more get smaller.
    func tidy(around page: Int) {
        for (one, print) in prints where print.sharp && abs(one - page) > Self.near { prints[one] = small(print) }
    }

    func forget() { prints = [:] }

    private func small(_ print: Print) -> Print? {
        let from = print.art, wide = max(1, from.width / 2), high = max(1, from.height / 2)
        guard from.mipmapLevelCount > 1, let to = texture(wide, high), let buffer = kit.queue.makeCommandBuffer(), let blit = buffer.makeBlitCommandEncoder() else { return nil }
        for level in 0..<min(to.mipmapLevelCount, from.mipmapLevelCount - 1) {
            blit.copy(from: from, sourceSlice: 0, sourceLevel: level + 1, sourceOrigin: MTLOrigin(), sourceSize: MTLSize(width: max(1, wide >> level), height: max(1, high >> level), depth: 1), to: to, destinationSlice: 0, destinationLevel: level, destinationOrigin: MTLOrigin())
        }
        blit.endEncoding()
        buffer.commit()
        return Print(art: to, sharp: false)
    }

    private func texture(_ wide: Int, _ high: Int) -> MTLTexture? {
        let plan = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .bgra8Unorm, width: wide, height: high, mipmapped: true)
        plan.usage = .shaderRead
        plan.storageMode = .private
        return kit.device.makeTexture(descriptor: plan)
    }

    /// They're big, so they get used again.
    private func blank(_ size: Int) -> Blank? {
        if let i = spare.firstIndex(where: { $0.buffer.length == size }) { return spare.remove(at: i) }
        spare = []
        return kit.device.makeBuffer(length: size, options: .storageModeShared).map(Blank.init)
    }
}
