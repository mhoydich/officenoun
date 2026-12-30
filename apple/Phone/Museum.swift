import Foundation
import Observation
import SwiftUI

/// Where everybody is. The owl does his round by the clock, and you go with him or wander off.
@MainActor @Observable
final class Museum {
    /// Stops along the wall. They're whole numbers, and only ever in between while somebody's walking.
    private(set) var you: Double
    private(set) var owl: Double
    private(set) var step: Round.Step
    /// You're doing the round with him. Step up to a picture and he'll go on without you.
    private(set) var together: Bool
    private(set) var walking = false
    /// It was your idea to walk, not his.
    private(set) var leading = false
    private(set) var facingBack = false
    private(set) var owlWalking = false
    private(set) var gallery: Gallery?
    /// No list on the phone and no way to fetch one.
    private(set) var dark = false
    /// Nobody's put a lamp on yet.
    private(set) var asleep = true
    private(set) var switchedOff: Int?
    /// It went out by itself, he can't reach it, and he's asked you.
    private(set) var asking = false
    /// How many times he's jumped for it.
    private(set) var tries = 0
    /// How many times he's nodded at the moon, which is where the games are.
    private(set) var winks = 0
    /// And how many times you've hopped, so you know which one's you.
    private(set) var hops = 0
    private(set) var remark: String?
    private var hello: String?

    let art: ArtRoom
    let store: GalleryStore
    @ObservationIgnored var tell: ((Cue) -> Void)?
    /// What just happened. Somebody else decides what that sounds and feels like.
    enum Cue: Equatable { case leave, lamp(Picture.Kind, mine: Bool), out(mine: Bool), door(mine: Bool), hop, nothing }

    private let clock: () -> Date
    private var round: Task<Void, Never>?
    private var arriving: Task<Void, Never>?
    private var owlArriving: Task<Void, Never>?
    private var minding: Task<Void, Never>?
    private var hopping: Task<Void, Never>?
    private var left: Date?
    private var flicks = 0
    private var saying: Task<Void, Never>?
    var still = false // Reduce Motion
    var dimmed = false // Dim Flashing Lights
    /// Whether a picture that moves should.
    func moving(_ picture: Picture) -> Bool { !still && !dimmed && !picture.flashes }
    /// Somebody's looking at the room, and not at a bit of paper, a game or the television.
    @ObservationIgnored var watched = true
    /// You've gone somewhere on your own two feet, so nobody needs to tell you how.
    @ObservationIgnored private(set) var wandered = false
    /// He's just told you what's by the way out, so the next map opens there.
    @ObservationIgnored var rack = false
    /// You're having a closer look, so he goes on without you.
    @ObservationIgnored private(set) var staying = false
    /// Every time the clock moves him on and you're with him. It's for the things he only says once.
    @ObservationIgnored var beat: ((Round.Step) -> Void)?
    /// You've been here before, so there's no need to stand in the dark for long, and he can start on the pictures straight away.
    var regular = true
    /// You're still being clocked in, so you're not standing there yet.
    var expecting = false
    /// There's a card in front of it, so the lamp can wait for them.
    @ObservationIgnored var held = false
    /// The one you heard his lamp come on at. He can get to the switch just before your feet get there, and it only clicks once.
    @ObservationIgnored private var struck: Int?
    /// How far the phone's clock is ahead of everybody else's.
    @ObservationIgnored private var ahead: TimeInterval = 0

    init(store: GalleryStore = .standard(ours: !Lobby.everything.isEmpty), clock: @escaping () -> Date = Date.init) {
        self.store = store
        self.clock = clock
        art = ArtRoom(store: store)
        let now = Round.moment(at: clock().addingTimeInterval(-Round.delay))
        step = now.step
        owl = Double(now.stop)
        you = Double(now.stop)
        together = true
    }

