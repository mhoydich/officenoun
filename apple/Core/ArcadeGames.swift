import Foundation

// MARK: - Sunset Downs runners

/// One of the twelve Office Noun race horses. The coats and bios are CC0, like the rest of the station.
struct RaceHorse: Identifiable, Equatable, Sendable {
    let id: Int
    let name: String
    let bodyHex: UInt32
    let darkHex: UInt32
    let bio: String

    static let catalog: [RaceHorse] = [
        RaceHorse(id: 0, name: "True Copper", bodyHex: 0xc46a35, darkHex: 0x7a3a1c,
                  bio: "First horse in, first name on the wall. Goes a little green in the rain."),
        RaceHorse(id: 1, name: "Second Coffee", bodyHex: 0x6b4226, darkHex: 0x3b2214,
                  bio: "The first one didn't take. This one has."),
        RaceHorse(id: 2, name: "Reply All", bodyHex: 0x8fb4ff, darkHex: 0x33488f,
                  bio: "Doesn't like going anywhere on its own."),
        RaceHorse(id: 3, name: "Casual Friday", bodyHex: 0x79d3bd, darkHex: 0x2f7f6d,
                  bio: "Owns one shirt with a collar and won't be wearing it."),
        RaceHorse(id: 4, name: "Out of Office", bodyHex: 0xffeecb, darkHex: 0xc9a978,
                  bio: "Limited access to email. Shows up anyway."),
        RaceHorse(id: 5, name: "Paper Jam", bodyHex: 0xfbf8f0, darkHex: 0x9aa0ad,
                  bio: "Runs fine until somebody's watching."),
        RaceHorse(id: 6, name: "Per My Last Email", bodyHex: 0xb79bff, darkHex: 0x5c3d8f,
                  bio: "Isn't upset. It's said so twice."),
        RaceHorse(id: 7, name: "Lost Badge", bodyHex: 0x2b2f45, darkHex: 0x11142a,
                  bio: "Somebody had to let it in this morning."),
        RaceHorse(id: 8, name: "Fire Drill", bodyHex: 0xff5f3f, darkHex: 0x8f2a18,
                  bio: "Leaves in a hurry, then stands in the parking lot."),
        RaceHorse(id: 9, name: "The Other Monday", bodyHex: 0x7f8ea8, darkHex: 0x46526b,
                  bio: "No, not that one. The other one."),
        RaceHorse(id: 10, name: "Snack Drawer", bodyHex: 0xffb81f, darkHex: 0xa86a10,
                  bio: "Second one down. Everybody knows, nobody says."),
        RaceHorse(id: 11, name: "Quick Question", bodyHex: 0xff9fb0, darkHex: 0xb84a63,
                  bio: "It's never quick, and there's usually two.")
    ]

    static func horse(_ id: Int) -> RaceHorse {
        let count = catalog.count
        return catalog[((id % count) + count) % count]
    }
}

#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
// MARK: - Sound cues

/// Audio events produced by the pure engine. The host plays them through its synth so `Core/` stays Foundation-only.
enum ArcadeSoundCue: Equatable, Sendable {
    case drum(Int, Double)
    case note(Int, Int, Double)
    case bell(Int)
    case gateBell
    case hoof(Double)
    case fanfare
    case quizTick(Bool)
}

// MARK: - El Segundo Jam

enum JamScale: Int, CaseIterable, Sendable {
    case pentatonic, major, minor

    var title: String {
        switch self {
        case .pentatonic: "El Segundo Pentatonic"
        case .major: "Golden Hour Major"
        case .minor: "Night Shift Minor"
        }
    }

    var midiNotes: [Int] {
        switch self {
        case .pentatonic: [60, 62, 64, 67, 69, 72, 74, 76]
        case .major: [60, 62, 64, 65, 67, 69, 71, 72]
        case .minor: [57, 60, 62, 64, 67, 69, 72, 74]
        }
    }

    var noteNames: [String] { midiNotes.map(JamScale.name) }

    static func name(_ midi: Int) -> String {
        let names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
        return names[((midi % 12) + 12) % 12] + String(midi / 12 - 1)
    }
}

enum JamTrack: Int, CaseIterable, Sendable {
    case kick, snare, hat, bass, bells

    var title: String {
        switch self {
        case .kick: "Kick"
        case .snare: "Snare"
        case .hat: "Hi-Hat"
        case .bass: "Bass"
        case .bells: "Bells"
        }
    }

    var shortTitle: String {
        switch self {
        case .kick: "KCK"
        case .snare: "SNR"
        case .hat: "HAT"
        case .bass: "BSS"
        case .bells: "BEL"
        }
    }
}

/// A starter groove. Patterns are sixteen characters per track, `x` for an active step.
struct JamGroove: Equatable, Sendable {
    let name: String
    let bpm: Int
    let scale: JamScale
    let pattern: [String]

    static let presets: [JamGroove] = [
        JamGroove(name: "Coffee Break", bpm: 96, scale: .pentatonic, pattern: [
            "x.....x...x.....",
            "....x.......x...",
            "x.x.x.x.x.x.x.xx",
            "x.....x.x.....x.",
            "..x.......x...x."
        ]),
        JamGroove(name: "Night Shift", bpm: 88, scale: .minor, pattern: [
            "x.......x..x....",
            "....x.......x...",
            "..x...x...x...x.",
            "x......x..x.....",
            "x...........x..."
        ]),
        JamGroove(name: "Sunset Funk", bpm: 112, scale: .major, pattern: [
            "x..x..x...x..x..",
            "....x.......x..x",
            "x.xxx.xxx.xxx.xx",
            "x..x.x..x..x.x..",
            ".x....x....x..x."
        ])
    ]

