import Foundation

/// The phone's half of the games on the television, with the television's own rules at the other end and nobody holding anything.
enum LookUpChecks {
    static func run(_ library: StationLibrary) throws {
        try parts(library)
        try derby(library)
        try rivals(library)
        try missing(library)
        try shares()
        try choir(library)
        try blitz(library)
        try jam()
        try drums()
        try races()
        try light()
        try bashed()
        try badges()
        try snags()
        try talk()
        print("Look Up • every phase of every game, one phone to seven, thumbs, bells, plates, light and a few hundred races")
    }

    // MARK: A made-up living room

    private struct Room {
        var engine: ArcadeEngine
        var game = ArcadeGameID.derby
        var players: [PlayerIdentity]
        let library: StationLibrary
        var you: UUID { players[1].id }
        var world: ArcadeWorldSnapshot { engine.snapshot(room: RoomInfo(code: "KEY5", pin: "", hostName: "Living Room", activeGame: game, players: players)) }
        var part: Part { Part(world, you: you) }

        init(_ library: StationLibrary, phones: Int = 1, seed: UInt64 = 5) {
            self.library = library
            engine = ArcadeEngine(lessons: library.lessons, today: 127, seed: seed)
            players = LookUpChecks.people(phones)
        }
        mutating func does(_ action: ArcadeAction, _ who: Int = 1) { _ = engine.apply(action, from: players[who].id, players: players, lessons: library.lessons, today: 127) }
        mutating func wait(_ seconds: Double) {
            switch game {
            case .derby: for _ in 0..<Int(seconds * 30) { _ = engine.tickDerby(dt: 1.0 / 30, players: players) }
            case .jam: for _ in 0..<Int(seconds * 6.4) { _ = engine.tickJamStep() }
            case .bells: for _ in 0..<Int(seconds / 0.52) { _ = engine.tickBellPlayback() }
            case .quiz: for _ in 0..<Int(seconds) { _ = engine.tickQuizSecond(players: players) }
            }
        }
    }

    /// The television first, because it's always the first one there.
    private static func people(_ phones: Int) -> [PlayerIdentity] {
        (0...phones).map { i in
            let id = UUID(uuidString: String(format: "%08X-0000-4000-8000-000000000000", (i * 37 + 11) % 251))!
            let name = i == 0 ? "Living Room" : Roster.departments[i % 10]
            return PlayerIdentity(id: id, name: name, nounDay: i + 1, colorHex: PlayerIdentity.palette[i % 8], device: i == 0 ? .tv : .phone, isHost: i == 0, isBot: false, isVerified: true, isReady: true)
        }
    }

    // MARK: What your part is

    private static func parts(_ library: StationLibrary) throws {
        for game in ArcadeGameID.allCases {
            for phones in [1, 2, 7] {
                var room = Room(library, phones: phones)
                room.game = game
                for you in room.players.dropFirst() { try check(Part(room.world, you: you.id) != .nothing, "\(game), \(phones) of you: there's something for everybody to do") }
                // Somebody the television's never heard of still gets a phone that works.
                _ = Part(room.world, you: UUID())
            }
        }
    }

    private static func derby(_ library: StationLibrary) throws {
        var room = Room(library, phones: 7)
        guard case .stable(let stalls, nil) = room.part else { throw Failure("six to choose from") }
        try check(stalls.map(\.horse) == room.engine.derby.runners.map(\.id) && stalls.count == 6 && stalls.allSatisfy { $0.others.isEmpty }, "in the television's order")
        room.does(.derbyPickHorse(stalls[2].horse), 4)
        guard case .stable(let now, nil) = room.part else { throw Failure("still choosing") }
        try check(now[2].others == [room.players[4].colorHex], "you can see who's behind him")
        room.does(.derbyPickHorse(stalls[2].horse))
        try check(room.part == .paddock(.init(horse: stalls[2].horse, others: [room.players[4].colorHex])) && room.part.button?.does == .derbyStartRace, "he's yours")
        room.does(.derbyPickHorse(stalls[5].horse))
        let horse = stalls[5].horse
        try check(room.part == .paddock(.init(horse: horse, others: [])), "you can change your mind")
        room.does(.derbyStartRace, 6)
        try check(room.part == .gate(horse: horse, count: 3) && room.part.busy, "anybody can start it")
        guard case .stable(_, 3) = Part(room.world, you: room.players[3].id) else { throw Failure("there's a moment left if you haven't chosen") }
        room.does(.derbyPickHorse(stalls[0].horse), 3)
        try check(Part(room.world, you: room.players[3].id) == .gate(horse: stalls[0].horse, count: 3), "just in time")
        var counts: Set<Int> = []
        while room.engine.derby.phase == .countdown { if case .gate(_, let count) = room.part { counts.insert(count) }; room.wait(0.034) }
        try check(counts == [3, 2, 1], "three, two, one")
        try check(room.part == .race(horse: horse) && room.part.button == nil, "nothing to press but the drum")
        let late = Part(room.world, you: UUID())
        try check(late == .rail(winner: nil, over: false) && late.button == nil, "you came in halfway through")
        var places: [Int: Int] = [:], last = Part.nothing
        while room.engine.derby.phase == .racing {
            room.wait(0.034)
            if case .home(_, let place, let over) = room.part, places.isEmpty { places[horse] = place; try check(!over, "he's home before the rest of them") }
            last = room.part
        }
        room.wait(1)
        let place = room.engine.derby.standings.firstIndex(of: horse)! + 1
        try check(room.part == .home(horse: horse, place: place, over: true) && room.part.button?.does == .derbyReset, "and it says where he came: \(last)")
        try check(place == 6 || places[horse] == place, "the same place it said when he crossed the line")
        guard case .rail(let winner?, over: true) = Part(room.world, you: UUID()) else { throw Failure("somebody won it") }
        try check(winner == room.engine.derby.standings[0], "and it was him")
        room.does(.derbyReset, 2)
        guard case .stable = room.part else { throw Failure("round again") }
    }

