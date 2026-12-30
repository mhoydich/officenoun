import Foundation

/// Plays pretend evenings by the television's own rules, and writes down what everybody's part in them was, a line for each moment.
/// The page for phones without the app has the same rules in JavaScript, and Tests/door.test.mjs holds the two of them to the same answers.
enum DoorMoments {
    static func write(to path: String, _ library: StationLibrary) throws {
        var lines: [String] = [], dice = ArcadeRandom(seed: 8127)
        for phones in [1, 2, 3, 5, 7] {
            for game in ArcadeGameID.allCases {
                var evening = Evening(library, game: game, phones: phones, seed: UInt64(phones * 31 + game.title.count))
                evening.play(game == .derby ? 640 : 280)
                lines += evening.lines
            }
        }
        for seed in 1...14 {
            var evening = Evening(library, game: ArcadeGameID.allCases[seed % 4], phones: seed % 7 + 1, seed: UInt64(seed) &+ 900)
            (evening.restless, evening.remote) = (true, seed.isMultiple(of: 3))
            evening.play(evening.game == .derby ? 640 : 280)
            lines += evening.lines
            lines += evening.worlds.enumerated().filter { $0.offset.isMultiple(of: 3) }.map { moment(broken($0.element, &dice), alone: true) }
        }
        lines += hands(&dice) + lights(&dice) + words(library, &dice)
        try lines.joined(separator: "\n").write(toFile: path, atomically: true, encoding: .utf8)
        print("Side door • \(lines.count) lines of what the television's own rules would say")
    }

    // MARK: An evening

    private struct Evening {
        var engine: ArcadeEngine, game: ArcadeGameID, players: [PlayerIdentity]
        /// People come and go, change their names, put another game on, and get things wrong.
        var restless = false
        /// Somebody's playing with the television's remote as well.
        var remote = false
        var lines: [String] = [], worlds: [ArcadeWorldSnapshot] = []
        private var dice: ArcadeRandom, time = 100.0, come = 0
        private var watches: [UUID: Watch] = [:], nudges: [UUID: Nudge] = [:], away: [PlayerIdentity] = []
        private let library: StationLibrary

        init(_ library: StationLibrary, game: ArcadeGameID, phones: Int, seed: UInt64) {
            (self.library, self.game) = (library, game)
            engine = ArcadeEngine(lessons: library.lessons, today: 129, seed: seed)
            dice = ArcadeRandom(seed: seed &* 7)
            players = [PlayerIdentity(id: UUID(uuidString: "7E1E0000-0000-4000-8000-000000000000")!, name: "Living Room", nounDay: 129, colorHex: PlayerIdentity.palette[0],
                                      device: .tv, isHost: true, isBot: false, isVerified: true, isReady: true)]
            for _ in 0..<phones { arrive() }
            lines.append(DoorMoments.line(["is": "evening", "called": "\(game.title), \(phones) of them, \(seed)"]))
        }

        private var world: ArcadeWorldSnapshot {
            engine.snapshot(room: RoomInfo(code: "KEY5", pin: "482915", hostName: "Living Room", activeGame: game, players: players))
        }
        private mutating func chance(_ odds: Double) -> Bool { dice.unit() < odds }
        private mutating func does(_ action: ArcadeAction, _ who: UUID) {
            if case .selectGame(let next) = action { game = next }
            _ = engine.apply(action, from: who, players: players, lessons: library.lessons, today: 129)
        }

        mutating func play(_ moments: Int) {
            for beat in 0..<moments {
                for who in players where !who.isBot && (!who.isHost || remote) { act(who.id) }
                if restless { fidget() }
                tick(beat)
                let now = world
                // A phone that's lost the line and come back only knows what it's seen since.
                (watches, nudges) = (watches.filter { players.map(\.id).contains($0.key) }, nudges.filter { players.map(\.id).contains($0.key) })
                for one in players { watches[one.id, default: Watch()] = watches[one.id] ?? Watch() }
                var sparks: [UUID: [Spark]] = [:], due: Set<UUID> = []
                for one in players {
                    sparks[one.id] = watches[one.id]!.see(now, as: one.id)
                    if nudges[one.id, default: Nudge()].due(now, you: one.id, at: time) { due.insert(one.id) }
                }
                worlds.append(now)
                lines.append(DoorMoments.moment(now, at: time, sparks: sparks, due: due))
                for one in due { does(.quizNext, one) }
            }
        }

