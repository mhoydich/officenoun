// Draws every icon there is out of the same owl: the iPhone's (lamp on, lamp off, and grey), the Mac's, and the television's, which is
// in three sheets so it moves with the remote. And the long picture along the top of a television, and the dark each app opens in.
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

@main
struct Brand {
    static func writeJSON(_ folder: URL, _ object: [String: Any]) throws {
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        try JSONSerialization.data(withJSONObject: object, options: [.prettyPrinted, .sortedKeys])
            .write(to: folder.appendingPathComponent("Contents.json"))
    }

    static func contents(_ folder: URL, key: String = "", _ entries: [[String: Any]] = []) throws {
        var json: [String: Any] = ["info": ["version": 1, "author": "xcode"]]
        if !key.isEmpty { json[key] = entries }
        try writeJSON(folder, json)
    }

    static func write(_ image: CGImage?, to url: URL) throws {
        try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        guard let image, let file = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else { throw StationError.badCollection }
        CGImageDestinationAddImage(file, image, nil)
        guard CGImageDestinationFinalize(file) else { throw StationError.badCollection }
    }

    static func writeLaunchBackground(in catalog: URL, _ rgb: Int) throws {
        let colorSet = catalog.appendingPathComponent("LaunchBackground.colorset")
        let entry: [String: Any] = [
            "color": [
                "color-space": "srgb",
                "components": [
                    "alpha": "1.000",
                    "blue": String(format: "0x%02X", rgb & 255),
                    "green": String(format: "0x%02X", (rgb >> 8) & 255),
                    "red": String(format: "0x%02X", rgb >> 16)
                ]
            ],
            "idiom": "universal"
        ]
        try contents(colorSet, key: "colors", [entry])
    }

    /// A Mac's icon has its own round corners and some room round the outside.
    static func rounded(_ picture: CGImage, _ side: Int) -> CGImage? {
        guard let page = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                                   bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return nil }
        let dot = CGFloat(side) / 1024, box = CGRect(x: 0, y: 0, width: side, height: side).insetBy(dx: 100 * dot, dy: 100 * dot)
        page.addPath(CGPath(roundedRect: box, cornerWidth: 185 * dot, cornerHeight: 185 * dot, transform: nil))
        page.clip()
        page.interpolationQuality = .high
        page.draw(picture, in: box)
        return page.makeImage()
    }

    static func main() throws {
        let root = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        let set = URL(fileURLWithPath: CommandLine.arguments[2], isDirectory: true)
        let station = try StationLibrary(directory: root.appendingPathComponent("Station"))
        let owl = try Owl(root.appendingPathComponent("Phone/Guard.png"))

        // The iPhone's icons, and the dark it opens in.
        let mobile = root.appendingPathComponent("Mobile.xcassets")
        let icon = mobile.appendingPathComponent("AppIcon.appiconset")
        try contents(mobile)
        try writeLaunchBackground(in: mobile, 0x04040a)
        try owl.write(.on, to: icon.appendingPathComponent("Office.png"))
        try owl.write(.off, to: icon.appendingPathComponent("Office-Dark.png"))
        try owl.write(.grey, to: icon.appendingPathComponent("Office-Tinted.png"))
        try contents(icon, key: "images", [
            [
                "idiom": "universal",
                "platform": "ios",
                "size": "1024x1024",
                "filename": "Office.png"
            ],
            [
                "appearances": [["appearance": "luminosity", "value": "dark"]],
                "idiom": "universal",
                "platform": "ios",
                "size": "1024x1024",
                "filename": "Office-Dark.png"
            ],
            [
                "appearances": [["appearance": "luminosity", "value": "tinted"]],
                "idiom": "universal",
                "platform": "ios",
                "size": "1024x1024",
                "filename": "Office-Tinted.png"
            ]
        ])

        guard let lit = owl.image(.on) else { throw StationError.badCollection }
        for size in [16, 32, 128, 256, 512] {
            for factor in 1...2 {
                try write(rounded(lit, size * factor), to: set.appendingPathComponent("icon_\(size)x\(size)" + (factor == 1 ? "" : "@2x") + ".png"))
            }
        }

        let shelf = Shelf(owl: owl, roster: station.roster)
        let tv = root.appendingPathComponent("Television.xcassets")
        let brand = tv.appendingPathComponent("Brand.brandassets")
        try contents(tv)
        try writeLaunchBackground(in: tv, 0x101938)

        var assets = [[String: Any]]()
        for (name, width, height) in [("Store", 1280, 768), ("Home", 400, 240), ("Shelf", 1920, 720), ("Wide", 2320, 720)] {
            let stack = height != 720
            let asset = name + (stack ? ".imagestack" : ".imageset")
            let role = stack ? "primary-app-icon" : (name == "Wide" ? "top-shelf-image-wide" : "top-shelf-image")
            assets.append(["idiom": "tv", "size": "\(width)x\(height)", "role": role, "filename": asset])
            let folder = brand.appendingPathComponent(asset)
            // The nearest is first.
            let layers: [(String, Shelf.Sheet)] = [("Him", .him), ("Lamp", .lamp), ("Wall", .wall)]
            if stack { try contents(folder, key: "layers", layers.map { ["filename": $0.0 + ".imagestacklayer"] }) }
            for (layer, sheet) in stack ? layers : [("Shelf", .wall)] {
                let group = folder.appendingPathComponent(layer + ".imagestacklayer")
                if stack { try contents(group) }
                let set = stack ? group.appendingPathComponent("Content.imageset") : folder
                var entries = [[String: Any]]()
                for factor in 1...(name == "Store" ? 1 : 2) {
                    let file = layer + "-\(factor)x.png", wide = width * factor, tall = height * factor
                    try write(stack ? shelf.icon(sheet, wide: wide, tall: tall) : shelf.shelf(wide: wide, tall: tall), to: set.appendingPathComponent(file))
                    entries.append(["idiom": "tv", "scale": "\(factor)x", "filename": file])
                }
                try contents(set, key: "images", entries)
            }
        }
        try contents(brand, key: "assets", assets)
    }
}