    /// It's no fun being beaten by a horse.
    private static func rivals(_ library: StationLibrary) throws {
        let room = Room(library, phones: 7), horses = room.engine.derby.runners.map(\.id)
        /// Who's behind which of them, and the order they came home in. You're the first phone.
        func says(_ behind: [Int: Int], _ home: [Int], over: Bool = true) -> String? {
            var world = room.world
            world.derby.picks = Dictionary(uniqueKeysWithValues: behind.map { (room.players[$0.key].id, horses[$0.value]) })
            (world.derby.standings, world.derby.phase) = (home.map { horses[$0] }, over ? .finished : .racing)
            return Remark.rival(world, you: room.you)
        }
        for (behind, home, over, said) in [
            ([1: 0, 2: 3], [3, 0], false, "binding got there first."),
            ([1: 0, 2: 3, 3: 3], [3, 0], false, "binding and morale got there first."),
            ([1: 0, 2: 3, 3: 3, 4: 3], [3, 0], true, "binding and two others got there first."),
            ([1: 0, 0: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3], [3, 0], true, "the remote and six others got there first."),
            // The best of them, whoever won it.
            ([1: 0, 2: 3, 3: 4], [5, 4, 3, 0], true, "morale got there first."),
            ([1: 0, 6: 3], [3, 0], true, "i.t. got there first."),
            // You don't know who you've beaten until they're all home.
            ([1: 0, 2: 3], [0], false, nil), ([1: 0, 2: 3], [0, 5], false, nil), ([1: 0, 2: 3], [0, 3], false, nil),
            ([1: 0, 2: 3], [0, 5, 3], true, "binding wants another go."),
            ([1: 0, 2: 3, 3: 3], [0, 3], true, "binding and morale want another go."),
            ([1: 0, 2: 3], [5, 0, 3], true, "you beat binding, though."),
            // Only you, or you and somebody on the same horse, or you haven't got one.
            ([1: 0], [3, 0], true, nil), ([1: 0], [0, 3], true, nil), ([1: 0, 2: 0], [0, 3], true, nil), ([2: 3], [3, 0], true, nil), ([1: 0, 2: 3], [], true, nil)
        ] as [([Int: Int], [Int], Bool, String?)] {
            try check(says(behind, home, over: over) == said, "\(behind) came home \(home): \(says(behind, home, over: over) ?? "nothing")")
        }
        // And the same for who knew what.
        var quizzed = room
        quizzed.game = .quiz
        func knows(_ points: [Int: Int], phase: QuizSnapshot.Phase = .podium, only phones: Int = 7) -> String? {
            var world = quizzed.world
            world.room = RoomInfo(code: "KEY5", pin: "", hostName: "", activeGame: .quiz, players: Array(quizzed.players.prefix(phones + 1)))
            world.quiz.phase = phase
            world.quiz.scores = Dictionary(uniqueKeysWithValues: points.map { (quizzed.players[$0.key].id, $0.value) })
            // The television only counts if somebody's been answering for it.
            world.quiz.streaks = Dictionary(uniqueKeysWithValues: points.keys.map { (quizzed.players[$0].id, 0) })
            return Remark.rival(world, you: quizzed.you)
        }
        for (points, phones, said) in [
            ([1: 300, 2: 500], 2, "binding knew more."), ([1: 300, 2: 500, 3: 500], 3, "binding and morale knew more."), ([1: 0, 2: 400, 3: 700], 3, "morale knew more."),
            ([1: 500, 2: 500], 2, "binding knew just as much."), ([1: 500, 2: 100, 3: 400], 3, "morale wants another go."), ([1: 500, 2: 100, 3: 100], 3, "binding and morale want another go."),
            ([1: 500], 1, nil), ([1: 500, 0: 900], 1, "the remote knew more."), ([1: 500, 0: 100], 1, "the remote wants another go."), ([:], 2, "binding knew just as much.")
        ] as [([Int: Int], Int, String?)] {
            try check(knows(points, only: phones) == said, "\(points): \(knows(points, only: phones) ?? "nothing")")
        }
        try check(knows([1: 300, 2: 500], phase: .reveal, only: 2) == nil, "not until it's over")
        var somebody = room.players[2]
        for (name, said) in [("Grandma Jo", "grandma jo"), ("O'Brien", "o’brien"), ("", "somebody"), (" \n", "somebody"), ("\u{202e}left", "left"), (String(repeating: "long ", count: 400), "long long long lon")] { somebody.name = name; try check(Remark.who(somebody) == said, "\(name) is \(Remark.who(somebody))") }
    }

