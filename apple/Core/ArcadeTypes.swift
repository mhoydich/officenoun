#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// Games available in the Office Noun Living Room Arcade.
enum ArcadeGameID: String, CaseIterable, Identifiable, Codable, Sendable {
    case derby
    case jam
    case bells
    case quiz

    var id: String { rawValue }

    var title: String {
        switch self {
        case .derby: "Sunset Downs"
        case .jam: "El Segundo Jam"
        case .bells: "Desk Bell Choir"
        case .quiz: "Office Blitz"
        }
    }

    var subtitle: String {
        switch self {
        case .derby: "Horse racing with Noun jockeys"
        case .jam: "Collaborative beat & synth room"
        case .bells: "Cooperative melody & rhythm"
        case .quiz: "El Segundo & Nouns party trivia"
        }
    }

    var badge: String {
        switch self {
        case .derby: "1–8 PLAYERS · RACE"
        case .jam: "1–8 PLAYERS · MUSIC"
        case .bells: "1–8 PLAYERS · CO-OP"
        case .quiz: "1–8 PLAYERS · TRIVIA"
        }
    }

    var systemImage: String {
        switch self {
        case .derby: "flag.checkered"
        case .jam: "pianokeys"
        case .bells: "bell.and.waves.left.and.right"
        case .quiz: "sparkles"
        }
    }

    var accentHex: UInt32 {
        switch self {
        case .derby: 0xffc446
        case .jam: 0x81ddc7
        case .bells: 0xff704e
        case .quiz: 0xb8b8ef
        }
    }
}

enum DeviceKind: String, Codable, Equatable, Sendable {
    case phone, pad, tv, mac

    static var current: DeviceKind {
        #if os(tvOS)
        .tv
        #elseif os(macOS)
        .mac
        #else
        .phone
        #endif
    }

    var symbol: String {
        switch self {
        case .phone: "iphone"
        case .pad: "ipad"
        case .tv: "appletv"
        case .mac: "laptopcomputer"
        }
    }
}

struct PlayerIdentity: Identifiable, Codable, Equatable, Hashable, Sendable {
    let id: UUID
    var name: String
    var nounDay: Int
    var colorHex: UInt32
    var device: DeviceKind
    var isHost: Bool
    var isBot: Bool
    var isVerified: Bool
    var isReady: Bool

    static let palette: [UInt32] = [
        0xffc446, 0x81ddc7, 0xff704e, 0xb8b8ef, 0x82baf2, 0xff9fb0, 0x9de07c, 0xffe08a
    ]

    static func sanitizedName(_ raw: String, fallback: String = "Colleague") -> String {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleaned = String(trimmed.unicodeScalars.filter { !CharacterSet.controlCharacters.contains($0) }.prefix(18))
        return cleaned.isEmpty ? fallback : cleaned
    }
}

struct RoomInfo: Codable, Equatable, Sendable {
    let code: String
    let pin: String
    let hostName: String
    let activeGame: ArcadeGameID
    let players: [PlayerIdentity]

    var joinURL: URL? {
        URL(string: "officenoun://join/\(code)/\(pin)")
    }

    var verifiedCount: Int {
        players.filter { $0.isVerified && !$0.isBot }.count
    }
}

/// Discovered nearby TV / Mac host advertised over Bonjour (`_officenoun._tcp`).
struct DiscoveredHost: Identifiable, Equatable, Hashable, Sendable {
    let id: String
    let serviceName: String
    let roomCode: String
    let hostName: String
}

/// Unified action sent from a phone controller (or local couch controls) to the room host.
enum ArcadeAction: Codable, Equatable, Sendable {
    case selectGame(ArcadeGameID)
    case setReady(Bool)
    case updateAvatar(name: String, nounDay: Int)

    // Sunset Downs (Horse Racing)
    case derbyPickHorse(Int)
    case derbyStartRace
    case derbyCheer(Double)
    case derbyReset

    // El Segundo Jam (Collaborative Music)
    case jamToggleStep(track: Int, step: Int)
    case jamPlayNote(voice: Int, note: Int, velocity: Double)
    case jamSetTempo(Int)
    case jamSetScale(Int)
    case jamLoadPreset(Int)
    case jamClear
    case jamTogglePlay

