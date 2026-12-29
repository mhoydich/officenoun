import Foundation

/// What happens at each of the six doors, as stage directions: by when, where he is, and how he got there.
struct Play: Sendable {
    /// How he gets somewhere: at one speed, faster and faster, or fast and then not.
    enum Pace: Sendable { case steady, gathers, settles }

    /// By this time he's here, and this is what he was doing on the way.
    struct Step: Sendable {
        let by: Double, x: Double
        var doing = Doors.Scene.Doing.standing
        var place = Doors.Scene.Place.front
        var back = false
        var up = 0.0
        /// How high he goes on the way, if he's off the ground for it.
        var arc = 0.0
        var wide = 1.0, tall = 1.0
        var pace = Pace.steady
    }
    /// By this time the door's this open, or been round this many times.
    struct Swing: Sendable {
        let by: Double, to: Double
        var pace = Pace.steady
    }

    let steps: [Step]
    let swings: [Swing]
    let cues: [(at: Double, cue: Doors.Cue, much: Double)]
    /// When somebody has hold of the door, or has hit it.
    var shakes: [Double] = []
    /// The two moments that tell it best, for anybody who's asked for less motion, and what you hear between them.
    let poses: [Double]
    var main: Doors.Cue?
    /// The door goes by the clock on the wall, and not by any of this.
    var byClock = false

    var long: Double { max(steps.last?.by ?? 0, swings.last?.by ?? 0) }

    func scene(_ time: Double, clock now: Double) -> Doors.Scene {
        var scene = Doors.Scene()
        scene.door = byClock ? Doors.open(at: now) : swung(time)
        scene.shake = shakes.contains { time >= $0 && time < $0 + 0.13 } ? (Int(time * 32) % 2 == 0 ? 1 : -1) : 0
        guard let first = steps.first, let last = steps.last else { return scene }
        guard time < last.by, let next = steps.firstIndex(where: { $0.by > time }), next > 0 else {
            // He's where he ends up, or hasn't set off.
            put(time < last.by ? first : last, &scene)
            if scene.doing == .walking { scene.doing = .standing }
            return scene
        }
        let from = steps[next - 1], to = steps[next], part = (time - from.by) / (to.by - from.by), gone = Self.eased(part, to.pace)
        put(to, &scene)
        scene.x = from.x + (to.x - from.x) * gone
        scene.up = from.up + (to.up - from.up) * gone + to.arc * 4 * part * (1 - part)
        scene.wide = from.wide + (to.wide - from.wide) * gone
        scene.tall = from.tall + (to.tall - from.tall) * gone
        // In with the revolving one you go where it goes.
        if to.place == .round { scene.x = to.x * cos(scene.door * 2 * .pi) }
        return scene
    }

    /// On his mark, and waiting to be told.
    func ready(clock now: Double) -> Doors.Scene {
        var scene = scene(0, clock: now)
        put(steps[0], &scene)
        return scene
    }

    /// The same, but he's always where he was going, and never on the way.
    func held(_ time: Double, clock now: Double) -> Doors.Scene {
        var scene = scene(0, clock: now)
        put(steps.first { $0.by > time } ?? steps[steps.count - 1], &scene)
        if scene.doing == .walking { scene.doing = .standing }
        return scene
    }

    private func put(_ step: Step, _ scene: inout Doors.Scene) {
        (scene.x, scene.up, scene.wide, scene.tall) = (step.x, step.up, step.wide, step.tall)
        (scene.doing, scene.place, scene.back) = (step.doing, step.place, step.back)
    }

    private func swung(_ time: Double) -> Double {
        guard let next = swings.firstIndex(where: { $0.by > time }) else { return swings.last?.to ?? 0 }
        guard next > 0 else { return swings[0].to }
        let from = swings[next - 1], to = swings[next]
        return from.to + (to.to - from.to) * Self.eased((time - from.by) / (to.by - from.by), to.pace)
    }