    /// Whatever's gone missing, there's a part for you, and it isn't one you can get stuck in.
    private static func missing(_ library: StationLibrary) throws {
        var room = Room(library, phones: 2)
        room.does(.derbyPickHorse(room.engine.derby.runners[1].id))
        room.does(.derbyStartRace)
        room.wait(5)
        let horse = room.engine.derby.runners[1].id
        var world = room.world
        try check(Part(world, you: room.you) == .race(horse: horse), "running")
        world.derby.runners.remove(at: 1)
        try check(Part(world, you: room.you) == .rail(winner: nil, over: false), "he's not on the list, so you're at the rail")
        world.derby.runners = []
        for phase in [DerbySnapshot.Phase.paddock, .countdown, .racing, .finished] { world.derby.phase = phase; _ = Part(world, you: room.you) }
        world.derby.phase = .paddock
        try check(Part(world, you: room.you) == .nothing, "no horses")
        world = room.world
        world.derby.phase = .finished
        guard case .home(horse, let place, true) = Part(world, you: room.you) else { throw Failure("home") }
        try check(world.derby.standings.isEmpty && (1...6).contains(place), "no list of who came where, so it's by who's in front")
        world.derby.countdown = -2
        world.derby.phase = .countdown
        try check(Part(world, you: room.you) == .gate(horse: horse, count: 1), "a count that's gone past nought")
        world.room = RoomInfo(code: "KEY5", pin: "", hostName: "", activeGame: .bells, players: [])
        for phase in [BellChoirSnapshot.Phase.idle, .listening, .playing, .celebrating, .missed] { world.bells.phase = phase; try check(Part(world, you: room.you) == .nothing, "nobody's on the list, so nobody's got a bell") }
        world.room = RoomInfo(code: "KEY5", pin: "", hostName: "", activeGame: .quiz, players: room.players)
        for phase in [QuizSnapshot.Phase.question, .reveal] { world.quiz.phase = phase; world.quiz.question = nil; try check(Part(world, you: room.you) == .nothing, "a question with no question in it") }
        // And the watch sees every one of those go by without falling over.
        var watch = Watch()
        for game in ArcadeGameID.allCases {
            for phones in [0, 1, 3] {
                var odd = world
                odd.room = RoomInfo(code: "KEY5", pin: "", hostName: "", activeGame: game, players: people(phones))
                _ = watch.see(odd, as: room.you)
                odd.derby.runners = []
                odd.derby.phase = .racing
                _ = watch.see(odd, as: room.you)
            }
        }
        // When the television goes quiet in the middle of something, somebody notices. When there's nothing on, nobody minds.
        for (game, act, quiet) in [(ArcadeGameID.derby, ArcadeAction.derbyStartRace, false), (.bells, .bellStart, false), (.quiz, .quizStart, false)] {
            var room = Room(library)
            room.game = game
            try check((room.world.patience == nil) != quiet, "\(game), before it's started")
            room.does(act)
            try check((room.world.patience ?? 0) > 1, "\(game), once it has")
        }
    }

    // MARK: Who's got what

