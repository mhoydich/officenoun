import Foundation

/// What the television sounds like. The games say what's happened, and this knows what that's like in here: who did it, where they're standing, and what else is going on.
/// What it's all played with is in `HouseSound`, and where everybody is is in `HousePlaces`.
@MainActor
final class HouseBand {
    let band: Band
    /// Nothing's heard while this is on. It still keeps up, so it doesn't all come out at once afterwards.
    var quiet = false { didSet { if quiet, !oldValue { stop() } } }

    /// Whoever's looking after the clock is often a few thousandths of a second late, and twenty when there's a lot to draw. So everything the clock plays is this much after it was due, and then it's never late at all.
    static let lead = 0.045
    /// A sound card that asks a long way ahead has already been given the next 45 thousandths of a second, and then every note would be late and none of them evenly.
    /// So on one of those everything the clock plays waits a bit longer. It only ever gets longer, until another game's put on, or the beat would jump.
    private var leads = HouseBand.lead
    /// Most people are early by about this much. If the next beat's nearer than this, it's what they meant.
    static let early = 0.045
    /// Everybody's rail has its own note, in half steps, from left to right. It's how you find yourself among eight people.
    static let rails = [0.0, 2, -2, 4, -4, 1, -1, 3]

    /// Whose something is. People are 1 to 8, in the order they came in. Everybody who's got a bass has a string of their own as well, and everybody with the glass has a hand to put on it.
    private enum Whose { static let clock = 20, owl = 21, tune = 22, strings = 40, glass = 80 }

    private var dice: ArcadeRandom
    /// How things were, and what was on.
    private var world: ArcadeWorldSnapshot?
    private var game: ArcadeGameID?
    private var phones: [PlayerIdentity] = [], open = false
    /// When people went, in case they come straight back, and who's hit anything in the last second.
    private var gone: [UUID: Double] = [:], lately: [(at: Double, who: UUID)] = []
    /// Which of them it was last time, by the name of the first. If two people hit the same drum at once it's two different hits. And if there are two of a bell, whether it was the first.
    private var before: [String: Int] = [:], turns: Set<String> = []
    /// The last sixteenth, when it was to be heard, and how long one is.
    private var beat: (step: Int, at: Double, long: Double)?
    /// Somebody's won, and everybody else keeps it down until then. And they've got three right with the bells, so there's a tune.
    private var tuneEnds = 0.0, best = false, justOn = false
    private var hooted = -10.0
    /// When the door's next free, and when the stand was last told how loud to be.
    private var doorFree = 0.0, stood: Double?
    /// What's on next door and when it's over, what's next, and when it can start.
    private var tune: (name: String, ends: Double)?, next: String?, rest = 0.0
    private var tunes: [String] = []

    init(_ band: Band, seed: UInt64) { (self.band, dice) = (band, ArcadeRandom(seed: seed)) }

    /// Opens everything, somewhere else, before any of it's wanted. The front page first, because that's where everybody is.
    func ready() async {
        await band.open(HouseSound.plain)
        let missing = HouseSound.plain.filter { !band.has($0) }
        await band.open(Set(missing.flatMap { HouseSound.standsIn(for: $0).map(\.file) }).sorted())
        await band.open(HouseSound.loops, as: .loop)
    }

    /// All of it stops, as quickly as a hand would stop it, and there's nothing left to come.
    func stop() {
        band.hush(Self.quickly)
        let now = band.now
        // It isn't thrown away until it's stopped, or the sound card would have to do the tidying.
        if let tune { self.tune = (tune.name, min(tune.ends, now + 1)) }
        (beat, tuneEnds, best, rest) = (nil, 0, false, now + 4)
    }
    /// After sixty thousandths of a second there's nothing left of it.
    private static let quickly = 0.008

    // MARK: What it's told

    /// This is how things are now, and what the game had to say about it. If somebody did something, it's them. If it was the clock, it's when it was due.
    func hear(_ cues: [ArcadeSoundCue], by who: UUID?, due: ContinuousClock.Instant?, in world: ArcadeWorldSnapshot, game: ArcadeGameID?) {
        let old = self.world ?? world, was = self.game
        (self.world, self.game) = (world, game)
        guard !quiet else { beat = nil; return }
        justOn = game != was
        if justOn { turn(from: was, to: game) }
        if band.reach + 0.016 > leads { leads = band.reach + 0.024 }
        let when = due.map { band.moment($0) + leads }
        switch game {
        case .derby: race(cues, who, when, old.derby, world)
        case .jam: lights(cues, who, when, old.jam, world)
        case .bells: bells(cues, who, when, world)
        case .quiz: questions(cues, who, when, old, world)
        case nil: break
        }
    }

