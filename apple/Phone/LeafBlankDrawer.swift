import Foundation

/// Where the drawing on page 13 is put away. It's one file on this phone. It isn't backed up, so it doesn't turn up on another one, and nothing sends it anywhere.
@MainActor
enum Drawer {
    static var file: URL = {
        #if targetEnvironment(macCatalyst)
        // Nobody has this on a Mac. It's only ever looked at on one.
        return FileManager.default.temporaryDirectory.appendingPathComponent("page 13")
        #else
        return URL.applicationSupportDirectory.appendingPathComponent("page 13")
        #endif
    }()
    private static var known: Sketch?
    private static var putting: Task<Void, Never>?

    /// What's in it.
    static func look() -> Sketch? {
        if known == nil { known = (try? Data(contentsOf: file)).flatMap(Sketch.init(folded:)) ?? Sketch() }
        return known?.isBlank == false ? known : nil
    }

    /// Folding it up takes a moment, so that's done out of sight, one at a time and in order.
    static func put(_ sketch: Sketch) {
        guard sketch != known else { return }
        known = sketch
        let file = file, before = putting
        putting = Task.detached(priority: .utility) {
            await before?.value
            var file = file
            guard !sketch.isBlank, let folded = sketch.folded else { return (try? FileManager.default.removeItem(at: file)) ?? () }
            try? FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
            guard (try? folded.write(to: file, options: .atomic)) != nil else { return }
            var stays = URLResourceValues()
            stays.isExcludedFromBackup = true
            try? file.setResourceValues(stays)
        }
    }

    /// For tests: forget what's in it, and look again when somebody asks.
    static func shut() async {
        await putting?.value
        known = nil
    }
}