    private static func shares() throws {
        for phones in 1...7 {
            let everybody = people(phones), hands = everybody.dropFirst()
            let bells = hands.map { Shares.bells(for: $0.id, among: everybody) }, television = ArcadeEngine.bellAssignments(for: everybody)
            try check(Set(bells.joined()) == Set(0..<6), "\(phones) of you can ring the lot: \(bells)")
            try check(bells.allSatisfy { !$0.isEmpty && $0 == $0.sorted() }, "nobody's left out")
            for (one, bells) in zip(hands, bells) { try check(Set(television[one.id] ?? []).isSubset(of: bells), "you've got at least the ones it says on the television") }
            try check(bells.map(\.count).max()! - bells.map(\.count).min()! <= 1, "fairly: \(bells)")
            let instruments = hands.map { Shares.instrument(for: $0.id, among: everybody) }
            try check(Set(instruments).count == min(phones, 5), "a different one each: \(instruments)")
            try check(hands.count { Shares.first($0.id, among: everybody) } == 1, "one of you was here first")
        }
        try check(Shares.bells(for: UUID(), among: people(3)).isEmpty, "somebody who isn't here hasn't got any")
        var rivals = people(2)
        rivals.append(PlayerIdentity(id: UUID(), name: "Milo", nounDay: 4, colorHex: 0, device: .tv, isHost: false, isBot: true, isVerified: true, isReady: true))
        try check(Shares.phones(rivals).count == 2, "a made-up rival hasn't got a phone")
        for scale in JamScale.allCases {
            for one in Instrument.allCases {
                let bars = one.bars(scale)
                try check(bars.count == (one == .drums ? 5 : 10) && Set(bars.map { "\($0.voice) \($0.note)" }).count == bars.count, "\(one.name) has a run of bars")
                guard one != .drums else { continue }
                let pitches = bars.map { ArcadeEngine.midi(for: $0.note, scale: scale) }
                try check(pitches == pitches.sorted() && Set(pitches).count == 10, "\(one.name), \(scale): every bar's higher than the last one: \(pitches)")
            }
        }
        var one = Instrument.marimba, seen: [Instrument] = []
        for _ in Instrument.allCases { seen.append(one); one = one.next }
        try check(Set(seen).count == 5 && one == .marimba, "you can swap all the way round")
    }

    // MARK: Desk Bell Choir

    private static func choir(_ library: StationLibrary) throws {
        for phones in [1, 3, 7] {
            var room = Room(library, phones: phones), watch = Watch()
            room.game = .bells
            func bells(_ who: Int) -> [Int] { Shares.bells(for: room.players[who].id, among: room.players) }
            try check(room.part == .bells(bells(1), .quiet) && room.part.button?.does == .bellStart, "nothing's started")
            _ = watch.see(room.world, as: room.you)
            room.does(.bellStart, phones)
            try check(room.part == .bells(bells(1), .listen) && room.part.button == nil, "listen")
            var sparks: [Spark] = []
            for _ in 0..<40 where room.engine.bells.phase == .listening { room.wait(0.53); sparks += watch.see(room.world, as: room.you) }
            try check(sparks.compactMap { if case .bell(let bell) = $0 { bell } else { nil } } == room.engine.bells.sequence && sparks.last == .yours, "every bell in the tune, once each, and then it's you: \(sparks)")
            try check(room.part == .bells(bells(1), .ring), "your turn")
            // Everybody rings whatever's theirs, and between you it can always be done.
            for bell in room.engine.bells.sequence {
                guard let who = (1...phones).first(where: { bells($0).contains(bell) }) else { throw Failure("nobody's got bell \(bell)") }
                room.does(.bellRing(bell), who)
                let news = watch.see(room.world, as: room.you)
                try check(news.first == .bell(bell), "you can tell it's been rung, even twice running: \(news)")
            }
            try check(room.part == .bells(bells(1), .lovely), "all of it")
            room.wait(4.7)
            _ = watch.see(room.world, as: room.you)
            while room.engine.bells.phase == .listening { room.wait(0.53) }
            _ = watch.see(room.world, as: room.you)
            let wrong = (room.engine.bells.sequence[0] + 1) % 6
            room.does(.bellRing(wrong), phones)
            try check(room.part == .bells(bells(1), .oops) && watch.see(room.world, as: room.you).last == .oops, "not quite")
        }
    }

    // MARK: Office Blitz

