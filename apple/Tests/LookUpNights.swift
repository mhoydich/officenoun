import Foundation

/// Whole evenings of it, with the television's own rules at one end, up to eight people at the other, and a network in between that can't be trusted with anything.
/// Everybody does whatever their phone says they can, when they feel like it, and somebody's always changing the game, coming in or going home.
enum LookUpNights {
    static func run(_ library: StationLibrary) throws {
        var tally = Tally()
        for people in 1...8 {
            // Good nights and rough ones, with both kinds of television.
            var night = Night(library, people: people, rough: people.isMultiple(of: 2), steady: (people / 2).isMultiple(of: 2), seed: UInt64(people) &* 7919)
            try night.mischief(for: 75)
            try night.everythingToTheEnd()
            tally.add(night)
        }
        try tally.check()
        try strangers(library)
        print("Look Up nights • \(tally.nights) evenings, one of you to eight, \(tally.heard) things heard late, twice or not at all, \(tally.sent) things sent, and a television full of rubbish")
    }

    // MARK: The television

    /// It does what ArcadeCoordinator does, and says how things are whenever anything's happened. There are two kinds about:
    /// one winds its clock up again every time, which ticks it, and a steady one that leaves it alone if it's already going.
    struct Television {
        let library: StationLibrary, steady: Bool
        var engine: ArcadeEngine
        var players: [PlayerIdentity]
        var game = ArcadeGameID.derby
        /// Somebody's taken it back to its front page. Nothing runs while it's there, and it doesn't say so.
        var away = false
        /// How many times it's said how things are, and what it said since anybody last looked.
        var said = 0, saying: [ArcadeWorldSnapshot] = []
        private var due: Double?, ticking: ArcadeGameID?

        init(_ library: StationLibrary, steady: Bool, seed: UInt64) {
            (self.library, self.steady) = (library, steady)
            engine = ArcadeEngine(lessons: library.lessons, today: 127, seed: seed)
            players = [PlayerIdentity(id: UUID(uuidString: "0B0B0B0B-0000-4000-8000-000000000000")!, name: "Living Room", nounDay: 1, colorHex: PlayerIdentity.palette[0], device: .tv, isHost: true, isBot: false, isVerified: true, isReady: true)]
        }

        var world: ArcadeWorldSnapshot { engine.snapshot(room: RoomInfo(code: "KEY5", pin: "", hostName: "Living Room", activeGame: game, players: players)) }

        /// Whether it took any notice.
        @discardableResult mutating func does(_ action: ArcadeAction, from who: UUID, at time: Double) -> Bool {
            var noticed = true
            // The newer one goes along with a phone that's started without it. The older one waits to be asked for the game.
            if steady { away = false }
            if case .selectGame(let game) = action { (self.game, away) = (game, false) } else { noticed = !engine.apply(action, from: who, players: players, lessons: library.lessons, today: 127).isEmpty }
            say()
            if !away, !steady || due == nil || ticking != game { tick(at: time) }
            return noticed
        }
        mutating func leave() { (away, due) = (true, nil); say() }
        mutating func say() { said += 1; saying.append(world) }
        mutating func pass(to time: Double) { while let now = due, now <= time { tick(at: now) } }

        private mutating func tick(at time: Double) {
            let wait: Double? = switch game {
            case .derby: engine.derby.phase == .countdown || engine.derby.phase == .racing ? 0.033 : nil
            case .jam: engine.jam.isPlaying ? 15 / Double(max(60, engine.jam.bpm)) : nil
            case .bells: engine.bells.phase == .idle || engine.bells.phase == .playing ? nil : 0.52
            case .quiz: engine.quiz.phase == .question || engine.quiz.phase == .reveal ? 1 : nil
            }
            (due, ticking) = (wait.map { time + $0 }, game)
            guard wait != nil else { return }
            switch game {
            case .derby: _ = engine.tickDerby(dt: 1.0 / 30, players: players)
            case .jam: _ = engine.tickJamStep()
            case .bells: _ = engine.tickBellPlayback()
            case .quiz: _ = engine.tickQuizSecond(players: players)
            }
            say()
        }
    }

    // MARK: A phone, and somebody holding it

