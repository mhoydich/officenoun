import SwiftUI

/// Where whichever door you touched is tried, with the six of them stood along the front.
struct DoorStage: View {
    let issue: Issue
    @State private var lively = false
    /// When you got here. The clock over the door stops when nobody's looking, and it's always the same time when you come back.
    @State private var came = 0.0
    @State private var heard = 0.0
    @State private var glance = false
    @State private var blinking = false
    @Environment(\.onTop) private var onTop
    @Environment(\.displayScale) private var dots
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.accessibilityVoiceOverEnabled) private var spoken

    var body: some View {
        GeometryReader { room in
            let set = Setting(room: room.size, dots: dots)
            ZStack(alignment: .topLeading) {
                Stock.sky.frame(width: room.size.width, height: room.size.height - set.line).offset(y: set.line)
                TimelineView(.animation(minimumInterval: lively ? 1 / 60 : 1 / 4, paused: !onTop)) { _ in
                    let now = onTop ? now : Self.start
                    ZStack(alignment: .topLeading) {
                        crisp(stage(set, at: now), set.square).offset(x: set.left, y: set.line - CGFloat(set.high) * set.square)
                        ForEach(Doors.Kind.allCases, id: \.self) { kind in
                            crisp(small(kind, at: now), set.little).offset(x: set.slots[kind.rawValue].minX, y: set.slots[kind.rawValue].minY)
                        }
                    }
                }
                Button { again(set) } label: { Color.clear.contentShape(Rectangle()) }
                    .buttonStyle(.plain)
                    .frame(width: room.size.width - Leaf.margin * 2, height: set.line).offset(x: Leaf.margin)
                    .accessibilityHidden(true)
                ForEach(Doors.Kind.allCases, id: \.self) { kind in
                    let slot = set.slots[kind.rawValue]
                    Button { tried(kind, set) } label: { Color.clear.contentShape(Rectangle()) }
                        .buttonStyle(.plain)
                        .frame(width: slot.width + set.gap, height: room.size.height - set.line).offset(x: slot.minX - set.gap / 2, y: set.line)
                        .accessibilityLabel(kind == .window || kind == .clock ? Doors.names[kind.rawValue] : Doors.names[kind.rawValue] + " door")
                        .accessibilityHint("somebody tries it")
                }
            }
        }
        .task(id: onTop ? issue.doors : nil) { await listen() }
        .task(id: onTop) { await wait() }
        .task(id: onTop) { if onTop { await issue.warm(Self.sounds) } }
        .task(id: onTop) { await show() }
        .onChange(of: onTop) { if onTop { (came, heard) = (CACurrentMediaTime(), 0) } else { issue.doors.finish() } }
    }

    /// Everything on this page goes by its own clock. It says a couple of seconds past when you turn to it, and the door under it opens at the top.
    private static let start = 2.0
    private var now: Double { CACurrentMediaTime() - came + Self.start }

    private func crisp(_ paper: SquaredPaper, _ square: CGFloat) -> some View {
        Group { if let image = paper.image { Image(decorative: image, scale: 1).resizable().interpolation(.none).frame(width: CGFloat(paper.wide) * square, height: CGFloat(paper.high) * square) } }
    }

    // MARK: Fingers

    private func tried(_ kind: Doors.Kind, _ set: Setting) {
        issue.doors.touch(kind, at: now, outside: set.outside, still: still)
        let i = kind.rawValue
        AccessibilityNotification.Announcement("\(Doors.names[i]). \(Doors.lines[i]) \(Doors.told[i])").post()
    }

    /// Touch the big one and he has another go.
    private func again(_ set: Setting) { issue.doors.touch(issue.doors.out, at: now, outside: set.outside, still: still) }

    // MARK: Things that happen by themselves

    /// He's on his way through the first one when you get here, so nobody has to tell you what they're for.
    private func show() async {
        guard onTop, issue.doors.isFirst, !still, !spoken else { return }
        try? await Task.sleep(for: .seconds(0.7))
        if !Task.isCancelled, issue.doors.since == nil { issue.doors.touch(.revolving, at: now, outside: 0) }
    }

    private func listen() async {
        guard onTop else { return }
        lively = true
        let doors = issue.doors
        while let next = doors.cue(after: max(heard, now - 0.05)) {
            guard await pause(until: next.at) else { return }
            heard = next.at
            sound(next.cue, next.much)
        }
        guard await pause(until: doors.settled + 0.1) else { return }
        // After that there's only the clock. The door under it opens now and then whether anybody's there or not.
        while !Task.isCancelled {
            lively = false
            guard await pause(until: Doors.opens(after: now) - 0.05) else { return }
            lively = true
            guard await pause(until: now + 1.8) else { return }
        }
    }

    private func pause(until moment: Double) async -> Bool {
        try? await Task.sleep(for: .seconds(max(0, moment - now)))
        return !Task.isCancelled
    }

    /// He blinks, and until you've touched one of the others he keeps looking down at them.
    private func wait() async {
        guard onTop else { return }
        var turn = 0
        await Figure.blink(every: .random(in: 1.2...2.2)) { shut in
            if shut { turn += 1; glance = issue.doors.isFirst && now > issue.doors.settled && turn % 2 == 1 }
            blinking = shut
        }
    }

    /// Everything there is to hear. The feet are the museum's.
    static let sounds: [Small] = Doors.Cue.allCases.map(small)
    private nonisolated static func small(_ cue: Doors.Cue) -> Small {
        switch cue {
        case .floor: .doorFloor
        case .brush: .doorBrush
        case .latch: .doorLatch
        case .shut: .doorShut
        case .slide: .doorSlide
        case .meet: .doorMeet
        case .step: .step
        case .splat: .doorSplat
        case .squeak: .doorSqueak
        case .pop: .doorPop
        case .tick: .doorTick
        case .rattle: .doorRattle
        case .bonk: .doorBonk
        case .flop: .doorFlop
        }
    }

    /// Very quietly. It's a page, and nothing on one's any louder than the page itself coming down.
    private func sound(_ cue: Doors.Cue, _ much: Double) {
        let much = Float(much)
        func play(_ volume: Float, bend: Double = 1) { issue.band.play(Self.small(cue), volume * much, bend: bend) }
        switch cue {
        case .floor: play(0.3)
        case .brush: play(0.34, bend: 0.85 + Double(much) * 0.3)
        case .step: play(0.37, bend: 1.4)
        // Lower and lower, all the way down.
        case .squeak: play(0.34, bend: 1.5 - Double(much) * 0.6)
        case .slide: play(0.38, bend: 0.8 + Double(much) * 0.25)
        case .tick: play(0.9, bend: Doors.hand(at: now) % 2 == 0 ? 1 : 0.87)
        case .rattle: play(0.42); issue.touch.feel(Touch.handle)
        case .bonk: play(0.4); issue.touch.feel(Touch.head)
        case .meet, .flop: play(0.5)
        case .shut, .splat: play(0.43)
        case .pop: play(0.28)
        case .latch: play(0.5)
        }
    }

    // MARK: Drawing it

    private func stage(_ set: Setting, at now: Double) -> SquaredPaper {
        var doors = Joinery(paper: SquaredPaper(set.wide, set.high + Setting.apron), middle: set.middle, floor: set.high)
        let scene = issue.doors.scene(at: now), hand = Doors.hand(at: now)
        if scene.sunk > 0, let before = issue.doors.before {
            doors.sunk = Int((50 * (1 - scene.sunk)).rounded())
            doors.back(before, Doors.Scene())
            doors.front(before, Doors.Scene(), hand: hand)
            doors.over(before)
        }
        doors.sunk = Int((50 * (1 - scene.risen)).rounded())
        let out = issue.doors.out
        doors.spill(out, scene)
        doors.back(out, scene)
        let deep = scene.place == .round && scene.door.truncatingRemainder(dividingBy: 1) > 0.5
        if deep || scene.place == .behind || scene.place == .doorway { him(scene, set, now, on: &doors.paper) }
        doors.front(out, scene, hand: hand)
        if !deep, scene.place == .round || scene.place == .front { him(scene, set, now, on: &doors.paper) }
        doors.over(out)
        return doors.paper
    }

    private func him(_ scene: Doors.Scene, _ set: Setting, _ now: Double, on paper: inout SquaredPaper) {
        guard let cow = Cutouts.of("cow", issue) else { return }
        // Flat on his back he's eight squares off the bottom of his own box.
        let middle = set.middle + Int(scene.x.rounded()), foot = set.high - Int(scene.up.rounded()) + (scene.doing == .lying ? 8 : scene.doing == .walking && Int(now * 10) % 2 == 1 ? -1 : 0)
        let pose = scene.doing == .walking ? cow.walking(now * 1.4) : scene.doing == .wrist || (glance && onTop) ? cow.down : blinking ? cow.shut : cow.standing
        let gap: (Int, Int, Int, Int)? = switch scene.place {
        case .doorway: (set.middle - 10, 0, set.middle + 10, set.high)
        case .behind where abs(scene.x) < 1: (set.middle - 15, 0, set.middle + 15, set.high - 2)
        default: nil
        }
        paper.stick(pose, middle: middle, foot: foot, wide: Int((32 * scene.wide).rounded()), tall: Int((32 * scene.tall).rounded()), back: scene.back, lying: scene.doing == .lying, face: scene.doing == .flat, within: gap)
        if scene.doing == .wrist { paper.letters(Self.wrist, middle - 7, foot - 10, ["a": 0xa9dbe6, "s": Ink.navy, "w": Ink.bright]) }
    }

    /// His arm, and what's on it.
    private static let wrist = [
        "aaaaaaaasss",
        "aaaaaaaasws",
        "aaaaaaaasss"
    ]

    private func small(_ kind: Doors.Kind, at now: Double) -> SquaredPaper {
        let wide = Joinery.widths[kind.rawValue]
        var doors = Joinery(paper: SquaredPaper(wide, Joinery.tallest), middle: wide / 2, floor: Joinery.tallest)
        guard kind != issue.doors.out else {
            // It's up there. This is where it goes.
            doors.paper.fill(0, Joinery.tallest - 36, wide, 36, 0xaeb7dc)
            return doors.paper
        }
        var scene = Doors.Scene()
        scene.door = kind == .sliding ? 1 : kind == .clock ? Doors.open(at: now) : 0
        doors.back(kind, scene)
        doors.front(kind, scene, hand: Doors.hand(at: now))
        doors.over(kind)
        return doors.paper
    }

    /// How big everything is, and where the floor comes.
    @MainActor private struct Setting {
        /// Squares for the stage and squares for the six along the front, in points.
        let square: CGFloat, little: CGFloat
        /// The stage's paper, and where the middle of the door goes on it.
        let wide: Int, high: Int, middle: Int
        let left: CGFloat, line: CGFloat, gap: CGFloat
        let slots: [CGRect]
        /// The bit of floor that catches the light.
        static let apron = 4

        init(room: CGSize, dots: CGFloat) {
            func whole(_ size: CGFloat) -> CGFloat { max(1, (size * dots).rounded(.down)) / dots }
            let all = CGFloat(Joinery.widths.reduce(0, +)), across = room.width - Leaf.margin * 2
            little = min(whole((across - 5 * 6) / all), whole(room.height * 0.24 / CGFloat(Joinery.tallest)))
            gap = whole((across - all * little) / 5)
            let deep = 14 + CGFloat(Joinery.tallest) * little + 12
            line = ((room.height - deep) * dots).rounded() / dots
            square = max(whole(1), min(whole(room.width / 69), whole(line / 50)))
            let squares = Int((room.width / square).rounded(.up))
            wide = squares + squares % 2
            high = min(56, Int(line / square))
            left = ((room.width - CGFloat(wide) * square) / 2 * dots).rounded() / dots
            middle = wide - 21
            var x = Leaf.margin, made: [CGRect] = []
            for width in Joinery.widths {
                made.append(CGRect(x: x, y: room.height - 14 - CGFloat(Joinery.tallest) * little, width: CGFloat(width) * little, height: CGFloat(Joinery.tallest) * little))
                x += CGFloat(width) * little + gap
            }
            slots = made
        }
        /// Far enough to the left that there's none of him on the page.
        var outside: Double { -Double(middle) - 18 }
    }
}

extension Touch {
    /// One for each time he tries it, so that's two quick ones, and then the door gets his head.
    static let handle = [Bump(strength: 0.42, sharpness: 0.75), Bump(at: 0.045, strength: 0.3, sharpness: 0.75), Bump(at: 0.094, strength: 0.34, sharpness: 0.75)]
    static let head = [Bump(strength: 0.6, sharpness: 0.2)]
}