    private static func eased(_ part: Double, _ pace: Pace) -> Double {
        switch pace {
        case .steady: part
        case .gathers: pow(part, 1.6)
        case .settles: 1 - pow(1 - part, 2.4)
        }
    }

    // MARK: The six of them

    static let all = [revolving, ordinary, sliding, window, clock(waits: 6), locked]

    /// In at the left, all the way round, and out at the left a good deal faster. He has a look at it, and at where he is. The door takes its time stopping.
    static let revolving = Play(
        steps: [
            Step(by: 0, x: Doors.mark),
            Step(by: 0.3, x: -8, doing: .walking),
            Step(by: 1.3, x: -8, doing: .walking, place: .round),
            Step(by: 1.54, x: -36, back: true, arc: 5, pace: .settles),
            Step(by: 2.05, x: -36, back: true),
            Step(by: 2.45, x: -36),
            Step(by: 2.8, x: -36, back: true),
            Step(by: 3.0, x: -36)
        ],
        swings: [Swing(by: 0.3, to: 0), Swing(by: 1.3, to: 1, pace: .gathers), Swing(by: 3.2, to: 2.25, pace: .settles)],
        cues: brushes, poses: [0.62, 3], main: .brush)

    /// One brush of the door on its frame for every quarter turn, and louder the faster it's going.
    private static let brushes: [(at: Double, cue: Doors.Cue, much: Double)] =
        (1...4).map { let part = pow(Double($0) / 4, 1 / 1.6); return (0.3 + part, .brush, 0.3 + 0.7 * part) }
        + (1...4).map { let part = 1 - pow(1 - Double($0) / 5, 1 / 2.4); return (1.3 + 1.9 * part, .brush, 0.8 * (1 - part)) }

    /// It opens, he goes in, it shuts. That's all there is to it.
    static let ordinary = Play(
        steps: [
            Step(by: 0, x: Doors.mark),
            Step(by: 0.3, x: -17, doing: .walking),
            Step(by: 0.58, x: -17),
            Step(by: 0.82, x: 0, doing: .walking),
            Step(by: 1.2, x: 0, doing: .walking, place: .doorway, up: 1, wide: 0.75, tall: 0.75),
            Step(by: 1.21, x: 0, place: .gone, up: 1, wide: 0.75, tall: 0.75)
        ],
        swings: [Swing(by: 0.36, to: 0), Swing(by: 0.58, to: 1, pace: .settles), Swing(by: 1.0, to: 1), Swing(by: 1.2, to: 0, pace: .gathers)],
        cues: [(0.34, .latch, 1), (1.2, .shut, 1)], poses: [0.83, 1.21], main: .shut)

    /// It's wide open until his nose gets there. He waits. He gives up, and it opens.
    static let sliding = Play(
        steps: [
            Step(by: 0, x: Doors.mark),
            Step(by: 0.42, x: -11, doing: .walking),
            Step(by: 0.46, x: -11, wide: 0.84, tall: 1.07),
            Step(by: 0.66, x: -18, arc: 3, pace: .settles),
            Step(by: 1.5, x: -18),
            Step(by: 1.8, x: -18, back: true),
            Step(by: 2.1, x: -27, doing: .walking, back: true),
            Step(by: 2.6, x: -27, back: true),
            Step(by: 2.7, x: -27)
        ],
        swings: [Swing(by: 0.29, to: 1), Swing(by: 0.42, to: 0, pace: .gathers), Swing(by: 2.15, to: 0), Swing(by: 2.4, to: 1, pace: .settles)],
        cues: [(0.29, .slide, 0.8), (0.42, .meet, 1), (2.15, .slide, 0.7)], poses: [0, 0.7], main: .meet)

