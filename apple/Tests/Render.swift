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
        } else {
            // Provide a realistic local fixture so Live and Guide previews show full states.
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
        // Extra showcase renders: Night sky Live TV, Walls Guide with artist chips, and Settings sheet.
        let originalNow = model.now
        model.now = ISO8601DateFormatter().date(from: "2026-12-29T05:15:00Z")!
        let nightLive = StationScreen(model: model, television: false)
            .frame(width: 1090, height: 740)
            .environment(\.colorScheme, .dark)
        model.section = .live
        let nightWin = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1090, height: 740), styleMask: .borderless, backing: .buffered, defer: false)
        nightWin.isReleasedWhenClosed = false
        let nightHost = NSHostingView(rootView: nightLive)
        nightHost.frame = NSRect(x: 0, y: 0, width: 1090, height: 740)
        nightWin.contentView = nightHost
        nightHost.layoutSubtreeIfNeeded()
        RunLoop.current.run(until: Date().addingTimeInterval(0.085))
        if let img = nightHost.bitmapImageRepForCachingDisplay(in: nightHost.bounds),
           let _ = Optional(nightHost.cacheDisplay(in: nightHost.bounds, to: img)),
           let png = img.representation(using: .png, properties: [:]) {
            try png.write(to: output.appendingPathComponent("night-live.png"))
            print("night-live", img.pixelsWide, img.pixelsHigh, png.count)
        }
        nightWin.close()
        model.now = originalNow

        // Walls Guide preview showing Artist chips & grouped sections
        model.selectedStation = .walls
        model.section = .guide
        let wallsView = StationScreen(model: model, television: false)
            .frame(width: 1090, height: 740)
            .environment(\.colorScheme, .dark)
        let wallsWin = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1090, height: 740), styleMask: .borderless, backing: .buffered, defer: false)
        wallsWin.isReleasedWhenClosed = false
        let wallsHost = NSHostingView(rootView: wallsView)
        wallsHost.frame = NSRect(x: 0, y: 0, width: 1090, height: 740)
        wallsWin.contentView = wallsHost
        wallsHost.layoutSubtreeIfNeeded()
        RunLoop.current.run(until: Date().addingTimeInterval(0.085))
        if let img = wallsHost.bitmapImageRepForCachingDisplay(in: wallsHost.bounds),
           let _ = Optional(wallsHost.cacheDisplay(in: wallsHost.bounds, to: img)),
           let png = img.representation(using: .png, properties: [:]) {
            try png.write(to: output.appendingPathComponent("wide-guide-walls.png"))
            print("wide-guide-walls", img.pixelsWide, img.pixelsHigh, png.count)
        }
        wallsWin.close()

        // Settings sheet preview
        let settingsView = SettingsScreen(model: model) {}
            .frame(width: 620, height: 760)
            .environment(\.colorScheme, .dark)
        let setWin = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 620, height: 760), styleMask: .borderless, backing: .buffered, defer: false)
        setWin.isReleasedWhenClosed = false
        let setHost = NSHostingView(rootView: settingsView)
        setHost.frame = NSRect(x: 0, y: 0, width: 620, height: 760)
        setWin.contentView = setHost
        setHost.layoutSubtreeIfNeeded()
        RunLoop.current.run(until: Date().addingTimeInterval(0.085))
        if let img = setHost.bitmapImageRepForCachingDisplay(in: setHost.bounds),
           let _ = Optional(setHost.cacheDisplay(in: setHost.bounds, to: img)),
           let png = img.representation(using: .png, properties: [:]) {
            try png.write(to: output.appendingPathComponent("settings.png"))
            print("settings", img.pixelsWide, img.pixelsHigh, png.count)
        }
        setWin.close()

        // Collector card PNG export check
        let noun = model.library.roster.noun(on: 127)
        if let cardPNG = CardExporter.cardPNG(roster: model.library.roster, noun: noun) {
            try cardPNG.write(to: output.appendingPathComponent("collector-card-127.png"))
            print("collector-card-127", cardPNG.count)
        }
    }
}
