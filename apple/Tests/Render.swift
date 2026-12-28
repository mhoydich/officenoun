import AppKit
import SwiftUI

/// Static renders of the production SwiftUI views on a Mac, not simulator captures.
@main
struct Render {
    @MainActor static func main() throws {
        let app = NSApplication.shared
        app.setActivationPolicy(.prohibited)
        let arguments = CommandLine.arguments
        let root = URL(fileURLWithPath: arguments[1], isDirectory: true)
        let output = URL(fileURLWithPath: arguments[2], isDirectory: true)
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        let library = try StationLibrary(directory: root)
        let model = StationModel(library: library, service: BroadcastService(cacheURL: nil))
        if arguments.count > 3 {
            let xml = try Data(contentsOf: URL(fileURLWithPath: arguments[3]))
            if let snapshot = ProcessInfo.processInfo.environment["OFFICE_DATE"] {
                model.now = ISO8601DateFormatter().date(from: snapshot)!
            }
            model.preview(try GuideReader.parse(xml, at: model.now))
        }
        let sizes: [(String, Int, Int, Bool)] = [
            ("compact", 390, 760, false), ("wide", 1090, 740, false),
            ("television", 1720, 960, true), ("small", 320, 548, false),
            ("tablet", 768, 980, false)
        ]
        for (name, w, h, tv) in sizes {
            for section in SectionID.allCases {
                model.section = section
                model.selectedLesson = 0
                let view = StationScreen(model: model, television: tv)
                    .frame(width: CGFloat(w), height: CGFloat(h))
                    .environment(\.colorScheme, .dark)
                let frame = NSRect(x: 0, y: 0, width: w, height: h)
                let window = NSWindow(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
                window.isReleasedWhenClosed = false
                let host = NSHostingView(rootView: view)
                host.frame = frame
                window.contentView = host
                host.layoutSubtreeIfNeeded()
                RunLoop.current.run(until: Date().addingTimeInterval(0.085))
                host.layoutSubtreeIfNeeded()
                guard let image = host.bitmapImageRepForCachingDisplay(in: host.bounds) else {
                    throw StationError.badCollection
                }
                host.cacheDisplay(in: host.bounds, to: image)
                guard let data = image.representation(using: .png, properties: [:]) else { throw StationError.badCollection }
                window.close()
                let stem = name + "-" + String(describing: section)
                try data.write(to: output.appendingPathComponent(stem + ".png"))
                print(stem, image.pixelsWide, image.pixelsHigh, data.count)
            }
        }
    }
}
