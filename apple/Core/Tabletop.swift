import CoreGraphics

/// Where the magazine lies, on any phone. Nearly all of it is page, with a bit of dark table showing round the edges.
struct Tabletop: Equatable, Sendable {
    let size: CGSize
    let page: CGRect
    /// The middle of the cross that takes you back to the museum. It's on the table, not on the page.
    let cross: CGPoint

    init(size: CGSize, top: CGFloat, bottom: CGFloat) {
        self.size = size
        cross = CGPoint(x: size.width - 34, y: top + 24)
        let high = top + 48, tall = size.height - high - (bottom > 0 ? 24 : 12)
        // On a phone it's as wide as the table will let it be. In one of an iPad's odd windows it's still the shape of a magazine.
        let wide = min(size.width - 20, (tall * 0.72).rounded())
        page = CGRect(x: ((size.width - wide) / 2).rounded(), y: high, width: wide, height: tall)
    }
}