    var steps: [[Bool]] {
        pattern.map { row in
            let chars = Array(row)
            return (0..<ArcadeEngine.jamSteps).map { $0 < chars.count && chars[$0] == "x" }
        }
    }
}

// MARK: - Deterministic randomness

struct ArcadeRandom: RandomNumberGenerator, Sendable {
    private var state: UInt64

    init(seed: UInt64) { state = seed }

    mutating func next() -> UInt64 {
        state &+= 0x9e37_79b9_7f4a_7c15
        var z = state
        z = (z ^ (z >> 30)) &* 0xbf58_476d_1ce4_e5b9
        z = (z ^ (z >> 27)) &* 0x94d0_49bb_1331_11eb
        return z ^ (z >> 31)
    }

    mutating func unit() -> Double {
        Double(next() >> 11) / Double(1 << 53)
    }

    mutating func range(_ low: Double, _ high: Double) -> Double {
        low + (high - low) * unit()
    }
}

// MARK: - Engine

/// All four arcade games as one pure, deterministic state machine. The host owns an instance, applies
/// actions from phones and couch controls, ticks the clocks, and broadcasts `snapshot(room:)`.
struct ArcadeEngine: Sendable {
    static let jamTracks = 5
    static let jamSteps = 16
    static let jamMinBPM = 85
    static let jamMaxBPM = 140
    /// `jamPlayNote` voices 0..<4 are melodic (bell, lead, bass, marimba). Voices from this base are one-shot drums.
    static let jamDrumVoiceBase = 4
    static let derbyFieldSize = 6
    static let bellCount = 6
    static let bellNoteNames = ["C", "D", "E", "G", "A", "C′"]
    static let quizSeconds = 15
    static let quizRounds = 8

    var derby: DerbySnapshot
    var jam: JamSnapshot
    var bells: BellChoirSnapshot
    var quiz: QuizSnapshot
    let seed: UInt64

    private var rng: ArcadeRandom
    private var today: Int

    // Sunset Downs internals
    private struct Form: Equatable, Sendable {
        var pace: Double
        var stamina: Double
        var surgeStart: Double
        var surgeLength: Double
        var surgePower: Double
        var wobblePhase: Double
        var stride: Double
    }
    private var form: [Form] = []
    private var countdownClock = 0.0
    private var calloutClock = 0.0
    private var hoofClock = 0.0
    private var firstFinish: Double?
    private var lastCallout = ""

    // Jam internals
    private var jamTotalSteps = 0

    // Bell Choir internals
    private var bellTick = 0

    // Office Blitz internals
    private var quizDeck: [QuizQuestion] = []
    private var quizAnswerSeconds: [UUID: Int] = [:]
    private var quizRevealTicks = 0

    init(lessons: [Lesson], today: Int, seed: UInt64 = 0x0ff1_ce00_0e15_e9d0) {
        self.seed = seed
        self.today = max(1, today)
        rng = ArcadeRandom(seed: seed)
        derby = DerbySnapshot(raceNumber: 1, phase: .paddock, countdown: 3, elapsed: 0,
                              callout: "Welcome to Sunset Downs. Pick a runner.", runners: [], picks: [:],
                              winnerHorseID: nil, standings: [])
        let groove = JamGroove.presets[0]
        jam = JamSnapshot(isPlaying: true, bpm: groove.bpm, scaleIndex: groove.scale.rawValue, currentStep: 0,
                          steps: groove.steps,
                          stepAuthors: Array(repeating: Array(repeating: nil, count: Self.jamSteps), count: Self.jamTracks),
                          recentNotes: [])
        bells = BellChoirSnapshot(phase: .idle, round: 0, streak: 0, bestStreak: 0, sequence: [], entered: [],
                                  highlightedBell: nil, lastRingerID: nil, bellAssignments: [:],
                                  message: "Six desk bells, one melody. Press Start to hear it.")
        quiz = QuizSnapshot(phase: .lobby, roundIndex: 0, totalRounds: Self.quizRounds, question: nil,
                            secondsRemaining: Self.quizSeconds, answers: [:], scores: [:], streaks: [:])
        _ = lessons
        drawField()
    }

    func snapshot(room: RoomInfo) -> ArcadeWorldSnapshot {
        ArcadeWorldSnapshot(room: room, derby: derby, jam: jam, bells: bells, quiz: quiz)
    }

    // MARK: Actions

