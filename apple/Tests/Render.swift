import AppKit
import SwiftUI

/// Static renders of the production SwiftUI views on a Mac, plus App Store Connect display-size shots.
@main
struct Render {
    @MainActor static func capture<V: View>(_ view: V, width: Int, height: Int, scale: CGFloat = 1, to url: URL) throws {
        let pixelW = Int(CGFloat(width) * scale)
        let pixelH = Int(CGFloat(height) * scale)
        let frame = NSRect(x: 0, y: 0, width: width, height: height)
        let window = NSWindow(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        let host = NSHostingView(rootView: view.frame(width: CGFloat(width), height: CGFloat(height)).environment(\.colorScheme, .dark))
        host.frame = frame
        window.contentView = host
        host.layoutSubtreeIfNeeded()
        RunLoop.current.run(until: Date().addingTimeInterval(0.085))
        host.layoutSubtreeIfNeeded()
        guard let image = host.bitmapImageRepForCachingDisplay(in: host.bounds) else {
            window.close()
            throw StationError.badCollection
        }
        host.cacheDisplay(in: host.bounds, to: image)
        window.close()
        guard let source = image.cgImage else { throw StationError.badCollection }
        let finalCG: CGImage
        if source.width == pixelW && source.height == pixelH {
            finalCG = source
        } else {
            guard let ctx = CGContext(data: nil, width: pixelW, height: pixelH, bitsPerComponent: 8,
                                      bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                                      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else {
                throw StationError.badCollection
            }
            ctx.interpolationQuality = .high
            ctx.draw(source, in: CGRect(x: 0, y: 0, width: pixelW, height: pixelH))
            guard let resized = ctx.makeImage() else { throw StationError.badCollection }
            finalCG = resized
        }
        let rep = NSBitmapImageRep(cgImage: finalCG)
        guard let data = rep.representation(using: .png, properties: [:]) else { throw StationError.badCollection }
        try data.write(to: url)
        print(url.deletingPathExtension().lastPathComponent, finalCG.width, finalCG.height, data.count)
    }

    @MainActor static func renderWindow<V: View>(_ view: V, width: Int, height: Int, to url: URL) throws {
        let frame = NSRect(x: 0, y: 0, width: width, height: height)
        let window = NSWindow(contentRect: frame, styleMask: .borderless, backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        let host = NSHostingView(rootView: view.frame(width: CGFloat(width), height: CGFloat(height)).environment(\.colorScheme, .dark))
        host.frame = frame
        window.contentView = host
        host.layoutSubtreeIfNeeded()
        RunLoop.current.run(until: Date().addingTimeInterval(0.085))
        host.layoutSubtreeIfNeeded()
        guard let image = host.bitmapImageRepForCachingDisplay(in: host.bounds) else {
            window.close()
            throw StationError.badCollection
        }
        host.cacheDisplay(in: host.bounds, to: image)
        guard let data = image.representation(using: .png, properties: [:]) else {
            window.close()
            throw StationError.badCollection
        }
        window.close()
        try data.write(to: url)
        print(url.deletingPathExtension().lastPathComponent, image.pixelsWide, image.pixelsHigh, data.count)
    }

    @MainActor static func loadFixture(into model: StationModel, xmlPath: String?) throws {
        if let xmlPath {
            let xml = try Data(contentsOf: URL(fileURLWithPath: xmlPath))
            if let snapshot = ProcessInfo.processInfo.environment["OFFICE_DATE"] {
                model.now = ISO8601DateFormatter().date(from: snapshot)!
            }
            model.preview(try GuideReader.parse(xml, at: model.now))
            return
        }
        let now = ISO8601DateFormatter().date(from: "2026-12-28T20:15:00Z")!
        model.now = now
        let xml = """
        <tv>
          <programme channel="office.officenoun" start="20261228120000 -0800" stop="20261228123000 -0800"><title>The street with five doors, and everything we've made</title><desc>Short films around the clock from El Segundo.</desc></programme>
          <programme channel="office.officenoun" start="20261228123000 -0800" stop="20261228130000 -0800"><title>Everything we've made, live</title><desc>Selected reels and bumpers.</desc></programme>
          <programme channel="office.officenoun" start="20261228130000 -0800" stop="20261228140000 -0800"><title>Afternoon at the desk</title><desc>A calm hour by the window.</desc></programme>
          <programme channel="office.officenoun" start="20261228160000 -0800" stop="20261228170000 -0800"><title>Golden hour shift</title><desc>Sunset over El Segundo.</desc></programme>
          <programme channel="office.officenoun" start="20261229080000 -0800" stop="20261229090000 -0800"><title>Clocking in</title><desc>Morning films.</desc></programme>
          <programme channel="walls.officenoun" start="20261228120000 -0800" stop="20261228122400 -0800"><title>The walls, part 7 of 9</title><desc>Pictures we've collected, one at a time. In this part: Emotion Grapher, Stampfigang, Y_U_I_N.</desc></programme>
          <programme channel="walls.officenoun" start="20261228122400 -0800" stop="20261228124800 -0800"><title>The walls, part 8 of 9</title><desc>Pictures we've collected, one at a time. In this part: Stampfigang, John Karel.</desc></programme>
          <programme channel="walls.officenoun" start="20261229090000 -0800" stop="20261229093000 -0800"><title>The walls, part 1 of 9</title><desc>Pictures we've collected, one at a time. In this part: Emotion Grapher, John Karel.</desc></programme>
        </tv>
        """
        model.preview(try GuideReader.parse(Data(xml.utf8), at: now))
        model.savedNounsRaw = "127,1,3,12"
        model.completedLessonsRaw = "why-el-segundo,gps,syncom"
    }

    @MainActor static func main() throws {
        let app = NSApplication.shared
        app.setActivationPolicy(.prohibited)
        let arguments = CommandLine.arguments
        let root = URL(fileURLWithPath: arguments[1], isDirectory: true)
        let output = URL(fileURLWithPath: arguments[2], isDirectory: true)
        try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
        let library = try StationLibrary(directory: root)
        let model = StationModel(library: library, service: BroadcastService(cacheURL: nil))
        let screenshotMode = arguments.dropFirst(3).contains("--screenshots")
        let xmlArg = arguments.dropFirst(3).first(where: { $0 != "--screenshots" })
        try loadFixture(into: model, xmlPath: xmlArg)

        if screenshotMode {
            // Exact App Store Connect display pixel dimensions:
            // iPhone 6.9": 1320 x 2868 (440x956 @3x)
            // iPad 13":    2064 x 2752 (1032x1376 @2x)
            // Apple TV:    1920 x 1080 (1920x1080 @1x)
            // macOS:       2560 x 1600 (1280x800 @2x)
            model.selectedLesson = 0
            let phoneShots: [(String, SectionID, Channel)] = [
                ("iphone-6.9-1-live", .live, .office),
                ("iphone-6.9-2-guide", .guide, .walls),
                ("iphone-6.9-3-arcade", .arcade, .office),
                ("iphone-6.9-4-nouns", .roster, .office),
                ("iphone-6.9-5-school", .school, .office),
            ]
            for (name, section, station) in phoneShots {
                model.section = section
                model.selectedStation = station
                try capture(StationScreen(model: model, television: false), width: 440, height: 956, scale: 3, to: output.appendingPathComponent(name + ".png"))
            }
            let ipadShots: [(String, SectionID, Channel)] = [
                ("ipad-13-1-live", .live, .office),
                ("ipad-13-2-guide", .guide, .walls),
                ("ipad-13-3-nouns", .roster, .office),
            ]
            for (name, section, station) in ipadShots {
                model.section = section
                model.selectedStation = station
                try capture(StationScreen(model: model, television: false), width: 1032, height: 1376, scale: 2, to: output.appendingPathComponent(name + ".png"))
            }
            let tvShots: [(String, SectionID, Channel)] = [
                ("appletv-1-live", .live, .office),
                ("appletv-2-guide", .guide, .walls),
                ("appletv-3-arcade", .arcade, .office),
                ("appletv-4-nouns", .roster, .office),
            ]
            for (name, section, station) in tvShots {
                model.section = section
                model.selectedStation = station
                if section == .arcade { model.arcade.startHosting() }
                try capture(StationScreen(model: model, television: true), width: 1920, height: 1080, scale: 1, to: output.appendingPathComponent(name + ".png"))
                if section == .arcade { model.arcade.stopHosting() }
            }
            model.section = .arcade
            model.arcade.previewHostRace()
            try capture(StationScreen(model: model, television: true), width: 1920, height: 1080, scale: 1, to: output.appendingPathComponent("appletv-5-derby.png"))
            model.arcade.leaveGame()
            model.arcade.stopHosting()
            let macShots: [(String, SectionID, Channel)] = [
                ("macos-1-live", .live, .office),
                ("macos-2-guide", .guide, .walls),
            ]
            for (name, section, station) in macShots {
                model.section = section
                model.selectedStation = station
                try capture(StationScreen(model: model, television: false), width: 1280, height: 800, scale: 2, to: output.appendingPathComponent(name + ".png"))
            }
            return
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
                let stem = name + "-" + String(describing: section)
                try renderWindow(StationScreen(model: model, television: tv), width: w, height: h, to: output.appendingPathComponent(stem + ".png"))
            }
        }
        // Night sky Live TV
        let originalNow = model.now
        model.now = ISO8601DateFormatter().date(from: "2026-12-29T05:15:00Z")!
        model.section = .live
        try renderWindow(StationScreen(model: model, television: false), width: 1090, height: 740, to: output.appendingPathComponent("night-live.png"))
        model.now = originalNow

        // Walls Guide with artist chips on ON NOW row
        model.selectedStation = .walls
        model.section = .guide
        try renderWindow(StationScreen(model: model, television: false), width: 1090, height: 740, to: output.appendingPathComponent("wide-guide-walls.png"))

        // Settings sheet
        try renderWindow(SettingsScreen(model: model) {}, width: 620, height: 760, to: output.appendingPathComponent("settings.png"))

        // Collector card PNG export
        let noun = model.library.roster.noun(on: 127)
        if let cardPNG = CardExporter.cardPNG(roster: model.library.roster, noun: noun) {
            try cardPNG.write(to: output.appendingPathComponent("collector-card-127.png"))
            print("collector-card-127", cardPNG.count)
        }

        // Arcade showcase renders: TV Hosting Hub w/ QR, Sunset Downs mid-race, Jam, Bells, Quiz, and Phone Controller
        model.section = .arcade
        model.arcade.previewHostRace()
        try renderWindow(StationScreen(model: model, television: true), width: 1720, height: 960, to: output.appendingPathComponent("arcade-derby-tv.png"))
        let phoneLayout = Layout(size: CGSize(width: 390, height: 760), television: false, accessible: false)
        let phoneController = DerbyScreen(
            snapshot: model.arcade.world.derby,
            players: model.arcade.displayedPlayers,
            localPlayer: model.arcade.room.localPlayer,
            isControllerMode: true,
            library: model.library,
            layout: phoneLayout,
            onAction: { _ in },
            onExit: {}
        )
        .background(Color.night)
        .foregroundStyle(Color.paper)
        try renderWindow(phoneController, width: 390, height: 760, to: output.appendingPathComponent("arcade-derby-phone.png"))

        model.arcade.activeGame = nil
        try renderWindow(StationScreen(model: model, television: true), width: 1720, height: 960, to: output.appendingPathComponent("arcade-hub-tv.png"))

        model.arcade.previewJam()
        try renderWindow(StationScreen(model: model, television: false), width: 1090, height: 740, to: output.appendingPathComponent("arcade-jam-wide.png"))

        model.arcade.previewBells()
        try renderWindow(StationScreen(model: model, television: false), width: 1090, height: 740, to: output.appendingPathComponent("arcade-bells-wide.png"))

        model.arcade.previewQuiz()
        try renderWindow(StationScreen(model: model, television: false), width: 1090, height: 740, to: output.appendingPathComponent("arcade-quiz-wide.png"))
    }
}
