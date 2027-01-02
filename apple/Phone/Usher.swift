#if OFFICE_COIN // Look up. The store's copy goes without it, and `Game` in Hours.swift says why.
import QuartzCore
import SwiftUI
import UIKit

/// He shows you to your seat: finds the television, gets you in, and after that keeps your light in step with it.
@MainActor @Observable
final class Usher {
    enum Page: Equatable {
        /// There's a game on. Shall he look? Then he's looking, and if he finds a few he'll ask which.
        case ask, looking, pick
        case number, you, up, seat
        /// You've been away, or it has.
        case back, stopped, trouble(Snag)
    }

    private(set) var page = Page.ask
    private(set) var rooms: [DiscoveredHost] = []
    /// He's been looking for a while now.
    private(set) var late = false
    /// The television you're at, or about to be.
    private(set) var room: DiscoveredHost?
    private(set) var digits = ""
    private(set) var joining = false
    /// How many wrong numbers there have been for this one. The keys shake their heads at each of them.
    private(set) var wrong = 0
    private(set) var badge: Badge
    private(set) var me: PlayerIdentity
    private(set) var players: [PlayerIdentity] = []
    private(set) var game = ArcadeGameID.derby
    private(set) var part = Part.nothing
    /// You've got a horse, and you're having another look at the rest of them.
    var choosing = false
    private(set) var stalls: [Part.Stall] = []
    /// Which race it is. The owl likes to say something different every time.
    private(set) var race = 0
    /// Who beat you, or who you beat.
    private(set) var rival: String?

    // What your hands are up to.
    var stride = 0
    var held: Set<Int> = []
    var swapped: Instrument?
    var scale = JamScale.pentatonic
    var chosen: (round: Int, plate: Int)?
    /// Your hands are on it, so there's nothing on the phone to press by accident.
    private(set) var hands = false

    // What the light's up to. It's drawn afresh every time anyway, so nobody has to be told.
    @ObservationIgnored var shine = Shine()
    @ObservationIgnored var drum = Drum()
    @ObservationIgnored var strum = Strum()
    @ObservationIgnored var rings: [Ring] = []
    @ObservationIgnored var motes: [Mote] = []
    /// When each bell, or each bar, was last heard.
    @ObservationIgnored var rung: [Int: TimeInterval] = [:]

    /// Where a thumb came down.
    struct Ring: Identifiable { let id: Int, at: CGPoint, when: TimeInterval }
    /// Somebody else's note, and how high it was.
    struct Mote: Identifiable { let id: Int, high: Double, color: UInt32, when: TimeInterval }
    @ObservationIgnored var count = 0

    /// When you got to this page, when the television last said anything, when anything last happened, when your hands were last on it, and when there was last something new to look at.
    /// And when you asked it for something, if it hasn't said a word since.
    private struct Since { var began = 0.0, told = 0.0, stirred = 0.0, touched = -99.0, changed = 0.0, asked: TimeInterval? }

    /// On the stage it's a made-up room.
    static var cable: (Badge) -> any Cable = { Wireless($0) }
    @ObservationIgnored let cable: any Cable
    @ObservationIgnored let touch = Touch()
    @ObservationIgnored private let lights = Lights()
    @ObservationIgnored private let memory: UserDefaults
    @ObservationIgnored let today = OfficeCalendar.day(at: .now)
    @ObservationIgnored private var line = Line.quiet
    @ObservationIgnored private var heard = 0
    @ObservationIgnored private var watch = Watch()
    @ObservationIgnored private var nudge = Nudge()
    @ObservationIgnored private(set) var world: ArcadeWorldSnapshot?
    /// The one you're using, and the last one that worked.
    @ObservationIgnored private var asked: Invitation?
    @ObservationIgnored private var kept: Invitation?
    /// You've sat down in this room before, so you don't have to be asked who you are again.
    @ObservationIgnored private var sat = false
    /// Nobody's ever said who they are on this phone.
    @ObservationIgnored private var fresh: Bool
    @ObservationIgnored private var told: Badge?
    @ObservationIgnored private var since = Since()
    @ObservationIgnored private var tries = 0
    @ObservationIgnored private var grace: Task<Void, Never>?