    private static func blitz(_ library: StationLibrary) throws {
        var room = Room(library, phones: 3), watch = Watch()
        room.game = .quiz
        try check(room.part == .quiz && room.part.button?.does == .quizStart, "nobody's asked anything")
        _ = watch.see(room.world, as: room.you)
        room.does(.quizStart)
        try check(watch.see(room.world, as: room.you) == [.question], "a question")
        for round in 0..<room.engine.quiz.totalRounds {
            guard let question = room.engine.quiz.question, case .plates(let plates) = room.part else { throw Failure("four plates") }
            try check(plates == .init(round: round, answers: question.options, yours: nil, right: nil) && plates.answers.count == 4, "nobody's told yet, not even you")
            let pick = round.isMultiple(of: 2) ? question.correctIndex : (question.correctIndex + 1) % 4
            room.does(.quizAnswer(pick))
            guard case .plates(let mine) = room.part else { throw Failure("still four plates") }
            try check(mine.yours == pick && mine.right == nil, "yours stays lit and it still doesn't say")
            try check(plates.yours(touched: 3) == 3 && plates.yours(touched: nil) == nil && mine.yours(touched: 3) == pick, "it's on as soon as you've touched it")
            room.wait(15)
            guard case .plates(let after) = room.part else { throw Failure("the answer") }
            try check(after.right == question.correctIndex, "now it says")
            try check(Part.Plates(round: round, answers: question.options, yours: nil, right: question.correctIndex).yours(touched: question.correctIndex) == nil, "too late is too late, even if you were right")
            let news = watch.see(room.world, as: room.you)
            try check(news == [pick == question.correctIndex ? .right : .wrong], "and your phone knows: \(news)")
            room.wait(8.1)
            _ = watch.see(room.world, as: room.you)
        }
        guard case .podium(let place, let many) = room.part else { throw Failure("the end") }
        try check(place == 1 && many == 3, "nobody else answered, and the television doesn't count: \(place) of \(many)")

        // When every phone's in, one of them tells the television not to wait for itself. Once.
        for phones in [1, 4] {
            for remote in [false, true] {
                var room = Room(library, phones: phones), nudges = [Nudge](repeating: Nudge(), count: phones + 1), said = 0, rounds: Set<Int> = []
                room.game = .quiz
                room.does(.quizStart)
                var time = 0.0
                for tick in 0..<(40 * 30) {
                    time += 1.0 / 30
                    if room.engine.quiz.phase == .question, room.engine.quiz.secondsRemaining == 12 {
                        for who in 1...phones { room.does(.quizAnswer((who + tick) % 4), who) }
                        if remote { room.does(.quizAnswer(0), 0) }
                    }
                    for who in 1...phones where nudges[who].due(room.world, you: room.players[who].id, at: time) {
                        try check(room.engine.quiz.phase == .question && room.engine.quiz.answers.count >= phones, "never while somebody's thinking")
                        said += 1
                        rounds.insert(room.engine.quiz.roundIndex)
                        room.does(.quizNext, who)
                        try check(room.engine.quiz.phase == .reveal, "and everybody sees the answer")
                    }
                    if tick % 30 == 29 { room.wait(1) }
                }
                try check(remote ? said == 0 : said == rounds.count && said >= 2, "\(phones) of you, \(remote ? "and somebody with the remote" : "and nobody with the remote"): \(said)")
            }
        }
        // If the television's slow to hear about it, saying it again would skip the answer.
        var slow = Room(library, phones: 1), nudge = Nudge()
        slow.game = .quiz
        slow.does(.quizStart)
        slow.does(.quizAnswer(0))
        try check((0..<300).count { nudge.due(slow.world, you: slow.you, at: Double($0) / 30) } == 1, "once is enough, however long it takes")
    }

    // MARK: El Segundo Jam

    private static func jam() throws {
        // As fast as anybody could possibly go, for a minute, all over the glass.
        var strum = Strum(), got: [Double] = [], dice = ArcadeRandom(seed: 3)
        for i in 0..<6000 { if strum.lets(Int(dice.next() % 10), at: Double(i) / 100) { got.append(Double(i) / 100) } }
        try check(got.count <= 606 && got.count > 550, "ten a second is as many as a hand could mean: \(got.count)")
        for start in stride(from: 0.0, to: 59, by: 0.1) { try check(got.count { $0 >= start && $0 < start + 1 } <= 15, "even in a burst") }
        strum = Strum()
        try check((0..<5).allSatisfy { strum.lets($0 * 2, at: 9) } && !strum.lets(9, at: 9), "a chord's one hand")
        try check(!strum.lets(2, at: 9.05) && strum.lets(2, at: 9.2), "the same one can't rattle")
        strum = Strum()
        try check((0..<40).allSatisfy { strum.lets($0 % 3, at: Double($0) * 0.125) }, "eight a second's just playing")

        var room = Room(try! StationLibrary(directory: URL(fileURLWithPath: CommandLine.arguments[1])), phones: 3), watch = Watch()
        room.game = .jam
        _ = watch.see(room.world, as: room.you)
        room.does(.jamPlayNote(voice: 3, note: 2, velocity: 1), 2)
        room.does(.jamPlayNote(voice: 3, note: 3, velocity: 1), 1)
        guard case .note(room.players[2].id, let high)? = watch.see(room.world, as: room.you).first else { throw Failure("somebody played something") }
        try check((0...1).contains(high) && watch.see(room.world, as: room.you).isEmpty, "you hear about it once, and never about your own")
        var beats = 0
        for _ in 0..<64 { room.wait(0.16); beats += watch.see(room.world, as: room.you).count { $0 == .beat } }
        try check(beats == 16, "four to the bar: \(beats)")
    }

    // MARK: Drumming

    /// Somebody's thumbs. Nobody's a clock: it's how many a second they mean to do, how far out each one can be, and how much longer the left takes than the right.
    private struct Thumbs {
        let rate: Double, out: Double, limp: Double
        private var next = 0.1, left = false, dice: ArcadeRandom
        init(_ rate: Double, out: Double = 0, limp: Double = 0, seed: UInt64 = 5) { (self.rate, self.out, self.limp, dice) = (rate, out, limp, ArcadeRandom(seed: seed)) }
        mutating func down(by time: Double) -> Bool {
            guard rate > 0, time >= next else { return false }
            next += max(0.04, (left ? 1 + limp : 1 - limp) * (1 + out * (dice.unit() * 2 - 1)) / rate)
            left.toggle()
            return true
        }
        /// Slow and in time, a child going mad, and a grown-up going mad.
        static func grandma(_ seed: Int) -> Thumbs { Thumbs(2.5, out: 0.08, seed: UInt64(seed)) }
        static func child(_ seed: Int) -> Thumbs { Thumbs(5, out: 0.4, limp: 0.15, seed: UInt64(seed)) }
        static func grown(_ seed: Int) -> Thumbs { Thumbs(8, out: 0.35, limp: 0.12, seed: UInt64(seed)) }
    }