    mutating func apply(_ action: ArcadeAction, from playerID: UUID, players: [PlayerIdentity],
                        lessons: [Lesson], today: Int) -> [ArcadeSoundCue] {
        self.today = max(1, today)
        switch action {
        case .selectGame, .setReady, .updateAvatar:
            return []

        case .derbyPickHorse(let horseID):
            guard derby.phase == .paddock || derby.phase == .countdown,
                  let lane = derby.runners.firstIndex(where: { $0.id == horseID }) else { return [] }
            derby.picks[playerID] = horseID
            for index in derby.runners.indices {
                derby.runners[index].supporterIDs.removeAll { $0 == playerID }
            }
            derby.runners[lane].supporterIDs.append(playerID)
            derby.callout = "\(name(of: playerID, in: players)) is backing \(RaceHorse.horse(horseID).name)."
            return [.bell(lane % Self.bellCount)]

        case .derbyStartRace:
            guard derby.phase == .paddock else { return [] }
            for bot in players where bot.isBot && derby.picks[bot.id] == nil && !derby.runners.isEmpty {
                let lane = Int(rng.next() % UInt64(derby.runners.count))
                derby.picks[bot.id] = derby.runners[lane].id
                derby.runners[lane].supporterIDs.append(bot.id)
            }
            derby.phase = .countdown
            derby.countdown = 3
            countdownClock = 0
            derby.callout = "The runners are loading into the gates…"
            return [.drum(3, 0.7)]

        case .derbyCheer(let amount):
            guard derby.phase == .racing, let horseID = derby.picks[playerID],
                  let lane = derby.runners.firstIndex(where: { $0.id == horseID }),
                  derby.runners[lane].finishSeconds == nil else { return [] }
            let boost = min(1, max(0, amount)) * 0.16
            derby.runners[lane].cheerEnergy = min(1, derby.runners[lane].cheerEnergy + boost)
            return [.drum(4, 0.45 + 0.4 * min(1, max(0, amount)))]

        case .derbyReset:
            guard derby.phase != .countdown else { return [] }
            // Anybody can ask for the next race once this one's over. Only the host can scrap one people are still picking for or watching.
            guard derby.phase == .finished || players.first(where: { $0.id == playerID })?.isHost ?? false else { return [] }
            derby.raceNumber += derby.phase == .finished ? 1 : 0
            derby.phase = .paddock
            derby.countdown = 3
            derby.elapsed = 0
            derby.picks = [:]
            derby.winnerHorseID = nil
            derby.standings = []
            firstFinish = nil
            drawField()
            derby.callout = "Race \(derby.raceNumber) at Sunset Downs. Pick a runner."
            return [.bell(0)]

        case .jamToggleStep(let track, let step):
            guard jam.steps.indices.contains(track), jam.steps[track].indices.contains(step) else { return [] }
            jam.steps[track][step].toggle()
            jam.stepAuthors[track][step] = jam.steps[track][step] ? playerID : nil
            return jam.steps[track][step] ? [jamCue(track: track, step: step, velocity: 0.6)] : []

        case .jamPlayNote(let voice, let note, let velocity):
            let level = min(1, max(0.05, velocity))
            if voice >= Self.jamDrumVoiceBase {
                let drum = voice - Self.jamDrumVoiceBase
                guard (0..<5).contains(drum) else { return [] }
                recordNote(playerID: playerID, voice: voice, note: drum)
                return [.drum(drum, level)]
            }
            guard (0..<Self.jamDrumVoiceBase).contains(voice) else { return [] }
            recordNote(playerID: playerID, voice: voice, note: note)
            return [.note(voice, Self.midi(for: note, scale: activeScale), level)]

        case .jamSetTempo(let bpm):
            jam.bpm = min(Self.jamMaxBPM, max(Self.jamMinBPM, bpm))
            return []

        case .jamSetScale(let index):
            guard let scale = JamScale(rawValue: index) else { return [] }
            jam.scaleIndex = scale.rawValue
            return [.note(0, scale.midiNotes[0], 0.5)]

        case .jamLoadPreset(let index):
            guard JamGroove.presets.indices.contains(index) else { return [] }
            let groove = JamGroove.presets[index]
            jam.steps = groove.steps
            jam.stepAuthors = jam.steps.map { row in row.map { $0 ? playerID : nil } }
            jam.bpm = groove.bpm
            jam.scaleIndex = groove.scale.rawValue
            jam.isPlaying = true
            return [.drum(4, 0.5)]

        case .jamClear:
            jam.steps = Array(repeating: Array(repeating: false, count: Self.jamSteps), count: Self.jamTracks)
            jam.stepAuthors = Array(repeating: Array(repeating: nil, count: Self.jamSteps), count: Self.jamTracks)
            return [.drum(2, 0.3)]

        case .jamTogglePlay:
            jam.isPlaying.toggle()
            if jam.isPlaying { jam.currentStep = Self.jamSteps - 1 }
            return [.drum(jam.isPlaying ? 0 : 2, 0.5)]

        case .bellStart:
            guard bells.phase == .idle || bells.phase == .missed || bells.phase == .celebrating else { return [] }
            if bells.phase != .celebrating {
                bells.round = 0
                bells.streak = 0
            }
            bells.bellAssignments = Self.bellAssignments(for: players)
            beginBellRound()
            return [.gateBell]

        case .bellRing(let index):
            guard (0..<Self.bellCount).contains(index) else { return [] }
            bells.bellAssignments = Self.bellAssignments(for: players)
            guard bells.phase == .playing else { return [] }
            bells.entered.append(index)
            bells.highlightedBell = index
            bells.lastRingerID = playerID
            let position = bells.entered.count - 1
            let expected = bells.sequence[position]
            if index != expected {
                bells.phase = .missed
                bells.streak = 0
                bellTick = 0
                bells.message = "Not quite — that was \(Self.bellNoteNames[index]), the melody wanted \(Self.bellNoteNames[expected]). Listen again."
                return [.bell(index), .drum(3, 0.7)]
            }
            if bells.entered.count == bells.sequence.count {
                bells.phase = .celebrating
                bells.streak += 1
                bells.bestStreak = max(bells.bestStreak, bells.streak)
                bellTick = 0
                bells.message = "Round \(bells.round) rings true! \(name(of: playerID, in: players)) closed it out."
                return [.bell(index), bells.round % 3 == 0 ? .fanfare : .drum(4, 0.6)]
            }
            bells.message = "\(name(of: playerID, in: players)) rang \(Self.bellNoteNames[index]). \(bells.sequence.count - bells.entered.count) to go."
            return [.bell(index)]

        case .quizStart:
            guard quiz.phase == .lobby || quiz.phase == .podium else { return [] }
            quizDeck = buildQuizDeck(lessons: lessons)
            quiz.scores = [:]
            quiz.streaks = [:]
            quiz.roundIndex = 0
            quiz.totalRounds = quizDeck.count
            presentQuestion()
            return [.gateBell]

        case .quizAnswer(let choice):
            guard quiz.phase == .question, let question = quiz.question,
                  question.options.indices.contains(choice), quiz.answers[playerID] == nil else { return [] }
            quiz.answers[playerID] = choice
            quizAnswerSeconds[playerID] = quiz.secondsRemaining
            var cues: [ArcadeSoundCue] = [.drum(2, 0.5)]
            if everyoneAnswered(players: players) {
                cues += revealQuiz()
            }
            return cues

        case .quizNext:
            switch quiz.phase {
            case .question:
                return revealQuiz()
            case .reveal:
                return advanceQuiz()
            case .podium:
                quiz.phase = .lobby
                quiz.question = nil
                return []
            case .lobby:
                return []
            }
        }
    }

