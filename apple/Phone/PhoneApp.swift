import SwiftUI

@main
struct PhoneApp: App {
    @UIApplicationDelegateAdaptor private var doorman: Doorman
    @State private var house = PhoneApp.build()
    var body: some Scene {
        WindowGroup {
            if let house {
                Front(house: house).modifier(Windowed())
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

/// On an iPad the app can be in a window. The window's own buttons are in the top left corner, and so are some of ours, so everything starts under them, the way it does under a camera.
/// And it can be as small as the smallest phone. Any smaller and there'd be nowhere to put him.
struct Windowed: ViewModifier {
    @State private var buttons: CGFloat = 0
    static let least = CGSize(width: 320, height: 568)

    func body(content: Content) -> some View {
        let big = Doorman.big
        content
            .safeAreaPadding(.top, buttons)
            .onGeometryChange(for: CGFloat.self) { space in
                guard big, #available(iOS 26, *) else { return 0 }
                return max(0, space.containerCornerInsets.topLeading.height - space.safeAreaInsets.top)
            } action: { buttons = $0 }
            .onAppear {
                guard big else { return }
                UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first?.sizeRestrictions?.minimumSize = Self.least
            }
    }
}
