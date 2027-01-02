import SwiftUI

#if os(iOS)
/// iOS hands over a tapped reminder during launch, so its delegate has to be in place before launch ends.
private final class StationAppDelegate: NSObject, UIApplicationDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        ReminderManager.shared.attach { StationIntentBridge.shared.enqueue($0) }
        return true
    }
}
#endif

@main
struct OfficeNounApp: App {
    #if os(iOS)
    @UIApplicationDelegateAdaptor(StationAppDelegate.self) private var appDelegate
    #endif
    @StateObject private var store = StationBootstrap()

    var body: some Scene {
        #if os(macOS)
        Window("Office Noun", id: "station") {
            content.frame(minWidth: 355, minHeight: 490)
        }
        .windowResizability(.contentMinSize)
        .defaultSize(width: 1120, height: 780)
        .commands {
            if let model = store.model {
                StationCommands(model: model)
            }
        }
        MenuBarExtra("Office Noun", systemImage: "tv") {
            if let model = store.model {
                StationMenuExtra(model: model)
            }
        }
        #else
        WindowGroup { content }
            #if !os(tvOS)
            .commands {
                if let model = store.model {
                    StationCommands(model: model)
                }
            }
            #endif
        #endif
    }

    @ViewBuilder private var content: some View {
        if let model = store.model {
            AppHost(model: model)
        } else {
            ContentUnavailableView("The collection didn’t load", systemImage: "shippingbox",
                                   description: Text("Reinstall Office Noun to restore the bundled artwork."))
        }
    }
}

@MainActor
private final class StationBootstrap: ObservableObject {
    let model: StationModel?
    init() {
        let library = Bundle.main.resourceURL.flatMap {
            try? StationLibrary(directory: $0.appendingPathComponent("Station", isDirectory: true))
        }
        model = library.map { StationModel(library: $0) }
    }
}

#if !os(tvOS)
private struct StationCommands: Commands {
    @ObservedObject var model: StationModel

    var body: some Commands {
        CommandMenu("Station") {
            Button("Live TV") { model.playing = nil; model.section = .live }
                .keyboardShortcut("1", modifiers: .command)
            Button("Programme Guide") { model.playing = nil; model.section = .guide }
                .keyboardShortcut("2", modifiers: .command)
            Button("Office Arcade") { model.playing = nil; model.section = .arcade }
                .keyboardShortcut("3", modifiers: .command)
            Button("Nouns Roster") { model.playing = nil; model.section = .roster }
                .keyboardShortcut("4", modifiers: .command)
            Button("Picture School") { model.playing = nil; model.section = .school }
                .keyboardShortcut("5", modifiers: .command)
            Divider()
            Button("Watch The Office") { model.tune(.office) }
                .keyboardShortcut("1", modifiers: [.command, .shift])
            Button("Watch The Walls") { model.tune(.walls) }
                .keyboardShortcut("2", modifiers: [.command, .shift])
            Button("Refresh Guide") { Task { await model.update() } }
                .keyboardShortcut("r", modifiers: .command)
            Divider()
            Button("Previous Day / Lesson") { model.stepActiveItem(-1) }
                .keyboardShortcut("[", modifiers: .command)
                .disabled(model.playing != nil || model.section == .live)
            Button("Next Day / Lesson") { model.stepActiveItem(1) }
                .keyboardShortcut("]", modifiers: .command)
                .disabled(model.playing != nil || model.section == .live)
            Divider()
            Button("Settings…") { model.showSettings = true }
                .keyboardShortcut(",", modifiers: .command)
        }
        CommandMenu("Playback") {
            Button("Play / Pause") { model.activeCommand = .togglePlayPause }
                .keyboardShortcut(.space, modifiers: [])
                .disabled(model.playing == nil)
            Button("Switch Channel") { model.activeCommand = .switchChannel }
                .keyboardShortcut("k", modifiers: .command)
                .disabled(model.playing == nil)
            Button("Mute / Unmute") { model.activeCommand = .toggleMute }
                .keyboardShortcut("m", modifiers: .command)
                .disabled(model.playing == nil)
            Button("Identify Artwork") { model.activeCommand = .identifyArtwork }
                .keyboardShortcut("i", modifiers: .command)
                .disabled(model.playing != .walls)
            Divider()
            Menu("Sleep Timer") {
                Button("Off") { model.activeCommand = .setSleep(.off) }
                Button("15 minutes") { model.activeCommand = .setSleep(.minutes(15)) }
                Button("30 minutes") { model.activeCommand = .setSleep(.minutes(30)) }
                Button("60 minutes") { model.activeCommand = .setSleep(.minutes(60)) }
            }
            .disabled(model.playing == nil)
        }
    }
}
#endif

