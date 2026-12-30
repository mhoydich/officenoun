import Foundation

/// What the television sounds like. The games say what's happened, and this knows what that's like in here: who did it, where they're standing, and what else is going on.
/// What it's all played with is in `HouseSound`, how the building plays is in `HouseFeel`, and where everybody is is in `HousePlaces`.
@MainActor
final class HouseBand {
    let band: Band
    private let folders: [URL]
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

    /// Whose something is. People are 1 to 8, in the order they came in. Everybody who's got a bass has a string of their own as well, and so on for the glass and the piano.
    private enum Whose { static let clock = 20, owl = 21, tune = 22, strings = 40, glass = 80, keys = 120 }

    private var dice: ArcadeRandom
    /// How things were, and what was on.
    private var world: ArcadeWorldSnapshot?
    private var game: ArcadeGameID?
    private var phones: [PlayerIdentity] = [], open = false
    /// When people went, in case they come straight back, and who's hit anything in the last second.
    private var gone: [UUID: Double] = [:], lately: [(at: Double, who: UUID)] = []
    /// Which of them it was last time, by the name of the first. If two people hit the same drum at once it's two different hits. And where there's another finger, whose turn it is.
    private var before: [String: Int] = [:], turns: Set<String> = []
    /// Which hoof's next, and whether they're on the last straight. When the last one was for, and how loud it was.
    private var hoof = 0, straight = false, ran: (at: Double, loud: Double)?
    /// How the building plays. Until that's been read, it doesn't.
    private var feel: HouseFeel?
    /// The last sixteenth, when it was to be heard, and how long one is. The game only counts one bar, so somebody has to count to four.
    private var beat: (step: Int, at: Double, long: Double)?, bar = 0
    /// Which of its own tunes the building started out with, if it was one of those, and which windows somebody's lit since. And when anybody last played along.
    private var groove: JamGroove?, lit: Set<Int> = [], played = -10.0
    /// Somebody's won, and everybody else keeps it down until then. And they've got three right with the bells, so there's a tune.
    private var tuneEnds = 0.0, best = false, justOn = false
    /// When he says hello.
    private var hello = 0.0
    /// When the door's next free, and when the stand was last told how loud to be.
    private var doorFree = 0.0, stood: Double?
    /// What's on next door and when it's over, what's next, and when it can start.
    private var tune: (name: String, ends: Double)?, next: String?, rest = 0.0
    private var tunes: [String] = []

    init(_ band: Band, in folders: [URL], seed: UInt64) { (self.band, self.folders, dice) = (band, folders, ArcadeRandom(seed: seed)) }

    /// Opens everything, somewhere else, before any of it's wanted. The front page first, because that's where everybody is.
    func ready() async {
        await band.open(HouseSound.plain)
        await band.open(HouseSound.loops, as: .loop)
        feel = await Task.detached { [folders] in HouseFeel.read(in: folders) }.value
    }

    /// All of it stops, as quickly as a hand would stop it, and there's nothing left to come.
    func stop() {
        band.hush(Self.quickly)
        let now = band.now
        // It isn't thrown away until it's stopped, or the sound card would have to do the tidying.
        if let tune { self.tune = (tune.name, min(tune.ends, now + 1)) }
        (beat, ran, tuneEnds, best, rest) = (nil, nil, 0, false, now + 4)
    }
    /// After sixty thousandths of a second there's nothing left of it.
    private static let quickly = 0.008

    // MARK: What it's told

