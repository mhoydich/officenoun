import Foundation

/// The parts of the field that stay where they are: the walls, the posts, tonight's glass, and which way is downhill.
extension Rink {
    struct Edge {
        /// How far over it the puck is, and which way is back.
        let over: Double, out: Spot
        /// Which ring, if it's a ring.
        var ring: Int?
    }

    /// The closest edge of anything that doesn't move.
    func edge(_ spot: Spot) -> Edge {
        let x = abs(spot.x), y = abs(spot.y), sx = spot.x < 0 ? -1.0 : 1, sy = spot.y < 0 ? -1.0 : 1
        let inside = Size.bend - Size.puck, corner = Spot(x - (Size.half - Size.bend), y - (end - Size.bend))
        var best: Edge
        if corner.x > 0, corner.y > 0 {
            let far = corner.length
            best = Edge(over: far - inside, out: Spot(-sx * corner.x / far, -sy * corner.y / far))
        } else {
            best = Edge(over: x - (Size.half - Size.puck), out: Spot(-sx, 0))
            if x >= Size.goal, y - end + Size.puck > best.over { best = Edge(over: y - end + Size.puck, out: Spot(0, -sy)) }
            let post = Spot(x - Size.goal - Size.post, y - end), far = max(post.length, 1e-9), over = Size.post + Size.puck - far
            if over > best.over { best = Edge(over: over, out: Spot(sx * post.x / far, sy * post.y / far)) }
        }
        for i in 0..<night.rings.count {
            let ring = night.rings[i], away = spot - ring.at, far = max(away.length, 1e-9), over = ring.size + Size.puck - far
            if over > best.over { best = Edge(over: over, out: away * (1 / far), ring: i) }
        }
        return best
    }

    /// The field isn't quite flat. The puck rolls off the middle line and away from the walls, to somewhere a hand can get at it.
    func lean() -> Spot {
        let x = abs(puck.at.x), y = abs(puck.at.y), rest = end * 0.42
        // It's downhill into the goals, so nothing hangs about on the edge of one.
        if x < Size.goal - Size.puck, y > end - 44 { return Spot(0, puck.at.y > 0 ? 300 : -300) }
        // Dead on the line, it goes to whoever's turn it was.
        let way = puck.at.y > 0 ? 1.0 : puck.at.y < 0 ? -1 : last.way
        func slope(_ over: Double) -> Double { min(1, max(0, over / 30)) * 45 }
        var lean = Spot((puck.at.x < 0 ? 1 : -1) * slope(x - 120), way * (slope(rest - 40 - y) - slope(y - rest - 40)))
        // It's a little higher round the rings, so it doesn't lean on one all night.
        for ring in night.rings {
            let away = puck.at - ring.at, far = away.length, gap = far - ring.size - Size.puck
            if gap < 20 { lean += away * (45 * (1 - max(0, gap) / 20) / far) }
        }
        return lean
    }

    /// Your ring stays on your own half, and on the field.
    func reach(_ side: Side, _ spot: Spot) -> Spot {
        guard spot.x.isFinite, spot.y.isFinite else { return hands[side]?.at ?? home(side) }
        let wide = Size.half - Size.hand, deep = end - Size.hand, turn = Size.bend - Size.hand
        var x = min(wide, max(-wide, spot.x)), y = min(deep, max(Size.hand, spot.y * side.way))
        let over = Spot(abs(x) - (wide - turn), y - (deep - turn))
        if over.x > 0, over.y > 0, over.length > turn {
            let corner = over * (turn / over.length)
            x = (x < 0 ? -1 : 1) * (wide - turn + corner.x)
            y = deep - turn + corner.y
        }
        // A thousandth of a unit is plenty, and it keeps the sums exact.
        return Spot((x * 1024).rounded() / 1024, (y * side.way * 1024).rounded() / 1024)
    }

    /// Where a hand waits, and where the puck's served.
    func home(_ side: Side) -> Spot { Spot(0, side.way * (end - 104)) }
    func serve(_ side: Side) -> Spot { Spot(0, side.way * 62) }
}