#if os(macOS)
private struct StationMenuExtra: View {
    @ObservedObject var model: StationModel
    @Environment(\.openWindow) private var openWindow

    var body: some View {
        let office = model.guide.current(.office, at: model.now)
        let walls = model.guide.current(.walls, at: model.now)
        let todayNoun = model.library.roster.noun(on: model.today)
        Text("El Segundo · Day \(model.today) (\(todayNoun.department))")
        Text(OfficeCalendar.pacificTimeLabel(at: model.now) + " · " + model.skyMood.label)
        Divider()
        Button("01 The Office" + (office.map { " — \($0.title) (\($0.remainingLabel(at: model.now)))" } ?? "")) {
            openWindow(id: "station")
            NSApp.activate(ignoringOtherApps: true)
            model.tune(.office)
        }
        Button("02 The Walls" + (walls.map { " — \($0.title) (\($0.remainingLabel(at: model.now)))" } ?? "")) {
            openWindow(id: "station")
            NSApp.activate(ignoringOtherApps: true)
            model.tune(.walls)
        }
        Divider()
        Button("Office Arcade — Sunset Downs & Jam") {
            openWindow(id: "station")
            NSApp.activate(ignoringOtherApps: true)
            model.playing = nil
            model.section = .arcade
        }
        Button("Today’s Noun — Day \(model.today) · \(todayNoun.department)") {
            openWindow(id: "station")
            NSApp.activate(ignoringOtherApps: true)
            model.playing = nil
            model.selectedDay = nil
            model.section = .roster
        }
        Button("Programme Guide") {
            openWindow(id: "station")
            NSApp.activate(ignoringOtherApps: true)
            model.playing = nil
            model.section = .guide
        }
        Button("Refresh Guide") {
            Task { await model.update() }
        }
        Divider()
        Button("Open Office Noun") {
            openWindow(id: "station")
            NSApp.activate(ignoringOtherApps: true)
        }
        Button("Quit Office Noun") {
            NSApp.terminate(nil)
        }
        .keyboardShortcut("q")
    }
}
#endif

private struct AppHost: View {
    @ObservedObject var model: StationModel
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        Group {
            #if os(macOS)
            if let playing = model.playing {
                player(playing)
            } else {
                StationScreen(model: model)
            }
            #else
            StationScreen(model: model)
                .fullScreenCover(isPresented: Binding(
                    get: { model.playing != nil },
                    set: { if !$0 { model.playing = nil } }
                )) {
                    // Not `item:`. A new item closes the cover and opens another, which stops the new stream.
                    player(model.playing ?? .office)
                }
            #endif
        }
        .preferredColorScheme(.dark)
        .onOpenURL(perform: open)
        #if canImport(AppIntents) && !STATION_RENDER
        .onAppear {
            if let pending = StationIntentBridge.shared.consumePending() {
                open(pending)
            }
        }
        .onReceive(NotificationCenter.default.publisher(for: StationIntentBridge.openNotification)) { note in
            if let url = note.object as? URL {
                _ = StationIntentBridge.shared.consumePending()
                open(url)
            }
        }
        #endif
        .task(id: scenePhase) {
            #if DEBUG
            if ProcessInfo.processInfo.environment["OFFICE_OFFLINE_TEST"] == "1" { return }
            #endif
            if scenePhase == .active { await model.listen() }
        }
        .task(id: scenePhase) {
            guard scenePhase == .active else { return }
            while !Task.isCancelled {
                model.now = Date()
                model.pruneExpiredReminders()
                let wait = 15 - Date().timeIntervalSince1970.truncatingRemainder(dividingBy: 15)
                do { try await Task.sleep(for: .seconds(wait)) } catch { return }
            }
        }
    }

    /// The clock stops in the background. Without this, today's Noun is "tomorrow" on the first link of the morning.
    private func open(_ url: URL) {
        model.now = Date()
        model.open(url)
    }

    private func player(_ channel: Channel) -> some View {
        PlayerScreen(channel: channel, model: model) {
            model.playing = nil
        }
    }
}
