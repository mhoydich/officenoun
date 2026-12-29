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
    private(set) var remark: String?
    private var hello: String?

    let art: ArtRoom
    let store: GalleryStore
    @ObservationIgnored var tell: ((Cue) -> Void)?
    /// What just happened. Somebody else decides what that sounds and feels like.
    enum Cue: Equatable { case leave, lamp(Picture.Kind, mine: Bool), out(mine: Bool), door(mine: Bool), nothing }

    private let clock: () -> Date
    private var round: Task<Void, Never>?
    private var arriving: Task<Void, Never>?
    private var owlArriving: Task<Void, Never>?
    private var minding: Task<Void, Never>?
    private var left: Date?
    private var flicks = 0
    var still = false // Reduce Motion

    init(store: GalleryStore = .standard(), clock: @escaping () -> Date = Date.init) {
        self.store = store
        self.clock = clock
        art = ArtRoom(store: store)
        let now = Round.moment(at: clock().addingTimeInterval(-Round.delay))
        step = now.step
        owl = Double(now.stop)
        you = Double(now.stop)
        together = true
    }

    // MARK: What you can see from here

    var stop: Int { Int(you) }
    var owlStop: Int { Int(owl) }
    var atDoor: Bool { Round.isDoor(stop) }
    var owlHere: Bool { owl == you }
    /// His lamp, his timing.
    var withOwl: Bool { owlHere && together }
    var picture: Picture? { gallery?.picture(at: stop) }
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
        guard let gallery, !walking, !asleep else { return nil }
        if atDoor { return door(gallery) }
        guard let picture, switchedOff == nil else { return nil }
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

    /// Who's in the next room. The people with the most to see come first.
    private func door(_ gallery: Gallery) -> String {
        let names = (1...Round.perRoom).compactMap { gallery.picture(at: stop + $0)?.by }.filter { !$0.isEmpty && !$0.contains("…") }
        let some = names.reduce(into: [String]()) { if !$0.contains($1) { $0.append($1) } }
        let more = some.count - 3
        let number = more > 0 && more < 14 ? ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen"][more] : "\(more)"
        return "in here there’s " + (more > 0 ? some.prefix(3).joined(separator: ", ") + " and \(number) more." : some.joined(separator: ", ") + ".")
    }

    // MARK: Opening up

    /// Come in and it's dark, except for the glasses. Then he finds the switch.
    func open() async {
        let away = left.map { clock().timeIntervalSince($0) } ?? .infinity
        if away > 300 {
            asleep = true
            together = true
        }
        left = nil
        if gallery == nil, let kept = await store.kept() { hang(kept) }
        begin()
        let old = gallery.map { $0.read.timeIntervalSince(clock()) < -600 } ?? true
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
        for i in 0..<60 where i < 22 || (picture.map { art.still($0) == nil } ?? false) { try? await Task.sleep(for: .milliseconds(50)) }
        guard !Task.isCancelled else { return }
        asleep = false
        if step.lamp, let kind = picture?.kind { tell?(.lamp(kind, mine: false)) }
    }

    func refresh() async {
        do {
            hang(try await store.refresh(at: clock()))
            dark = false
        } catch {
            dark = gallery == nil
        }
    }

    func hang(_ gallery: Gallery) {
        self.gallery = gallery
        gather()
    }

    func close() {
        round?.cancel()
        round = nil
        left = clock()
        tell?(.leave)
    }

    private func begin() {
        let now = Round.moment(at: clock().addingTimeInterval(-Round.delay))
        step = now.step
        owl = Double(now.stop)
        if together { you = owl }
        gather()
        round?.cancel()
        round = Task { [weak self] in
            while !Task.isCancelled {
                guard let wait = self?.lookAtTheClock() else { return }
                try? await Task.sleep(for: .seconds(wait))
            }
        }
    }

    // MARK: The round

    private func lookAtTheClock() -> TimeInterval {
        let now = Round.moment(at: clock().addingTimeInterval(-Round.delay))
        if now.stop != owlStop { owlWalks(to: Double(now.stop)) }
        if now.step != step {
            withAnimation(.easeInOut(duration: 0.35)) { step = now.step }
            if withOwl, !asleep, switchedOff == nil {
                if now.step == .lamp, let kind = picture?.kind { tell?(.lamp(kind, mine: false)) }
                if now.step == .leaving { tell?(.out(mine: false)) }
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
        facingBack = Double(place) < from
        walking = true
        leading = true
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
    func stay() { together = false }
    func rejoin() { if owlHere { together = true } }

    func join() {
        if !owlHere { walk(to: owlStop) }
        together = true
    }

    private func arrive() {
        walking = false
        gather()
        if atDoor {
            if leading { tell?(.door(mine: true)) }
        } else if lit(stop), let kind = picture?.kind {
            tell?(.lamp(kind, mine: leading))
        }
    }

    /// There's a switch on the lamp. He'd rather you left it alone.
    func flick() {
        guard !atDoor, !walking, !asleep, let kind = picture?.kind, lit(stop) || switchedOff != nil else { return }
        minding?.cancel()
        remark = nil
        if switchedOff != nil {
            switchedOff = nil
            tell?(.lamp(kind, mine: true))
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
            remark = line
            tell?(.lamp(kind, mine: false))
            try? await Task.sleep(for: .seconds(2.8))
            if !Task.isCancelled { remark = nil }
        }
    }

    /// Once, the first time you come in.
    func greet(_ lines: [String]) async {
        while asleep, !Task.isCancelled { try? await Task.sleep(for: .milliseconds(200)) }
        try? await Task.sleep(for: .seconds(0.9))
        for line in lines where !Task.isCancelled {
            hello = line
            try? await Task.sleep(for: .seconds(4.4))
        }
        hello = nil
    }

    private func settle() {
        minding?.cancel()
        switchedOff = nil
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
        fetch(picture.small, large: false)
    }

    private func letGo(_ url: URL) {
        guard !walls.contains(url), !map.contains(url) else { return }
        stills[url] = nil
        films[url] = nil
    }

    private func fetch(_ url: URL, large: Bool) {
        guard stills[url] == nil, films[url] == nil, asked[url] == nil else { return }
        asked[url] = Task { [store, weak self] in
            defer { self?.asked[url] = nil }
            guard let file = try? await store.file(for: url, large: large) else { return }
            if url.pathExtension.lowercased() == "mp4" {
                guard let shape = await Look.shape(of: file) else { return }
                self?.keep { $0.films[url] = Film(file: file, shape: shape) }
            } else if let image = await Task.detached(priority: .userInitiated, operation: { Look.open(file, most: large ? 1600 : 640) }).value {
                self?.keep { $0.stills[url] = image }
            }
        }
    }

    private func keep(_ change: (ArtRoom) -> Void) {
        withAnimation(.easeOut(duration: 0.3)) { change(self) }
    }

    func hang(_ image: CGImage, for url: URL) { stills[url] = image }
}
