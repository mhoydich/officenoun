import Foundation

/// The things a room full of people would argue about: who won, who's allowed to start again, and who could see the answer.
enum FairPlayChecks {
    static func run(_ library: StationLibrary) throws {
        try finishOrder(library)
        try whoMayReset(library)
        try rivalsGetARunner(library)
        try streaks(library)
        try sealed(library)
        print("Fair play • 3,000 races home in the order they crossed, guests can't scrap a race, rivals ride, streaks end, answers stay on the television")
    }

    private static func person(_ name: String, host: Bool = false, bot: Bool = false) -> PlayerIdentity {
        PlayerIdentity(id: UUID(), name: name, nounDay: 7, colorHex: 0xffc446, device: host ? .tv : .phone,
                       isHost: host, isBot: bot, isVerified: true, isReady: true)
    }

    /// The audit's fixture: one engine, day 128, the usual seed, a host, nobody cheering, thirty ticks a second, 3,000 races running.
    private static func finishOrder(_ library: StationLibrary) throws {
        let host = person("Television", host: true), players = [host]
        var engine = ArcadeEngine(lessons: library.lessons, today: 128)
        func act(_ action: ArcadeAction) { _ = engine.apply(action, from: host.id, players: players, lessons: library.lessons, today: 128) }
        for race in 1...3000 {
            act(.derbyStartRace)
            var ticks = 0, fanfares = 0
            while engine.derby.phase != .finished {
                fanfares += engine.tickDerby(dt: 1.0 / 30.0, players: players).filter { $0 == .fanfare }.count
                ticks += 1
                try check(ticks < 3000, "race \(race) ends")
            }
            let order = engine.derby.standings
            let times = try order.map { id -> Double in
                guard let time = engine.derby.runners.first(where: { $0.id == id })?.finishSeconds else { throw Failure("race \(race): no time for \(id)") }
                return time
            }
            try check(order.count == ArcadeEngine.derbyFieldSize && Set(order).count == order.count, "race \(race): everybody's placed once")
            try check(zip(times, times.dropFirst()).allSatisfy { $0 <= $1 }, "race \(race): home in the order they crossed: \(times)")
            try check(engine.derby.winnerHorseID == order.first && times.first == times.min() && fanfares == 1, "race \(race): the quickest horse won, once")
            act(.derbyReset)
            try check(engine.derby.phase == .paddock && engine.derby.raceNumber == race + 1, "and the next one's called")
        }
    }

    private static func whoMayReset(_ library: StationLibrary) throws {
        let host = person("Television", host: true), guest = person("Alice"), players = [host, guest]
        var engine = ArcadeEngine(lessons: library.lessons, today: 128, seed: 7)
        func act(_ action: ArcadeAction, _ who: PlayerIdentity) { _ = engine.apply(action, from: who.id, players: players, lessons: library.lessons, today: 128) }
        let horse = engine.derby.runners[2].id
        act(.derbyPickHorse(horse), host)
        act(.derbyReset, guest)
        try check(engine.derby.picks[host.id] == horse && engine.derby.raceNumber == 1, "a guest can't clear the paddock")
        act(.derbyStartRace, guest)
        while engine.derby.phase != .racing { _ = engine.tickDerby(dt: 0.1, players: players) }
        act(.derbyReset, guest)
        try check(engine.derby.phase == .racing && engine.derby.picks[host.id] == horse, "or stop a race everybody's watching")
        while engine.derby.phase != .finished { _ = engine.tickDerby(dt: 0.1, players: players) }
        act(.derbyReset, guest)
        try check(engine.derby.phase == .paddock && engine.derby.raceNumber == 2, "but anybody can ask for the next one")
        act(.derbyPickHorse(engine.derby.runners[0].id), guest)
        act(.derbyReset, host)
        try check(engine.derby.picks.isEmpty && engine.derby.raceNumber == 2, "and the host can always start over")
    }