    struct Phone {
        let you: UUID
        /// How fast their thumbs go. Some people just rest them there.
        let drums: Double
        var world: ArcadeWorldSnapshot?, part = Part.nothing
        var watch = Watch(), drum = Drum(), strum = Strum(), nudge = Nudge(), shine = Shine()
        /// What's on its way here, and which of the things the television's said it's going by.
        var post: [(at: Double, said: Int, world: ArcadeWorldSnapshot)] = [], upTo = 0
        var heard = 0, told = 0.0, thumb = 0.0
        var sent: [(at: Double, what: ArcadeAction)] = [], light: [Double] = []

        /// What Usher does with it.
        mutating func hear(_ now: ArcadeWorldSnapshot, _ said: Int, at time: Double) throws -> [Spark] {
            (world, upTo, told, heard) = (now, said, time, heard + 1)
            part = Part(now, you: you)
            try yours(now)
            let sparks = watch.see(now, as: you)
            for spark in sparks { if let flare = spark.flare { shine.flare(flare, at: time) } }
            return sparks
        }

        /// Whatever's on the phone, it's yours, and it's nothing you oughtn't to know yet.
        private func yours(_ now: ArcadeWorldSnapshot) throws {
            let game: ArcadeGameID?
            switch part {
            case .stable(let stalls, _):
                game = .derby
                try check(!stalls.isEmpty && !stalls.contains { $0.horse == now.derby.picks[you] }, "you haven't got a horse, so you're choosing one")
            case .paddock(let stall):
                game = .derby
                try check(stall.horse == now.derby.picks[you] && now.derby.phase == .paddock, "he's yours, and he hasn't gone")
            case .gate(let horse, let count):
                game = .derby
                try check(horse == now.derby.picks[you] && (1...3).contains(count), "he's yours, and it's a number you can count to")
            case .race(let horse):
                game = .derby
                try check(horse == now.derby.picks[you] && now.derby.phase == .racing, "it's your horse you're drumming for")
            case .home(let horse, let place, _):
                game = .derby
                try check(horse == now.derby.picks[you] && (1...6).contains(place), "it's your horse who's home")
            case .rail(let winner, let over):
                game = .derby
                try check(winner == now.derby.winnerHorseID && over == (now.derby.phase == .finished), "somebody else's won it")
            case .glass: game = .jam
            case .bells(let bells, _):
                game = .bells
                try check(bells == Shares.bells(for: you, among: now.room.players) && !bells.isEmpty, "they're your bells")
            case .quiz: game = .quiz
            case .plates(let plates):
                game = .quiz
                try check(plates.yours == now.quiz.answers[you] && (plates.right == nil) == (now.quiz.phase == .question), "it's your answer, and nobody's told till everybody is")
                try check(now.quiz.phase != .question || now.quiz.question?.correctIndex == -1 && now.quiz.answers.allSatisfy { $0.key == you || $0.value == -1 }, "and there's nothing in your phone to find it out from")
            case .podium(let place, let many):
                game = .quiz
                try check((1...many).contains(place), "somewhere on the list: \(place) of \(many)")
            case .nothing: game = nil
            }
            try check(game == now.room.activeGame, "there's something to do, and it goes with what's on the television: \(part), \(now.room.activeGame), \(now.room.players.contains { $0.id == you } ? "here" : "not here")")
        }
    }

    // MARK: An evening

    struct Night {
        var television: Television, phones: [Phone] = [], time = 0.0
        let people: Int, rough: Bool
        private var dice: ArcadeRandom, everybody = 0
        /// On its way to the television.
        private var post: [(at: Double, from: UUID, said: Int, what: ArcadeAction)] = []
        /// What people do when they're only here to get to the end of it.
        private var keen = false
        fileprivate(set) var seen: Set<String> = []
        private static let step = 1.0 / 30

        init(_ library: StationLibrary, people: Int, rough: Bool, steady: Bool, seed: UInt64) {
            (self.people, self.rough, dice) = (people, rough, ArcadeRandom(seed: seed))
            television = Television(library, steady: steady, seed: seed)
            for _ in 0..<min(7, people) { comesIn() }
        }

        private mutating func now(_ often: Double) -> Bool { dice.unit() < Self.step / often }

        /// Anything can happen.
        mutating func mischief(for long: Double) throws {
            let end = time + long
            while time < end {
                if now(9) { television.does(.selectGame(ArcadeGameID.allCases.randomElement(using: &dice)!), from: television.players[0].id, at: time) }
                if now(14), phones.count < min(7, people) { comesIn() }
                if now(16), phones.count > 1 { goesHome(Int.random(in: phones.indices, using: &dice)) }
                if now(40) { television.leave() }
                // The eighth has the remote.
                if people == 8, now(3) { withTheRemote() }
                try pass()
            }
        }