    private static func drums() throws {
        func after(_ seconds: Double, _ hands: Thumbs, fingers: Int = 1) -> (loud: Double, steady: Double, sent: [Double]) {
            var drum = Drum(), hands = hands, sent: [Double] = [], time = 0.0
            while time < seconds {
                time += 1.0 / 60
                if hands.down(by: time) { for finger in 0..<fingers { drum.touch(at: time + Double(finger) * 0.004) } }
                if let cheer = drum.cheer(at: time) { sent.append(time); if cheer <= 0 || cheer > 1 { sent.append(-1) } }
            }
            return (drum.loud, drum.steady, sent)
        }
        func after(_ seconds: Double, _ rate: Double, fingers: Int = 1) -> (loud: Double, steady: Double, sent: [Double]) { after(seconds, Thumbs(rate), fingers: fingers) }
        try check(after(5, 0).sent.isEmpty, "nobody's drumming")
        let slow = after(5, 3).loud, child = after(5, 5).loud, wild = after(5, 14).loud
        try check((0.65...0.9).contains(slow) && child > 0.93 && wild > child - 0.05 && wild <= 1, "most of it at three, nearly all of it at five, and not much after that: \(slow) \(child) \(wild)")
        // Keeping time is worth the last fifth, however you like to keep it.
        let march = after(6, Thumbs(4, out: 0.06)), gallop = after(6, Thumbs(4, out: 0.06, limp: 0.3)), mad = after(6, Thumbs(9, out: 0.8))
        try check(march.steady > 0.8 && gallop.steady > 0.8 && mad.steady < 0.35, "a gallop's as good as a march, and going mad isn't: \(march.steady) \(gallop.steady) \(mad.steady)")
        try check(march.loud > mad.loud && gallop.loud > mad.loud && mad.loud > 0.75, "in time beats twice as fast: \(march.loud) \(gallop.loud) \(mad.loud)")
        try check(abs(after(5, 4, fingers: 5).loud - after(5, 4).loud) < 0.02, "the flat of your hand is one beat")
        for rate in [1.0, 3, 5, 8, 14, 30] {
            let sent = after(20, rate).sent
            try check(!sent.contains(-1) && zip(sent, sent.dropFirst()).allSatisfy { $1 - $0 >= Drum.often - 0.001 } && sent.count <= 100, "never more than five a second: \(rate) \(sent.count)")
        }
        var drum = Drum()
        drum.touch(at: 0)
        var time = 0.0, sent = 0
        while time < 10 { time += 1.0 / 60; if drum.cheer(at: time) != nil { sent += 1 } }
        try check(sent <= 2 && drum.loud < 0.01, "once it's landed, leaving a finger on it does nothing: \(sent)")
        // Put away for a minute, and picked up again.
        drum.touch(at: 70)
        try check(drum.loud < 0.35 && drum.given == 0 && drum.steady == 0, "you start again")
    }

    private static func races() throws {
        /// So many people, a horse each, three hundred times. How often it was each of them.
        func wins(_ thumbs: [(Int) -> Thumbs]) -> [Double] {
            var won = thumbs.map { _ in 0.0 }
            for i in 0..<300 {
                var engine = ArcadeEngine(lessons: [], today: 127, seed: UInt64(i) &* 9973 &+ 11), now = 0.0
                var drums = thumbs.map { _ in Drum() }, hands = thumbs.enumerated().map { $1(i * 7 + $0) }
                let everybody = people(thumbs.count), horses = thumbs.indices.map { engine.derby.runners[(i + $0 * 2) % 6].id }
                func act(_ action: ArcadeAction, _ who: Int) { _ = engine.apply(action, from: everybody[who + 1].id, players: everybody, lessons: [], today: 127) }
                for who in thumbs.indices { act(.derbyPickHorse(horses[who]), who) }
                act(.derbyStartRace, 0)
                while engine.derby.phase == .countdown { _ = engine.tickDerby(dt: 1.0 / 30, players: everybody) }
                while engine.derby.winnerHorseID == nil {
                    for _ in 0..<2 {
                        now += 1.0 / 60
                        for who in thumbs.indices {
                            if hands[who].down(by: now) { drums[who].touch(at: now) }
                            if let cheer = drums[who].cheer(at: now) { act(.derbyCheer(cheer), who) }
                        }
                    }
                    _ = engine.tickDerby(dt: 1.0 / 30, players: everybody)
                }
                if let who = horses.firstIndex(of: engine.derby.winnerHorseID ?? -1) { won[who] += 1.0 / 300 }
            }
            return won
        }
        let none = wins([{ _ in Thumbs(0) }])[0], grandma = wins([Thumbs.grandma])[0], child = wins([Thumbs.child])[0], grown = wins([Thumbs.grown])[0]
        try check(none < 0.26 && grandma > 0.6 && child > 0.7 && grown > 0.75 && max(grandma, child, grown) < 0.95, "worth doing, and he can still lose: \(none) \(grandma) \(child) \(grown)")
        // It's a game for the whole couch.
        for (small, name) in [(Thumbs.grandma, "grandma"), (Thumbs.child, "a child")] {
            let won = wins([small, Thumbs.grown])
            try check(won[0] > 0.3 && won[1] > 0.35, "\(name) and a grown-up, and either of them can win it: \(won)")
        }
    }