        private mutating func tick(_ beat: Int) {
            switch game {
            case .derby:
                time += 1.0 / 30
                _ = engine.tickDerby(dt: 1.0 / 30, players: players)
            case .jam:
                time += 15 / Double(engine.jam.bpm)
                _ = engine.tickJamStep()
            case .bells:
                time += 0.52
                _ = engine.tickBellPlayback()
            case .quiz:
                time += 0.5
                if beat.isMultiple(of: 2) { _ = engine.tickQuizSecond(players: players) }
            }
        }

        /// More or less what somebody would do, more or less when they'd do it.
        private mutating func act(_ who: UUID) {
            switch game {
            case .derby:
                switch engine.derby.phase {
                case .paddock:
                    if engine.derby.picks[who] == nil ? chance(0.05) : chance(0.006) { does(.derbyPickHorse(engine.derby.runners[Int(dice.range(0, 6))].id), who) }
                    if engine.derby.picks[who] != nil, chance(0.02) { does(.derbyStartRace, who) }
                case .countdown: if engine.derby.picks[who] == nil, chance(0.02) { does(.derbyPickHorse(engine.derby.runners[Int(dice.range(0, 6))].id), who) }
                case .racing: if chance(0.12) { does(.derbyCheer(dice.unit()), who) }
                case .finished: if chance(0.01) { does(.derbyReset, who) }
                }
            case .jam:
                if chance(0.18) { does(.jamPlayNote(voice: Int(dice.range(0, 9)), note: Int(dice.range(0, 40)), velocity: 0.85), who) }
                if restless, chance(0.01) { does([.jamTogglePlay, .jamLoadPreset(Int(dice.range(0, 3))), .jamSetScale(Int(dice.range(0, 3)))][Int(dice.range(0, 3))], who) }
            case .bells:
                if engine.bells.phase == .idle, chance(0.2) { does(.bellStart, who) }
                if engine.bells.phase == .playing, let next = engine.bells.sequence.dropFirst(engine.bells.entered.count).first,
                   Shares.bells(for: who, among: players).contains(next) || remote, chance(0.7) { does(.bellRing(chance(0.06) ? (next + 1) % 6 : next), who) }
            case .quiz:
                if engine.quiz.phase == .lobby || engine.quiz.phase == .podium, chance(0.05) { does(.quizStart, who) }
                if engine.quiz.phase == .question, engine.quiz.answers[who] == nil, chance(0.22) { does(.quizAnswer(Int(dice.range(0, 4))), who) }
            }
        }

        private mutating func arrive() {
            guard players.count < 8 else { return }
            come += 1
            let color = PlayerIdentity.palette.first { color in !players.contains { $0.colorHex == color } } ?? PlayerIdentity.palette[0]
            players.append(PlayerIdentity(id: DoorMoments.someone(&dice), name: called(), nounDay: Int(dice.range(1, 130)), colorHex: color, device: .phone,
                                          isHost: false, isBot: restless && come.isMultiple(of: 6), isVerified: true, isReady: false))
        }
        private mutating func called() -> String { PlayerIdentity.sanitizedName(DoorMoments.names[Int(dice.range(0, Double(DoorMoments.names.count)))]) }

        private mutating func fidget() {
            if chance(0.03) { arrive() }
            if chance(0.025), players.count > 1 { away.append(players.remove(at: Int(dice.range(1, Double(players.count))))) }
            if chance(0.08), players.count < 8, let back = away.popLast() { players.append(back) }
            if chance(0.03), players.count > 1 { players[Int(dice.range(1, Double(players.count)))].name = called() }
            if chance(0.008), let who = players.last { does(.selectGame(ArcadeGameID.allCases[Int(dice.range(0, 4))]), who.id) }
        }
    }

    /// Two people can be called the same thing, and the same name can be spelt two ways that look alike.
    private static let names = Roster.departments.prefix(5) + ["Zoë", "Zoe\u{308}", "zoë", "Åsa", "\u{212B}sa", "👩‍👩‍👧‍👦 Family", "محمد", "\u{1F469}", "\u{FB01}ona", "\u{FF21}da", "Ada", "ada", "", "陳大文", "Mr. Oh-So-Long-Named"]
    private static let stranger = UUID(uuidString: "FFFFFFFF-FFFF-4FFF-8FFF-FFFFFFFFFFFF")!
    fileprivate static func someone(_ dice: inout ArcadeRandom) -> UUID {
        let text = String(format: "%08X-%04X-4%03X-8%03X-%012X", Int(dice.next() >> 32), Int(dice.next() >> 48), Int(dice.next() >> 52), Int(dice.next() >> 52), Int(dice.next() >> 16))
        return UUID(uuidString: text)!
    }