    /// Who's in the room, and whether its door's open.
    func room(_ people: [PlayerIdentity], open: Bool) {
        let now = band.now, phones = Shares.phones(people), was = (phones: self.phones, open: self.open)
        (self.phones, self.open) = (phones, open)
        if open, !was.open { rest = max(rest, now + 3) }
        guard open, was.open else { return }
        let came = phones.filter { one in !was.phones.contains { $0.id == one.id } }, went = was.phones.filter { one in !phones.contains { $0.id == one.id } }
        for one in went { gone[one.id] = now }
        guard !quiet, let world else { return }
        // On the front page you see them come through the door. In a game they're just there.
        var here = world
        here.room = RoomInfo(code: "", pin: "", hostName: "", activeGame: world.room.activeGame, players: people)
        let far = game == nil ? 1 : 0.6
        for one in came {
            guard let at = throughTheDoor(0.3) else { break }
            // Phones lose the Wi-Fi and find it again. That isn't an occasion.
            let back = now - (gone[one.id] ?? -100) < 20
            play(.comeIn, loud: back ? far * 0.5 : far, side: game == nil ? HousePlaces.door : HousePlaces.side(of: one.id, in: here, game), at: at)
            guard game == nil, !back, now - hooted > 1.5 else { continue }
            hooted = now
            play(.hoot, side: HousePlaces.owl(nil, in: world), at: at + 0.95, whose: Whose.owl, atOnce: 1)
        }
        for one in went {
            guard let at = throughTheDoor(0.4) else { break }
            play(.goodbye, loud: far, side: game == nil ? HousePlaces.door : HousePlaces.side(of: one.id, in: world, game), at: at)
        }
    }

    /// One at a time through the door, however many phones lose the Wi-Fi or find it at the same moment. This is when the next one's heard.
    /// With three on their way already, there isn't a fourth.
    private func throughTheDoor(_ gap: Double) -> Double? {
        let now = band.now
        guard doorFree - now < 0.75 else { return nil }
        let at = max(now, doorFree)
        doorFree = at + gap
        return at
    }

    /// Another game, or back to the front page.
    private func turn(from old: ArcadeGameID?, to new: ArcadeGameID?) {
        (beat, tuneEnds, best, leads) = (nil, 0, false, Self.lead)
        if old != nil { band.hush(Self.quickly) } else { nextDoorStops() }
        play(new == nil ? .turnOff : .turnOn)
        rest = band.now + 4
    }

    // MARK: Sunset Downs