    // MARK: Sunset Downs

    mutating func tickDerby(dt: Double, players: [PlayerIdentity]) -> [ArcadeSoundCue] {
        let dt = min(0.25, max(0, dt))
        var cues: [ArcadeSoundCue] = []
        switch derby.phase {
        case .paddock, .finished:
            return []
        case .countdown:
            countdownClock += dt
            if countdownClock >= 1 {
                countdownClock -= 1
                derby.countdown -= 1
                if derby.countdown <= 0 {
                    derby.phase = .racing
                    derby.elapsed = 0
                    derby.countdown = 0
                    hoofClock = 0
                    calloutClock = 0
                    derby.callout = "And they're off at Sunset Downs!"
                    cues.append(.gateBell)
                    cues.append(.hoof(0.8))
                } else {
                    derby.callout = derby.countdown == 1 ? "One… hold your coffee." : "\(derby.countdown)…"
                    cues.append(.drum(3, 0.75))
                }
            }
            return cues
        case .racing:
            break
        }

        derby.elapsed += dt
        hoofClock += dt
        calloutClock += dt
        var speedSum = 0.0
        var running = 0
        var crossed: [(id: Int, lane: Int, at: Double)] = []
        for lane in derby.runners.indices {
            var runner = derby.runners[lane]
            var trait = form[lane]
            if runner.finishSeconds != nil {
                runner.speed = max(0, runner.speed - dt * 0.05)
                runner.progress = min(1.06, runner.progress + runner.speed * dt)
                trait.stride += runner.speed * dt * 46
                runner.strideFrame = Int(trait.stride) % 4
                runner.cheerEnergy = max(0, runner.cheerEnergy - dt * 0.6)
                derby.runners[lane] = runner
                form[lane] = trait
                continue
            }
            let progress = min(1, runner.progress)
            let staminaFactor = 1 + (0.5 - trait.stamina) * 0.12 * (1 - 2 * progress)
            let surgeT = (progress - trait.surgeStart) / trait.surgeLength
            let surgeFactor = (0...1).contains(surgeT) ? 1 + trait.surgePower * sin(Double.pi * surgeT) : 1
            let wobble = 1 + 0.03 * sin(derby.elapsed * 2.3 + trait.wobblePhase) + rng.range(-0.012, 0.012)
            let cheerFactor = 1 + runner.cheerEnergy * 0.10
            runner.speed = trait.pace * staminaFactor * surgeFactor * wobble * cheerFactor
            runner.progress += runner.speed * dt
            runner.cheerEnergy = max(0, runner.cheerEnergy - dt * 0.32)
            trait.stride += runner.speed * dt * 46
            runner.strideFrame = Int(trait.stride) % 4
            speedSum += runner.speed
            running += 1
            if runner.progress >= 1 {
                let at = derby.elapsed - (runner.progress - 1) / max(runner.speed, 0.0001)
                runner.finishSeconds = at.rounded(toPlaces: 2)
                crossed.append((runner.id, lane, at))
            }
            derby.runners[lane] = runner
            form[lane] = trait
        }

        // Several can cross inside one tick. Whoever got there first is first, whatever lane they're in; a dead heat goes to the rail.
        for (id, _, at) in crossed.sorted(by: { ($0.at, $0.lane) < ($1.at, $1.lane) }) {
            derby.standings.append(id)
            if derby.winnerHorseID == nil {
                derby.winnerHorseID = id
                firstFinish = at
                derby.callout = "\(RaceHorse.horse(id).name) wins it at Sunset Downs!"
                lastCallout = derby.callout
                calloutClock = -2.5
                cues.append(.fanfare)
            } else if derby.standings.count == 2, let first = firstFinish {
                derby.callout = "\(RaceHorse.horse(derby.standings[0]).name) by \(Self.marginLabel(at - first)) over \(RaceHorse.horse(id).name)!"
                lastCallout = derby.callout
                calloutClock = -2
            }
        }

        if running > 0, hoofClock >= 0.22 {
            hoofClock = 0
            let intensity = min(1, max(0.2, (speedSum / Double(running)) / 0.1))
            cues.append(.hoof(intensity))
        }

        if running > 0, calloutClock >= 1.5 {
            calloutClock = 0
            let line = announcerLine(players: players)
            if line != lastCallout {
                derby.callout = line
                lastCallout = line
            }
        }

        let allHome = derby.runners.allSatisfy { $0.finishSeconds != nil }
        let overtime = firstFinish.map { derby.elapsed - $0 > 6 } ?? false
        if allHome || overtime {
            if overtime {
                let stragglers = derby.runners.filter { $0.finishSeconds == nil }.sorted { $0.progress > $1.progress }
                for straggler in stragglers {
                    if let lane = derby.runners.firstIndex(where: { $0.id == straggler.id }) {
                        derby.runners[lane].finishSeconds = derby.elapsed.rounded(toPlaces: 2)
                        derby.standings.append(straggler.id)
                    }
                }
            }
            derby.phase = .finished
            if let winner = derby.winnerHorseID {
                let backers = derby.runners.first { $0.id == winner }?.supporterIDs ?? []
                let names = backers.map { name(of: $0, in: players) }
                derby.callout = names.isEmpty
                    ? "\(RaceHorse.horse(winner).name) takes race \(derby.raceNumber). Nobody saw it coming."
                    : "\(RaceHorse.horse(winner).name) takes race \(derby.raceNumber). \(Self.list(names)) called it!"
            }
        }
        return cues
    }

