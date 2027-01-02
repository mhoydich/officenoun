#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// What's just happened on the television that a light in somebody's hand ought to know about.
enum Spark: Equatable, Sendable {
    /// Somebody's put another game on.
    case game
    /// Three, two, one, and they're off.
    case knock(Int), gate
    /// Yours has found another gear, or got its nose in front.
    case surge, front
    /// He's home, and where he came.
    case home(Int)
    /// A bell, and then what came of it: your turn, all of it right, or not quite.
    case bell(Int), yours, lovely, oops
    /// The beat, and what somebody else has just played, from nought at the bottom to one at the top.
    case beat, note(by: UUID, high: Double)
    /// A question, not long left to answer it, and whether you had.
    case question, hurry(Int), right, wrong
    /// All the questions there are, and where you came.
    case podium(Int)
}

/// Keeps an eye on the television and says what's changed. It only ever hears about how things are, never about what's happened.
struct Watch: Sendable {
    private var before: ArcadeWorldSnapshot?
    private var heard: Set<UUID> = []
    /// How your horse is going, next to everybody else's. It wobbles, so it's smoothed.
    private var pull = 1.0
    private var surging = false, leading = false

    mutating func see(_ now: ArcadeWorldSnapshot, as you: UUID) -> [Spark] {
        defer { before = now }
        let notes = Set(now.jam.recentNotes.map(\.id)), played = now.jam.recentNotes.filter { !heard.contains($0.id) }
        heard = notes
        // Whatever happened before you came in isn't news.
        guard let before else { return [] }
        guard before.room.activeGame == now.room.activeGame else {
            (surging, leading, pull) = (false, false, 1)
            return [.game]
        }
        switch now.room.activeGame {
        case .derby: return derby(before.derby, now.derby, you)
        case .jam:
            let beat = before.jam.currentStep != now.jam.currentStep && now.jam.currentStep.isMultiple(of: 4) && now.jam.isPlaying
            return (beat ? [.beat] : []) + played.filter { $0.playerID != you }.map { .note(by: $0.playerID, high: Self.high($0)) }
        case .bells: return bells(before.bells, now.bells)
        case .quiz: return quiz(before, now, you)
        }
    }

    private mutating func derby(_ before: DerbySnapshot, _ now: DerbySnapshot, _ you: UUID) -> [Spark] {
        if now.phase == .countdown, before.phase != .countdown || before.countdown != now.countdown { return [.knock(min(3, max(1, now.countdown)))] }
        var sparks: [Spark] = []
        if now.phase == .racing, before.phase != .racing {
            (surging, leading, pull) = (false, false, 1)
            sparks.append(.gate)
        }
        guard let horse = now.picks[you], let runner = now.runners.first(where: { $0.id == horse }) else { return sparks }
        if runner.finishSeconds != nil, now.phase == .racing || now.phase == .finished {
            let was = before.runners.first { $0.id == horse }
            if was?.finishSeconds == nil, case .home(_, let place, _) = Part.derby(now, [], you) { sparks.append(.home(place)) }
            return sparks
        }
        guard now.phase == .racing, now.elapsed > 0.6 else { return sparks }
        let others = now.runners.filter { $0.id != horse && $0.finishSeconds == nil }
        guard !others.isEmpty else { return sparks }
        let pace = others.reduce(0) { $0 + $1.speed } / Double(others.count), gone = min(0.25, max(0, now.elapsed - before.elapsed))
        if pace > 0 { pull += (runner.speed / pace - pull) * (1 - exp(-gone / 0.25)) }
        if !surging, pull > 1.05 { surging = true; sparks.append(.surge) } else if surging, pull < 1.01 { surging = false }
        // By a nose doesn't count until it's a nose and a bit, or they'd be swapping all the way round.
        let ahead = runner.progress - (others.map(\.progress).max() ?? 0)
        if !leading, ahead > 0.008 { leading = true; sparks.append(.front) } else if leading, ahead < -0.008 { leading = false }
        return sparks
    }

    private func bells(_ before: BellChoirSnapshot, _ now: BellChoirSnapshot) -> [Spark] {
        var sparks: [Spark] = []
        if let bell = now.highlightedBell, before.highlightedBell != bell || now.entered.count > before.entered.count { sparks.append(.bell(bell)) }
        guard before.phase != now.phase else { return sparks }
        switch now.phase {
        case .playing: sparks.append(.yours)
        case .celebrating: sparks.append(.lovely)
        case .missed: sparks.append(.oops)
        case .idle, .listening: break
        }
        return sparks
    }

    private func quiz(_ before: ArcadeWorldSnapshot, _ now: ArcadeWorldSnapshot, _ you: UUID) -> [Spark] {
        let was = before.quiz, quiz = now.quiz
        switch quiz.phase {
        case .question where was.phase != .question || was.roundIndex != quiz.roundIndex: return [.question]
        case .question where quiz.secondsRemaining != was.secondsRemaining && (1...3).contains(quiz.secondsRemaining) && quiz.answers[you] == nil: return [.hurry(quiz.secondsRemaining)]
        case .reveal where was.phase != .reveal: return [quiz.answers[you] != nil && quiz.answers[you] == quiz.question?.correctIndex ? .right : .wrong]
        case .podium where was.phase != .podium:
            if case .podium(let place, _) = Part(now, you: you) { return [.podium(place)] }
            return []
        default: return []
        }
    }

    private static func high(_ note: JamNoteEvent) -> Double {
        if note.voice >= ArcadeEngine.jamDrumVoiceBase { return Double(note.voice - ArcadeEngine.jamDrumVoiceBase) / 4 }
        return min(1, max(0, Double(ArcadeEngine.midi(for: note.note, scale: .pentatonic) - 48) / 40))
    }
}
#endif