    init(memory: UserDefaults = .standard) {
        self.memory = memory
        func remembered<T: Decodable>(_ key: String) -> T? { memory.data(forKey: key).flatMap { try? JSONDecoder().decode(T.self, from: $0) } }
        var dice = SystemRandomNumberGenerator()
        let known: Badge? = remembered("lookup.you"), badge = known ?? .new(today: OfficeCalendar.day(at: .now), using: &dice)
        (self.badge, fresh, kept) = (badge, known == nil, remembered("lookup.room"))
        let cable = Self.cable(badge)
        self.cable = cable
        me = cable.me
    }

    // MARK: Coming and going

    /// Stays until it's told to stop.
    func open() async {
        // Somebody can be gone before he's so much as sat up.
        guard !Task.isCancelled else { return }
        let now = CACurrentMediaTime()
        grace?.cancel()
        (since.began, since.told, since.stirred, since.asked) = (now, now, now, nil)
        // They've been to settings, so it's worth another look. Or he'd stopped, because they'd gone.
        if page == .trouble(.notAllowed) { look() } else if page != .ask, cable.line == .quiet { if let asked { again(asked) } else { cable.look() } }
        while !Task.isCancelled {
            step(CACurrentMediaTime())
            try? await Task.sleep(for: .milliseconds(16))
        }
    }

    /// Somebody's rung, or it's gone in a pocket. The television keeps their horse for a bit, and then they're out, politely.
    func hold(gone: Bool) {
        lights.back()
        held = []
        guard gone else { return }
        // If he's still looking for it he stops, or iOS does it for him and it looks as if he'd lost it.
        if cable.line == .looking || cable.line == .joining { return cable.leave() }
        guard cable.line == .on, grace == nil || grace?.isCancelled == true else { return }
        let task = UIApplication.shared.beginBackgroundTask()
        grace = Task { [weak self] in
            try? await Task.sleep(for: .seconds(20))
            if !Task.isCancelled { self?.cable.leave() }
            try? await Task.sleep(for: .milliseconds(300))
            UIApplication.shared.endBackgroundTask(task)
        }
    }

    func close() {
        grace?.cancel()
        cable.leave()
        lights.back()
    }

    /// The camera's read it off the television, so there's nothing to type.
    func invited(_ invitation: Invitation) {
        let on = cable.line == .on
        guard invitation != asked || !on else { return }
        if on { cable.leave(); sat = false }
        // It might not be the one you were at before.
        if room?.roomCode != invitation.code { room = nil }
        (page, digits, late, tries) = (.looking, "", false, 0)
        since.began = CACurrentMediaTime()
        join(invitation)
    }

    // MARK: Sixty times a second

    private func step(_ time: TimeInterval) {
        follow(cable.line, time)
        // It forgets the others as soon as it's tried one. He doesn't.
        if page != .number, rooms != cable.rooms { (rooms, since.changed) = (cable.rooms, time) }
        if page == .looking || page == .pick { search(time) }
        if page == .back, !late, time - since.began > 4 { late = true }
        if cable.heard != heard, let now = cable.world {
            heard = cable.heard
            hear(now.believable, time)
        }
        if page == .up, time - since.began > (part.busy ? 0.8 : 2.3) { page = .seat }
        if line == .on { play(time) }
        let busy = page == .seat && (gated || time - since.touched < 2.6)
        if busy != hands { hands = busy }
        let here = [.you, .up, .seat].contains(page)
        lights.keep(on: here && time - since.stirred < 150, awake: line == .on && time - since.stirred < 2400)
    }

    private func play(_ time: TimeInterval) {
        guard let world else { return }
        if badge != told, time - since.changed > 0.3 { cable.called(badge); told = badge }
        if case .race = part, let cheer = drum.cheer(at: time) { cable.send(.derbyCheer(cheer)) }
        if nudge.due(world, you: me.id, at: time) { cable.send(.quizNext) }
        let quiet = world.patience.map { time - since.told > $0 } ?? false, ignored = since.asked.map { time - $0 > 3 } ?? false
        switch page {
        // It was in the middle of something, or you asked it for something, and it's gone quiet.
        case .seat where quiet || ignored: (page, since.asked) = (.stopped, nil)
        // It isn't even listening, so he goes out and comes in again.
        case .stopped where ignored:
            cable.leave()
            turnedAway(.lost)
        default: break
        }
    }

