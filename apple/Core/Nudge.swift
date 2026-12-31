#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// Once every phone's answered there's nobody left to wait for, but the television's down as playing, so it waits for itself.
/// Whoever's phone has been here longest gives it a nudge. Once, because a second one would skip the answer.
struct Nudge: Sendable {
    private var asked: String?
    private var since: TimeInterval?

    mutating func due(_ world: ArcadeWorldSnapshot, you: UUID, at time: TimeInterval) -> Bool {
        let quiz = world.quiz, players = world.room.players, phones = Shares.phones(players)
        guard world.room.activeGame == .quiz, quiz.phase == .question, let question = quiz.question else { (asked, since) = (nil, nil); return false }
        let this = "\(quiz.roundIndex) \(question.id)", host = players.first(where: \.isHost)
        // Somebody might be playing with the remote. If they've ever answered, they get as long as anybody.
        guard asked != this, Shares.first(you, among: players), quiz.secondsRemaining > 1, phones.allSatisfy({ quiz.answers[$0.id] != nil }),
              host.map({ quiz.answers[$0.id] == nil && quiz.streaks[$0.id] == nil }) ?? false else { since = nil; return false }
        let began = since ?? time
        since = began
        guard time - began >= (quiz.roundIndex == 0 ? 4 : 1) else { return false }
        (asked, since) = (this, nil)
        return true
    }
}
#endif