    private func race(_ cues: [ArcadeSoundCue], _ who: UUID?, _ when: Double?, _ was: DerbySnapshot, _ world: ArcadeWorldSnapshot) {
        let derby = world.derby, now = band.now, first = derby.runners.map(\.progress).max() ?? 0
        for cue in cues {
            switch cue {
            case .bell(let lane):
                derby.picks.isEmpty ? play(.again) : play(.pick, lane, side: HousePlaces.side(of: who, in: world, .derby), whose: whose(who), atOnce: 3)
            case .drum(3, _):
                // The first of the three is somebody's thumb. It waits as long as the clock's do, and then they're a second apart to the hair.
                let at = when ?? now + leads
                play(.count, 3 - derby.countdown, at: at, kept: true)
                if when == nil { play(.call, at: at, whose: Whose.tune, kept: true) }
            case .gateBell:
                play(.gate, at: when, kept: true)
                // Every race starts with the first of them.
                before["run-0"] = nil
            case .hoof(let fast) where !cues.contains(.gateBell): // the first of those is in with the gates
                play(.gallop, after(.gallop), loud: fast * (0.45 + 0.55 * min(1, first)) * (now < tuneEnds ? 0.4 : 1), at: when, whose: Whose.clock, kept: true)
            case .drum(4, let hard):
                if let who { cheer(who, max(0, (hard - 0.45) / 0.4), world) }
            case .fanfare:
                let at = when ?? now, ours = derby.runners.contains { $0.id == derby.winnerHorseID && !$0.supporterIDs.isEmpty }
                play(.flash, at: at, kept: true)
                play(.roar, loud: ours ? 1 : 0.6, at: at + 0.05, whose: Whose.tune, kept: true)
                play(.home, at: at + 0.45, whose: Whose.tune, kept: true)
                tuneEnds = at + 3.4
            default: break
            }
        }
        // Whoever's next gets his own bell again, from the people who picked him.
        if derby.standings.count > was.standings.count, was.phase == .racing {
            for id in derby.standings.dropFirst(max(1, was.standings.count)) {
                guard let lane = derby.runners.firstIndex(where: { $0.id == id }), derby.runners[lane].progress >= 1, let fan = derby.runners[lane].supporterIDs.first else { continue }
                play(.placed, lane, side: HousePlaces.side(of: fan, in: world, .derby), at: when, kept: true)
            }
        }
        // The stand's as loud as everybody's drumming, and as near as it is to the post: twice as loud for the one, and three times for the other. When somebody's won, that's the roar's business.
        if derby.phase == .racing {
            let keen = derby.runners.flatMap { one in one.supporterIDs.map { _ in one.cheerEnergy } }, all = keen.isEmpty ? 0 : keen.reduce(0, +) / Double(keen.count)
            let near = pow(max(0, min(1, (first - 0.35) / 0.65)), 2)
            bed(.stand, derby.winnerHorseID == nil ? 0.2 * pow(1.8, all) * pow(2.8, near) : 0.25, over: 0.4)
            stood = now
        } else if was.phase == .racing {
            bed(.stand, 0, over: 1)
            stood = nil
        }
    }

    /// It's hands, not a hit. One of these is a fifth of a second of them, two or three and never evenly, so one's enough. The harder somebody drums, the more often it's one of the hard ones.
    private func cheer(_ who: UUID, _ hard: Double, _ world: ArcadeWorldSnapshot) {
        let place = HousePlaces.rail(world).firstIndex(of: who) ?? 0, now = band.now
        play(dice.unit() < 0.15 + 0.85 * hard ? .hard : .soft, loud: among(5, who) * near(place) * dice.range(0.8, 1.1) * (0.6 + 0.4 * hard) * (now < tuneEnds ? 0.5 : 1), bend: Self.rails[place % 8],
             side: HousePlaces.side(of: who, in: world, .derby), at: now + dice.range(0, 0.012), whose: whose(who), atOnce: 5)
    }

    /// The more that's going on, the less each of them has to be heard. Eight people are louder than one, but they aren't eight times as loud.
    /// `one` is about how many of these somebody gets through in a second when they're on their own.
    private func among(_ one: Double, _ who: UUID) -> Double {
        let now = band.now
        lately = lately.filter { now - $0.at < 1 } + [(now, who)]
        return pow(max(1, Double(lately.count) / one), -0.33)
    }

    /// Eight people who are all as loud as each other aren't a crowd, they're a helicopter. So when there are more than four of them they come and go, every two or three seconds and never together, and at any moment two or three of them are near you.
    /// It's as loud altogether as it would have been.
    private func near(_ place: Int) -> Double {
        let crowd = max(0, min(1, Double(Set(lately.map(\.who)).count - 4) / 4)), long = 1.6 + 1.4 * (Double(place) * 0.618).truncatingRemainder(dividingBy: 1)
        return 1 + crowd * (1.35 * pow(0.5 + 0.5 * sin(2 * .pi * (band.now / long + Double(place) * 0.382)), 3) - 0.55)
    }

    // MARK: The lights

