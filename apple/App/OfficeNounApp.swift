import SwiftUI

@main
struct OfficeNounApp: App {
    private let library: StationLibrary? = Bundle.main.resourceURL.flatMap {
        try? StationLibrary(directory: $0.appendingPathComponent("Station", isDirectory: true))
    }

    var body: some Scene {
        #if os(macOS)
        Window("Office Noun", id: "station") {
            content.frame(minWidth: 355, minHeight: 490)
        }
        .windowResizability(.contentMinSize)
        .defaultSize(width: 1090, height: 770)
        #else
        WindowGroup { content }
        #endif
    }

    @ViewBuilder private var content: some View {
        if let library {
            AppHost(library: library)
        } else {
            ContentUnavailableView("The collection didn’t load", systemImage: "shippingbox",
                                   description: Text("Reinstall Office Noun to restore the bundled artwork."))
        }
    }
}

private struct AppHost: View {
    @StateObject private var model: StationModel
    @Environment(\.scenePhase) private var scenePhase

    init(library: StationLibrary) {
        _model = StateObject(wrappedValue: StationModel(library: library))
    }

    var body: some View {
        Group {
            #if os(macOS)
            if let playing = model.playing {
                player(playing).id(playing)
            } else {
                StationScreen(model: model)
            }
            #else
            StationScreen(model: model)
                .fullScreenCover(item: $model.playing) { playing in
                    player(playing).id(playing)
                }
            #endif
        }
        .preferredColorScheme(.dark)
        .onOpenURL(perform: model.open)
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
                let wait = 15 - Date().timeIntervalSince1970.truncatingRemainder(dividingBy: 15)
                do { try await Task.sleep(for: .seconds(wait)) } catch { return }
            }
        }
    }

    private func player(_ channel: Channel) -> some View {
        PlayerScreen(channel: channel, service: model.service) {
            model.playing = nil
        }
    }
}