    /// What time it is for everybody. Somebody's phone being five minutes fast is no reason for them to be alone in here.
    var time: Date { clock().addingTimeInterval(-ahead) }
    private var moment: Round.Moment { Round.moment(at: time.addingTimeInterval(-Round.delay)) }
    /// How long he's been at this one.
    var elapsed: TimeInterval { moment.elapsed }
    /// It's been long enough since anybody was here for the lights to have gone off.
    var cold: Bool { left.map { clock().timeIntervalSince($0) > 300 } ?? true }

    // MARK: What you can see from here

    var stop: Int { Int(you) }
    var owlStop: Int { Int(owl) }
    var atDoor: Bool { Round.isDoor(stop) }
    var owlHere: Bool { owl == you }
    /// His lamp, his timing.
    var withOwl: Bool { owlHere && together }
    var picture: Picture? { gallery?.picture(at: stop) }
    /// Which of its kind it is, for when there's more than one tune.
    var turn: Int { gallery?.turn(at: stop) ?? 0 }
    /// How far off he is. Below zero, he's behind you.
    var toOwl: Int { owlStop - stop }

    /// Whose lamps are on: his, and yours once you've stopped in front of something.
    func lit(_ place: Int) -> Bool {
        guard !asleep, switchedOff != place else { return false }
        if Double(place) == owl, step.lamp { return true }
        return Double(place) == you && !walking && !withOwl
    }
    func labelled(_ place: Int) -> Bool {
        guard !asleep, switchedOff != place else { return false }
        if Double(place) == you, withOwl { return step.label }
        return Double(place) == you && !walking
    }

    /// What's being said where you're standing.
    var says: String? {
        if let line = remark ?? hello { return line }
        // At a door there's a sign, and he lets you read it.
        guard !walking, !asleep, regular, let picture, switchedOff == nil else { return nil }
        if withOwl {
            switch step {
            case .line: return picture.line
            case .know: return picture.know ?? picture.line
            default: return nil
            }
        }
        return notes(picture)
    }

    func notes(_ picture: Picture) -> String? {
        let both = [picture.line, picture.know].compactMap(\.self).joined(separator: " ")
        return both.isEmpty ? nil : both
    }

    /// What the sign at a door says. There's some working out in it and the wall's redrawn a lot, so the last one's kept.
    func sign(at door: Int) -> Placard? {
        guard let gallery else { return nil }
        let his = owlStop == door
        if let sign, sign.door == door, sign.his == his { return sign.says }
        let says = Placard(at: door, in: gallery, withOwl: his)
        sign = (door, his, says)
        return says
    }
    @ObservationIgnored private var sign: (door: Int, his: Bool, says: Placard?)?

    // MARK: Opening up

    /// Come in and it's dark, except for the glasses. Then he finds the switch.
    func open() async {
        if cold {
            asleep = true
            (together, staying) = (true, false)
        }
        left = nil
        if gallery == nil, let kept = await store.kept() { hang(kept) }
        begin()
        // If there's nothing on the walls it's about to be read, and once is enough.
        let old = gallery.map { $0.read.timeIntervalSince(clock()) < -600 } ?? false
        if gallery == nil {
            let slow = Task { [weak self] in
                try? await Task.sleep(for: .seconds(5))
                if !Task.isCancelled, let self, gallery == nil { dark = true }
            }
            await refresh()
            slow.cancel()
        }
        await wake()
        if old, gallery != nil { await refresh() }
        while dark, !Task.isCancelled {
            try? await Task.sleep(for: .seconds(4))
            tell?(.nothing) // click
            await refresh()
            await wake()
        }
    }

    private func wake() async {
        guard asleep, gallery != nil else { return }
        for i in 0..<66 where held || i < (regular ? 11 : 22) || (picture.map { art.still($0) == nil } ?? false) { try? await Task.sleep(for: .milliseconds(50)) }
        guard !Task.isCancelled else { return }
        asleep = false
        if step.lamp, let kind = picture?.kind { tell?(.lamp(kind, mine: false)) }
    }

