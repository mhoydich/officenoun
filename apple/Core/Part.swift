#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// What your part in it is, this minute. It's worked out from the television's world and who you are, and nothing else,
/// so a phone that's only just walked in shows what it would have if it had been there all night.
enum Part: Equatable, Sendable {
    struct Stall: Equatable, Identifiable, Sendable {
        let horse: Int
        /// The colours of everybody else who's behind him.
        let others: [UInt32]
        var id: Int { horse }
    }
    enum Bells: Equatable, Sendable { case quiet, listen, ring, lovely, oops }
    struct Plates: Equatable, Sendable {
        let round: Int
        let answers: [String]
        /// The one you chose, and, once everybody's allowed to know, the one it was.
        let yours: Int?, right: Int?

        /// Yours goes on as soon as you've touched it. Once everybody's been told, it only counts if the television got it in time.
        func yours(touched: Int?) -> Int? { yours ?? (right == nil ? touched : nil) }
    }

    /// Six to choose from. If they're already in the gate, there's a moment left to choose.
    case stable([Stall], count: Int?)
    /// He's yours, and anybody can say they're off.
    case paddock(Stall)
    /// Three, two, one.
    case gate(horse: Int, count: Int)
    case race(horse: Int)
    /// He's home, and where he came. It's over when they all are.
    case home(horse: Int, place: Int, over: Bool)
    /// They're running, or they've run, and none of them's yours.
    case rail(winner: Int?, over: Bool)
    case glass
    case bells([Int], Bells)
    /// Nobody's asked anything yet.
    case quiz
    case plates(Plates)
    case podium(place: Int, of: Int)
    /// There's nothing here for a hand to do.
    case nothing

    init(_ world: ArcadeWorldSnapshot, you: UUID) {
        switch world.room.activeGame {
        case .derby: self = Self.derby(world.derby, world.room.players, you)
        case .jam: self = .glass
        case .bells: self = Self.bells(world.bells, world.room.players, you)
        case .quiz: self = Self.quiz(world.quiz, world.room.players, you)
        }
    }

    // MARK: Sunset Downs

    static func derby(_ race: DerbySnapshot, _ players: [PlayerIdentity], _ you: UUID) -> Part {
        let stalls = race.runners.map { runner in
            Stall(horse: runner.id, others: players.filter { $0.id != you && race.picks[$0.id] == runner.id }.map(\.colorHex))
        }
        let mine = stalls.first { $0.horse == race.picks[you] }
        switch race.phase {
        case .paddock: return mine.map(Part.paddock) ?? (stalls.isEmpty ? .nothing : .stable(stalls, count: nil))
        case .countdown:
            let count = min(3, max(1, race.countdown))
            return mine.map { .gate(horse: $0.horse, count: count) } ?? (stalls.isEmpty ? .nothing : .stable(stalls, count: count))
        case .racing, .finished:
            let over = race.phase == .finished
            guard let mine, let runner = race.runners.first(where: { $0.id == mine.horse }) else { return .rail(winner: race.winnerHorseID, over: over) }
            guard over || runner.finishSeconds != nil else { return .race(horse: mine.horse) }
            return .home(horse: mine.horse, place: place(runner, race), over: over)
        }
    }

    /// Where he came. If the list's got lost on the way, it's by who's furthest along.
    private static func place(_ runner: DerbyRunnerState, _ race: DerbySnapshot) -> Int {
        if let place = race.standings.firstIndex(of: runner.id) { return place + 1 }
        return race.runners.count { $0.id != runner.id && $0.progress > runner.progress } + 1
    }

    // MARK: Desk Bell Choir

    private static func bells(_ choir: BellChoirSnapshot, _ players: [PlayerIdentity], _ you: UUID) -> Part {
        let yours = Shares.bells(for: you, among: players)
        guard !yours.isEmpty else { return .nothing }
        return switch choir.phase {
        case .idle: .bells(yours, .quiet)
        case .listening: .bells(yours, .listen)
        case .playing: .bells(yours, .ring)
        case .celebrating: .bells(yours, .lovely)
        case .missed: .bells(yours, .oops)
        }
    }

    // MARK: Office Blitz

    private static func quiz(_ quiz: QuizSnapshot, _ players: [PlayerIdentity], _ you: UUID) -> Part {
        switch quiz.phase {
        case .lobby: return .quiz
        case .question, .reveal:
            guard let question = quiz.question, !question.options.isEmpty else { return .nothing }
            // The television sends the answer along with the question. It stays in here until everybody can see it.
            return .plates(Plates(round: quiz.roundIndex, answers: Array(question.options.prefix(4)), yours: quiz.answers[you], right: quiz.phase == .reveal ? question.correctIndex : nil))
        case .podium:
            let everybody = quiz.playing(players), points = quiz.scores[you] ?? 0
            return .podium(place: everybody.count { $0.id != you && (quiz.scores[$0.id] ?? 0) > points } + 1, of: max(1, everybody.count))
        }
    }

    // MARK: What there is to press

    /// What the button would say, and what it would do. There isn't always one.
    var button: (says: String, does: ArcadeAction)? {
        switch self {
        case .paddock: ("they’re off", .derbyStartRace)
        case .home(_, _, over: true), .rail(_, over: true): ("again", .derbyReset)
        case .bells(_, .quiet): ("play us a tune", .bellStart)
        case .quiz: ("ask us something", .quizStart)
        case .podium: ("again", .quizStart)
        default: nil
        }
    }

    /// Both hands are busy, so there's nothing on the phone to press by accident.
    var busy: Bool {
        switch self {
        case .gate, .race: true
        default: false
        }
    }
}

extension QuizSnapshot {
    /// The television's down as playing, but it only counts if somebody's been answering for it.
    func playing(_ players: [PlayerIdentity]) -> [PlayerIdentity] { players.filter { !$0.isBot && (!$0.isHost || streaks[$0.id] != nil) } }
}

extension ArcadeWorldSnapshot {
    /// How long the television can go without saying anything before something's wrong. When nothing's running it's got nothing to say, however long it is.
    var patience: TimeInterval? {
        switch room.activeGame {
        case .derby: derby.phase == .countdown || derby.phase == .racing ? 2.5 : nil
        case .jam: jam.isPlaying ? 3 : nil
        case .bells: bells.phase == .idle || bells.phase == .playing ? nil : 3
        case .quiz: quiz.phase == .question || quiz.phase == .reveal ? 4 : nil
        }
    }
}
#endif
