import SwiftUI

@main
struct PhoneApp: App {
    @UIApplicationDelegateAdaptor private var doorman: Doorman
    @State private var house = PhoneApp.build()
    var body: some Scene {
        WindowGroup {
            if let house {
                Front(house: house)
            } else {
                Text("something’s missing. take the app off and put it back.").padding(40)
            }
        }
    }

    private static func build() -> House? {
        guard let resources = Bundle.main.resourceURL, let library = try? StationLibrary(directory: resources.appendingPathComponent("Station", isDirectory: true)) else { return nil }
        return House(library: library, folder: resources.appendingPathComponent("Phone", isDirectory: true), clerk: TownClerk())
    }
}