    func refresh() async {
        do {
            hang(try await store.refresh(at: clock()))
            dark = false
            // The answer has the time on it, to the second, and a phone that's set itself is never out by more than that.
            let ahead = await store.ahead ?? 0, before = self.ahead
            self.ahead = abs(ahead) > 3 ? ahead : 0
            if abs(self.ahead - before) > 1, round != nil { begin() }
        } catch {
            dark = gallery == nil
        }
    }

    func hang(_ gallery: Gallery) {
        self.gallery = gallery
        sign = nil
        gather()
    }

    func close() {
        round?.cancel()
        round = nil
        hello = nil
        settle()
        left = clock()
        tell?(.leave)
    }

    private func begin() {
        let now = moment
        step = now.step
        owl = Double(now.stop)
        if together { you = owl }
        gather()
        round?.cancel()
        round = Task { [weak self] in
            while !Task.isCancelled {
                guard let wait = self?.lookAtTheClock() else { return }
                try? await Task.sleep(for: .seconds(wait), tolerance: .milliseconds(10))
            }
        }
    }

    // MARK: The round

    private func lookAtTheClock() -> TimeInterval {
        let now = moment
        if now.stop != owlStop { owlWalks(to: Double(now.stop)) }
        if now.step != step {
            withAnimation(.easeInOut(duration: 0.35)) {
                step = now.step
                // He's come to where you're standing, a picture or a doorway, so you're with him again.
                if step == .line || step == .door, owlHere, !walking, !staying { together = true }
            }
            if withOwl, !asleep, switchedOff == nil {
                if now.step == .lamp, let kind = picture?.kind { struck = stop; tell?(.lamp(kind, mine: false)) }
                if now.step == .leaving { tell?(.out(mine: false)) }
                if watched { beat?(now.step) }
            }
        }
        return now.untilNext + 0.004
    }

    private func owlWalks(to spot: Double) {
        let far = abs(spot - owl) > 1.5
        let with = withOwl
        withAnimation(still || far ? nil : .timingCurve(0.35, 0, 0.35, 1, duration: 1.2)) {
            owl = spot
            if with { you = spot }
        }
        if with {
            leading = false
            settle()
            tell?(Round.isDoor(Int(spot)) ? .door(mine: false) : .leave)
        }
        guard !still, !far else { return arrive() }
        owlWalking = true
        if with { facingBack = false; walking = true }
        owlArriving?.cancel()
        owlArriving = Task { [weak self] in
            try? await Task.sleep(for: .seconds(1.2))
            guard !Task.isCancelled else { return }
            self?.owlWalking = false
            if with { self?.arrive() }
        }
        gather()
    }

    // MARK: Your own two feet

    /// You go somewhere yourself. Walk up to the owl and you're with him again.
    /// Whatever else moves in the same stride goes in `carrying`.
    func walk(to place: Int, carrying: () -> Void = {}) {
        let from = you, distance = abs(Double(place) - from)
        let stride = Animation.spring(response: 0.46, dampingFraction: 0.9)
        guard distance > 0, !asleep else { return withAnimation(still ? nil : stride, carrying) }
        together = Double(place) == owl
        staying = false
        facingBack = Double(place) < from
        walking = true
        leading = true
        wandered = true
        (hello, regular) = (nil, true)
        settle()
        tell?(.leave)
        let time = still ? 0 : distance > 1.5 ? min(1.6, 0.6 + 0.1 * distance) : 0.34
        withAnimation(still ? nil : distance > 1.5 ? .timingCurve(0.45, 0, 0.12, 1, duration: time) : stride) {
            you = Double(place)
            carrying()
        }
        arriving?.cancel()
        arriving = Task { [weak self] in
            try? await Task.sleep(for: .seconds(time))
            guard !Task.isCancelled else { return }
            self?.arrive()
        }
        gather()
    }

    func walk(by steps: Int, carrying: () -> Void = {}) { walk(to: stop + steps, carrying: carrying) }

