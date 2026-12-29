import SwiftUI

/// Who's come in, and what they're all doing about it. Everybody goes and stands under whichever lamp's on.
/// They walk in looking at their phones, so whoever was in last gets bumped into, and everybody moves up.
/// It's all in squares, six units to a square, and nothing's worked out while they're standing still.
@MainActor
final class BigRoomFloor: ObservableObject {
    static let square: CGFloat = 6
    /// How many phones the door lets in, and then it's shut till somebody goes.
    static let holds = 7
    /// Where they come out from, behind the near wall, and how far along they can stand.
    static let door = 104, near = 152, far = 285
    /// They leave some room by the door, or nobody'd see it when the next one walks into them. If it's crowded they have to use it.
    private static func front(_ count: Int) -> Int { count > 6 ? near : 164 }
    /// As near as two people can be without one of them saying something.
    private static let close = 18.0
    /// How much room there is for each of them, when there are this many.
    private static let gaps = [0, 0, 27, 26, 25, 24, 22, 21, 19]
    static func gap(_ count: Int, still: Bool) -> Int { still ? 19 : gaps[min(count, 8)] }
    /// If nobody's to move about, everybody has a place and stays in it. It fills up from the middle.
    private static let spots = [209, 228, 190, 247, 171, 266, 152, 285]

    /// What somebody looks like at the moment.
    struct Guest: Identifiable, Equatable {
        enum Phone { case side, up, off }
        var id: UUID { who.id }
        var name: String { who.name.lowercased() }
        fileprivate(set) var who: PlayerIdentity
        fileprivate(set) var x: Int
        fileprivate(set) var up = 0, leg = 0
        fileprivate(set) var turned = false, named = false, leaving = false
        fileprivate(set) var eyes = Horse.Eyes.up, phone = Phone.side
        /// Which of the two rows their name's in, if it takes two.
        fileprivate(set) var row = 0
    }

    enum News: Equatable { case came(PlayerIdentity), bumped(PlayerIdentity), went(PlayerIdentity), back(PlayerIdentity) }

    @Published private(set) var guests: [Guest] = []
    @Published private(set) var restless = false
    /// Something the owl might want to say something about, and how many of them there are now.
    var tell: (News, Int) -> Void = { _, _ in }

    private enum Doing { case waiting, reading, oh(until: TimeInterval), standing, leaving }
    private struct Mind {
        var doing = Doing.standing
        var at: Double, target: Int
        var since: TimeInterval = 0, hopped: TimeInterval = -1, glance: TimeInterval = -1
        var walked = 0.0
        /// Nobody walks at quite the same speed as anybody else.
        let pace: Double
    }
    private var minds: [UUID: Mind] = [:]
    /// Who's in, from whoever's furthest along to whoever's nearest the door.
    private var line: [UUID] = []
    private var here: Int { guests.filter { !$0.leaving }.count }
    private var lamp = 150, last: TimeInterval = 0, still = false, met = false

    /// Everybody who's got a phone in the room, whenever that changes.
    func hear(_ phones: [PlayerIdentity], still: Bool, now: TimeInterval) {
        let calmed = still && !self.still
        self.still = still
        defer { settle(now); met = true }
        for i in guests.indices where !guests[i].leaving && !phones.contains(where: { $0.id == guests[i].id }) { go(i, now) }
        if still {
            // Nobody walks out. They're there, and then they aren't.
            for guest in guests where guest.leaving { minds[guest.id] = nil }
            guests.removeAll { $0.leaving }
            if calmed { for (i, guest) in guests.enumerated() { minds[guest.id]?.target = Self.spots[i % Self.spots.count] } }
        }
        for who in phones {
            if let i = guests.firstIndex(where: { $0.id == who.id }) {
                // It's still them, whoever they've decided to be.
                if guests[i].who.nounDay != who.nounDay, !still { minds[who.id]?.hopped = now }
                guests[i].who = who
                if guests[i].leaving { comeBack(i, who, now) }
            } else if let i = guests.firstIndex(where: { $0.leaving && $0.who.name == who.name && $0.who.nounDay == who.nounDay }), let mind = minds.removeValue(forKey: guests[i].id) {
                // The same person with a new number on them, because their phone dropped out for a moment.
                minds[who.id] = mind
                guests[i].who = who
                comeBack(i, who, now)
            } else {
                come(who, now)
            }
        }
    }