    private func lights(_ cues: [ArcadeSoundCue], _ who: UUID?, _ when: Double?, _ was: JamSnapshot, _ world: ArcadeWorldSnapshot) {
        let jam = world.jam
        if let when {
            // The building. Every second sixteenth's a bit late, which is all that swing is. Nothing that's drawn moves.
            let long = 15 / Double(max(60, jam.bpm)), at = when + Self.late(jam.currentStep, jam.bpm) * long
            beat = (jam.currentStep, when, long)
            for cue in cues { tone(cue, on: Self.floors, loud: Self.leans(cue, jam.currentStep) * dice.range(0.9, 1.06), side: Self.floor(cue), at: at, whose: Whose.clock, atOnce: 24, kept: true) }
            return
        }
        guard let who else { return }
        if jam.steps != was.steps || jam.stepAuthors != was.stepAuthors {
            let changed = jam.steps.indices.flatMap { track in jam.steps[track].indices.compactMap { jam.steps[track][$0] == was.steps[track][$0] ? nil : (track, $0) } }
            // One window's one window. Any more than that and it's another tune, or somebody's found the switch.
            guard changed.count == 1, let (track, step) = changed.first else { return play(jam.steps.joined().contains(true) ? .page : .turnOff) }
            guard jam.steps[track][step] else { return play(.windowOff, side: HousePlaces.window(step)) }
            for cue in cues { tone(cue, loud: 0.8, side: HousePlaces.window(step), at: tap(jam), whose: whose(who), atOnce: 6) }
        } else if jam.isPlaying != was.isPlaying {
            // It isn't a drum, because the first beat's right behind it and they'd trip over each other.
            // If the game's only just been put on, that was a lamp already, and two at once is one that's too loud.
            if !justOn { play(jam.isPlaying ? .turnOn : .turnOff) }
        } else if jam.scaleIndex != was.scaleIndex {
            let notes = JamScale(rawValue: jam.scaleIndex)?.midiNotes ?? []
            for (i, note) in [0, 2, 4].compactMap({ notes.indices.contains($0) ? notes[$0] : nil }).enumerated() { tone(.note(0, note + 12, 0.7), side: 0, at: band.now + 0.09 * Double(i), whose: whose(who)) }
        } else if jam.bpm != was.bpm {
            play(.tempo)
        } else {
            for cue in cues { tone(cue, loud: among(3, who), side: HousePlaces.side(of: who, in: world, .jam), at: tap(jam), whose: whose(who), atOnce: 6) }
        }
    }

    /// How late a sixteenth is, as a part of one. Only every second one is, and less the faster it's going.
    static func late(_ step: Int, _ bpm: Int) -> Double { step % 2 == 0 ? 0 : 0.14 * max(0, min(1, Double(128 - bpm) / 32)) }

    /// The shaker leans on the ones between the beats, and a snare that isn't on two or four is only a brush.
    private static func leans(_ cue: ArcadeSoundCue, _ step: Int) -> Double {
        switch cue {
        case .drum(1, _): step % 8 == 4 ? 1 : 0.55
        case .drum(2, _): [0.5, 0.7, 1, 0.75][step % 4]
        default: 1
        }
    }

    /// When somebody meant that. Now, unless there's a beat just about to land, and then it's that one.
    private func tap(_ jam: JamSnapshot) -> Double? {
        guard jam.isPlaying, let beat else { return nil }
        let now = band.now, coming = (0...2).map { beat.at + (Double($0) + Self.late(beat.step + $0, jam.bpm)) * beat.long }.first { $0 > now }
        return coming.flatMap { $0 - now < Self.early ? $0 : nil }
    }

    /// The building's own drums and notes, spread out a bit by which floor they're on.
    private static func floor(_ cue: ArcadeSoundCue) -> Float {
        switch cue {
        case .drum(1, _): -0.15
        case .drum(2, _): 0.3
        case .note(0, _, _): -0.3
        default: 0
        }
    }

    /// What there is to play: the kit, and then the notes. The building's got its own.
    struct Kit { let drums: [HouseSound], notes: [HouseSound] }
    private nonisolated static let theirs = Kit(drums: [.kick, .snare, .hat, .tom, .clap], notes: [.bell, .lead, .bass, .wood])
    private nonisolated static let floors = Kit(drums: [.floorKick, .floorSnare, .floorHat, .tom, .clap], notes: [.floorBell, .lead, .floorBass, .wood])