    // MARK: Light

    private static func light() throws {
        // Everything there is, all at once, for a minute. It still doesn't flash more than three times in any second.
        for calm in [false, true] {
            var shine = Shine(), dice = ArcadeRandom(seed: 8), seen: [Double] = []
            shine.calm = calm
            for frame in 0..<3600 {
                let time = Double(frame) / 60
                if dice.unit() < 0.4 { shine.flare(.init(much: dice.unit(), lasts: 0.2 + dice.unit())  , at: time) }
                if frame % 90 == 0 { shine.rests = dice.unit() }
                seen.append(shine.lit(at: time).much)
            }
            try check(seen.allSatisfy { (0...1).contains($0) }, "never brighter than it goes")
            let flashes = flashes(in: seen)
            for start in flashes { try check(flashes.count { $0 >= start && $0 < start + 60 } <= 3, "three in a second at most") }
        }
        var shine = Shine()
        shine.flare(.init(much: 0.4, lasts: 1), at: 0)
        shine.flare(.init(much: 0.5, lasts: 1), at: 0.1)
        shine.flare(.init(much: 1, lasts: 1, color: 0x81ddc7), at: 0.2)
        shine.flare(.init(much: 0.3, lasts: 1), at: 0.3)
        var best = Shine.Lit()
        for frame in 0..<60 { let lit = shine.lit(at: 0.3 + Double(frame) / 60); if lit.much > best.much { best = lit } }
        try check(best.much > 0.9 && best.color == 0x81ddc7, "the best of them waits its turn: \(best)")
        for frame in 0..<120 { _ = shine.lit(at: 2 + Double(frame) / 60) }
        try check(shine.lit(at: 4).much < 0.02, "and it goes out")
        shine.rests = 0.4
        for frame in 0..<240 { _ = shine.lit(at: 4 + Double(frame) / 60) }
        let settled = shine.lit(at: 8).stepped
        for frame in 0..<120 { try check(shine.lit(at: 8 + Double(frame) / 60).stepped == settled, "when nothing's happening there's nothing to paint") }
        // It's only as bright as that when something's gone right, and then anything written on it is dark.
        for (part, bright) in [(Part.home(horse: 1, place: 1, over: true), true), (.home(horse: 1, place: 2, over: true), false), (.podium(place: 1, of: 4), true), (.podium(place: 2, of: 4), false), (.bells([0], .lovely), true), (.bells([0], .ring), false),
                               (.plates(.init(round: 0, answers: ["a", "b"], yours: 1, right: 1)), true), (.plates(.init(round: 0, answers: ["a", "b"], yours: 0, right: 1)), false), (.glass, false), (.quiz, false), (.race(horse: 1), false)] {
            try check(part.bright == bright, "\(part) is \(bright ? "" : "not ")bright")
        }
        // Drumming's a steady light, however you do it.
        for rate in [2.0, 3, 4, 5, 8, 12] {
            var shine = Shine(), drum = Drum(), seen: [Double] = [], next = 0.0
            for frame in 0..<900 {
                let time = Double(frame) / 60
                if time >= next { drum.touch(at: time); next += 1 / rate }
                _ = drum.cheer(at: time)
                shine.rests = Part.race(horse: 1).rests(loud: drum.loud)
                if frame > 300 { seen.append(shine.lit(at: time).much) } else { _ = shine.lit(at: time) }
            }
            try check(seen.max()! - seen.min()! < 0.09, "\(rate) a second doesn't flicker: \(seen.min()!) to \(seen.max()!)")
        }
    }