    /// Things a television would never say, in case one does.
    private static func broken(_ world: ArcadeWorldSnapshot, _ dice: inout ArcadeRandom) -> ArcadeWorldSnapshot {
        var world = world, players = world.room.players, game = world.room.activeGame
        func some(_ low: Int, _ high: Int) -> Int { Int(dice.range(Double(low), Double(high))) }
        for _ in 0...some(0, 4) {
            switch some(0, 16) {
            case 0: game = ArcadeGameID.allCases[some(0, 4)]
            case 1: players.removeAll()
            case 2: players.removeAll(where: \.isHost)
            case 3: for i in players.indices { players[i].isHost.toggle() }
            case 4: players.shuffle(using: &dice)
            case 5: world.derby.runners = Array(world.derby.runners.prefix(some(0, 3)))
            case 6: for one in players { world.derby.picks[one.id] = some(-2, 14) }
            case 7: (world.derby.phase, world.derby.standings) = (.finished, [])
            case 8: (world.derby.phase, world.derby.countdown) = (.countdown, some(-3, 9))
            case 9: (world.derby.phase, world.derby.winnerHorseID) = (.racing, some(0, 12))
            case 10: world.quiz.question = nil
            case 11: world.quiz.phase = [.lobby, .question, .reveal, .podium][some(0, 4)]
            case 12:
                let many = some(0, 7), right = some(-1, 8)
                world.quiz.question = QuizQuestion(id: "odd", category: "", prompt: "", options: (0..<many).map { "answer \($0)" }, correctIndex: right, explanation: "", lessonCard: nil, nounDay: nil)
                for one in players { world.quiz.answers[one.id] = some(-1, 8) }
            case 13: for one in players { world.quiz.scores[one.id] = some(0, 3) * 500 }
            case 14: world.bells.phase = [.idle, .listening, .playing, .celebrating, .missed][some(0, 5)]
            default: (world.quiz.answers, world.quiz.streaks) = ([:], [:])
            }
        }
        world.room = RoomInfo(code: world.room.code, pin: world.room.pin, hostName: world.room.hostName, activeGame: game, players: players)
        return world
    }

    // MARK: Writing it down

    private static func moment(_ world: ArcadeWorldSnapshot, at time: Double = 0, sparks: [UUID: [Spark]] = [:], due: Set<UUID> = [], alone: Bool = false) -> String {
        let players = world.room.players
        let who = (players.map(\.id) + [stranger]).map { you in
            let part = Part(world, you: you)
            return ["id": you.uuidString, "part": said(part), "button": part.button.map { ["says": $0.says, "does": json($0.does)] as [String: Any] } ?? none,
                    "busy": part.busy, "bright": part.bright, "rests": [0, 0.3, 1].map { part.rests(loud: $0) },
                    "bells": Shares.bells(for: you, among: players), "instrument": Shares.instrument(for: you, among: players).rawValue,
                    "sparks": (sparks[you] ?? []).map(said), "due": due.contains(you), "rival": Remark.rival(world, you: you) ?? none] as [String: Any]
        }
        // The world goes in exactly the way it'd go down the line.
        let wire = String(decoding: try! JSONEncoder().encode(RoomWireMessage.worldSnapshot(world)), as: UTF8.self)
        return "{\"is\":\"moment\",\"wire\":\(wire)," + line(["at": time, "alone": alone, "who": who, "patience": world.patience ?? none, "phones": Shares.phones(players).map(\.id.uuidString)]).dropFirst()
    }

    private static var none: Any { NSNull() }
    fileprivate static func line(_ fact: [String: Any]) -> String { String(decoding: try! JSONSerialization.data(withJSONObject: fact, options: [.sortedKeys]), as: UTF8.self) }
    private static func json(_ thing: some Encodable) -> Any { try! JSONSerialization.jsonObject(with: JSONEncoder().encode(thing)) }

    private static func said(_ part: Part) -> [String: Any] {
        func stall(_ one: Part.Stall) -> [String: Any] { ["horse": one.horse, "others": one.others.map(Int.init)] }
        return switch part {
        case .stable(let stalls, let count): ["is": "stable", "stalls": stalls.map(stall), "count": count ?? none]
        case .paddock(let mine): ["is": "paddock", "stall": stall(mine)]
        case .gate(let horse, let count): ["is": "gate", "horse": horse, "count": count]
        case .race(let horse): ["is": "race", "horse": horse]
        case .home(let horse, let place, let over): ["is": "home", "horse": horse, "place": place, "over": over]
        case .rail(let winner, let over): ["is": "rail", "winner": winner ?? none, "over": over]
        case .glass: ["is": "glass"]
        case .bells(let yours, let how): ["is": "bells", "yours": yours, "how": "\(how)"]
        case .quiz: ["is": "quiz"]
        case .plates(let plates): ["is": "plates", "round": plates.round, "answers": plates.answers, "yours": plates.yours ?? none, "right": plates.right ?? none]
        case .podium(let place, let of): ["is": "podium", "place": place, "of": of]
        case .nothing: ["is": "nothing"]
        }
    }