    /// Stay with this one while he goes on.
    func stay() {
        (together, staying) = (false, true)
        (hello, regular) = (nil, true)
    }
    func rejoin() {
        staying = false
        // If he's only just walking up, your lamp's on already and his isn't. You're with him again when he gets to the words.
        if owlHere, atDoor || step >= .label { together = true }
    }

    func join() {
        if !owlHere { walk(to: owlStop) }
        (together, staying) = (true, false)
    }

    private func arrive() {
        walking = false
        gather()
        if atDoor {
            if leading { tell?(.door(mine: true)) }
        } else if lit(stop), struck != stop, let kind = picture?.kind {
            tell?(.lamp(kind, mine: leading))
        }
    }

    /// There's a switch on the lamp. He'd rather you left it alone.
    func flick() {
        guard !atDoor, !walking, !asleep, let kind = picture?.kind, lit(stop) || switchedOff != nil else { return }
        let asked = asking
        minding?.cancel()
        (remark, asking) = (nil, false)
        if switchedOff != nil {
            switchedOff = nil
            tell?(.lamp(kind, mine: true))
            if asked { mutter("thank you.", for: 2.2) }
            return
        }
        switchedOff = stop
        tell?(.out(mine: true))
        guard owlHere else { return }
        let lines = ["who did that.", "again.", "that’s my job.", "i can do this all night."]
        let line = lines[flicks % lines.count]
        flicks += 1
        minding = Task { [weak self] in
            try? await Task.sleep(for: .seconds(1.5))
            guard !Task.isCancelled, let self, switchedOff != nil else { return }
            switchedOff = nil
            tell?(.lamp(kind, mine: false))
            mutter(line, for: 2.8)
        }
    }

    /// And now and then it goes by itself. He jumps for it, twice, and he can't reach. He does have you, though.
    /// Leave it and he'll manage. It's his job.
    func fuse() {
        guard withOwl, !atDoor, !walking, !asleep, switchedOff == nil, lit(stop), let kind = picture?.kind else { return }
        minding?.cancel()
        remark = nil
        minding = Task { [weak self] in
            guard await Self.wait(1.1), let self, withOwl, !walking else { return }
            switchedOff = stop
            tell?(.out(mine: false))
            for pause in [0.75, 0.5] {
                guard await Self.wait(pause) else { return }
                tries += 1
                guard await Self.wait(0.12) else { return }
                tell?(.nothing) // click
            }
            guard await Self.wait(0.7) else { return }
            (remark, asking) = ("would you mind?", true)
            guard await Self.wait(4.6) else { return }
            (switchedOff, asking) = (nil, false)
            tell?(.lamp(kind, mine: false))
            mutter("never mind. got it.", for: 2.2)
        }
    }

    /// True, unless something else came up.
    private static func wait(_ time: Double) async -> Bool {
        try? await Task.sleep(for: .seconds(time))
        return !Task.isCancelled
    }

    private func mutter(_ line: String, for time: Double) {
        remark = line
        minding = Task { [weak self] in
            try? await Task.sleep(for: .seconds(time))
            if !Task.isCancelled { self?.remark = nil }
        }
    }

    /// Something he only ever says once. Do anything at all and he'll stop.
    func say(_ line: String, for time: Double, winking: Bool = false, hopping: Bool = false) {
        (hello, regular) = (line, true)
        if winking { winks += 1 }
        if hopping { hop() }
        saying?.cancel()
        saying = Task { [weak self] in
            try? await Task.sleep(for: .seconds(time))
            if !Task.isCancelled, self?.hello == line { self?.hello = nil }
        }
    }

    /// Twice, while he's talking about you.
    private func hop() {
        guard !still else { return }
        hopping?.cancel()
        hopping = Task { [weak self] in
            for pause in [0.4, 0.25] {
                guard await Self.wait(pause), let self, !walking else { return }
                hops += 1
                guard await Self.wait(0.3) else { return }
                tell?(.hop)
            }
        }
    }