    // Desk Bell Choir (Cooperative Music)
    case bellStart
    case bellRing(Int)

    // Office Blitz (Trivia)
    case quizStart
    case quizAnswer(Int)
    case quizNext
}

// MARK: - Serializable Game Snapshots (Broadcast Host -> All Paired Phones)

struct DerbyRunnerState: Identifiable, Codable, Equatable, Sendable {
    let id: Int // 0..<12 index into RaceHorse.catalog
    let lane: Int
    let jockeyDay: Int
    var progress: Double // 0.0 ... 1.0
    var speed: Double
    var strideFrame: Int
    var cheerEnergy: Double // 0.0 ... 1.0
    var finishSeconds: Double?
    var supporterIDs: [UUID]
}

struct DerbySnapshot: Codable, Equatable, Sendable {
    enum Phase: String, Codable, Equatable, Sendable { case paddock, countdown, racing, finished }
    var raceNumber: Int
    var phase: Phase
    var countdown: Int
    var elapsed: Double
    var callout: String
    var runners: [DerbyRunnerState]
    var picks: [UUID: Int] // playerID -> horse catalog id
    var winnerHorseID: Int?
    var standings: [Int] // ordered horse catalog ids
}

struct JamNoteEvent: Identifiable, Codable, Equatable, Sendable {
    let id: UUID
    let playerID: UUID
    let voice: Int
    let note: Int
    let timestamp: Double
}

struct JamSnapshot: Codable, Equatable, Sendable {
    var isPlaying: Bool
    var bpm: Int
    var scaleIndex: Int
    var currentStep: Int
    var steps: [[Bool]] // 5 tracks x 16 steps
    var stepAuthors: [[UUID?]] // 5 tracks x 16 steps
    var recentNotes: [JamNoteEvent]
}

struct BellChoirSnapshot: Codable, Equatable, Sendable {
    enum Phase: String, Codable, Equatable, Sendable { case idle, listening, playing, celebrating, missed }
    var phase: Phase
    var round: Int
    var streak: Int
    var bestStreak: Int
    var sequence: [Int]
    var entered: [Int]
    var highlightedBell: Int?
    var lastRingerID: UUID?
    var bellAssignments: [UUID: [Int]] // which bells each phone highlights
    var message: String
}

struct QuizQuestion: Identifiable, Codable, Equatable, Sendable {
    let id: String
    let category: String
    let prompt: String
    let options: [String]
    let correctIndex: Int
    let explanation: String
    let lessonCard: String?
    let nounDay: Int?
}

struct QuizSnapshot: Codable, Equatable, Sendable {
    enum Phase: String, Codable, Equatable, Sendable { case lobby, question, reveal, podium }
    var phase: Phase
    var roundIndex: Int
    var totalRounds: Int
    var question: QuizQuestion?
    var secondsRemaining: Int
    var answers: [UUID: Int]
    var scores: [UUID: Int]
    var streaks: [UUID: Int]
}

struct ArcadeWorldSnapshot: Codable, Equatable, Sendable {
    var room: RoomInfo
    var derby: DerbySnapshot
    var jam: JamSnapshot
    var bells: BellChoirSnapshot
    var quiz: QuizSnapshot
}

extension ArcadeWorldSnapshot {
    /// What one phone is sent. While a question's open it doesn't get the answer or what anybody else picked, only that they have:
    /// the television knows both, and a phone that's told could be made to say.
    func sealed(for viewer: UUID) -> ArcadeWorldSnapshot {
        guard quiz.phase == .question, let question = quiz.question else { return self }
        var copy = self
        copy.quiz.question = QuizQuestion(id: question.id, category: question.category, prompt: question.prompt, options: question.options,
                                          correctIndex: -1, explanation: "", lessonCard: question.lessonCard, nounDay: question.nounDay)
        for player in quiz.answers.keys where player != viewer { copy.quiz.answers[player] = -1 }
        return copy
    }
}
#endif