        /// And whatever state that's left it in, every one of the four can still be played to the end by people who only do what their phones say.
        mutating func everythingToTheEnd() throws {
            // The Wi-Fi's behaving again, and whatever it lost on the way, the newest always gets there in the end.
            keen = true
            television.say()
            for game in ArcadeGameID.allCases.shuffled(using: &dice) {
                let end: (Phone) -> String = { phone in
                    switch phone.part {
                    case .home(_, _, over: true), .rail(_, over: true): "home"
                    case .bells(_, .lovely): "lovely"
                    case .podium: "podium"
                    case .glass where phone.world?.jam.recentNotes.isEmpty == false: "tune"
                    default: ""
                    }
                }
                var waited = 0.0, there: Set<UUID> = []
                while there.count < phones.count {
                    // Somebody wants this one. If somebody else wanted the last one, they ask again.
                    if phones[0].world?.room.activeGame != game || television.away, now(1) { send(.selectGame(game), phones[0].you) }
                    try pass()
                    waited += Self.step
                    for phone in phones where phone.world?.room.activeGame == game && !end(phone).isEmpty { there.insert(phone.you) }
                    try check(waited < 260, "\(game) gets to the end for all \(phones.count) of you, and it's been stuck since \(phones.map(\.part)), \(television.engine.derby.phase) \(television.engine.bells.phase) \(television.engine.quiz.phase)")
                }
            }
        }

        // MARK: Who's here

        private mutating func comesIn() {
            everybody += 1
            let id = UUID(uuidString: String(format: "%08X-0000-4000-8000-%012X", UInt32(truncatingIfNeeded: dice.next()), everybody))!
            let color = PlayerIdentity.palette.first { color in !television.players.contains { $0.colorHex == color } } ?? 0
            television.players.append(PlayerIdentity(id: id, name: Roster.departments[Int(dice.next() % 10)], nounDay: everybody, colorHex: color, device: .phone, isHost: false, isBot: false, isVerified: true, isReady: false))
            var phone = Phone(you: id, drums: [0, 5, 8, 11].randomElement(using: &dice)!)
            // You're told how things are in the same breath as being let in.
            phone.post = [(time, television.said, television.world.sealed(for: phone.you))]
            phones.append(phone)
            television.say()
        }
        private mutating func goesHome(_ who: Int) {
            let phone = phones.remove(at: who)
            television.players.removeAll { $0.id == phone.you }
            television.say()
        }
        private mutating func withTheRemote() {
            let action: ArcadeAction? = switch television.game {
            case .derby: television.engine.derby.phase == .paddock ? .derbyPickHorse(television.engine.derby.runners[Int(dice.next() % 6)].id) : .derbyCheer(1)
            case .jam: .jamToggleStep(track: Int(dice.next() % 5), step: Int(dice.next() % 16))
            case .bells: television.engine.bells.phase == .playing ? .bellRing(Int(dice.next() % 6)) : nil
            case .quiz: .quizAnswer(Int(dice.next() % 4))
            }
            if let action { television.does(action, from: television.players[0].id, at: time) }
        }

        // MARK: A thirtieth of a second

        private mutating func pass() throws {
            time += Self.step
            television.pass(to: time)
            for letter in post.filter({ $0.at <= time }).sorted(by: { $0.at < $1.at }) where television.players.contains(where: { $0.id == letter.from }) {
                if letter.what == .quizNext, !rough || keen { try check(television.engine.quiz.phase == .question, "nobody misses the answer") }
                let fresh = letter.said == television.said, noticed = television.does(letter.what, from: letter.from, at: time)
                // If nothing had changed since they touched it, then it's something the phone oughtn't to have offered.
                try check(noticed || !fresh, "the television takes whatever a phone offers: \(letter.what), \(television.engine.derby.phase) \(television.engine.bells.phase) \(television.engine.quiz.phase)")
            }
            post.removeAll { $0.at <= time }
            carry()
            for who in phones.indices { try somebody(who) }
        }