    private mutating func drawField() {
        var ids = Array(RaceHorse.catalog.indices)
        ids.shuffle(using: &rng)
        let field = Array(ids.prefix(Self.derbyFieldSize))
        var days = Set<Int>()
        derby.runners = field.enumerated().map { lane, id in
            var day = Int.random(in: 1...max(1, today), using: &rng)
            var guardCount = 0
            while days.contains(day), guardCount < 8 {
                day = Int.random(in: 1...max(1, today), using: &rng)
                guardCount += 1
            }
            days.insert(day)
            return DerbyRunnerState(id: id, lane: lane, jockeyDay: day, progress: 0, speed: 0, strideFrame: lane % 4,
                                    cheerEnergy: 0, finishSeconds: nil, supporterIDs: [])
        }
        form = field.map { _ in
            Form(pace: rng.range(0.079, 0.088),
                 stamina: rng.unit(),
                 surgeStart: rng.range(0.25, 0.75),
                 surgeLength: rng.range(0.15, 0.3),
                 surgePower: rng.range(0.07, 0.17),
                 wobblePhase: rng.range(0, 6.28),
                 stride: rng.range(0, 4))
        }
    }

    private mutating func announcerLine(players: [PlayerIdentity]) -> String {
        let active = derby.runners.filter { $0.finishSeconds == nil }.sorted { $0.progress > $1.progress }
        guard let leader = active.first else { return derby.callout }
        let leaderName = RaceHorse.horse(leader.id).name
        var options: [String] = []
        if let second = active.dropFirst().first {
            let gap = leader.progress - second.progress
            let secondName = RaceHorse.horse(second.id).name
            if gap < 0.015 {
                options.append("\(leaderName) and \(secondName) are neck and neck!")
                options.append("Nothing between \(leaderName) and \(secondName)!")
            } else if gap < 0.05 {
                options.append("\(leaderName) leads, \(secondName) right on the shoulder.")
            } else {
                options.append("\(leaderName) out in front by daylight!")
                options.append("\(leaderName) has opened up a gap on the field.")
            }
        }
        for runner in active {
            let lane = runner.lane
            guard form.indices.contains(lane) else { continue }
            let trait = form[lane]
            let surgeT = (min(1, runner.progress) - trait.surgeStart) / trait.surgeLength
            if (0.1...0.9).contains(surgeT), runner.id != leader.id || runner.progress > 0.3 {
                let horse = RaceHorse.horse(runner.id).name
                options.append(lane == 0 ? "\(horse) surges along the rail!" : "\(horse) finds another gear!")
                options.append("\(horse) is making a move on the outside!")
            }
            if runner.cheerEnergy > 0.55 {
                let horse = RaceHorse.horse(runner.id).name
                let backers = runner.supporterIDs.map { name(of: $0, in: players) }
                options.append(backers.isEmpty ? "The grandstand is roaring for \(horse)!"
                               : "\(Self.list(backers)) \(backers.count == 1 ? "is" : "are") on their feet for \(horse)!")
            }
        }
        if leader.progress > 0.78 {
            options.append("Into the final furlong — \(leaderName) has it to lose!")
            options.append("They're coming to the wire, \(leaderName) in front!")
        } else if leader.progress < 0.2 {
            options.append("A clean break for the whole field.")
            options.append("\(leaderName) jumps out quickest from the gates.")
        }
        if derby.winnerHorseID != nil, let next = active.first {
            options.append("\(RaceHorse.horse(next.id).name) chasing for the place!")
        }
        guard !options.isEmpty else { return derby.callout }
        return options[Int(rng.next() % UInt64(options.count))]
    }

