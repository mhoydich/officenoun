#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// Who's got what. Every phone works it out for itself from the same list, so they all agree and nobody has to ask.
enum Shares {
    /// Everybody with something in their hand, in the order they came in. The television's on the list too, and it hasn't got hands.
    static func phones(_ players: [PlayerIdentity]) -> [PlayerIdentity] { players.filter { !$0.isHost && !$0.isBot } }

    /// Your bells, lowest first. The television keeps some for itself, and if nobody's got its remote the tune would never be finished, so those are dealt out as well.
    static func bells(for you: UUID, among players: [PlayerIdentity]) -> [Int] {
        var dealt = ArcadeEngine.bellAssignments(for: players)
        let hands = phones(players).map(\.id).sorted { ($0.uuidString) < ($1.uuidString) }
        guard hands.contains(you) else { return [] }
        let spare = Set(0..<ArcadeEngine.bellCount).subtracting(hands.flatMap { dealt[$0] ?? [] })
        for bell in spare.sorted() {
            guard let next = hands.min(by: { (dealt[$0]?.count ?? 0) < (dealt[$1]?.count ?? 0) }) else { break }
            dealt[next, default: []].append(bell)
        }
        return (dealt[you] ?? []).sorted()
    }

    /// A different one each, until there are more of you than there are instruments.
    static func instrument(for you: UUID, among players: [PlayerIdentity]) -> Instrument {
        let place = phones(players).firstIndex { $0.id == you } ?? 0, all = Instrument.allCases
        return all[place % all.count]
    }

    /// Whoever's been here longest does the things that only want doing once.
    static func first(_ you: UUID, among players: [PlayerIdentity]) -> Bool { phones(players).first?.id == you }
}

/// What you play in the jam. The first is the one that's most fun on your own.
enum Instrument: Int, CaseIterable, Sendable {
    case marimba, bass, drums, bell, lead

    var name: String {
        switch self {
        case .marimba: "marimba"
        case .bass: "bass"
        case .drums: "drums"
        case .bell: "bells"
        case .lead: "lead"
        }
    }
    var next: Instrument { Self(rawValue: rawValue + 1) ?? .marimba }

    struct Bar: Equatable, Sendable {
        /// What the television calls it.
        let voice: Int, note: Int
        let name: String
    }

    /// What's under your fingers, lowest first. The television's second octave starts before its first one's finished, so they're put in order here.
    func bars(_ scale: JamScale, most: Int = 10) -> [Bar] {
        if self == .drums { return [(0, "kick"), (3, "tom"), (1, "snare"), (4, "clap"), (2, "hi-hat")].map { Bar(voice: ArcadeEngine.jamDrumVoiceBase + $0, note: 0, name: $1) } }
        var pitches: [Int: Int] = [:]
        for note in (0..<16).reversed() { pitches[ArcadeEngine.midi(for: note, scale: scale)] = note }
        let all = pitches.sorted { $0.key < $1.key }, some = self == .bell || self == .lead ? all.suffix(most) : all.prefix(most)
        return some.map { pitch, note in
            // Anything over sixteen is a note by its number, which is how to get a bass down where a bass goes.
            Bar(voice: voice, note: self == .bass ? pitch - 12 : note, name: JamScale.name(self == .bass ? pitch - 12 : pitch))
        }
    }

    private var voice: Int {
        switch self {
        case .bell: 0
        case .lead: 1
        case .bass: 2
        case .marimba: 3
        case .drums: ArcadeEngine.jamDrumVoiceBase
        }
    }
}
#endif