    /// Ask the television for something. It always says something back.
    func tell(_ action: ArcadeAction) {
        cable.send(action)
        since.asked = since.asked ?? CACurrentMediaTime()
    }

    /// They're in the gate, so there's nothing to look at down here.
    private var gated: Bool { if case .gate = part { true } else { false } }

    private func search(_ time: TimeInterval) {
        guard asked == nil else { return }
        if time - since.began > 7, rooms.isEmpty, !late { late = true }
        // A moment for the torch to land, and for the rest of them to turn up.
        guard !rooms.isEmpty else { if page == .pick { (page, since.began, late) = (.looking, time, false) }; return }
        if page == .looking, time - since.began > 1.6, time - since.changed > 1.1 { rooms.count == 1 ? go(rooms[0]) : (page = .pick) }
    }

    private func hear(_ now: ArcadeWorldSnapshot, _ time: TimeInterval) {
        (since.told, since.asked, world) = (time, nil, now)
        if cable.me != me { me = cable.me }
        if now.room.players != players { players = now.room.players }
        if now.room.activeGame != game { (game, choosing, since.stirred) = (now.room.activeGame, false, time) }
        if now.derby.raceNumber != race { race = now.derby.raceNumber }
        let rival = Remark.rival(now, you: me.id)
        if rival != self.rival { self.rival = rival }
        if let scale = JamScale(rawValue: now.jam.scaleIndex), scale != self.scale { self.scale = scale }
        // Everybody who's behind each of them, and that's you as well.
        if case .stable(let all, _) = Part.derby(now.derby, now.room.players, UUID()), all != stalls { stalls = all }
        let next = Part(now, you: me.id)
        if next != part { turn(to: next) }
        for spark in watch.see(now, as: me.id) { happened(spark, time) }
        if page == .stopped { page = .seat }
    }

    private func turn(to next: Part) {
        if case .race = next { (stride, since.touched) = (0, CACurrentMediaTime()) }
        switch next {
        case .stable, .paddock: break
        default: choosing = false
        }
        if case .plates(let plates) = next, plates.round != chosen?.round { chosen = nil }
        part = next
    }

    // MARK: Getting in

    private func follow(_ now: Line, _ time: TimeInterval) {
        guard now != line else { return }
        line = now
        joining = now == .joining
        switch now {
        case .on: arrived(time)
        case .off(let snag): turnedAway(snag)
        case .quiet, .looking, .joining: break
        }
    }

    private func arrived(_ time: TimeInterval) {
        if let asked { remember(asked, "lookup.room"); kept = asked }
        (since.told, since.stirred, since.asked, tries, told) = (time, time, nil, 0, nil)
        players = cable.world?.room.players ?? []
        me = cable.me
        // It'll say if it got your answer. If it doesn't, you can have another go.
        (watch, chosen) = (Watch(), nil)
        touch.feel(Touch.gate)
        shine.flare(.init(much: 1, lasts: 1.2), at: time)
        guard !sat else { page = .seat; return }
        // Two people in accounts would be confusing. If you've never said who you are, you can be somebody else.
        let taken = Set(others.map(\.name))
        if fresh, taken.contains(badge.name) {
            var dice = SystemRandomNumberGenerator()
            badge = .new(today: today, avoiding: taken, using: &dice)
        }
        page = .you
    }

    private func turnedAway(_ snag: Snag) {
        held = []
        switch snag {
        case .wrongNumber:
            if let asked { room = room ?? DiscoveredHost(id: asked.code, serviceName: "OfficeNoun-" + asked.code, roomCode: asked.code, hostName: "") }
            (asked, kept, page) = (nil, nil, .number)
            memory.removeObject(forKey: "lookup.room")
            wrong += 1
            touch.feel(Touch.no)
            let said = digits
            Task { try? await Task.sleep(for: .seconds(0.5)); if !joining, digits == said { digits = "" } }
        case .lost where sat && tries == 0:
            // It's usually only the Wi-Fi, so he has a go before he says anything.
            tries = 1
            if let asked { again(asked) }
        default: page = .trouble(snag)
        }
    }

    func look() {
        (page, late, asked, room, digits, sat, tries) = (.looking, false, nil, nil, "", false, 0)
        (since.began, since.changed) = (CACurrentMediaTime(), CACurrentMediaTime())
        cable.look()
    }