    private static func marginLabel(_ seconds: Double) -> String {
        switch seconds {
        case ..<0.12: "a nose"
        case ..<0.3: "a neck"
        case ..<0.7: "half a length"
        case ..<1.3: "a length"
        default: "daylight"
        }
    }

    // MARK: Jam

    var activeScale: JamScale { JamScale(rawValue: jam.scaleIndex) ?? .pentatonic }

    mutating func tickJamStep() -> [ArcadeSoundCue] {
        guard jam.isPlaying else { return [] }
        jam.currentStep = (jam.currentStep + 1) % Self.jamSteps
        jamTotalSteps += 1
        jam.recentNotes.removeAll { Double(jamTotalSteps) - $0.timestamp > 32 }
        let step = jam.currentStep
        var cues: [ArcadeSoundCue] = []
        for track in 0..<min(Self.jamTracks, jam.steps.count) where jam.steps[track].indices.contains(step) && jam.steps[track][step] {
            let accent = step % 4 == 0 ? 0.92 : (step % 2 == 0 ? 0.78 : 0.66)
            cues.append(jamCue(track: track, step: step, velocity: accent))
        }
        return cues
    }

    private func jamCue(track: Int, step: Int, velocity: Double) -> ArcadeSoundCue {
        let scale = activeScale
        switch JamTrack(rawValue: track) ?? .kick {
        case .kick: return .drum(0, velocity)
        case .snare: return .drum(1, velocity)
        case .hat: return .drum(2, velocity * 0.8)
        case .bass:
            let degrees = [0, 0, 4, 3]
            return .note(2, scale.midiNotes[degrees[(step / 4) % 4]] - 12, velocity)
        case .bells:
            let degrees = [0, 2, 4, 5, 7, 4, 2, 1]
            return .note(0, scale.midiNotes[degrees[(step * 3) % degrees.count]] + 12, velocity * 0.75)
        }
    }