    /// A drum, or a note on one of the four instruments. Twice as hard is more than twice as loud.
    func tone(_ cue: ArcadeSoundCue, on kit: Kit = theirs, loud: Double = 1, side: Float = 0, at: Double? = nil, whose: Int = 0, atOnce: Int = .max, kept: Bool = false) {
        // As hard as it goes is 1, whoever's asking.
        func so(_ hard: Double) -> Double { pow(max(0, min(1, hard)), 1.5) }
        switch cue {
        case .drum(let which, let hard):
            guard kit.drums.indices.contains(which) else { return }
            play(kit.drums[which], loud: loud * so(hard), side: side, at: at, whose: whose, atOnce: atOnce, kept: kept)
        case .note(let voice, let midi, let hard):
            guard kit.notes.indices.contains(voice) else { return }
            // A bass is one string, so the last note stops when there's another. Glass rings for so long that it turns into a drone, so there's a hand on that: the building has one at a time, and people have three.
            let (them, most, letsGo) = voice == 2 ? (Whose.strings + whose, 1, 0.022) : voice == 0 ? (Whose.glass + whose, kept ? 1 : 3, 0.1) : (whose, atOnce, 0.03)
            note(kit.notes[voice], Double(midi), loud: loud * so(hard), side: side, at: at, whose: them, atOnce: most, letsGo: letsGo, kept: kept)
        default: break
        }
    }

    // MARK: The desk bells

    private func bells(_ cues: [ArcadeSoundCue], _ who: UUID?, _ when: Double?, _ world: ArcadeWorldSnapshot) {
        let choir = world.bells, players = world.room.players, now = band.now
        for cue in cues {
            switch cue {
            case .gateBell:
                // A thumb along all six of them, wherever they are on the desk.
                for i in 0..<ArcadeEngine.bellCount { play(.desk, i, loud: 0.35 + 0.06 * Double(i), side: HousePlaces.bell(i, among: players), at: now + 0.075 * Double(i)) }
            case .bell(let i) where when != nil && choir.phase == .celebrating:
                // When it's right they all light up by themselves, one after another. If that was the third, there's a tune that goes up with them, and it starts when they do.
                if i == 0, best { play(.done, at: when, whose: Whose.tune, kept: true) }
                // The first of them's on top of the bell that did it, so it's only the others you hear.
                if i > 0, !best { play(.desk, i, loud: 0.4, side: HousePlaces.bell(i, among: players), at: when, whose: Whose.clock, kept: true) }
                if i == ArcadeEngine.bellCount - 1 { best = false }
            case .bell(let i) where when != nil:
                // He plays the tune.
                play(.desk, i, loud: 0.65, side: HousePlaces.bell(i, among: players), at: when, whose: Whose.clock, kept: true)
            case .bell(let i) where choir.phase == .missed:
                // There's a hand on it, and on whatever else was ringing. Its own note's in there already, and it's the G until it's bent.
                band.hush(0.02)
                play(.damp, bend: [-7, -5, -3, 0, 2, 5][i % 6], side: HousePlaces.bell(i, among: players), whose: whose(who))
                play(.huh, side: HousePlaces.owl(.bells, in: world), at: now + 0.45, whose: Whose.owl, atOnce: 1)
            case .bell(let i):
                play(.desk, i, side: HousePlaces.bell(i, among: players), whose: whose(who), atOnce: 4)
            case .drum(4, _):
                play(.key, side: HousePlaces.side(of: who, in: world, .bells), at: now + 0.35)
            case .fanfare:
                best = true
            default: break
            }
        }
    }

    // MARK: The questions

    private func questions(_ cues: [ArcadeSoundCue], _ who: UUID?, _ when: Double?, _ old: ArcadeWorldSnapshot, _ world: ArcadeWorldSnapshot) {
        let quiz = world.quiz, was = old.quiz, now = when ?? band.now, owl = HousePlaces.owl(.quiz, in: world)
        let fresh = quiz.phase == .question && (was.phase != .question || was.roundIndex != quiz.roundIndex)
        // He stops reading as soon as anybody's made up their mind.
        if was.phase == .question, quiz.phase != .question || quiz.answers.count > was.answers.count { band.hush(0.02, whose: Whose.owl) }
        for cue in cues {
            switch cue {
            case .gateBell:
                // He does that before he goes and stands with everybody.
                for (after, low) in [(0, -4.0), (0.19, -6.0)] { play(.throat, bend: low, side: HousePlaces.owl(.quiz, in: old), at: now + after, whose: Whose.owl) }
            case .drum where fresh:
                play(.card, side: owl, at: when)
            case .drum where when != nil:
                let left = quiz.secondsRemaining
                play(.tick, left == 2 ? 1 : 0, loud: [1, 0.85, 0.7][max(0, min(2, left - 1))], at: when, kept: true)
            case .drum:
                // Who it was, and never what they said. The plate's theirs whichever one they picked.
                play(.plate, whose(who) % 4, side: HousePlaces.side(of: who, in: world, .quiz), whose: whose(who))
            case .quizTick(let yes):
                // They don't change places until he's told them why, so for now they're where they were.
                var stood = world
                stood.quiz.scores = was.scores
                // If it was the last person's answer that did it, their plate goes up first.
                reveal(yes, everybody: cues.contains(.fanfare), at: now + (cues.count > 1 && when == nil ? 0.25 : 0), stood)
            case .fanfare where quiz.phase == .podium:
                play(.podium, at: now, whose: Whose.tune, kept: true)
                applause(Shares.phones(world.room.players).map(\.id), times: 7, from: now + 0.5, world)
            default: break
            }
        }
        if fresh, let question = quiz.question { read(question.prompt, from: now + (cues.contains(.gateBell) ? 0.75 : 0.5), side: owl) }
    }

