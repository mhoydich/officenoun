import SwiftUI

extension View {
    /// The way out of any of the rooms off his desk. It's the lamp from the museum, in the corner it's in there, so there's only one to learn and your thumb's already learnt it.
    /// It's off while there's something on that you'd rather look at.
    func wayOut(_ on: Bool = true, act: @escaping () -> Void) -> some View {
        overlay {
            GeometryReader { space in
                if on {
                    let margin: CGFloat = space.size.width > 400 ? 26 : 22
                    Button(action: act) { Sign("desk") { Image(systemName: "lamp.desk.fill") } }
                        .buttonStyle(Pressed())
                        .accessibilityLabel("Back to the desk")
                        .position(x: space.size.width - margin - 14, y: WayOut.level(under: space.safeAreaInsets.top) + 24)
                        .transition(.opacity)
                }
            }
        }
        // Said to be a page with things on it. Without this, a room that opens with nothing on it but the lamp makes the two of them one thing, and the lamp says it's as big as the room.
        .accessibilityElement(children: .contain)
    }
}

enum WayOut {
    /// What a heading leaves for it on the right.
    static let wide: CGFloat = 40
    /// Where the lamp starts, and a heading with it, counting from the bottom of whatever the phone's got up there.
    static func level(under top: CGFloat) -> CGFloat { max(top, Look.ceiling) - top }
}
