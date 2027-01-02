import SwiftUI

/// Where everything goes, for any phone: a lamp at the top, a name at the bottom, and as much of somebody as fits in between.
struct Spot: Equatable {
    /// The page, and that's all of the glass on nearly any phone.
    let size: CGSize
    let top: CGFloat
    let bottom: CGFloat
    /// How many dots there are to a point. Squares are only ever a whole number of them.
    let dots: CGFloat
    /// The glass, counted from the corner of the page. On a phone that folds the clock and the camera have a strip down one side, and the wall's the only thing that goes on behind them.
    let glass: CGRect

    init(size: CGSize, top: CGFloat, bottom: CGFloat, dots: CGFloat, glass: CGRect? = nil) {
        (self.size, self.top, self.bottom, self.dots, self.glass) = (size, top, bottom, dots, glass ?? CGRect(origin: .zero, size: size))
    }
    /// The page is whatever's clear of the edges.
    init(_ space: GeometryProxy, dots: CGFloat) {
        let clear = space.clear
        self.init(size: clear.size, top: space.safeAreaInsets.top, bottom: space.safeAreaInsets.bottom, dots: dots, glass: CGRect(origin: CGPoint(x: -clear.minX, y: 0), size: space.glass))
    }

    var margin: CGFloat { size.width > 400 ? 26 : 22 }
    var floor: CGFloat { (size.height * 0.73).rounded() }
    var lamp: CGPoint { CGPoint(x: size.width / 2, y: max(top, 14) + 26) }
    var tube: CGFloat { (size.width * 0.6).rounded() }
    var way: CGRect { CGRect(x: margin - 15, y: max(top, 12) + 2, width: 48, height: 48) }
    /// Everything above a line, right across the glass.
    func top(to line: CGFloat) -> CGRect { CGRect(x: glass.minX, y: 0, width: glass.width, height: line) }
    /// The nearest size that keeps everybody's squares square.
    func whole(_ side: CGFloat) -> CGFloat { (side * dots / 32).rounded(.down) * 32 / dots }
    /// At the end, where the shelves stop and the owl starts. Bigger letters need more of it.
    func split(_ type: CGFloat) -> CGFloat { size.height * (0.665 - 0.22 * (min(1.65, max(1, type)) - 1)) }

    /// Whole, with their feet on the label and their head in the middle, as big as the room allows.
    @MainActor func frame(_ who: Newcomer) -> CGRect {
        let wide = (size.width - 12) / CGFloat(who.columns.count), tall = (floor - lamp.y - 18) / CGFloat(32 - who.top)
        let square = whole(min(wide, tall) * 32) / 32, middle = CGFloat(who.columns.lowerBound + who.columns.upperBound + 1) / 2
        return CGRect(x: ((size.width / 2 - middle * square) * dots).rounded() / dots, y: floor - square * 32, width: square * 32, height: square * 32)
    }
}

extension View {
    /// From one side of the glass to the other, whatever page it's on.
    func across(_ spot: Spot) -> some View { frame(width: spot.glass.width).offset(x: spot.glass.minX) }
    /// And the page itself, on the glass.
    func laid(_ spot: Spot) -> some View {
        frame(width: spot.size.width, height: spot.size.height, alignment: .topLeading).offset(x: -spot.glass.minX).frame(width: spot.glass.width, height: spot.glass.height, alignment: .topLeading)
    }
}
