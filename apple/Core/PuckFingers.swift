extension Rink {
    /// Every finger on the field, and which one's got hold of which ring. Whoever's ring a finger gets when it lands, it stays theirs.
    struct Hold<Finger: Hashable> {
        /// In the order they came down. The last one's got the ring.
        private var down = Both<[Finger]>(near: [], far: [])
        /// The heel of a hand, a thumb keeping the phone still, or anything else that's had another finger come down after it.
        private var resting = Set<Finger>()
        /// About as far over the line as a finger gets by mistake.
        static var over: Double { 90 }

        func holding(_ side: Side) -> Finger? { down[side].last }

        /// Nobody's really got hold of it.
        private func free(_ side: Side) -> Bool { down[side].last.map(resting.contains) ?? true }

        /// A finger comes down. Says whose ring it's got, if it's got one.
        mutating func land(_ finger: Finger, at spot: Spot, in rink: Rink) -> Side? {
            let deep = abs(spot.y), first = rink.seats.near == .empty && rink.seats.far == .empty
            // Whoever's first in usually goes for the lamp. If they're on their own they're at the near end, so that's the one they get, whichever side of the line they touch.
            let half = spot.y < 0 && !(first && deep < Self.over) ? Side.far : .near
            // The heel of a hand on the edge of the phone isn't a second finger.
            if deep > rink.end, !down[half].isEmpty { return nil }
            // Just over the line, in front of somebody who's got hold of their ring, it's the other one reaching. If they've let go of theirs, that's the one they're after.
            let taken = rink.seats[half] == .owl || !free(half), over = deep < Self.over && deep < abs(rink.hands[half]?.at.y ?? 0)
            let side = taken && over && free(half.other) && rink.seats[half.other] == .person ? half.other : half
            if let had = down[side].last { resting.insert(had) }
            if deep > rink.end { resting.insert(finger) }
            down[side].append(finger)
            return side
        }

        /// Some of them have gone. Says which rings have been let go of, and who's got them now, if there was another finger there.
        mutating func lift(_ fingers: Set<Finger>) -> [(side: Side, now: Finger?)] {
            resting.subtract(fingers)
            return Side.allCases.compactMap { side in
                guard let had = down[side].last else { return nil }
                down[side].removeAll { fingers.contains($0) }
                return down[side].last == had ? nil : (side, down[side].last)
            }
        }
    }
}