    private func settle() {
        minding?.cancel()
        hopping?.cancel()
        (switchedOff, asking, struck) = (nil, false, nil)
        remark = nil
    }

    /// Have the next few pictures ready before anybody gets to them.
    private func gather() {
        guard let gallery else { return }
        let near = [0, 1, -1, 2].map { stop + $0 } + (together ? [] : [owlStop, owlStop + 1])
        art.gather(near.compactMap { gallery.picture(at: $0) })
    }

    // MARK: For pictures of the app

    func pose(owl: Double, you: Double, step: Round.Step, walking: Bool = false, asleep: Bool = false) {
        self.owl = owl
        self.you = you
        self.step = step
        self.walking = walking
        self.asleep = asleep
        together = owl == you
    }
}

/// The pictures themselves, opened and ready to hang.
@MainActor @Observable
final class ArtRoom {
    struct Film: Equatable { let file: URL, shape: Double }
    private(set) var stills: [URL: CGImage] = [:]
    private(set) var films: [URL: Film] = [:]
    @ObservationIgnored private var asked: [URL: Task<Void, Never>] = [:]
    /// What the walls want, and what the map wants. The map would like every picture there is, and mustn't crowd out the one in front of you.
    @ObservationIgnored private var walls: [URL] = []
    @ObservationIgnored private var map: [URL] = []
    private let store: GalleryStore

    init(store: GalleryStore) { self.store = store }

    /// The best one we have so far.
    func still(_ picture: Picture) -> CGImage? {
        if let large = picture.large, let image = stills[large] { return image }
        return stills[picture.small]
    }
    func film(_ picture: Picture) -> URL? { picture.moves ? picture.large.flatMap { films[$0]?.file } : nil }
    /// A frame's made to fit what's in it, and one or two of the films aren't the shape of their stills.
    func shape(_ picture: Picture) -> Double { picture.large.flatMap { films[$0]?.shape } ?? picture.shape }

    func gather(_ pictures: [Picture]) {
        let wanted = pictures.flatMap { [$0.small, $0.large].compactMap(\.self) }
        walls = walls.filter { !wanted.contains($0) } + wanted
        for url in walls.prefix(max(0, walls.count - 18)) where !wanted.contains(url) {
            walls.removeAll { $0 == url }
            letGo(url)
        }
        for picture in pictures {
            fetch(picture.small, large: false)
            if let large = picture.large { fetch(large, large: true) }
        }
    }

    func thumbnail(_ picture: Picture) {
        map = map.filter { $0 != picture.small } + [picture.small]
        while map.count > 72 { letGo(map.removeFirst()) }
        fetch(picture.small, large: false, first: false)
    }

    private func letGo(_ url: URL) {
        guard !walls.contains(url), !map.contains(url) else { return }
        stills[url] = nil
        films[url] = nil
    }

    /// You can be three rooms on by the time it gets here.
    private func wanted(_ url: URL) -> Bool { walls.contains(url) || map.contains(url) }

    private func fetch(_ url: URL, large: Bool, first: Bool = true) {
        guard stills[url] == nil, films[url] == nil, asked[url] == nil else { return }
        asked[url] = Task { [store, weak self] in
            defer { self?.asked[url] = nil }
            guard let file = try? await store.file(for: url, large: large), self?.wanted(url) == true else { return }
            if url.pathExtension.lowercased() == "mp4" {
                guard let shape = await Look.shape(of: file), self?.wanted(url) == true else { return }
                self?.keep { $0.films[url] = Film(file: file, shape: shape) }
            } else if let image = await Look.opened(file, most: large ? 1600 : 640, first: first), self?.wanted(url) == true {
                self?.keep { $0.stills[url] = image }
            }
        }
    }

    private func keep(_ change: (ArtRoom) -> Void) {
        withAnimation(.easeOut(duration: 0.3)) { change(self) }
    }

    func hang(_ image: CGImage, for url: URL) { stills[url] = image }
}