    /// The lamp's moved, so they all go and see what's under it.
    func look(at x: CGFloat, now: TimeInterval) {
        guard lamp != Int(x / Self.square) else { return }
        lamp = Int(x / Self.square)
        guard !still else { return }
        // Whoever's nearest notices first.
        let order = line.sorted { abs(at($0) - Double(lamp)) < abs(at($1) - Double(lamp)) }
        for (i, id) in order.enumerated() { minds[id]?.since = now + 0.06 + 0.09 * Double(i) }
        settle(now)
    }

    /// Somebody's pressed it, and it's about to start.
    func jump(now: TimeInterval) {
        guard !still, !line.isEmpty else { return }
        for (i, id) in line.enumerated() { minds[id]?.hopped = now + 0.03 * Double(i) }
        restless = true
    }

    // MARK: Coming and going

    private func come(_ who: PlayerIdentity, _ now: TimeInterval) {
        var mind = Mind(at: Double(Self.door), target: Self.near, pace: 0.9 + Double(who.id.uuid.15 % 21) / 100)
        guard met, !still else {
            // They were here before we were, or they'd rather not walk.
            if still { mind.target = Self.spots.first { spot in !minds.values.contains { $0.target == spot } } ?? Self.near }
            mind.at = Double(mind.target)
            line.append(who.id)
            minds[who.id] = mind
            guests.append(Guest(who: who, x: mind.target, named: true))
            if met { tell(.came(who), here) }
            return
        }
        mind.doing = .waiting
        mind.since = now + 0.15
        minds[who.id] = mind
        guests.append(Guest(who: who, x: Self.door, eyes: .down, phone: .up))
        tell(.came(who), here)
    }

    private func go(_ i: Int, _ now: TimeInterval) {
        let id = guests[i].id
        guests[i].leaving = true
        guests[i].named = false
        guests[i].phone = .off
        line.removeAll { $0 == id }
        minds[id]?.doing = .leaving
        minds[id]?.since = now + 0.25
        tell(.went(guests[i].who), here)
        for (k, other) in line.enumerated() { minds[other]?.since = now + 0.5 + 0.08 * Double(k) }
    }

    private func comeBack(_ i: Int, _ who: PlayerIdentity, _ now: TimeInterval) {
        guests[i].leaving = false
        guests[i].phone = .up
        guests[i].eyes = .ahead
        minds[who.id]?.doing = .reading
        minds[who.id]?.since = now + 0.2
        tell(.back(who), here)
    }

    /// They're in. Everybody else moves up, one after another.
    private func join(_ id: UUID, _ now: TimeInterval) {
        guard !line.contains(id) else { return }
        for (k, other) in line.reversed().enumerated() {
            minds[other]?.since = now + 0.1 + 0.09 * Double(k)
            minds[other]?.hopped = now + 0.09 * Double(k)
        }
        line.append(id)
        place()
    }

    /// Where they all ought to be. They stay in whatever order they're really in, or two of them could stand there waiting for each other all night.
    private func place() {
        line.sort { at($0) > at($1) }
        let gap = Self.gap(line.count, still: false), long = gap * max(0, line.count - 1), left = max(Self.front(line.count), min(Self.far - long, lamp - long / 2))
        for (i, id) in line.enumerated() { minds[id]?.target = left + long - i * gap }
    }
    private func at(_ id: UUID) -> Double { minds[id]?.at ?? 0 }

    private func settle(_ now: TimeInterval) {
        guard !still else {
            restless = false
            line = guests.map(\.id)
            for i in guests.indices {
                guard let x = minds[guests[i].id]?.target else { continue }
                minds[guests[i].id] = Mind(at: Double(x), target: x, pace: 1)
                guests[i] = Guest(who: guests[i].who, x: x, named: true, row: (x - Self.near) / 19 % 2)
            }
            return
        }
        place()
        restless = !guests.isEmpty
        guard !met else { return }
        for i in guests.indices {
            guard let place = line.firstIndex(of: guests[i].id), let x = minds[guests[i].id]?.target else { continue }
            minds[guests[i].id]?.at = Double(x)
            (guests[i].x, guests[i].row, guests[i].turned) = (x, place % 2, x > lamp)
        }
    }

    // MARK: Moving, thirty times a second and only while somebody is