        /// What the television's said, on its way to everybody. On a good night it's in order, and if a phone's slow it only gets the newest. On a rough one it isn't even that.
        private mutating func carry() {
            guard let last = television.saying.last else { return }
            for who in phones.indices {
                if rough, !keen {
                    for (i, world) in television.saying.enumerated() {
                        // Nobody's ever told how things were before they came in.
                        guard dice.unit() > 0.3, world.room.players.contains(where: { $0.id == phones[who].you }) else { continue }
                        for _ in 0..<(dice.unit() < 0.2 ? 2 : 1) { phones[who].post.append((time + dice.range(0, dice.unit() < 0.1 ? 1.6 : 0.2), television.said - television.saying.count + 1 + i, world.sealed(for: phones[who].you))) }
                    }
                } else {
                    phones[who].post = phones[who].post.filter { $0.at < time + 0.1 } + [(max(time + dice.range(0.005, 0.09), phones[who].post.last?.at ?? 0), television.said, last.sealed(for: phones[who].you))]
                }
            }
            television.saying = []
        }

        private mutating func somebody(_ who: Int) throws {
            for letter in phones[who].post.filter({ $0.at <= time }) { for spark in try phones[who].hear(letter.world, letter.said, at: time) { seen.insert("\(spark)") } }
            phones[who].post.removeAll { $0.at <= time }
            guard let world = phones[who].world else { return }
            let you = phones[who].you, part = phones[who].part, soon = keen ? 0.4 : 3.0
            // It was in the middle of something and it's gone quiet, so it's asked to carry on.
            if let patience = world.patience, time - phones[who].told > patience { if now(1) { send(.selectGame(world.room.activeGame), you) }; return shine(who) }
            if let does = part.button?.does, now(soon * 2) { send(.selectGame(world.room.activeGame), you); send(does, you) }
            switch part {
            case .stable(let stalls, _): if now(soon) { send(.derbyPickHorse(stalls.randomElement(using: &dice)!.horse), you) }
            case .paddock where !keen && now(6): send(.derbyPickHorse(world.derby.runners.randomElement(using: &dice)!.id), you)
            case .race:
                if phones[who].drums > 0, time >= phones[who].thumb { phones[who].drum.touch(at: time); phones[who].thumb = time + 1 / phones[who].drums }
                if let cheer = phones[who].drum.cheer(at: time) { send(.derbyCheer(cheer), you) }
            case .glass:
                let bars = Shares.instrument(for: you, among: world.room.players).bars(JamScale(rawValue: world.jam.scaleIndex) ?? .pentatonic), bar = Int(dice.next() % UInt64(bars.count))
                // Some of them only want to hit it.
                if now(phones[who].drums > 10 ? 0.034 : 0.15), phones[who].strum.lets(bar, at: time) { send(.jamPlayNote(voice: bars[bar].voice, note: bars[bar].note, velocity: 0.85), you); phones[who].shine.flare(.init(much: 0.5, lasts: 0.5), at: time) }
            case .bells(let yours, .ring):
                // They've been listening, so it's usually the right one.
                let tune = world.bells.sequence, next = world.bells.entered.count
                if tune.indices.contains(next), yours.contains(tune[next]), now(soon) { send(.bellRing(tune[next]), you) } else if !keen, now(20) { send(.bellRing(yours.randomElement(using: &dice)!), you) }
            case .plates(let plates): if plates.yours == nil, plates.right == nil, now(soon * 2) { send(.quizAnswer(Int(dice.next() % UInt64(plates.answers.count))), you) }
            default: break
            }
            if phones[who].nudge.due(world, you: you, at: time) { send(.quizNext, you) }
            shine(who)
        }

        private mutating func shine(_ who: Int) {
            phones[who].shine.rests = phones[who].part.rests(loud: phones[who].drum.loud)
            phones[who].light.append(phones[who].shine.lit(at: time).much)
        }

        private mutating func send(_ action: ArcadeAction, _ you: UUID) {
            guard let who = phones.firstIndex(where: { $0.you == you }) else { return }
            phones[who].sent.append((time, action))
            post.append((time + dice.range(0.005, rough && !keen ? 0.6 : 0.05), you, phones[who].upTo, action))
        }
    }

    // MARK: What it came to

    struct Tally {
        var nights = 0, heard = 0, sent = 0
        private var phones: [Phone] = []
        mutating func add(_ night: Night) { nights += 1; phones += night.phones; heard += night.phones.reduce(0) { $0 + $1.heard }; sent += night.phones.reduce(0) { $0 + $1.sent.count } }

