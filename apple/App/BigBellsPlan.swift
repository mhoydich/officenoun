import SwiftUI

/// Who's behind the desk, which bells are in front of them, and where it all goes.
/// Everybody's bells are together, right in front of them, so nobody has to be told which are whose.
struct BigBellsPlan: Equatable {
    struct Place: Equatable, Identifiable {
        let id: UUID
        let bells: [Int]
        /// How far they are from the middle, and how much of the desk is theirs.
        let x: CGFloat, wide: CGFloat
    }
    /// From left to right.
    private(set) var people: [Place] = []
    /// Where each bell is, by its number.
    private(set) var bells = [CGFloat](repeating: 0, count: ArcadeEngine.bellCount)
    /// Their numbers, from left to right, and whose they are.
    private(set) var order: [Int] = []
    let wide: CGFloat, square: CGFloat

    /// The remote can ring any of them, so if there are phones in as well, whoever's got it only comes to help.
    @MainActor
    init(_ playing: [PlayerIdentity], _ evening: Evening) {
        let alone = evening.phones.isEmpty
        var groups: [(who: [(id: UUID, bells: [Int])], bells: Set<Int>)] = []
        for one in playing {
            let own = alone ? Array(0..<ArcadeEngine.bellCount) : Shares.bells(for: one.id, among: evening.people)
            var group = (who: [(id: one.id, bells: own)], bells: Set(own))
            // With more than six of you, some of you have the same bell, and then you stand together.
            for i in groups.indices.reversed() where !groups[i].bells.isDisjoint(with: group.bells) {
                group = (groups[i].who + group.who, groups[i].bells.union(group.bells))
                groups.remove(at: i)
            }
            groups.append(group)
        }
        groups.sort { ($0.bells.min() ?? 99) < ($1.bells.min() ?? 99) }

        square = playing.count > 6 ? 8 : 10
        let person = square * 23, gap: CGFloat = [0, 0, 56, 44, 32, 24, 16][min(6, groups.count)], room: CGFloat = 1730
        var apart: CGFloat = 280
        func width(_ group: (who: [(id: UUID, bells: [Int])], bells: Set<Int>), _ apart: CGFloat) -> CGFloat { max(CGFloat(group.bells.count) * apart, CGFloat(group.who.count) * person) }
        func all(_ apart: CGFloat) -> CGFloat { groups.reduce(gap * CGFloat(groups.count - 1)) { $0 + width($1, apart) } }
        while all(apart) > room, apart > 180 { apart -= 1 }
        wide = min(320, ((apart - 14) / 0.82).rounded())

        var left = -all(apart) / 2
        for group in groups {
            let side = width(group, apart), own = group.bells.sorted()
            for (i, bell) in own.enumerated() { bells[bell] = (left + side / 2 + (CGFloat(i) - CGFloat(own.count - 1) / 2) * apart).rounded() }
            order += own
            func middle(_ one: (id: UUID, bells: [Int])) -> Double { Double(one.bells.reduce(0, +)) / Double(max(1, one.bells.count)) }
            let share = side / CGFloat(group.who.count)
            for (i, one) in group.who.sorted(by: { middle($0) < middle($1) }).enumerated() {
                people.append(Place(id: one.id, bells: one.bells, x: (left + share * (CGFloat(i) + 0.5)).rounded(), wide: share))
            }
            left += side + gap
        }
    }

    func owners(_ bell: Int?) -> [Place] { bell.map { bell in people.filter { $0.bells.contains(bell) } } ?? [] }
}

/// What's happened, and when. The engine only ever says how things are now, and this works out what's just changed.
struct BigBellsNight: Equatable {
    var phase = BellChoirSnapshot.Phase.idle
    /// When each bell was last struck, and how hard he brought his pencil down on it.
    var rung = [Date?](repeating: nil, count: ArcadeEngine.bellCount)
    var beat: Date?
    var hops: [UUID: Int] = [:]
    /// How much of the tune he's played.
    var heard = 0
    /// The bell he's pointing at, or is about to.
    var pointed: Int?
    /// It's been tried before, and it went wrong.
    var again = false
    /// Keys on the hooks. One that's lost isn't taken down until it's dark.
    var keys = 0
    /// Whoever got the last one, and when.
    var hung: (Date, UUID?)?
    /// Whoever's got the remote has rung something, so they're in.
    var remote = false

    static func == (a: Self, b: Self) -> Bool {
        a.phase == b.phase && a.rung == b.rung && a.beat == b.beat && a.hops == b.hops && a.heard == b.heard && a.pointed == b.pointed && a.again == b.again && a.keys == b.keys && a.hung?.0 == b.hung?.0 && a.remote == b.remote
    }

    /// It might be told two things at once, if they were close together.
    @MainActor
    mutating func hear(_ old: BellChoirSnapshot?, _ new: BellChoirSnapshot, _ evening: Evening, at now: Date) {
        let fresh = old?.phase != new.phase, tune = old?.sequence != new.sequence
        var struck: Int?
        if old == nil { keys = new.streak }
        // Somebody rang one.
        if let old, old.phase == .playing, new.sequence == old.sequence, new.entered.count > old.entered.count, let bell = new.entered.last {
            struck = bell
            strike(bell, now)
            if new.lastRingerID == evening.me.id { remote = true }
            if new.phase != .missed, let who = new.lastRingerID { hops[who, default: 0] += 1 }
        }
        if fresh || (tune && new.phase == .listening) {
            if new.phase == .listening { (heard, again, keys, pointed) = (0, phase == .missed, new.streak, nil) }
            if new.phase == .playing || new.phase == .missed { pointed = nil }
            if new.phase == .celebrating, old != nil { (keys, hung) = (new.streak, (now, new.lastRingerID)) }
            phase = new.phase
        }
        // Or it's him, or it's all of them, one after another.
        guard new.highlightedBell != old?.highlightedBell || fresh, new.phase == .listening || new.phase == .celebrating else { return }
        if let bell = new.highlightedBell, bell != struck {
            strike(bell, now)
            pointed = bell
            if new.phase == .listening { heard += 1 }
            if new.phase == .celebrating { for one in BigBellsPlan(evening.playing(remote), evening).owners(bell) { hops[one.id, default: 0] += 1 } }
        } else if new.highlightedBell == nil, new.phase == .listening, heard > 0 {
            // It's rung, so he's off to the next one already.
            pointed = new.sequence.indices.contains(heard) ? new.sequence[heard] : nil
        }
    }

    private mutating func strike(_ bell: Int, _ now: Date) {
        if rung.indices.contains(bell) { rung[bell] = now }
        beat = now
    }
}