    private mutating func recordNote(playerID: UUID, voice: Int, note: Int) {
        let bytes = withUnsafeBytes(of: rng.next().bigEndian) { Array($0) } + withUnsafeBytes(of: rng.next().bigEndian) { Array($0) }
        var raw = uuid_t(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
        withUnsafeMutableBytes(of: &raw) { buffer in
            for index in 0..<16 { buffer[index] = bytes[index] }
        }
        jam.recentNotes.append(JamNoteEvent(id: UUID(uuid: raw), playerID: playerID, voice: voice, note: note,
                                            timestamp: Double(jamTotalSteps)))
        if jam.recentNotes.count > 32 {
            jam.recentNotes.removeFirst(jam.recentNotes.count - 32)
        }
    }

    /// Scale degree `0..<16` maps across two octaves of the active scale. Values of 16 or more are raw MIDI.
    static func midi(for note: Int, scale: JamScale) -> Int {
        if note >= 16 { return min(108, max(24, note)) }
        let degree = max(0, note)
        let octave = degree / scale.midiNotes.count
        return scale.midiNotes[degree % scale.midiNotes.count] + 12 * octave
    }

    /// How many sequencer steps ago a note landed, for bounce animations.
    func jamStepsSince(_ event: JamNoteEvent) -> Double {
        Double(jamTotalSteps) - event.timestamp
    }

    // MARK: Bell Choir

    mutating func tickBellPlayback() -> [ArcadeSoundCue] {
        switch bells.phase {
        case .idle, .playing:
            return []
        case .listening:
            bellTick += 1
            if bellTick <= 2 {
                bells.message = "Listen…"
                return []
            }
            let slot = bellTick - 3
            let index = slot / 2
            if index >= bells.sequence.count {
                bells.phase = .playing
                bells.highlightedBell = nil
                bells.entered = []
                bells.message = bells.bellAssignments.count > 1
                    ? "Your turn — ring it back together, \(bells.sequence.count) bells."
                    : "Your turn — ring it back, \(bells.sequence.count) bells."
                return []
            }
            if slot % 2 == 0 {
                bells.highlightedBell = bells.sequence[index]
                return [.bell(bells.sequence[index])]
            }
            bells.highlightedBell = nil
            return []
        case .celebrating:
            bellTick += 1
            if bellTick <= Self.bellCount {
                bells.highlightedBell = bellTick - 1
                return [.bell(bellTick - 1)]
            }
            beginBellRound()
            return []
        case .missed:
            bellTick += 1
            if bellTick == 1 {
                bells.highlightedBell = nil
                return []
            }
            if bellTick >= 4 {
                beginBellRound(repeating: true)
            }
            return []
        }
    }

    private mutating func beginBellRound(repeating: Bool = false) {
        if !repeating { bells.round += 1 }
        let length = min(Self.bellCount + 2, 2 + max(1, bells.round))
        var sequence: [Int] = []
        for _ in 0..<length {
            var next = Int(rng.next() % UInt64(Self.bellCount))
            if let last = sequence.last, next == last, length > 2 {
                next = (next + 1 + Int(rng.next() % UInt64(Self.bellCount - 1))) % Self.bellCount
            }
            sequence.append(next)
        }
        bells.sequence = sequence
        bells.entered = []
        bells.highlightedBell = nil
        bells.phase = .listening
        bellTick = 0
        bells.message = repeating ? "Same round, new melody. Listen…" : "Round \(bells.round) — \(length) bells. Listen…"
    }

    static func bellAssignments(for players: [PlayerIdentity]) -> [UUID: [Int]] {
        let ringers = players.filter { !$0.isBot }.sorted { lhs, rhs in
            lhs.name == rhs.name ? lhs.id.uuidString < rhs.id.uuidString : lhs.name < rhs.name
        }
        guard !ringers.isEmpty else { return [:] }
        var assignments: [UUID: [Int]] = [:]
        for slot in 0..<max(bellCount, ringers.count) {
            assignments[ringers[slot % ringers.count].id, default: []].append(slot % bellCount)
        }
        return assignments
    }

    // MARK: Office Blitz

    mutating func tickQuizSecond(players: [PlayerIdentity]) -> [ArcadeSoundCue] {
        switch quiz.phase {
        case .lobby, .podium:
            return []
        case .question:
            if everyoneAnswered(players: players) {
                return revealQuiz()
            }
            quiz.secondsRemaining = max(0, quiz.secondsRemaining - 1)
            if quiz.secondsRemaining == 0 {
                return revealQuiz()
            }
            return quiz.secondsRemaining <= 3 ? [.drum(2, 0.35)] : []
        case .reveal:
            quizRevealTicks += 1
            return quizRevealTicks >= 8 ? advanceQuiz() : []
        }
    }

    private func everyoneAnswered(players: [PlayerIdentity]) -> Bool {
        let humans = players.filter { !$0.isBot }
        guard !humans.isEmpty else { return false }
        return humans.allSatisfy { quiz.answers[$0.id] != nil }
    }

    private mutating func presentQuestion() {
        quiz.question = quizDeck.indices.contains(quiz.roundIndex) ? quizDeck[quiz.roundIndex] : nil
        quiz.phase = .question
        quiz.secondsRemaining = Self.quizSeconds
        quiz.answers = [:]
        quizAnswerSeconds = [:]
        quizRevealTicks = 0
    }

    private mutating func revealQuiz() -> [ArcadeSoundCue] {
        guard quiz.phase == .question, let question = quiz.question else { return [] }
        quiz.phase = .reveal
        quizRevealTicks = 0
        var anyCorrect = false
        var allCorrect = !quiz.answers.isEmpty
        for (player, choice) in quiz.answers {
            if choice == question.correctIndex {
                anyCorrect = true
                let seconds = quizAnswerSeconds[player] ?? 0
                let speed = Int((Double(seconds) / Double(Self.quizSeconds) * 500).rounded())
                let streak = quiz.streaks[player] ?? 0
                let bonus = min(streak, 5) * 100
                quiz.scores[player, default: 0] += 500 + speed + bonus
                quiz.streaks[player] = streak + 1
            } else {
                allCorrect = false
                quiz.streaks[player] = 0
                quiz.scores[player, default: 0] += 0
            }
        }
        for player in quiz.streaks.keys where quiz.answers[player] == nil { quiz.streaks[player] = 0 }
        return allCorrect && quiz.answers.count > 1 ? [.quizTick(true), .fanfare] : [.quizTick(anyCorrect)]
    }

    private mutating func advanceQuiz() -> [ArcadeSoundCue] {
        guard quiz.phase == .reveal else { return [] }
        if quiz.roundIndex + 1 >= quiz.totalRounds {
            quiz.phase = .podium
            quiz.question = nil
            quiz.answers = [:]
            return [.fanfare]
        }
        quiz.roundIndex += 1
        presentQuestion()
        return [.drum(2, 0.4)]
    }

    private mutating func buildQuizDeck(lessons: [Lesson]) -> [QuizQuestion] {
        var deck: [QuizQuestion] = []
        var pool = lessons
        pool.shuffle(using: &rng)
        var cursor = 0
        func nextLesson() -> Lesson? {
            guard cursor < pool.count else { return nil }
            defer { cursor += 1 }
            return pool[cursor]
        }

        // Picture lessons: name the card.
        for _ in 0..<2 {
            guard let lesson = nextLesson(), lessons.count >= 4 else { break }
            let titles = distractors(from: lessons.map(\.title), excluding: lesson.title, count: 3)
            let (options, correct) = arrange(correct: lesson.title, distractors: titles)
            deck.append(QuizQuestion(id: "card-\(lesson.slug)", category: "Picture Lesson",
                                     prompt: "Which University of El Segundo lesson is on this card?",
                                     options: options, correctIndex: correct, explanation: lesson.short,
                                     lessonCard: lesson.card, nounDay: nil))
        }

        // Dates.
        let dated = lessons.filter { !$0.when.trimmingCharacters(in: .whitespaces).isEmpty }
        if dated.count >= 4, let lesson = pool[cursor...].first(where: { !$0.when.isEmpty }) {
            cursor = (pool.firstIndex(of: lesson) ?? cursor) + 1
            let years = distractors(from: dated.map(\.when), excluding: lesson.when, count: 3)
            let (options, correct) = arrange(correct: lesson.when, distractors: years)
            deck.append(QuizQuestion(id: "when-\(lesson.slug)", category: "Timeline",
                                     prompt: "“\(lesson.title)” — when does this lesson point to?",
                                     options: options, correctIndex: correct, explanation: lesson.short,
                                     lessonCard: lesson.card, nounDay: nil))
        }

        // Challenges.
        if let lesson = nextLesson(), lessons.count >= 4 {
            let titles = distractors(from: lessons.map(\.title), excluding: lesson.title, count: 3)
            let (options, correct) = arrange(correct: lesson.title, distractors: titles)
            deck.append(QuizQuestion(id: "try-\(lesson.slug)", category: "Try It",
                                     prompt: "Which lesson sends you off with: “\(lesson.challenge)”",
                                     options: options, correctIndex: correct, explanation: lesson.short,
                                     lessonCard: lesson.card, nounDay: nil))
        }

        // Noun department.
        do {
            let day = Int.random(in: 1...max(10, today), using: &rng)
            let department = Roster.departments[(day - 1) % Roster.departments.count]
            let others = distractors(from: Roster.departments, excluding: department, count: 3)
            let (options, correct) = arrange(correct: department, distractors: others)
            deck.append(QuizQuestion(id: "dept-\(day)", category: "Noun Roster",
                                     prompt: "Day \(day)'s Noun clocks in with which department?",
                                     options: options, correctIndex: correct,
                                     explanation: "Departments rotate every ten days. Day \(day) lands on \(department).",
                                     lessonCard: nil, nounDay: day))
        }

        // Canon Nouns.
        do {
            let index = Int(rng.next() % UInt64(Roster.departments.count))
            let department = Roster.departments[index]
            var days = Array(1...Roster.departments.count)
            days.removeAll { $0 == index + 1 }
            days.shuffle(using: &rng)
            let (options, correct) = arrange(correct: "Day \(index + 1)", distractors: days.prefix(3).map { "Day \($0)" })
            deck.append(QuizQuestion(id: "canon-\(index + 1)", category: "Canon Nouns",
                                     prompt: "Which of the ten original Nouns works in \(department)?",
                                     options: options, correctIndex: correct,
                                     explanation: "Days 1 through 10 are the original canon colleagues. \(department) is Day \(index + 1).",
                                     lessonCard: nil, nounDay: index + 1))
        }

        // Sunset Downs.
        do {
            let horse = RaceHorse.catalog[Int(rng.next() % UInt64(RaceHorse.catalog.count))]
            let others = distractors(from: RaceHorse.catalog.map(\.name), excluding: horse.name, count: 3)
            let (options, correct) = arrange(correct: horse.name, distractors: others)
            deck.append(QuizQuestion(id: "horse-\(horse.id)", category: "Sunset Downs",
                                     prompt: "Which runner's card reads: “\(horse.bio)”",
                                     options: options, correctIndex: correct,
                                     explanation: "\(horse.name) — \(horse.bio)", lessonCard: nil, nounDay: nil))
        }

        // Campus.
        do {
            let count = lessons.count
            let wrong = [count - 4, count + 4, count + 8].filter { $0 > 0 }.map(String.init)
            let (options, correct) = arrange(correct: String(count), distractors: wrong)
            deck.append(QuizQuestion(id: "campus-count", category: "Campus",
                                     prompt: "How many picture lessons hang in the University of El Segundo?",
                                     options: options, correctIndex: correct,
                                     explanation: "The projector turns over every 32 seconds through all \(count) cards.",
                                     lessonCard: nil, nounDay: nil))
        }

        // One more picture lesson if there's room.
        if deck.count < Self.quizRounds, let lesson = nextLesson(), lessons.count >= 4 {
            let titles = distractors(from: lessons.map(\.title), excluding: lesson.title, count: 3)
            let (options, correct) = arrange(correct: lesson.title, distractors: titles)
            deck.append(QuizQuestion(id: "card2-\(lesson.slug)", category: "Picture Lesson",
                                     prompt: "Name the lesson on this card.",
                                     options: options, correctIndex: correct, explanation: lesson.short,
                                     lessonCard: lesson.card, nounDay: nil))
        }

        deck.shuffle(using: &rng)
        return Array(deck.prefix(Self.quizRounds))
    }

    private mutating func distractors(from values: [String], excluding correct: String, count: Int) -> [String] {
        var seen = Set([correct])
        var unique = values.filter { seen.insert($0).inserted }
        unique.shuffle(using: &rng)
        return Array(unique.prefix(count))
    }

    private mutating func arrange(correct: String, distractors: [String]) -> ([String], Int) {
        var options = distractors + [correct]
        options.shuffle(using: &rng)
        return (options, options.firstIndex(of: correct) ?? 0)
    }

    // MARK: Helpers

    private func name(of playerID: UUID, in players: [PlayerIdentity]) -> String {
        players.first { $0.id == playerID }?.name ?? "A colleague"
    }

    private static func list(_ names: [String]) -> String {
        switch names.count {
        case 0: ""
        case 1: names[0]
        case 2: "\(names[0]) and \(names[1])"
        default: names.dropLast().joined(separator: ", ") + " and " + names[names.count - 1]
        }
    }
}

private extension Double {
    func rounded(toPlaces places: Int) -> Double {
        let factor = pow(10, Double(places))
        return (self * factor).rounded() / factor
    }
}
#endif
