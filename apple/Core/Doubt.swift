#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

extension ArcadeWorldSnapshot {
    /// As much of it as a phone should believe. Anything on the same Wi-Fi can say it's a television, and after that it can say whatever it likes.
    var believable: ArcadeWorldSnapshot {
        var it = self, known: Set<Int> = []
        // Half a dozen horses, all of them ours, and never the same one twice.
        it.derby.runners = Array(derby.runners.filter { RaceHorse.catalog.indices.contains($0.id) && known.insert($0.id).inserted }.prefix(ArcadeEngine.derbyFieldSize))
        it.derby.raceNumber = max(0, derby.raceNumber)
        it.derby.winnerHorseID = derby.winnerHorseID.flatMap { RaceHorse.catalog.indices.contains($0) ? $0 : nil }
        it.jam.recentNotes = jam.recentNotes.filter { (0..<ArcadeEngine.jamDrumVoiceBase + 5).contains($0.voice) }.suffix(32)
        it.bells.highlightedBell = bells.highlightedBell.flatMap { (0..<ArcadeEngine.bellCount).contains($0) ? $0 : nil }
        it.quiz.roundIndex = max(0, quiz.roundIndex)
        // All that's wanted of a question is what goes on the plates, and what it was, for anybody who's having it read out.
        it.quiz.question = quiz.question.map { QuizQuestion(id: String($0.id.prefix(80)), category: "", prompt: String($0.prompt.prefix(400)), options: $0.options.prefix(4).map { String($0.prefix(80)) }, correctIndex: $0.correctIndex, explanation: "", lessonCard: nil, nounDay: nil) }
        return it
    }
}
#endif
