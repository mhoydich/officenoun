import SwiftUI
import ImageIO

extension Color {
    init(rgb value: UInt32) {
        self.init(.sRGB, red: Double((value >> 16) & 255) / 255,
                  green: Double((value >> 8) & 255) / 255, blue: Double(value & 255) / 255)
    }
    static let night = Color(rgb: 0x101938)
    static let ink = Color(rgb: 0x13204d)
    static let paper = Color(rgb: 0xfff3d8)
    static let gold = Color(rgb: 0xffc446)
    static let coral = Color(rgb: 0xff704e)
    static let surf = Color(rgb: 0x81ddc7)
    static let silver = Color(rgb: 0xb4bed6)
    static let rule = Color(rgb: 0x344265)
    static let well = Color(rgb: 0x1d2b50)
}

struct Layout {
    let size: CGSize
    let television: Bool
    let accessible: Bool
    var wide: Bool { television || (size.width >= 710 && !accessible) }
    var edge: CGFloat { television ? 36 : (wide ? min(54, size.width * 0.048) : (size.width < 355 ? 16 : 21)) }
    var gap: CGFloat { television ? 48 : (wide ? 28 : 22) }
    var width: CGFloat { min(size.width - 2 * edge, television ? 1740 : (wide ? 1260 : 540)) }
    var scale: CGFloat { television ? 1.8 : 1 }
    var buttonHeight: CGFloat { television ? 74 : 46 }

    static var isTV: Bool {
        #if os(tvOS)
        true
        #else
        false
        #endif
    }
}

struct Flag: View {
    let height: CGFloat
    var body: some View {
        HStack(alignment: .bottom, spacing: height * 0.085) {
            ForEach(0..<4, id: \.self) { i in
                Rectangle()
                    .fill([Color.coral, .gold, .surf, .paper][i])
                    .frame(width: height * 0.235, height: height * [0.61, 1, 0.8, 0.45][i])
            }
        }
        .accessibilityHidden(true)
    }
}

struct StationButton: ButtonStyle {
    var active = false
    var prominent = false
    var compact = false
    @Environment(\.isFocused) private var focused
    @Environment(\.isEnabled) private var enabled
    @Environment(\.stationTV) private var tv

    func makeBody(configuration: Configuration) -> some View {
        let filled = prominent || active || focused
        return configuration.label
            .font(tv ? .system(size: 29, weight: .bold, design: .rounded) : .system(.subheadline, design: .rounded, weight: .bold))
            .padding(.horizontal, tv ? 28 : (compact ? 12 : 18))
            .frame(minWidth: tv ? 76 : 44, minHeight: tv ? 72 : 45)
            .foregroundStyle(filled ? Color.night : Color.paper)
            .background(focused ? Color.white : (filled ? Color.gold : Color.well), in: Capsule())
            .overlay {
                if focused { Capsule().strokeBorder(Color.surf, lineWidth: 4) }
            }
            .contentShape(Capsule())
            .opacity(enabled ? (configuration.isPressed ? 0.68 : 1) : 0.42)
    }
}

struct PosterButton: ButtonStyle {
    @Environment(\.isFocused) private var focused
    var radius: CGFloat = 18
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .contentShape(RoundedRectangle(cornerRadius: radius))
            .overlay {
                if focused {
                    RoundedRectangle(cornerRadius: radius + 6)
                        .strokeBorder(Color.paper, lineWidth: 5).padding(-8)
                }
            }
            .opacity(configuration.isPressed ? 0.75 : 1)
    }
}

private struct TVKey: EnvironmentKey { static let defaultValue = Layout.isTV }
extension EnvironmentValues {
    var stationTV: Bool {
        get { self[TVKey.self] }
        set { self[TVKey.self] = newValue }
    }
}

struct Kicker: View {
    let title: String
    var tint = Color.silver
    @Environment(\.stationTV) private var tv
    init(_ title: String, tint: Color = .silver) {
        self.title = title
        self.tint = tint
    }
    var body: some View {
        Text(title.uppercased())
            .font(tv ? .system(size: 23, weight: .bold, design: .monospaced) : .system(.caption2, design: .monospaced, weight: .bold))
            .tracking(tv ? 2.2 : 1.2).foregroundStyle(tint)
    }
}

struct Rule: View {
    var body: some View { Rectangle().fill(Color.rule).frame(height: 1) }
}

struct PixelArt: View {
    let image: CGImage?
    var body: some View {
        if let image {
            Image(decorative: image, scale: 1).resizable().interpolation(.none).scaledToFit()
        }
    }
}

@MainActor
private let stationImages: NSCache<NSString, CGImage> = {
    let cache = NSCache<NSString, CGImage>()
    cache.totalCostLimit = 28 * 1024 * 1024
    return cache
}()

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
        guard let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { return nil }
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
