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

/// Footsteps, a lamp, a piano, a glass marimba and an owl. The instruments are the Screening Room's and the tunes are the television's.
@MainActor
final class Sounds {
    let score: Score?
    private let folder: URL
    private var ready: [String: [AVAudioPlayer]] = [:]
    private var tune: AVAudioPlayer?
    private var next: Task<Void, Never>?
    private var foot = 0
    #if os(iOS)
    private var nothing: SystemSoundID = 0
    #endif
    private(set) var on = false

    init(folder: URL) {
        self.folder = folder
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

    /// Whatever was playing before we came in can carry on.
    nonisolated static func handBack() async {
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
        guard on else {
            hush(0.25)
            ready["air"]?.forEach { $0.stop() }
            return
        }
        // A phone call stops it, and nobody starts it again but us.
        guard ready["air"]?.contains(where: \.isPlaying) != true, let air = player("air") else { return }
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
        guard on else { return }
        next = Task { [weak self] in
            if start < 0 { try? await Task.sleep(for: .seconds(-start)) }
            guard !Task.isCancelled, let self, let player = player(name) else { return }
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

    enum Small: String, CaseIterable { case on, off, door, hoot, paper, fold }
    func play(_ small: Small, volume: Float = 1) { strike(small.rawValue, volume: volume) }

    func step(_ volume: Float = 1) {
        foot = (foot + 1) % 4
        strike("step-\(foot)", volume: volume)
    }

    /// One glass note, in tune with whatever's playing. Higher up the wall is higher up the scale.
    func glass(_ tune: String, height: Double, side: Double) {
        guard let scale = score?.glass[tune], !scale.isEmpty else { return }
        let key = scale[min(scale.count - 1, max(0, Int(height * Double(scale.count))))]
        strike("glass-\(key)", volume: 0.9, side: Float(side) * 0.7)
    }

    /// Have the quick ones open already, so they're there the moment they're wanted.
    func warm() {
        for name in ["step-0", "step-1", "step-2", "step-3", "on", "off"] { player(name)?.prepareToPlay() }
    }

    private func strike(_ name: String, volume: Float = 1, side: Float = 0) {
        guard on, let player = player(name) else { return }
        player.currentTime = 0
        player.volume = volume
        player.pan = side
        player.play()
    }

    /// One that's free, or another one.
    private func player(_ name: String) -> AVAudioPlayer? {
        if let free = ready[name]?.first(where: { !$0.isPlaying }) { return free }
        if let all = ready[name], all.count > 3 { return all.first }
        guard let player = try? AVAudioPlayer(contentsOf: folder.appendingPathComponent(name + ".m4a")) else { return nil }
        ready[name, default: []].append(player)
        return player
    }
}
