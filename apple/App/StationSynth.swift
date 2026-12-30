import Combine
import Foundation

/// The door everybody knocks on when the television ought to make a sound.
/// What that sounds like is worked out in `HouseBand`, and what plays it is the phone's own `Band`.
@MainActor
final class StationSynth: ObservableObject {
    static let shared = StationSynth()

    @Published var isMuted = false { didSet { settle() } }
    /// Whether the games are what's on. If there's a channel on instead, or the guide, nobody wants to hear them.
    var isUp = false { didSet { settle() } }

    private let folders: [URL], seed: UInt64
    private lazy var house = {
        let house = HouseBand(Band(folders: folders, most: 64, level: HouseSound.level), in: folders, seed: seed)
        house.quiet = isMuted || !isUp
        return house
    }()
    private let offline = ProcessInfo.processInfo.environment["OFFICE_OFFLINE_TEST"] == "1"
    private var opening: Task<Void, Never>?, breathing: Task<Void, Never>?
    private var tried: ContinuousClock.Instant?
    private var coming: AnyCancellable?

    /// The television's own sounds, and then the phone's. Anything in `first` is there to be tried out, and it's instead of theirs. The same seed's the same evening.
    init(resources: URL? = Bundle.main.resourceURL, first: [URL] = [], seed: UInt64 = .random(in: .min ... .max)) {
        self.seed = seed
        folders = first + ["Station", "Phone"].compactMap { resources?.appendingPathComponent($0, isDirectory: true).appendingPathComponent("Sounds", isDirectory: true) }
    }

    /// Nothing in a test or a film ever opens a speaker. If it wants the sound it sets `Band.byHand`, and pulls it out itself.
    private var isAllowed: Bool {
        #if STATION_RENDER
        false
        #else
        Band.byHand != nil || !offline
        #endif
    }

    // MARK: What the games tell it

    /// How things are now, and what's just happened. `who` did it, or else the clock did, and then it's when that was due.
    func hear(_ cues: [ArcadeSoundCue], by who: UUID? = nil, due: ContinuousClock.Instant? = nil, in world: ArcadeWorldSnapshot, game: ArcadeGameID?) {
        guard isAllowed else { return }
        wake()
        house.hear(cues, by: who, due: due, in: world, game: game)
    }

    /// Everybody who's in, and whether anybody else can be.
    func room(_ people: [PlayerIdentity], open: Bool) {
        guard isAllowed else { return }
        if open { wake() }
        house.room(people, open: open)
    }

    /// From now on it knows who comes and goes.
    func follow(_ party: PartyRoom) {
        coming = party.$players.combineLatest(party.$role).sink { [weak self] people, role in self?.room(people, open: role == .host) }
    }

    /// Everything's been opened, so nothing's going to be missing.
    func ready() async {
        guard isAllowed else { return }
        wake()
        await opening?.value
    }

    /// Once a second, it sees whether there's anything to put on next door. By hand, somebody else has to say when a second's gone.
    func breathe() async { if isAllowed { await house.breathe() } }

    /// It all stops, and there's nothing left to come.
    func stopAll() { if isAllowed { house.stop() } }

    // MARK: One at a time

    func playDrum(_ track: Int, velocity: Double = 0.85) { play { $0.tone(.drum(track, velocity)) } }
    func playNote(voice: Int, midi: Int, velocity: Double = 0.8) { play { $0.tone(.note(voice, midi, velocity)) } }
    func playBell(_ index: Int) { play { if HouseSound.list[.desk]!.files.indices.contains(index) { $0.play(.desk, index) } } }
    func playGateBell() { play { $0.play(.gate) } }
    func playHoof(intensity: Double = 0.5) { play { $0.play(.gallop, loud: intensity) } }
    func playFanfare() { play { $0.play(.podium) } }
    func playQuizTick(correct: Bool) { play { $0.play(correct ? .right : .wrong) } }

    private func play(_ something: (HouseBand) -> Void) {
        guard isAllowed else { return }
        wake()
        something(house)
    }

    // MARK: Being on, and not

    private func settle() {
        guard isAllowed else { return }
        house.quiet = isMuted || !isUp
        guard house.quiet else { return wake() }
        breathing?.cancel()
        (breathing, tried) = (nil, nil)
        // Once it's died away there's no need to keep the sound card up.
        Task { [weak self] in
            try? await Task.sleep(for: .milliseconds(300))
            if let house = self?.house, house.quiet { house.band.stop() }
        }
    }

    /// Everything's opened somewhere else before it's wanted. And if something outside has stopped the sound, it's started again.
    private func wake() {
        guard !isMuted, isUp else { return }
        if opening == nil { opening = Task { [house] in await house.ready() } }
        if breathing == nil, Band.byHand == nil {
            breathing = Task { [weak self] in
                while !Task.isCancelled {
                    do { try await Task.sleep(for: .seconds(1)) } catch { return }
                    await self?.house.breathe()
                }
            }
        }
        // There might be nothing to play it through. That's worth asking about again, but not thirty times a second.
        guard !house.band.isGoing, tried.map({ .now - $0 > .seconds(1) }) ?? true else { return }
        tried = .now
        house.band.insist()
    }
}