    /// This is how things are now, and what the game had to say about it. If somebody did something, it's them. If it was the clock, it's when it was due.
    func hear(_ cues: [ArcadeSoundCue], by who: UUID?, due: ContinuousClock.Instant?, in world: ArcadeWorldSnapshot, game: ArcadeGameID?) {
        let old = self.world ?? world, was = self.game
        if self.world?.jam.steps != world.jam.steps { learn(self.world?.jam.steps ?? [], world.jam.steps) }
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
            guard let at = throughTheDoor(1.9) else { break }
            // Phones lose the Wi-Fi and find it again. That isn't an occasion.
            let back = now - (gone[one.id] ?? -100) < 20
            play(.comeIn, loud: back ? far * 0.5 : far, side: game == nil ? HousePlaces.door : HousePlaces.side(of: one.id, in: here, game), at: at)
            // He waits until it's shut, and if there's somebody else behind them he waits for that as well.
            guard game == nil, !back || hello > now else { continue }
            noHello()
            hello = at + 2.4
            play(.hoot, side: HousePlaces.owl(nil, in: world), at: hello, whose: Whose.owl)
        }
        for one in went {
            guard let at = throughTheDoor(1) else { break }
            play(.goodbye, loud: far, side: game == nil ? HousePlaces.door : HousePlaces.side(of: one.id, in: world, game), at: at)
        }
    }

    /// There's only one door, and it's got a bell on it. However many of them come at the same moment, or find the Wi-Fi again, they come in together.
    /// If it's nearly shut, whoever's next waits for that, and this is when they're heard.
    private func throughTheDoor(_ long: Double) -> Double? {
        let now = band.now
        guard doorFree - now < 0.75 else { return nil }
        let at = max(now, doorFree)
        doorFree = at + long
        return at
    }

    /// If he hasn't said it yet, he doesn't.
    private func noHello() { if hello > band.now { band.hush(whose: Whose.owl) } }

    /// Another game, or back to the front page.
    private func turn(from old: ArcadeGameID?, to new: ArcadeGameID?) {
        (beat, ran, tuneEnds, best, leads) = (nil, nil, 0, false, Self.lead)
        if old != nil { band.hush(Self.quickly) } else { nextDoorStops(); noHello() }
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
                // The bell on the gates is already ringing when they open, and by the last of these nobody can stop them.
                if derby.countdown == 1 { play(.gate, at: at + 1 - Self.opens, kept: true) }
            case .gateBell:
                (hoof, straight) = (0, false)
            case .hoof(let fast) where !cues.contains(.gateBell): // the first of those is in with the gates
                // They go round in order, and it takes two of them for all four feet to come down. So they finish those before it's the last straight.
                if !straight, first >= 0.7, hoof % 2 == 0 { (hoof, straight) = (0, true) }
                let what = straight ? HouseSound.straight : .gallop, last = (at: when ?? now, loud: fast * (0.45 + 0.55 * min(1, first)) * (now < tuneEnds ? 0.4 : 1))
                play(what, hoof % HouseSound.list[what]!.files.count, loud: last.loud, at: last.at, whose: Whose.clock, kept: true)
                hoof += 1
                ran = last
            case .drum(4, let hard):
                if let who { cheer(who, max(0, (hard - 0.45) / 0.4), world) }
            case .fanfare:
                let at = when ?? now, ours = derby.runners.contains { $0.id == derby.winnerHorseID && !$0.supporterIDs.isEmpty }
                play(.flash, at: at, kept: true)
                play(.roar, loud: ours ? 1 : 0.6, at: at + 0.05, whose: Whose.tune, kept: true)
                play(.home, at: at + 0.45, whose: Whose.tune, kept: true)
                tuneEnds = at + 4.2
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
            // They don't stop dead. They pull up, and it starts where the next hoof would have been.
            if let last = ran { play(.over, loud: last.loud, at: last.at + 7 / 30, whose: Whose.clock, kept: true) }
            ran = nil
        }
    }

    /// How long the bell on the gates rings before the first of them opens.
    private static let opens = 0.42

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
        if let when { return building(cues, jam, at: when) }
        guard let who else { return }
        // When it's started again it starts from the first bar.
        if jam.isPlaying != was.isPlaying { beat = nil }
        if jam.steps != was.steps || jam.stepAuthors != was.stepAuthors {
            // One window's one window. Any more than that and it's another tune, or somebody's found the switch.
            let changed = Self.changed(was.steps, jam.steps)
            guard changed.count == 1, let one = changed.first else { return play(jam.steps.joined().contains(true) ? .page : .turnOff) }
            let side = HousePlaces.window(one % ArcadeEngine.jamSteps)
            guard Self.isLit(one, jam.steps) else { return play(.windowOff, side: side) }
            for cue in cues { tone(inReach(cue), loud: 0.8, side: side, at: tap(jam), whose: whose(who), atOnce: 6) }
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
            played = band.now
        }
    }

    /// The building, by itself. The game says which notes and which sixteenth it is. When exactly, and how hard, and which hit it is, are all in Feel.json. Nothing that's drawn moves.
    private func building(_ cues: [ArcadeSoundCue], _ jam: JamSnapshot, at when: Double) {
        let step = jam.currentStep, long = 15 / Double(max(60, jam.bpm))
        bar = beat.map { step < $0.step ? (bar + 1) % HouseFeel.bars : bar } ?? 0
        beat = (step, when, long)
        guard let feel, let tune = feel.tune(groove, at: jam.bpm) else { return }
        // It keeps it down a bit while anybody's playing along, and for a bar after that.
        let i = bar * ArcadeEngine.jamSteps + step, hush = band.now - played < 16 * long ? feel.hush : 1
        for cue in cues.map(inReach) {
            guard let (track, what, side) = Self.floor(cue) else { continue }
            // Some of these are so quiet that you'd only miss them if they weren't there. A window somebody's lit themselves is never one of those.
            let byHand = groove == nil || lit.contains(track.rawValue * ArcadeEngine.jamSteps + step), hard = max(tune.loud(track, i), byHand ? feel.litByHand : 0)
            guard hard > 0 else { continue }
            let at = when + tune.swing[step] * long + tune.late(track, i), loud = hard * hush
            if case .note(_, let midi, _) = cue {
                let bass = track == .bass
                play(what, note: midi, loud: loud, side: side, at: at, whose: Whose.clock + (bass ? Whose.strings : Whose.glass), atOnce: 1, letsGo: bass ? Self.string : Self.glass, hand: bass ? nil : feel.hand, kept: true)
            } else {
                let files = HouseSound.list[what]!.files, hit = tune.which(track, i)
                play(what, before[files[0]] == hit ? (hit + 1) % files.count : hit, softly: hard < feel.softUnder, loud: loud, side: side, at: at, whose: Whose.clock, kept: true)
            }
        }
    }

    /// Which floor that's on, what it plays there, and how far to one side it is.
    private static func floor(_ cue: ArcadeSoundCue) -> (JamTrack, HouseSound, Float)? {
        switch cue {
        case .drum(0, _): (.kick, .floorKick, 0)
        case .drum(1, _): (.snare, .floorSnare, -0.15)
        case .drum(2, _): (.hat, .floorHat, 0.3)
        case .note(2, _, _): (.bass, .floorBass, 0)
        case .note(0, _, _): (.bells, .floorBell, -0.3)
        default: nil
        }
    }

    /// The building's glass only goes up so far. Anything over that's an octave lower.
    private func inReach(_ cue: ArcadeSoundCue) -> ArcadeSoundCue {
        guard case .note(0, let midi, let hard) = cue, let feel, midi > feel.highest else { return cue }
        return .note(0, midi - 12, hard)
    }

    /// The windows that aren't the way they were, counted along each floor from the top.
    private static func changed(_ was: [[Bool]], _ now: [[Bool]]) -> [Int] { zip(was.joined(), now.joined()).enumerated().filter { $0.element.0 != $0.element.1 }.map(\.offset) }
    private static func isLit(_ window: Int, _ steps: [[Bool]]) -> Bool { steps[window / ArcadeEngine.jamSteps][window % ArcadeEngine.jamSteps] }

    /// Either somebody's lit a window or put one out, and it's still the same tune, or it's another one.
    private func learn(_ was: [[Bool]], _ now: [[Bool]]) {
        let changed = Self.changed(was, now)
        if changed.count == 1, let one = changed.first {
            if Self.isLit(one, now) { lit.insert(one) } else { lit.remove(one) }
        } else {
            (groove, lit, bar) = (JamGroove.presets.first { $0.steps == now }, [], 0)
        }
    }

    /// When somebody meant that. Now, unless there's a beat just about to land, and then it's that one.
    private func tap(_ jam: JamSnapshot) -> Double? {
        guard jam.isPlaying, let beat, let swing = feel?.tune(groove, at: jam.bpm)?.swing else { return nil }
        func at(_ next: Int) -> Double { beat.at + (Double(next) + swing[(beat.step + next) % swing.count]) * beat.long }
        let now = band.now, coming = (0...2).map(at).first { $0 > now }
        return coming.flatMap { $0 - now < Self.early ? $0 : nil }
    }

    /// How quickly a string stops when there's another note on it, and then the glass, and then the piano.
    private static let string = 0.022, glass = 0.1, keys = 0.07

    /// A drum, or a note on one of the four instruments, by somebody with a phone. Twice as hard is more than twice as loud, and when it isn't very hard it's one that was played softly.
    func tone(_ cue: ArcadeSoundCue, loud: Double = 1, side: Float = 0, at: Double? = nil, whose: Int = 0, atOnce: Int = .max) {
        // As hard as it goes is 1, whoever's asking.
        func so(_ hard: Double) -> Double { pow(max(0, min(1, hard)), 1.5) }
        func softly(_ hard: Double) -> Bool { so(hard) < feel?.softUnder ?? 0 }
        switch cue {
        case .drum(let which, let hard):
            let kit = [HouseSound.kick, .snare, .hat, .tom, .snap]
            guard kit.indices.contains(which) else { return }
            play(kit[which], softly: softly(hard), loud: loud * so(hard), side: side, at: at, whose: whose, atOnce: atOnce)
        case .note(let voice, let midi, let hard):
            // A bass is one string, so the last note stops when there's another, and the piano's the same. Glass rings for so long that it turns into a drone, so there's a hand on that after three.
            let kit = [(what: HouseSound.bell, whose: Whose.glass, atOnce: 3, letsGo: Self.glass), (.lead, Whose.keys, 1, Self.keys), (.bass, Whose.strings, 1, Self.string), (.wood, 0, atOnce, 0.03)]
            guard kit.indices.contains(voice) else { return }
            let one = kit[voice]
            play(one.what, note: midi, softly: softly(hard), loud: loud * so(hard), side: side, at: at, whose: one.whose + whose, atOnce: one.atOnce, letsGo: one.letsGo)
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
                for (i, after) in [0, 0.19].enumerated() { play(.throat, i, side: HousePlaces.owl(.quiz, in: old), at: now + after, whose: Whose.owl) }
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
                reveal(yes, at: now + (cues.count > 1 && when == nil ? 0.25 : 0), stood)
            case .fanfare where quiz.phase == .podium:
                play(.podium, at: now, whose: Whose.tune, kept: true)
            default: break
            }
        }
        if fresh, let question = quiz.question { read(question.prompt, from: now + (cues.contains(.gateBell) ? 0.75 : 0.5), side: owl) }
    }

    private func reveal(_ yes: Bool, at: Double, _ world: ArcadeWorldSnapshot) {
        play(yes ? .right : .wrong, at: at)
        guard yes else { return }
        // A small bell for everybody who got it, from where they're standing, one after another and going up, while the lamp's still ringing.
        let quiz = world.quiz, sides = quiz.answers.filter { $0.value == quiz.question?.correctIndex }.keys.map { HousePlaces.side(of: $0, in: world, .quiz) }.sorted()
        for (i, side) in sides.enumerated() { play(.theirs, i, side: side, at: at + 0.5 + 0.17 * Double(i)) }
    }

    /// He reads it out, in owl.
    private func read(_ words: String, from: Double, side: Float) {
        for one in HouseOwl.reads(words) { play(.read, one.which, loud: one.loud, side: side, at: from + one.at, whose: Whose.owl) }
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
            // There might be one that hasn't been written yet.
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

    /// One thing off the list. If it doesn't say which, it's any of them but the last one. If it's a note it's whichever one we've got that's nearest, bent the rest of the way.
    func play(_ what: HouseSound, _ which: Int? = nil, note: Int? = nil, softly: Bool = false, loud: Double = 1, bend: Double = 0, side: Float = 0, at: Double? = nil,
              whose: Int = 0, atOnce: Int = .max, letsGo: Double = 0.03, hand: (after: Double, quickly: Double)? = nil, kept: Bool = false) {
        guard !quiet, let line = HouseSound.list[what] else { return }
        let near = note.flatMap { note in line.keys.indices.min { abs(line.keys[$0] - note) < abs(line.keys[$1] - note) } }
        let one = near ?? which.map { max(0, min(line.files.count - 1, $0)) } ?? another(line.files)
        before[line.files[0]] = one
        let give = line.give > 0 ? dice.range(-line.give, line.give) : 0, rest = note.map { Double($0 - line.keys[one]) } ?? 0
        let far = HouseSound.his.contains(what) ? 0 : bend + give + rest + (HouseSound.tuned[what] ?? 0)
        band.strike(.init(name: file(line, one, softly), volume: line.loud * Float(loud), bend: pow(2, far / 12), side: side, at: at, whose: whose, atOnce: atOnce, letsGo: letsGo, kept: kept, hand: hand, clears: HouseSound.clears[what]))
    }

    /// If it's been played softly as well and that's how it's wanted, it's that one. If there are two fingers for it, they take turns.
    private func file(_ line: HouseSound.Line, _ one: Int, _ softly: Bool) -> String {
        let file = line.files[one]
        if softly, let soft = line.soft { return soft[one] }
        guard let others = line.others, !turns.insert(file).inserted else { return file }
        turns.remove(file)
        return others[one]
    }

    /// Any of them but the last one.
    private func another(_ files: [String]) -> Int { files.indices.filter { files.count == 1 || $0 != before[files[0]] }.randomElement(using: &dice) ?? 0 }

    private func bed(_ what: HouseSound, _ loud: Double, over seconds: Double) {
        guard let line = HouseSound.list[what], let file = line.files.first else { return }
        band.bed(file, line.loud * Float(loud), over: seconds)
    }
}