    private static func said(_ spark: Spark) -> [String: Any] {
        var fact: [String: Any] = switch spark {
        case .knock(let count): ["is": "knock", "count": count]
        case .home(let place): ["is": "home", "place": place]
        case .bell(let bell): ["is": "bell", "bell": bell]
        case .note(let by, let high): ["is": "note", "by": by.uuidString, "high": high]
        case .hurry(let left): ["is": "hurry", "left": left]
        case .podium(let place): ["is": "podium", "place": place]
        default: ["is": "\(spark)"]
        }
        fact["flare"] = spark.flare.map { ["much": $0.much, "lasts": $0.lasts, "more": $0.more] as [String: Any] } ?? none
        return fact
    }

    // MARK: Hands and lights

    private static func hands(_ dice: inout ArcadeRandom) -> [String] {
        var lines: [String] = []
        for keen in [0.4, 1.2, 3, 6, 9, 14, 40] {
            // Seconds since a phone was switched on, so they're not small numbers.
            var drum = Drum(), time = dice.range(0, 90_000), steps: [Any] = []
            for _ in 0..<400 {
                // Clocks have been known to go backwards.
                time += dice.unit() < 0.01 ? -dice.range(0, 0.5) : dice.unit() < 0.01 ? dice.range(1, 8) : dice.range(0, 1 / keen)
                if dice.unit() < 0.6 {
                    drum.touch(at: time)
                    steps.append(["touch", time, drum.loud, drum.given, none] as [Any])
                } else {
                    let much = drum.cheer(at: time)
                    steps.append(["cheer", time, drum.loud, drum.given, much ?? none] as [Any])
                }
            }
            lines.append(line(["is": "drum", "steps": steps]))
        }
        // And people who can keep time, more or less, some of them at a gallop. Now and then they stop for a rest.
        for (beat, uneven, gallop) in [(0.36, 0.0, 0.0), (0.3, 0.02, 0.09), (0.25, 0.05, 0.0), (0.18, 0.1, 0.06), (0.22, 0.3, 0.05)] {
            var drum = Drum(), time = dice.range(0, 90_000), steps: [Any] = []
            for i in 0..<400 {
                time += dice.unit() < 0.01 ? dice.range(1, 3) : beat + (i.isMultiple(of: 2) ? gallop : -gallop) + dice.range(-uneven, uneven) * beat
                drum.touch(at: time)
                steps.append(["touch", time, drum.loud, drum.given, none] as [Any])
                let much = drum.cheer(at: time)
                steps.append(["cheer", time, drum.loud, drum.given, much ?? none] as [Any])
            }
            lines.append(line(["is": "drum", "steps": steps]))
        }
        for keen in [2.0, 9, 25, 90] {
            var strum = Strum(), time = dice.range(0, 90_000), steps: [Any] = []
            for _ in 0..<500 {
                time += dice.range(0, 2 / keen)
                let bar = Int(dice.range(0, 6))
                steps.append([bar, time, strum.lets(bar, at: time)] as [Any])
            }
            lines.append(line(["is": "strum", "steps": steps]))
        }
        return lines
    }

    private static func lights(_ dice: inout ArcadeRandom) -> [String] {
        (0..<12).map { i in
            var shine = Shine(), time = dice.range(0, 90_000), steps: [Any] = []
            shine.calm = i.isMultiple(of: 3)
            for _ in 0..<700 {
                time += dice.unit() < 0.01 ? dice.range(0, 3) : 1.0 / 60
                if dice.unit() < 0.03 { shine.rests = dice.unit() }
                var flare: Any = none
                if dice.unit() < 0.06 {
                    let color = dice.unit() < 0.3 ? PlayerIdentity.palette[Int(dice.range(0, 8))] : nil, more = dice.unit() < 0.2 ? 2 : 0
                    let one = Shine.Flare(much: dice.unit(), lasts: dice.range(0.2, 1.2), color: color, more: more)
                    shine.flare(one, at: time)
                    flare = ["much": one.much, "lasts": one.lasts, "color": color.map { Int($0) } ?? none, "more": more] as [String: Any]
                }
                let lit = shine.lit(at: time)
                steps.append([time, shine.rests, flare, lit.much, lit.hot, lit.color.map { Int($0) } ?? none] as [Any])
            }
            return line(["is": "shine", "calm": shine.calm, "steps": steps])
        }
    }