    /// A bar of glass and a bell have got lights of their own, and children hit things.
    private static func bashed() throws {
        for rate in stride(from: 0.5, through: 24, by: 0.5) {
            for down in [0.1, 0.5, 0.9] {
                var strum = Strum(), hit = -99.0, held = false, next = 0.0, seen: [Double] = []
                for frame in 0..<900 {
                    let time = Double(frame) / 60
                    if time >= next { next += 1 / rate; if strum.lets(4, at: time) { (hit, held) = (time, true) } }
                    if time >= next - (1 - down) / rate { held = false }
                    seen.append(Shine.struck(time - hit, held: held, lasts: 0.2))
                }
                let flashes = flashes(in: seen)
                for start in flashes { try check(flashes.count { $0 >= start && $0 < start + 60 } <= 3, "\(rate) a second, and it flashes more than three times in one") }
                if rate <= 1 { try check(flashes.count >= Int(14 * rate), "it's a light for every time you hit it: \(flashes.count)") }
            }
        }
        try check(Shine.struck(0, lasts: 0.2) == 1 && Shine.struck(3, lasts: 0.35) == 0 && Shine.struck(3, held: true, lasts: 0.2) > 0.5, "on when you hit it, and off again")
    }

    /// Every time it gets a tenth brighter than it's been since the last one, and then a tenth darker.
    static func flashes(in seen: [Double]) -> [Int] {
        var flashes: [Int] = [], low = seen[0], high = seen[0], up = false, began = 0
        for (frame, much) in seen.enumerated() {
            if up { high = max(high, much); if much < high - 0.1 { flashes.append(began); (up, low) = (false, much) } }
            else { low = min(low, much); if much > low + 0.1 { (up, high, began) = (true, much, frame) } }
        }
        return flashes
    }

    // MARK: Who you are, and what's said

    private static func badges() throws {
        var dice = ArcadeRandom(seed: 1)
        for _ in 0..<200 {
            let badge = Badge.new(today: 127, avoiding: ["Morale", "IT"], using: &dice)
            try check((1...127).contains(badge.day) && !["Morale", "IT"].contains(badge.name) && Roster.departments.contains(badge.name), "somebody from one of the days: \(badge)")
        }
        try check((1...127).contains(Badge.new(today: 127, avoiding: Set(Roster.departments), using: &dice).day), "even if everybody's taken")
        var badge = Badge(day: 127)
        try check(badge.next(1, today: 127).day == 1 && badge.next(-1, today: 127).day == 126 && Badge(day: 1).next(-1, today: 127).day == 127, "round and round")
        try check(badge.next(1, today: 127).name != badge.name, "the next one along works somewhere else")
        badge = badge.called("  Grandma Jo  ")
        try check(badge.name == "Grandma Jo" && badge.next(3, today: 127).name == "Grandma Jo", "your own name stays with you")
        try check(badge.called("   ").name == badge.department && badge.called("\n").typed == nil, "rub it out and you're back in your department")
        try check(badge.called("the entire accounts department").name.count <= Badge.letters, "eighteen letters")
        for name in ["Sam", "ab", "🐴🐴🐴", "Zoë 9", "a\tb"] {
            let name = badge.called(name).name
            try check(name == PlayerIdentity.sanitizedName(name), "what's on your phone is what's on the television: \(name)")
        }
        let kept = try JSONDecoder().decode(Badge.self, from: JSONEncoder().encode(badge))
        try check(kept == badge, "it's remembered")
    }

    private static func snags() throws {
        // These are the television's sentences, letter for letter.
        for (reason, snag) in [("Pairing failed. Check the PIN.", Snag.wrongNumber), ("The room is full.", .full), ("This player is already in the room.", .twice), ("Couldn’t find room KEY5. Check the code and Wi-Fi network.", .missing),
                               ("The room disconnected.", .lost), ("Pairing timed out. Check Wi-Fi and try again.", .lost), ("Game unavailable.", .lost), ("Invalid room roster.", .lost), ("", .lost),
                               ("Waiting for local network access. The operation couldn’t be completed. (Network.NWError error -65570 - PolicyDenied)", .notAllowed), ("The operation couldn’t be completed. (Network.NWError error 54 - Connection reset by peer)", .lost)] {
            try check(Snag(reason) == snag, "\(reason) is \(Snag(reason))")
        }
    }

    private static func talk() throws {
        var lines = (1...9).flatMap { place in (0..<4).map { Remark.home(place, race: $0) } } + (0...9).map(Remark.place) + RaceHorse.catalog.flatMap { [Remark.card($0.id), Remark.name($0.id)] }
        lines += (0..<8).flatMap { round in [Remark.answer(yours: 1, right: 1, round: round), Remark.answer(yours: 0, right: 2, round: round), Remark.answer(yours: nil, right: 3, round: round)] }
        lines += (1...8).flatMap { many in (1...many).map { Remark.podium($0, of: many) } }
        for line in lines { try check(!line.isEmpty && line == line.lowercased() && !line.contains("!") && !line.contains("—") && !line.contains("'") && line.count < 80, "how he talks: \(line)") }
        try check(Remark.home(1, race: 1) != Remark.home(1, race: 2), "not the same thing twice running")
    }
}
