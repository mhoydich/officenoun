import AVFoundation
import CoreText
import ImageIO
import SwiftUI

/// The room's paint, paper, brass and lettering. All of it comes off the film, so the phone and the television are the same place.
enum Look {
    static let cream = Color(rgb: 0xfff0d6)
    static let paper = Color(rgb: 0xfaf1de)
    static let ink = Color(rgb: 0x1b1e2e)
    static let pencil = Color(rgb: 0x6b5c4c)
    static let rust = Color(rgb: 0xb24426)
    static let brass = Color(rgb: 0xc49e54)
    static let gilt = Color(rgb: 0xd4b06e)
    static let bulb = Color(rgb: 0xffecb4)
    static let wood = Color(rgb: 0x221914)
    static let edge = Color(rgb: 0x5c4632)
    static let boards = Color(rgb: 0x281b16)
    /// An iPad puts its own clock over the top of an iPhone app and doesn't say so. Nothing you'd want to read or press goes any higher than this.
    static let ceiling: CGFloat = 20

    static func wall(_ picture: Picture?) -> SIMD3<Double> { wall(picture?.wall ?? Picture.Kind.thing.wall) }
    static func wall(_ kind: Picture.Kind) -> SIMD3<Double> { wall(kind.wall) }
    static func wall(_ value: UInt32) -> SIMD3<Double> {
        SIMD3(Double((value >> 16) & 255), Double((value >> 8) & 255), Double(value & 255)) / 255
    }

    static func color(_ value: SIMD3<Double>) -> Color {
        Color(.sRGB, red: min(1, max(0, value.x)), green: min(1, max(0, value.y)), blue: min(1, max(0, value.z)))
    }

    /// Jost, the lettering on the film's labels. It has to be asked for once before the first screen is drawn.
    static func bringFonts(from folder: URL) {
        for name in ["Jost-Medium", "Jost-Bold"] {
            CTFontManagerRegisterFontsForURL(folder.appendingPathComponent(name + ".ttf") as CFURL, .process, nil)
        }
    }

    static func medium(_ size: CGFloat, _ style: Font.TextStyle = .body) -> Font { .custom("Jost-Medium", size: size, relativeTo: style) }
    static func bold(_ size: CGFloat, _ style: Font.TextStyle = .title2) -> Font { .custom("Jost-Bold", size: size, relativeTo: style) }

    /// Plaster. Without it, light falling off a dark wall shows up in rings on a good screen.
    static let plaster: CGImage? = {
        let side = 160
        var seed: UInt64 = 5
        var bytes = [UInt8](repeating: 0, count: side * side)
        for i in bytes.indices {
            seed = seed &* 6_364_136_223_846_793_005 &+ 1_442_695_040_888_963_407
            let a = Int(seed >> 56), b = Int((seed >> 40) & 255)
            bytes[i] = UInt8((a + b) / 2)
        }
        return CGDataProvider(data: Data(bytes) as CFData).flatMap {
            CGImage(width: side, height: side, bitsPerComponent: 8, bitsPerPixel: 8, bytesPerRow: side, space: CGColorSpaceCreateDeviceGray(),
                    bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.none.rawValue), provider: $0, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
        }
    }()

    /// Opens a picture whole. Some were drawn on nothing at all, and those hang on white, as they do on the film.
    static func open(_ file: URL, most: Int) -> CGImage? {
        guard let source = CGImageSourceCreateWithURL(file as CFURL, nil),
              let image = CGImageSourceCreateThumbnailAtIndex(source, 0, [
                kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceCreateThumbnailWithTransform: true,
                kCGImageSourceThumbnailMaxPixelSize: most, kCGImageSourceShouldCacheImmediately: true
              ] as CFDictionary) else { return nil }
        guard ![.none, .noneSkipFirst, .noneSkipLast].contains(image.alphaInfo) else { return image }
        guard let page = CGContext(data: nil, width: image.width, height: image.height, bitsPerComponent: 8, bytesPerRow: 0,
                                   space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return image }
        let all = CGRect(x: 0, y: 0, width: image.width, height: image.height)
        page.setFillColor(CGColor(gray: 1, alpha: 1))
        page.fill(all)
        page.draw(image, in: all)
        return page.makeImage()
    }

    /// The same, for anybody who can't stand and wait. Opening one means waiting for whatever does the unpacking, and there are only a few threads for everything in here that waits its turn.
    /// If pictures have all of those at once nothing moves again, so pictures have a bench of their own. What's on the wall goes before what's on the map.
    static func opened(_ file: URL, most: Int, first: Bool = true) async -> CGImage? {
        await withCheckedContinuation { done in
            let job = BlockOperation { done.resume(returning: open(file, most: most)) }
            job.queuePriority = first ? .high : .normal
            bench.addOperation(job)
        }
    }
    private static let bench: OperationQueue = {
        let bench = OperationQueue()
        bench.maxConcurrentOperationCount = 3
        bench.qualityOfService = .userInitiated
        return bench
    }()

    /// How wide a film is for its height, or nothing if it won't play.
    static func shape(of film: URL) async -> Double? {
        guard let track = try? await AVURLAsset(url: film).loadTracks(withMediaType: .video).first,
              let (size, turn) = try? await track.load(.naturalSize, .preferredTransform) else { return nil }
        let box = CGRect(origin: .zero, size: size).applying(turn)
        return box.height > 0 ? box.width / box.height : nil
    }
}
