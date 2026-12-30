import AVFoundation
import os

/// The notes in each tune, written down when it was made, so the lamp can keep time with it.
struct Score: Decodable, Sendable {
    struct Note: Decodable, Sendable {
        let at: Double
        let strength: Double
        let key: Int
        init(from decoder: Decoder) throws {
            var row = try decoder.unkeyedContainer()
            at = try row.decode(Double.self)
            strength = try row.decode(Double.self)
            key = try row.decode(Int.self)
        }
    }
    /// `frog`, and then `frog-2` and `frog-3` if there are any.
    let tunes: [String: [Note]]
    /// The glass notes that go with each tune, low to high.
    let glass: [String: [Int]]
}

/// What the museum sounds like: footsteps, a lamp, an owl, glass, and a tune for every picture. All but the glass is made by the scripts in Tools/Sounds.
@MainActor
final class Sounds {
    let score: Score?
    private let folder: URL
    /// Everything short. The tunes and the air in the room are too long to have open all at once.
    private let band: Band
    private var air: AVAudioPlayer?
    private var tune: AVAudioPlayer?
    private var next: Task<Void, Never>?
    private var rest: Task<Void, Never>?
    #if os(iOS)
    private var nothing: SystemSoundID = 0
    #endif
    private(set) var on = false

    init(folder: URL) {
        self.folder = folder
        band = Band(folder: folder)
        score = (try? Data(contentsOf: folder.appendingPathComponent("Score.json"))).flatMap { try? JSONDecoder().decode(Score.self, from: $0) }
    }

    /// Somebody else's music comes first, unless ours was asked for.
    static var quietPlease: Bool {
        #if os(iOS)
        AVAudioSession.sharedInstance().secondaryAudioShouldBeSilencedHint
        #else
        false
        #endif
    }

    /// Whatever was playing before we came in can carry on. Ours has to have stopped first.
    func handBack() async {
        band.stop()
        await Self.letGo()
    }
    private nonisolated static func letGo() async {
        #if os(iOS)
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        #endif
    }

    /// The phone won't say which way its ring switch is. But a sound it isn't going to play is over as soon as it starts, so try a quarter of a second of nothing.
    /// It's a guess, so don't build anything on it that a wrong one would spoil.
    func hushed() async -> Bool {
        #if os(iOS)
        if nothing == 0, AudioServicesCreateSystemSoundID(folder.appendingPathComponent("nothing.wav") as CFURL, &nothing) != kAudioServicesNoError { return false }
        let over = OSAllocatedUnfairLock(initialState: false)
        AudioServicesPlaySystemSoundWithCompletion(nothing) { @Sendable in over.withLock { $0 = true } }
        try? await Task.sleep(for: .milliseconds(100))
        return over.withLock { $0 }
        #else
        return false
        #endif
    }

    /// Left to itself it minds the ring switch, like a game does. Asked for by hand, the ring switch doesn't get a say.
    func turn(on: Bool, asked: Bool) {
        #if os(iOS)
        if on { try? AVAudioSession.sharedInstance().setCategory(asked ? .playback : .ambient, options: .mixWithOthers) }
        #endif
        self.on = on
        rest?.cancel()
        guard on else {
            hush(0.25)
            air?.stop()
            // The door you went out by gets to shut behind you.
            rest = Task { [band] in
                try? await Task.sleep(for: .seconds(3))
                if !Task.isCancelled { band.stop() }
            }
            return
        }
        // A phone call stops all of it, and nobody starts it again but us.
        band.start()
        band.carryOn()
        if air == nil { air = try? AVAudioPlayer(contentsOf: folder.appendingPathComponent("air.wav")) }
        guard let air, !air.isPlaying else { return }
        air.numberOfLoops = -1
        air.volume = 0
        air.play()
        air.setVolume(1, fadeDuration: 2)
    }

    /// Some kinds of picture have two or three tunes, and they take turns, so a room full of frogs isn't the same one all the way along.
    func tune(for kind: Picture.Kind, turn: Int) -> String {
        let more = (2...9).lazy.map { "\(kind.rawValue)-\($0)" }.prefix { self.score?.tunes[$0] != nil }
        return ([kind.rawValue] + more)[Round.wrap(turn, more.count + 1)]
    }

    /// A tune goes with a picture. Come in halfway and it's halfway through.
    func play(_ name: String, from start: TimeInterval) {
        hush(0.3)
        guard on, let player = try? AVAudioPlayer(contentsOf: folder.appendingPathComponent(name + ".m4a")) else { return }
        player.prepareToPlay()
        next = Task { [weak self] in
            if start < 0 { try? await Task.sleep(for: .seconds(-start)) }
            guard !Task.isCancelled, let self else { return }
            player.currentTime = max(0, start)
            player.volume = start > 0.5 ? 0 : 1
            player.play()
            if start > 0.5 { player.setVolume(1, fadeDuration: 0.8) }
            tune = player
        }
    }

    func hush(_ time: TimeInterval) {
        next?.cancel()
        guard let going = tune else { return }
        tune = nil
        going.setVolume(0, fadeDuration: time)
        Task {
            try? await Task.sleep(for: .seconds(time + 0.05))
            if going !== tune { going.stop() }
        }
    }

    func play(_ small: Small, volume: Float = 1, after delay: TimeInterval = 0) {
        if on { band.play(small, volume, after: delay) }
    }

    /// One glass note, in tune with whatever's playing. Higher up the wall is higher up the scale.
    func glass(_ tune: String, height: Double, side: Double) {
        guard on, let scale = score?.glass[tune], !scale.isEmpty else { return }
        let key = scale[min(scale.count - 1, max(0, Int(height * Double(scale.count))))]
        band.glass(Double(key), 0.9, side: Float(side) * 0.7)
    }

    /// Have them open already, so they're there the moment they're wanted.
    func warm() {
        let house: [Small] = [.on, .off, .step, .door, .hoot, .paper, .fold, .knock]
        Task { await band.open(house.flatMap(\.files)) }
    }
}
