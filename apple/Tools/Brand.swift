// Generates app-icon catalogs (Light, Dark, Tinted), LaunchBackground color sets, macOS icns and Top Shelf art.
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

private struct Artboard {
    let c: CGContext
    let w: CGFloat
    let h: CGFloat
    static let ink = 0x13204d
    static let night = 0x101938
    static let cream = 0xffefcc

    init(width: Int, height: Int, transparent: Bool) {
        w = CGFloat(width)
        h = CGFloat(height)
        let alpha: CGImageAlphaInfo = transparent ? .premultipliedLast : .noneSkipLast
        c = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8,
                      bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                      bitmapInfo: alpha.rawValue)!
        c.interpolationQuality = .none
    }

    func color(_ rgb: Int) {
        c.setFillColor(red: CGFloat(rgb >> 16) / 255, green: CGFloat((rgb >> 8) & 255) / 255,
                       blue: CGFloat(rgb & 255) / 255, alpha: 1)
    }

    func rect(_ x: CGFloat, _ y: CGFloat, _ width: CGFloat, _ height: CGFloat, _ rgb: Int) {
        color(rgb)
        c.fill(CGRect(x: x.rounded(), y: y.rounded(), width: width.rounded(), height: height.rounded()))
    }

    func sky(nightMode: Bool = false) {
        rect(0, 0, w, h, nightMode ? Self.night : 0xff7751)
        color(nightMode ? 0x1c2c61 : 0xff995c)
        let center = CGPoint(x: w / 2, y: h * 0.44)
        for i in 0..<21 {
            let theta = CGFloat(i) * .pi * 2 / 21
            c.move(to: center)
            for delta: CGFloat in [0, 0.145] {
                c.addLine(to: CGPoint(x: center.x + w * cos(theta + delta),
                                      y: center.y + w * sin(theta + delta)))
            }
            c.closePath()
            c.fillPath()
        }
        if nightMode {
            let unit = max(4, (w / 128).rounded())
            for i in 0..<42 {
                let x = CGFloat((i * 211 + 53) % 940 + 42) * w / 1024
                let y = CGFloat((i * 149 + 31) % 620 + 380) * h / 1024
                let s = i.isMultiple(of: 3) ? unit * 1.5 : unit
                rect(x, y, s, s, i.isMultiple(of: 2) ? 0xffc446 : Self.cream)
            }
        }
        color(nightMode ? 0xfff0c4 : 0xffdc75)
        c.fillEllipse(in: CGRect(x: w * 0.5 - h * 0.37, y: h * 0.17, width: h * 0.74, height: h * 0.74))
    }

    func skyline(nightMode: Bool = false) {
        let cell = h / 32
        for i in 0...Int(w / (3 * cell)) {
            let x = CGFloat(i) * cell * 3
            let top = (5 + CGFloat(i * 97 % 12)) * cell
            let back = nightMode ? 0x0b122b : 0xda5138
            rect(x, 0, 3 * cell + 1, top, back)
            rect(x + cell * 0.6, top - 1, 1.8 * cell, cell, back)
        }
        let tower = nightMode ? 0x090f24 : Self.ink
        for row in 0..<4 {
            let width = CGFloat(12 - 2 * row) * cell * 2.4
            rect((w - width) / 2, cell * CGFloat(row * 2), width, 2 * cell + 1, tower)
            for i in 0..<(12 - 2 * row) {
                let shade = nightMode
                    ? [0xffc446, 0x263869, Self.cream][(i * 2 + row) % 3]
                    : [Self.cream, 0x536a9e, 0xffb81f][(i * 2 + row) % 3]
                rect((w - width) / 2 + cell * (0.5 + CGFloat(i) * 2.4),
                     cell * (0.45 + CGFloat(row * 2)), cell * 1.45, cell * 1.05, shade)
            }
        }
    }

    func character(_ clerk: CGImage) {
        let size = h * 0.75
        c.draw(clerk, in: CGRect(x: (w - size) * 0.5, y: h * 0.25, width: size, height: size))
    }

    func tinted(from source: CGImage) {
        // High-contrast luminance rendering for iOS 18+ tinted home screens.
        guard let gray = CGContext(data: nil, width: Int(w), height: Int(h), bitsPerComponent: 8,
                                   bytesPerRow: 0, space: CGColorSpaceCreateDeviceGray(),
                                   bitmapInfo: CGImageAlphaInfo.none.rawValue) else { return }
        gray.interpolationQuality = .none
        gray.draw(source, in: CGRect(x: 0, y: 0, width: w, height: h))
        if let mono = gray.makeImage() {
            c.draw(mono, in: CGRect(x: 0, y: 0, width: w, height: h))
        }
    }

    func shelf(_ roster: Roster) {
        let unit = (h / 120).rounded()
        rect(0, 0, w, h, Self.ink)
        for i in 0..<140 {
            let x = CGFloat((i * 983 + 107) % 2003) * w / 2003
            let y = CGFloat((i * 377 + 250) % 901) * h / 901
            let size = i.isMultiple(of: 3) ? 1.6 * unit : unit
            rect(x, y, size, size, [Self.cream, 0xffc446, 0x6e83be][i % 3])
        }
        let colors = [0x79d3bd, 0xffb81f, 0xff805e, 0xa4b6e9, 0xffefcb]
        let count = w > h * 3 ? 9 : 7
        let center = count / 2
        let tile = 37 * unit
        for i in 0..<count {
            let n = abs(center - i)
            let x = w / 2 + CGFloat(i - center) * tile
            let y = unit * CGFloat(51 - n * 8)
            let building = colors[n % colors.count]
            rect(x - 17 * unit, 0, 34 * unit, y, building)
            for row in 0..<Int((y / unit - 2) / 5) {
                for col in 0..<6 {
                    rect(x + CGFloat(col * 5 - 14) * unit, CGFloat(row * 5) * unit, 3 * unit, 3 * unit, Self.ink)
                }
            }
            let noun = roster.noun(on: 1 + (i + 3) % 10)
            for (pixel, value) in noun.pixels.enumerated() where value != 0 {
                rect(x + CGFloat(pixel % 32 - 16) * unit, y + CGFloat(31 - pixel / 32) * unit,
                     unit, unit, Int(roster.palette[Int(value)]))
            }
        }
    }

    func write(_ url: URL) throws {
        try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        guard let image = c.makeImage(),
              let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)
        else { throw StationError.badCollection }
        CGImageDestinationAddImage(dest, image, nil)
        guard CGImageDestinationFinalize(dest) else { throw StationError.badCollection }
    }
}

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

    static func writeLaunchBackground(in catalog: URL) throws {
        let colorSet = catalog.appendingPathComponent("LaunchBackground.colorset")
        let entry: [String: Any] = [
            "color": [
                "color-space": "srgb",
                "components": [
                    "alpha": "1.000",
                    "blue": "0x38",
                    "green": "0x19",
                    "red": "0x10"
                ]
            ],
            "idiom": "universal"
        ]
        try contents(colorSet, key: "colors", [entry])
    }

    static func main() throws {
        let root = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        let set = URL(fileURLWithPath: CommandLine.arguments[2], isDirectory: true)
        let station = try StationLibrary(directory: root.appendingPathComponent("Station"))
        let photo = CGImageSourceCreateWithURL(station.directory.appendingPathComponent("Office.png") as CFURL, nil)!
        let clerk = CGImageSourceCreateImageAtIndex(photo, 0, nil)!

        // iOS / iPadOS icons (Light, Dark, Tinted) + LaunchBackground color set
        let mobile = root.appendingPathComponent("Mobile.xcassets")
        let icon = mobile.appendingPathComponent("AppIcon.appiconset")
        try contents(mobile)
        try writeLaunchBackground(in: mobile)

        let original = Artboard(width: 1024, height: 1024, transparent: false)
        original.sky(nightMode: false)
        original.skyline(nightMode: false)
        original.character(clerk)
        try original.write(icon.appendingPathComponent("Office.png"))

        let dark = Artboard(width: 1024, height: 1024, transparent: false)
        dark.sky(nightMode: true)
        dark.skyline(nightMode: true)
        dark.character(clerk)
        try dark.write(icon.appendingPathComponent("Office-Dark.png"))

        let tinted = Artboard(width: 1024, height: 1024, transparent: false)
        if let darkImage = dark.c.makeImage() {
            tinted.tinted(from: darkImage)
        }
        try tinted.write(icon.appendingPathComponent("Office-Tinted.png"))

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

        for size in [16, 32, 128, 256, 512] {
            for factor in 1...2 {
                let px = size * factor
                let board = Artboard(width: px, height: px, transparent: true)
                let mask = CGRect(x: 0, y: 0, width: px, height: px).insetBy(dx: CGFloat(px) * 0.085, dy: CGFloat(px) * 0.085)
                let radius = CGFloat(px) * 0.18
                board.c.addPath(CGPath(roundedRect: mask, cornerWidth: radius, cornerHeight: radius, transform: nil))
                board.c.clip()
                board.c.interpolationQuality = .high
                board.c.draw(original.c.makeImage()!, in: mask)
                let name = "icon_\(size)x\(size)" + (factor == 1 ? "" : "@2x") + ".png"
                try board.write(set.appendingPathComponent(name))
            }
        }

        // tvOS Brand Assets + LaunchBackground color set
        let tv = root.appendingPathComponent("Television.xcassets")
        let brand = tv.appendingPathComponent("Brand.brandassets")
        try contents(tv)
        try writeLaunchBackground(in: tv)

        var assets = [[String: Any]]()
        for (name, width, height) in [("Store", 1280, 768), ("Home", 400, 240), ("Shelf", 1920, 720), ("Wide", 2320, 720)] {
            let stack = height != 720
            let asset = name + (stack ? ".imagestack" : ".imageset")
            let role = stack ? "primary-app-icon" : (name == "Wide" ? "top-shelf-image-wide" : "top-shelf-image")
            assets.append(["idiom": "tv", "size": "\(width)x\(height)", "role": role, "filename": asset])
            let folder = brand.appendingPathComponent(asset)
            let layers = stack ? ["Clerk", "Windows", "Sun"] : ["Shelf"]
            if stack {
                try contents(folder, key: "layers", layers.map { ["filename": $0 + ".imagestacklayer"] })
            }
            for layer in layers {
                let group = folder.appendingPathComponent(layer + ".imagestacklayer")
                if stack { try contents(group) }
                let set = stack ? group.appendingPathComponent("Content.imageset") : folder
                var entries = [[String: Any]]()
                for factor in 1...(name == "Store" ? 1 : 2) {
                    let image = Artboard(width: width * factor, height: height * factor, transparent: stack && layer != "Sun")
                    switch layer {
                    case "Clerk": image.character(clerk)
                    case "Windows": image.skyline()
                    case "Sun": image.sky()
                    default: image.shelf(station.roster)
                    }
                    let file = layer + "-\(factor)x.png"
                    try image.write(set.appendingPathComponent(file))
                    entries.append(["idiom": "tv", "scale": "\(factor)x", "filename": file])
                }
                try contents(set, key: "images", entries)
            }
        }
        try contents(brand, key: "assets", assets)
    }
}