    // MARK: Everything that's only words

    private static func words(_ library: StationLibrary, _ dice: inout ArcadeRandom) -> [String] {
        var lines: [String] = []
        for one in Instrument.allCases {
            for scale in JamScale.allCases {
                lines.append(line(["is": "bars", "one": one.rawValue, "called": one.name, "scale": scale.rawValue, "bars": one.bars(scale).map { ["voice": $0.voice, "note": $0.note, "name": $0.name] as [String: Any] }]))
            }
        }
        for horse in -13..<26 { lines.append(line(["is": "horse", "horse": horse, "name": Remark.name(horse), "card": Remark.card(horse)])) }
        for place in -1..<11 {
            lines.append(line(["is": "place", "place": place, "says": Remark.place(place), "home": (-4..<9).map { [$0, Remark.home(place, race: $0)] as [Any] }]))
            for many in 0..<9 { lines.append(line(["is": "podium", "place": place, "many": many, "says": Remark.podium(place, of: many)])) }
        }
        for right in -1..<7 {
            for round in -3..<9 {
                for yours in [nil, 0, 1, 2, 3, 4] as [Int?] { lines.append(line(["is": "answer", "yours": yours ?? none, "right": right, "round": round, "says": Remark.answer(yours: yours, right: right, round: round)])) }
            }
        }
        for reason in ["Pairing failed. Check the PIN.", "The room is full.", "This player is already in the room.", "Game unavailable.", "The host closed the room.", "Lost connection to the room.", ""] {
            let snag = switch Snag(reason) { case .wrongNumber: "number"; case .full: "full"; case .twice: "twice"; default: "lost" }
            lines.append(line(["is": "snag", "reason": reason, "snag": snag]))
        }
        let odd: [UInt32] = [9, 10, 13, 32, 32, 32, 0, 7, 0x7F, 0x85, 0xA0, 0xAD, 0x200B, 0x200D, 0x200E, 0x2028, 0x202E, 0x2060, 0x3000, 0xFEFF, 0x308, 0xFE0F, 65, 98, 0xE9, 0x4E00, 0x1F989, 0xE0020]
        for _ in 0..<600 {
            var name = ""
            for _ in 0..<Int(dice.range(0, 26)) {
                let letter = dice.unit() < 0.5 ? odd[Int(dice.range(0, Double(odd.count)))] : 33 + UInt32(dice.next() % 94)
                Unicode.Scalar(letter).map { name.unicodeScalars.append($0) }
            }
            lines.append(line(["is": "tidy", "from": name, "to": Badge.tidy(name) ?? none]))
        }
        for i in 0..<120 {
            let code = RoomAuth.generateRoomCode(), number = RoomAuth.generatePIN(), nonce = RoomAuth.generateNonce(), name = PlayerIdentity.sanitizedName(names[i % names.count])
            let you = PlayerIdentity(id: someone(&dice), name: name, nounDay: Int(dice.range(1, 200)), colorHex: 0, device: .phone, isHost: false, isBot: false, isVerified: false, isReady: false)
            let hello = RoomWireMessage.authRequest(player: you, proof: RoomAuth.makeProof(roomCode: code, pin: number, nonce: nonce, playerID: you.id, playerName: name))
            lines.append(line(["is": "hello", "code": code, "number": number, "nonce": nonce, "id": you.id.uuidString, "name": name, "day": you.nounDay, "wire": json(hello)]))
        }
        let actions: [(String, [Any], ArcadeAction)] = [
            ("game", ["jam"], .selectGame(.jam)), ("who", ["Zoë", 71], .updateAvatar(name: "Zoë", nounDay: 71)), ("horse", [3], .derbyPickHorse(3)), ("cheer", [0.625], .derbyCheer(0.625)),
            ("note", [["voice": 3, "note": 5]], .jamPlayNote(voice: 3, note: 5, velocity: 0.85)), ("bell", [2], .bellRing(2)), ("answer", [1], .quizAnswer(1)), ("next", [], .quizNext)
        ]
        for (say, with, action) in actions { lines.append(line(["is": "say", "say": say, "with": with, "wire": json(action)])) }
        return lines
    }
}
