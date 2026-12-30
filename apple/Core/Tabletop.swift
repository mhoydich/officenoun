import CoreGraphics

/// Where the magazine lies, on any phone. Nearly all of it is page, with a bit of dark table showing round the edges.
struct Tabletop: Equatable, Sendable {
    let size: CGSize
    let page: CGRect
    /// The middle of the cross that takes you back to the museum. It's on the table, not on the page.
    let cross: CGPoint

    /// `clear` is the part of the glass there's nothing over. The table goes on past it, and the magazine doesn't.
    init(size: CGSize, top: CGFloat, bottom: CGFloat, clear: CGRect? = nil) {
        let clear = clear ?? CGRect(origin: .zero, size: size)
        self.size = size
        cross = CGPoint(x: clear.maxX - 34, y: top + 24)
        let high = top + 48, tall = size.height - high - (bottom > 0 ? 24 : 12)
        // On a phone it's as wide as the table will let it be. In one of an iPad's odd windows it's still the shape of a magazine.
        let wide = min(clear.width - 20, (tall * 0.72).rounded())
        page = CGRect(x: (clear.midX - wide / 2).rounded(), y: high, width: wide, height: tall)
    }
}