    private func reveal(_ yes: Bool, everybody: Bool, at: Double, _ world: ArcadeWorldSnapshot) {
        let quiz = world.quiz
        guard yes else {
            play(.wrong, at: at)
            if !quiz.answers.isEmpty { play(.ha, side: HousePlaces.owl(.quiz, in: world), at: at + 0.9, whose: Whose.owl, atOnce: 1) }
            return
        }
        play(.right, at: at)
        // A bell for everybody who got it, from where they're standing, one after another and going up.
        let theirs = quiz.answers.filter { $0.value == quiz.question?.correctIndex }.keys.map { ($0, HousePlaces.side(of: $0, in: world, .quiz)) }.sorted { ($0.1, $0.0.uuidString) < ($1.1, $1.0.uuidString) }
        for (i, one) in theirs.enumerated() { play(.theirs, min(i, 5), side: one.1, at: at + 0.5 + 0.13 * Double(i)) }
        if everybody { applause(theirs.map(\.0), times: 5, from: at + 0.7 + 0.13 * Double(theirs.count), world) }
    }

    /// Everybody's hands, at whatever speed they clap at.
    private func applause(_ some: [UUID], times: Int, from: Double, _ world: ArcadeWorldSnapshot) {
        for one in some {
            var at = from + dice.range(0, 0.2)
            let pace = dice.range(0.19, 0.27), side = HousePlaces.side(of: one, in: world, .quiz)
            for i in 0..<times {
                play(.hands, loud: 1 - 0.6 * Double(i) / Double(times), side: side, at: at, whose: whose(one))
                at += pace * dice.range(0.92, 1.08)
            }
        }
    }

    /// He reads it out, in owl.
    private func read(_ words: String, from: Double, side: Float) {
        for one in HouseOwl.reads(words) { play(.read, one.which, loud: one.loud, bend: one.bend, side: side, at: from + one.at, whose: Whose.owl) }
    }

    // MARK: Next door

    private var isFrontPage: Bool { open && game == nil && !quiet }

    /// Once a second. The museum's tunes, one after another, with ten seconds between them. They're only opened when they're wanted, a tune at a time.
    func breathe() async {
        // The stand's told how loud to be thirty times a second. If nobody's said anything for this long the race has stopped being run, and a crowd with nothing to shout at goes home.
        if let last = stood, band.now - last > 1.5 { bed(.stand, 0, over: 1); stood = nil }
        if !quiet { bed(.air, open || game != nil ? 1 : 0, over: 2) }
        if let old = tune, band.now >= old.ends { band.forget(old.name); (tune, rest) = (nil, max(rest, old.ends + 9)) }
        guard isFrontPage, tune == nil, band.now >= rest - 3 else { return }
        if next == nil {
            if tunes.isEmpty { tunes = HouseSound.list[.nextDoor]!.files.shuffled(using: &dice) }
            // Most of them haven't been written yet.
            while next == nil, let name = tunes.popLast() { await band.open([name], as: .nextDoor); if band.has(name) { next = name } }
        }
        guard isFrontPage, tune == nil, band.now >= rest, let name = next else { return }
        next = nil
        if band.bed(name, HouseSound.list[.nextDoor]!.loud, side: HousePlaces.door, loops: false, over: 1.5) { tune = (name, band.now + band.length(name) + 1) }
    }

