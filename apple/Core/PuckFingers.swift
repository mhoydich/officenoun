extension Rink {
    /// Every finger on the field, and which one's got hold of which ring. Whichever half a finger lands on is whose it is, and it stays theirs.
    struct Hold<Finger: Hashable> {
        /// In the order they came down. The last one's got the ring.
        private var down = Both<[Finger]>(near: [], far: [])
        /// Any that came down near the middle while somebody already had hold of that half. That's the other person reaching over, so they don't get your ring off you.
        private var reaching = Set<Finger>()
        /// About as far over the line as a finger gets by mistake.
        static var over: Double { 90 }

        func holding(_ side: Side) -> Finger? { down[side].last }

        /// A finger comes down. Says whether it's got the ring.
        mutating func land(_ finger: Finger, on side: Side, at spot: Spot, end: Double) -> Bool {
            if let has = down[side].last {
                // The heel of a hand on the edge of the phone isn't a second finger.
                if abs(spot.y) > end { return false }
                if abs(spot.y) < Self.over, !reaching.contains(has) {
                    reaching.insert(finger)
                    down[side].insert(finger, at: 0)
                    return false
                }
            }
            down[side].append(finger)
            return true
        }

        /// Some of them have gone. Says which rings have been let go of, and who's got them now, if there was another finger there.
        mutating func lift(_ fingers: Set<Finger>) -> [(side: Side, now: Finger?)] {
            reaching.subtract(fingers)
            return Side.allCases.compactMap { side in
                guard let had = down[side].last else { return nil }
                down[side].removeAll { fingers.contains($0) }
                return down[side].last == had ? nil : (side, down[side].last)
            }
        }
    }
}