    func go(_ room: DiscoveredHost) {
        (self.room, digits, wrong, page) = (room, "", 0, .number)
        // You've been in this one tonight already.
        if let kept, kept.code == room.roomCode { digits = kept.number; join(kept) }
    }

    /// Not that one, after all.
    func another() {
        guard page == .number, !joining, rooms.count > 1 else { return }
        if cable.line == .looking { (room, digits, page) = (nil, "", .pick) } else { look() }
    }

    /// The televisions there are to look at. It's all of them, until it's one of them.
    var sets: [DiscoveredHost] {
        switch page {
        case .looking, .pick: Array(rooms.prefix(4))
        case .number, .back: room.map { [$0] } ?? []
        default: []
        }
    }

    func key(_ digit: Int) {
        guard page == .number, !joining, let room else { return }
        // The last one was wrong, and they haven't waited to be told.
        if digits.count == 6 { digits = "" }
        digits += "\(digit)"
        if digits.count == 6 { join(Invitation(code: room.roomCode, number: digits)) }
    }
    func rubOut() { if !joining { digits = String(digits.dropLast()) } }

    /// The same one as before, because you were in it a minute ago.
    private func again(_ invitation: Invitation) {
        (page, late, since.began) = (.back, false, CACurrentMediaTime())
        join(invitation)
    }

    private func join(_ invitation: Invitation) {
        // A quick no can be back before he's next looked, and it's still a no.
        (asked, line, joining) = (invitation, .joining, true)
        cable.join(invitation)
    }

    // MARK: Who you are

    var others: [PlayerIdentity] { players.filter { $0.id != me.id } }
    /// Somebody in the room's got that name already.
    var taken: Bool { others.contains { $0.name.lowercased() == badge.name.lowercased() } }

    func somebodyElse(_ way: Int) { (badge, since.changed) = (badge.next(way, today: today), CACurrentMediaTime()); touch.feel(Touch.step) }
    func called(_ name: String) { (badge, since.changed) = (badge.called(name), CACurrentMediaTime()) }
    /// You'd like to be somebody else after all.
    func change() { page = .you }

    private func sit() {
        if told != badge { cable.called(badge) }
        (fresh, sat, page, since.began, told) = (false, true, .up, CACurrentMediaTime(), badge)
        remember(badge, "lookup.you")
        touch.feel(Touch.gate)
    }

    private func remember(_ what: some Encodable, _ key: String) { memory.set(try? JSONEncoder().encode(what), forKey: key) }

    // MARK: The one button there is

    func press() {
        since.stirred = CACurrentMediaTime()
        switch page {
        case .ask, .trouble(.missing): look()
        case .trouble(.notAllowed): URL(string: UIApplication.openSettingsURLString).map { UIApplication.shared.open($0) }
        // Twice, with a number that's never worked. It might be the number.
        case .trouble(.lost) where tries > 0 && asked != kept: look()
        case .trouble: if let asked { tries = 1; again(asked) } else { look() }
        case .you: sit()
        case .stopped: tell(.selectGame(game))
        case .seat: if let does = part.button?.does { start(does) }
        case .looking, .pick, .number, .up, .back: break
        }
    }

    /// If the television's gone back to its own front page it doesn't say so, so it's asked for the game as well.
    func start(_ action: ArcadeAction) {
        tell(.selectGame(game))
        tell(action)
        touch.feel(Touch.gate)
    }

    func put(on game: ArcadeGameID) {
        since.stirred = CACurrentMediaTime()
        tell(.selectGame(game))
        touch.feel(Touch.gate)
    }

    // MARK: The light

    /// Hands are busy, and there's something going on.
    func stir(_ time: TimeInterval, busy: Bool = true) { since.stirred = time; if busy { since.touched = time } }

    func lit(at time: TimeInterval) -> Shine.Lit {
        shine.rests = switch page {
        case .ask, .looking, .pick, .number, .trouble, .stopped: 0
        case .back: 0.05
        case .you: 0.4
        case .up: 0.92
        case .seat: choosing ? 0.2 : part.rests(loud: drum.loud)
        }
        return shine.lit(at: time)
    }
}
#endif