    func step(_ now: TimeInterval) {
        let took = min(0.1, max(0.001, now - last))
        last = now
        var next = guests, busy = false, gone: [UUID] = []
        for i in next.indices {
            let id = next[i].id
            guard var mind = minds[id] else { continue }
            let before = mind.at
            switch mind.doing {
            case .waiting:
                busy = true
                // One at a time through there.
                if now >= mind.since, !next.contains(where: { $0.id != id && !$0.leaving && $0.x < Self.door + 22 && $0.x > Self.door - 1 && isIn($0.id) }) { mind.doing = .reading }
            case .reading:
                busy = true
                guard now >= mind.since else { break }
                mind.at += 60 * mind.pace * took
                let ahead = others(next, id).filter { at($0) > before }.min { at($0) < at($1) }
                if let ahead, at(ahead) - mind.at < Self.close {
                    bump(id, into: ahead, &mind, now)
                } else if ahead == nil, mind.at >= Double(target(for: id)) + 22 {
                    // He's walked straight past it.
                    mind.doing = .oh(until: now + 0.75)
                    mind.at = Double(target(for: id)) + 22
                }
            case .oh(let until):
                busy = true
                if now >= until - 0.45 { next[i].eyes = .ahead; next[i].phone = .side }
                if now >= until {
                    mind.doing = .standing
                    mind.since = now
                    minds[id] = mind
                    join(id, now)
                    mind = minds[id] ?? mind
                }
            case .standing:
                let way = Double(mind.target) - mind.at
                if abs(way) < 0.5 {
                    mind.at = Double(mind.target)
                    next[i].eyes = now < mind.glance ? .ahead : .up
                    if now < mind.glance { busy = true } else { next[i].turned = mind.target > lamp }
                    next[i].named = true
                } else {
                    busy = true
                    if now >= mind.since {
                        let speed = (abs(way) > 14 ? 80 : 44) * mind.pace
                        mind.at += min(abs(way), speed * took) * (way < 0 ? -1 : 1)
                        // Nobody walks through anybody. If it's somebody looking at their phone, that's a bump.
                        let others = others(next, id), place = line.firstIndex(of: id) ?? 0
                        func ahead(_ other: UUID) -> Bool { line.firstIndex(of: other).map { $0 < place } ?? (at(other) > before) }
                        if way > 0, let by = others.filter(ahead).min(by: { at($0) < at($1) }) { mind.at = max(before, min(mind.at, at(by) - Self.close)) }
                        if way < 0, let by = others.filter({ !ahead($0) }).max(by: { at($0) < at($1) }), mind.at < at(by) + Self.close {
                            mind.at = min(before, at(by) + Self.close)
                            if case .reading? = minds[by]?.doing, var them = minds[by] {
                                bump(by, into: id, &them, now)
                                minds[by] = them
                                (mind.hopped, mind.glance) = (now, now + 0.9)
                            }
                        }
                        next[i].turned = way < 0
                        next[i].eyes = .ahead
                    }
                }
            case .leaving:
                busy = true
                next[i].eyes = .ahead
                next[i].turned = true
                if now >= mind.since { mind.at -= 48 * mind.pace * took }
                if mind.at < Double(Self.door) { gone.append(id) }
            }
            mind.walked += abs(mind.at - before)
            let hop = (now - mind.hopped) / 0.3, walking = abs(mind.at - before) > 0.01
            // There's always one more to do after the last step, to put the foot down.
            if walking || hop < 1 { busy = true }
            next[i].x = Int(mind.at.rounded())
            // Up a square on every other step, the way everybody in here walks.
            next[i].leg = walking ? 1 + Int(mind.walked / 6) % 2 : 0
            next[i].up = (walking && Int(mind.walked / 3) % 2 == 1 ? 1 : 0) + (hop > 0 && hop < 1 ? Int((2 * sin(hop * .pi)).rounded()) : 0)
            if let place = line.firstIndex(of: id) { next[i].row = place % 2 }
            minds[id] = mind
        }
        for id in gone { minds[id] = nil; next.removeAll { $0.id == id } }
        if next != guests { guests = next }
        if !busy { restless = false }
    }

    /// Everybody else who's on their feet in there and not on the way out.
    private func others(_ all: [Guest], _ id: UUID) -> [UUID] { all.filter { $0.id != id && !$0.leaving && isIn($0.id) }.map(\.id) }
    private func isIn(_ id: UUID) -> Bool { if case .waiting? = minds[id]?.doing { false } else { true } }
    private func target(for id: UUID) -> Int { line.isEmpty ? max(Self.front(1), min(Self.far, lamp)) : (minds[line[line.count - 1]]?.target ?? Self.near) }

    private func bump(_ id: UUID, into other: UUID, _ mind: inout Mind, _ now: TimeInterval) {
        mind.doing = .oh(until: now + 0.6)
        mind.at -= 2
        minds[other]?.hopped = now
        minds[other]?.glance = now + 0.9
        // And if they were only looking at their phone as well, that's two of them.
        if case .reading? = minds[other]?.doing { minds[other]?.doing = .oh(until: now + 0.5) }
        if let who = guests.first(where: { $0.id == id })?.who { tell(.bumped(who), here) }
    }
}