    /// He goes round the back for a run at it. He stays there for a moment, and then he starts to slide.
    static let window = Play(
        steps: [
            Step(by: 0, x: Doors.mark, place: .behind),
            Step(by: 0.42, x: 0, doing: .walking, place: .behind),
            Step(by: 0.75, x: 0, doing: .walking, place: .behind, up: 3, wide: 0.7, tall: 0.7),
            Step(by: 1.05, x: 0, place: .behind, up: 3, wide: 0.7, tall: 0.7),
            Step(by: 1.2, x: 0, doing: .walking, place: .behind, up: 3, pace: .gathers),
            Step(by: 1.23, x: 0, doing: .flat, place: .behind, up: 8, wide: 1.46, tall: 0.8),
            Step(by: 1.85, x: 0, doing: .flat, place: .behind, up: 8, wide: 1.46, tall: 0.8),
            Step(by: 3.1, x: 0, doing: .flat, place: .behind, wide: 1.46, tall: 0.8, pace: .gathers),
            Step(by: 3.35, x: 0, doing: .flat, place: .behind, wide: 1.46, tall: 0.8),
            Step(by: 3.4, x: 0, place: .behind)
        ],
        swings: [Swing(by: 0, to: 0)],
        cues: [(0.98, .step, 0.4), (1.1, .step, 0.6), (1.21, .splat, 1)] + squeaks + [(3.36, .pop, 1)], poses: [0.42, 1.5], main: .splat)

    /// A squeak for each square he comes down.
    private static let squeaks: [(at: Double, cue: Doors.Cue, much: Double)] = (0..<8).map { (1.85 + 1.25 * pow((Double($0) + 0.5) / 8, 1 / 1.6), .squeak, 0.5 + Double($0) * 0.06) }

    /// He's early. He stands there, and he looks at his wrist, and when it does open he's in.
    static func clock(waits: Double) -> Play {
        var steps = [Step(by: 0, x: Doors.mark), Step(by: 0.25, x: -25, doing: .walking)], time = 0.25, looks = 0
        while true {
            for (doing, lasts) in [(Doors.Scene.Doing.standing, looks == 0 ? 0.5 : 1.7), (.wrist, 1.1)] {
                time += lasts
                guard time < waits else { return clock(steps + [Step(by: waits + 0.2, x: -25)], from: waits + 0.2) }
                steps.append(Step(by: time, x: -25, doing: doing))
            }
            looks += 1
        }
    }
    private static func clock(_ steps: [Step], from time: Double) -> Play {
        Play(
            steps: steps + [
                Step(by: time + 0.3, x: 0, doing: .walking),
                Step(by: time + 1.3, x: 0, doing: .walking, place: .doorway, up: 1, wide: 0.75, tall: 0.75),
                Step(by: time + 1.31, x: 0, place: .gone, up: 1, wide: 0.75, tall: 0.75)
            ],
            swings: [Swing(by: 0, to: 0)], cues: [(time - 0.2, .latch, 1), (time + 1.36, .shut, 0.8)], poses: [0.3, 0.9], byClock: true)
    }

    /// He tries the handle, twice. Then he tries his head.
    static let locked = Play(
        steps: [
            Step(by: 0, x: Doors.mark),
            Step(by: 0.28, x: -22, doing: .walking),
            Step(by: 0.95, x: -22),
            Step(by: 1.35, x: -37, doing: .walking),
            Step(by: 1.62, x: -37),
            Step(by: 1.85, x: -21, doing: .walking, pace: .gathers),
            Step(by: 2.2, x: -34, doing: .lying, arc: 9),
            Step(by: 3.2, x: -34, doing: .lying),
            Step(by: 3.42, x: -34, arc: 4)
        ],
        swings: [Swing(by: 0, to: 0)],
        cues: [(0.34, .rattle, 0.8), (0.58, .rattle, 1), (1.66, .step, 0.5), (1.76, .step, 0.7), (1.85, .bonk, 1), (2.2, .flop, 1)], shakes: [0.34, 0.58, 1.85], poses: [0.4, 2.5], main: .bonk)
}
