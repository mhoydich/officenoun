import ImageIO
import SwiftUI

extension Color {
    init(rgb value: UInt32) {
        self.init(.sRGB, red: Double((value >> 16) & 255) / 255,
                  green: Double((value >> 8) & 255) / 255, blue: Double(value & 255) / 255)
    }
}

@MainActor
private let stationImages: NSCache<NSString, CGImage> = {
    let cache = NSCache<NSString, CGImage>()
    cache.totalCostLimit = 36 * 1024 * 1024
    return cache
}()

/// The line printed at the foot of a card belongs to its paper version. Paint it out in the card's own colour.
private func withoutFooter(_ card: CGImage) -> CGImage {
    let w = card.width, h = card.height, foot = h * 95 / 1000
    guard let c = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
                            space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue),
          let dot = card.cropping(to: CGRect(x: w / 40, y: h - foot / 2, width: 1, height: 1)) else { return card }
    c.draw(card, in: CGRect(x: 0, y: 0, width: w, height: h))
    c.interpolationQuality = .none
    c.draw(dot, in: CGRect(x: 0, y: 0, width: w, height: foot))
    return c.makeImage() ?? card
}

extension StationLibrary {
    @MainActor func art(_ file: String, maxPixels: Int = 1200) -> CGImage? {
        let path = directory.appendingPathComponent(file)
        let key = (path.path + "#\(maxPixels)") as NSString
        if let image = stationImages.object(forKey: key) { return image }
        guard let source = CGImageSourceCreateWithURL(path as CFURL, nil) else { return nil }
        let options: [CFString: Any] = [
            kCGImageSourceCreateThumbnailFromImageAlways: true,
            kCGImageSourceThumbnailMaxPixelSize: maxPixels,
            kCGImageSourceShouldCacheImmediately: true
        ]
        guard var image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { return nil }
        if file.hasPrefix("cards/") { image = withoutFooter(image) }
        stationImages.setObject(image, forKey: key, cost: image.bytesPerRow * image.height)
        return image
    }
}

extension Roster {
    // Pre-render integer pixels. Image interpolation alone is lost by some SwiftUI compositors.
    @MainActor func portrait(_ noun: Noun, side: Int = 256) -> CGImage? {
        let key = "portrait-\(noun.day)-\(side)" as NSString
        if let image = stationImages.object(forKey: key) { return image }
        let scale = side / 32
        guard scale >= 1, side.isMultiple(of: 32),
              let context = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8,
                                      bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(),
                                      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        for (index, pixel) in noun.pixels.enumerated() where pixel != 0 {
            let color = palette[Int(pixel)]
            context.setFillColor(red: CGFloat(color >> 16) / 255, green: CGFloat((color >> 8) & 255) / 255,
                                 blue: CGFloat(color & 255) / 255, alpha: 1)
            context.fill(CGRect(x: index % 32 * scale, y: (31 - index / 32) * scale, width: scale, height: scale))
        }
        guard let image = context.makeImage() else { return nil }
        stationImages.setObject(image, forKey: key, cost: image.bytesPerRow * image.height)
        return image
    }
}