    private static func rivalsGetARunner(_ library: StationLibrary) throws {
        let host = person("Television", host: true), rivals = (1...7).map { person("Rival \($0)", bot: true) }, players = [host] + rivals
        var engine = ArcadeEngine(lessons: library.lessons, today: 128, seed: 9)
        _ = engine.apply(.derbyStartRace, from: host.id, players: players, lessons: library.lessons, today: 128)
        let runners = Set(engine.derby.runners.map(\.id))
        try check(rivals.allSatisfy { engine.derby.picks[$0.id].map(runners.contains) ?? false } && engine.derby.picks[host.id] == nil, "every rival's on a horse, and nobody chose for you")
        try check(engine.derby.runners.flatMap(\.supporterIDs).sorted { $0.uuidString < $1.uuidString } == rivals.map(\.id).sorted { $0.uuidString < $1.uuidString }, "each of them once")
    }

    private static func streaks(_ library: StationLibrary) throws {
        let alice = person("Alice"), bob = person("Bob"), players = [alice, bob]
        var engine = ArcadeEngine(lessons: library.lessons, today: 128, seed: 11)
        func act(_ action: ArcadeAction, _ who: PlayerIdentity) { _ = engine.apply(action, from: who.id, players: players, lessons: library.lessons, today: 128) }
        func right() throws -> Int { guard let question = engine.quiz.question else { throw Failure("no question") }; return question.correctIndex }
        func next() { _ = engine.apply(.quizNext, from: bob.id, players: players, lessons: library.lessons, today: 128) }
        act(.quizStart, alice)
        act(.quizAnswer(try right()), alice); next(); next()
        try check(engine.quiz.streaks[alice.id] == 1 && engine.quiz.phase == .question, "one right")
        let before = engine.quiz.scores[alice.id] ?? 0
        next(); next()
        try check(engine.quiz.streaks[alice.id] == 0 && engine.quiz.scores[alice.id] == before, "sitting one out ends the run")
        act(.quizAnswer(try right()), alice)
        let gained = (engine.quiz.scores[alice.id] ?? 0) - before
        next()
        try check(engine.quiz.phase == .reveal && (500...1000).contains((engine.quiz.scores[alice.id] ?? 0) - before) && gained == 0, "and the next right answer starts from nothing: \((engine.quiz.scores[alice.id] ?? 0) - before)")
    }

    private static func sealed(_ library: StationLibrary) throws {
        let host = person("Television", host: true), alice = person("Alice"), bob = person("Bob"), players = [host, alice, bob]
        var engine = ArcadeEngine(lessons: library.lessons, today: 128, seed: 13)
        _ = engine.apply(.quizStart, from: host.id, players: players, lessons: library.lessons, today: 128)
        guard let question = engine.quiz.question else { throw Failure("no question") }
        _ = engine.apply(.quizAnswer(question.correctIndex), from: alice.id, players: players, lessons: library.lessons, today: 128)
        let room = RoomInfo(code: "ABCD", pin: "", hostName: "Television", activeGame: .quiz, players: players)
        let whole = engine.snapshot(room: room), hers = whole.sealed(for: alice.id), his = whole.sealed(for: bob.id)
        try check(hers.quiz.answers[alice.id] == question.correctIndex && his.quiz.answers[alice.id] == -1 && his.quiz.answers[bob.id] == nil, "you see your own pick, and only that somebody else has picked")
        try check(hers.quiz.question?.correctIndex == -1 && hers.quiz.question?.explanation == "" && hers.quiz.question?.options == question.options, "the question goes out without its answer")
        let sent = String(decoding: try JSONEncoder().encode(his), as: UTF8.self)
        try check(!sent.contains("\"correctIndex\":\(question.correctIndex)") && (question.explanation.isEmpty || !sent.contains(question.explanation)), "nothing on the wire gives it away")
        _ = engine.apply(.quizNext, from: host.id, players: players, lessons: library.lessons, today: 128)
        let after = engine.snapshot(room: room)
        try check(engine.quiz.phase == .reveal && after.sealed(for: bob.id) == after, "and everybody's told once it's over")
    }
}