    private func nextDoorStops() {
        guard let tune else { return }
        band.bed(tune.name, 0, side: HousePlaces.door, loops: false, over: 0.5)
        self.tune = (tune.name, band.now + 1)
    }

    // MARK: Playing something

    private func whose(_ who: UUID?) -> Int { 1 + (world?.room.players.firstIndex { $0.id == who } ?? 0) }

    /// One thing off the list. If it doesn't say which, it's any of them but the last one.
    func play(_ what: HouseSound, _ which: Int? = nil, loud: Double = 1, bend: Double = 0, side: Float = 0, at: Double? = nil, whose: Int = 0, atOnce: Int = .max, kept: Bool = false) {
        guard !quiet, let line = HouseSound.list[what] else { return }
        let one = which.map { max(0, min(line.files.count - 1, $0)) } ?? another(line.files), give = (line.give > 0 ? dice.range(-line.give, line.give) : 0) + (HouseSound.tuned[what] ?? 0)
        before[line.files[0]] = one
        strike(turn(line.files[one]), line.loud * Float(loud), bend: bend + give, side: side, at: at, whose: whose, atOnce: atOnce, kept: kept)
    }

    /// If there are two of a bell they take turns, and the second one's got a `b` on the end.
    private func turn(_ file: String) -> String {
        guard band.has(file + "b") else { return file }
        if turns.remove(file) != nil { return file + "b" }
        turns.insert(file)
        return file
    }

    /// The one after the last one, for things that only make sense in order.
    private func after(_ what: HouseSound) -> Int { HouseSound.list[what].map { ((before[$0.files[0]] ?? -1) + 1) % $0.files.count } ?? 0 }

    /// Any of them but the last one.
    private func another(_ files: [String]) -> Int {
        let got = have(files), others = got.filter { $0 != before[files[0]] }
        return (others.isEmpty ? got : others).randomElement(using: &dice) ?? 0
    }

    /// Whichever of them are in the app. If none of them are, any of them will do, because something'll stand in for it.
    private func have(_ files: [String]) -> [Int] {
        let got = files.indices.filter { band.has(files[$0]) }
        return got.isEmpty ? Array(files.indices) : got
    }

    /// A note on an instrument: whichever one we've got that's nearest, bent the rest of the way.
    private func note(_ what: HouseSound, _ midi: Double, loud: Double, side: Float, at: Double?, whose: Int, atOnce: Int, letsGo: Double, kept: Bool) {
        guard !quiet, let line = HouseSound.list[what] else { return }
        guard let near = have(line.files).min(by: { abs(Double(line.keys[$0]) - midi) < abs(Double(line.keys[$1]) - midi) }) else { return }
        strike(line.files[near], line.loud * Float(loud), bend: midi - Double(line.keys[near]) + (HouseSound.tuned[what] ?? 0), side: side, at: at, whose: whose, atOnce: atOnce, letsGo: letsGo, kept: kept)
    }

    private func strike(_ file: String, _ loud: Float, bend: Double, side: Float, at: Double?, whose: Int, atOnce: Int, letsGo: Double = 0.03, kept: Bool) {
        func stroke(_ file: String, _ loud: Float, _ bend: Double, _ at: Double?) -> Bool {
            band.strike(.init(name: file, volume: loud, bend: pow(2, bend / 12), side: side, at: at, whose: whose, atOnce: atOnce, letsGo: letsGo, kept: kept))
        }
        guard !stroke(file, loud, bend, at) else { return }
        for part in HouseSound.standsIn(for: file) {
            let when = part.after > 0 ? (at ?? band.now) + part.after : at
            if let note = part.note, let line = HouseSound.list[.bell], let near = line.keys.min(by: { abs(Double($0) - note) < abs(Double($1) - note) }) {
                _ = stroke("glass-\(near)", loud * part.loud, bend + part.bend + note - Double(near), when)
            } else {
                _ = stroke(part.file, loud * part.loud, bend + part.bend, when)
            }
        }
    }

    private func bed(_ what: HouseSound, _ loud: Double, over seconds: Double) {
        guard let line = HouseSound.list[what], let file = line.files.first else { return }
        band.bed(file, line.loud * Float(loud), over: seconds)
    }
}