        func check() throws {
            for phone in phones {
                func most(_ kind: (ArcadeAction) -> Bool) -> Int {
                    let times = phone.sent.filter { kind($0.what) }.map(\.at)
                    return times.map { start in times.count { $0 >= start && $0 < start + 0.999 } }.max() ?? 0
                }
                try LookUpNights.check(most { if case .derbyCheer = $0 { true } else { false } } <= 5, "five cheers a second")
                try LookUpNights.check(most { if case .jamPlayNote = $0 { true } else { false } } <= 15, "a handful of notes, and then ten a second")
                try LookUpNights.check(most { $0 == .quizNext } <= 1 && most { _ in true } <= 18, "and nothing else to speak of: \(most { _ in true })")
                // Thirty to the second, so three in any thirty.
                let flashes = LookUpChecks.flashes(in: phone.light)
                for start in flashes { try LookUpNights.check(flashes.count { $0 >= start && $0 < start + 30 } <= 3, "however busy it gets it doesn't flash") }
            }
        }
    }

    // MARK: Somebody else's idea of a television

    /// Anybody on the same Wi-Fi can say they're one. Whatever it says, all a phone does is shrug.
    private static func strangers(_ library: StationLibrary) throws {
        var dice = ArcadeRandom(seed: 13), engine = ArcadeEngine(lessons: library.lessons, today: 127, seed: 4), watch = Watch(), nudge = Nudge(), shine = Shine()
        let you = PlayerIdentity(id: UUID(), name: "Accounts", nounDay: 2, colorHex: 0xffc446, device: .phone, isHost: false, isBot: false, isVerified: true, isReady: true)
        func number() -> Int { [.min, .min + 1, -1_000_000, -7, -1, 0, 1, 2, 5, 6, 7, 11, 12, 13, 99, 1 << 40, .max - 1, .max][Int(dice.next() % 18)] }
        func maybe<T>(_ thing: T) -> T? { dice.unit() < 0.6 ? thing : nil }
        func many(_ most: Double) -> Int { Int(pow(dice.unit(), 4) * most) }
        func words() -> String { String(repeating: ["a", "𒐫", "e\u{301}\u{302}\u{303}", "\u{202e}left", " ", "\n", "🐴"][Int(dice.next() % 7)], count: many(2500)) }
        func size() -> Double { [0, 1, -1, 1e300, -1e300, 0.5, 1e-300][Int(dice.next() % 7)] }

        // What a real one says is believed, every word of it that ends up on a phone.
        _ = engine.apply(.quizStart, from: you.id, players: [you], lessons: library.lessons, today: 127)
        for _ in 0..<20 {
            let real = engine.snapshot(room: RoomInfo(code: "KEY5", pin: "", hostName: "Living Room", activeGame: .derby, players: [you])), read = real.believable
            try check(read.derby == real.derby && read.bells == real.bells && read.jam == real.jam && read.quiz.question?.options == real.quiz.question?.options && read.quiz.question?.prompt == real.quiz.question?.prompt && read.quiz.question?.id == real.quiz.question?.id, "a real one's believed")
            for action in [ArcadeAction.quizNext, .quizNext, .jamPlayNote(voice: 8, note: 0, velocity: 1), .jamPlayNote(voice: 2, note: 50, velocity: 1), .bellStart] { _ = engine.apply(action, from: you.id, players: [you], lessons: library.lessons, today: 127) }
            _ = engine.tickBellPlayback()
        }

        var believed = 0
        for turn in 0..<1200 {
            var players = [you]
            for _ in 0..<many(9) { players.append(PlayerIdentity(id: UUID(), name: words(), nounDay: number(), colorHex: UInt32(truncatingIfNeeded: number()), device: .tv, isHost: dice.unit() < 0.5, isBot: dice.unit() < 0.3, isVerified: true, isReady: true)) }
            var world = engine.snapshot(room: RoomInfo(code: "KEY5", pin: "", hostName: words(), activeGame: ArcadeGameID.allCases.randomElement(using: &dice)!, players: players))
            func anybody() -> UUID { players.randomElement(using: &dice)!.id }
            world.derby = DerbySnapshot(raceNumber: number(), phase: [.paddock, .countdown, .racing, .finished][Int(dice.next() % 4)], countdown: number(), elapsed: size(), callout: words(),
                                        runners: (0..<many(300)).map { DerbyRunnerState(id: dice.unit() < 0.7 ? $0 % 14 : number(), lane: number(), jockeyDay: number(), progress: size(), speed: size(), strideFrame: number(), cheerEnergy: size(), finishSeconds: maybe(size()), supporterIDs: []) },
                                        picks: Dictionary((0..<many(20)).map { _ in (anybody(), Int(dice.next() % 14)) }) { $1 }, winnerHorseID: maybe(number()), standings: (0..<many(40)).map { _ in number() })
            world.jam.recentNotes = (0..<many(400)).map { _ in JamNoteEvent(id: UUID(), playerID: anybody(), voice: dice.unit() < 0.5 ? 3 : number(), note: number(), timestamp: size()) }
            (world.jam.isPlaying, world.jam.currentStep, world.jam.scaleIndex, world.jam.bpm) = (dice.unit() < 0.5, number(), number(), number())
            world.bells = BellChoirSnapshot(phase: [.idle, .listening, .playing, .celebrating, .missed][Int(dice.next() % 5)], round: number(), streak: number(), bestStreak: number(), sequence: [number()], entered: (0..<many(50)).map { _ in number() }, highlightedBell: maybe(number()), lastRingerID: nil, bellAssignments: [:], message: words())
            world.quiz = QuizSnapshot(phase: [.lobby, .question, .reveal, .podium][Int(dice.next() % 4)], roundIndex: number(), totalRounds: number(), question: maybe(QuizQuestion(id: words(), category: words(), prompt: words(), options: (0..<many(12)).map { _ in words() }, correctIndex: number(), explanation: words(), lessonCard: nil, nounDay: nil)),
                                      secondsRemaining: number(), answers: Dictionary((0..<many(9)).map { _ in (anybody(), number()) }) { $1 }, scores: Dictionary((0..<many(9)).map { _ in (anybody(), number()) }) { $1 }, streaks: [:])

            // The way it'd come, and if it's too long to come at all then that's that.
            guard var wire = try? RoomCodec.encode(.worldSnapshot(world)), case .worldSnapshot(let came)? = RoomCodec.decodeFrames(from: &wire).first else { continue }
            believed += 1
            let now = came.believable, part = Part(now, you: you.id), time = Double(turn) / 30
            try check(now.derby.runners.count <= 6 && now.jam.recentNotes.count <= 32, "there's only so much of it")
            for spark in watch.see(now, as: you.id) {
                switch spark {
                case .knock(let count), .hurry(let count): try check((1...3).contains(count), "a number you can count to")
                case .bell(let bell): try check((0..<6).contains(bell), "a bell there is")
                case .note(_, let high): try check((0...1).contains(high), "somewhere on the glass: \(high)")
                case .home(let place), .podium(let place): try check(place > 0 && !Remark.place(place).isEmpty, "a place: \(place)")
                default: break
                }
                if let flare = spark.flare { shine.flare(flare, at: time) }
            }
            var said: [String] = []
            switch part {
            case .stable(let stalls, let count): try check((1...6).contains(stalls.count) && Set(stalls.map(\.horse)).count == stalls.count && stalls.allSatisfy { (0..<12).contains($0.horse) } && (1...3).contains(count ?? 1), "horses there are")
            case .home(let horse, let place, _): said = [Remark.home(place, race: now.derby.raceNumber), Remark.card(horse), Remark.rival(now, you: you.id)].compactMap(\.self)
            case .rail(let winner?, _): said = [Remark.name(winner)]
            case .bells(let bells, _): try check(bells.allSatisfy { (0..<6).contains($0) }, "bells there are")
            case .plates(let plates):
                try check((1...4).contains(plates.answers.count) && plates.answers.allSatisfy { $0.count <= 80 }, "four plates, and what's on them fits")
                if let right = plates.right { said = [Remark.answer(yours: plates.yours, right: right, round: plates.round)] }
            case .podium(let place, let many): said = [Remark.podium(place, of: many), Remark.rival(now, you: you.id)].compactMap(\.self)
            default: break
            }
            try check(said.allSatisfy { !$0.isEmpty && $0.count < 80 }, "he's still got something to say")
            _ = nudge.due(now, you: you.id, at: time)
            shine.rests = part.rests(loud: 1)
            try check((0...1).contains(shine.lit(at: time).much), "and the light's still a light")
        }
        try check(believed > 800, "most of it got here: \(believed)")
    }

    private static func check(_ passed: Bool, _ message: String) throws { if !passed { throw Failure(message) } }
}
