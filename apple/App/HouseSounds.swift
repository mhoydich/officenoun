import Foundation

/// Everything the television says, and what it says it with. This is the page to change by ear.
///
/// Three things on every line. The first is which files: `count-0…2` is three of them, and `wood-57…90/3` is every third one from 57 to 90.
/// They're in Resources/Station/Sounds, and if they aren't, they're in Resources/Phone/Sounds.
/// The second is how loud. 1 is exactly as loud as the file is, and half that is 6 dB quieter.
/// The third is how far either side of its own note it's allowed to land, in half steps, so nothing's ever quite the same twice.
/// When there are several and it doesn't matter which, it's any of them, but never the same one twice running.
/// If something's too dull or too shrill, `tuned` is underneath the list: it moves a whole line up or down by so many half steps.
enum HouseSound: CaseIterable {
    /// Everything at once. This is the last thing that happens to it.
    static let level: Float = 0.7

    // The front page
    case air, comeIn, hoot, goodbye, turnOn, turnOff, nextDoor
    // Sunset Downs
    case pick, again, count, call, gate, gallop, soft, hard, stand, flash, roar, home, placed
    // The lights
    case floorKick, floorSnare, floorHat, floorBass, floorBell
    case kick, snare, hat, tom, clap, bell, lead, bass, wood, windowOff, page, tempo
    // The desk bells
    case desk, damp, huh, key, done
    // The questions
    case throat, card, read, plate, tick, right, theirs, hands, wrong, ha, podium

    private var line: (files: String, loud: Float, give: Double) {
        switch self {
        // The room's never quite silent, or some televisions stop listening, and then they miss the start of whatever's next.
        case .air:       ("air",                                          1.50,  0)
        // Somebody's phone comes in, he says hello, and they go home.
        case .comeIn:    ("come-in",                                      1.00,  0.3)
        case .hoot:      ("hoot",                                         0.70,  0.3)
        case .goodbye:   ("goodbye",                                      0.80,  0.3)
        // A lamp, for a game going on and coming off.
        case .turnOn:    ("on",                                           1.00,  0.2)
        case .turnOff:   ("off",                                          1.00,  0.2)
        // The museum's still open, and you can hear it through the wall.
        case .nextDoor:  ("frog cat skeleton dozen animal place thing present frog-2 cat-2 skeleton-2 dozen-2 animal-2 place-2 thing-2 present-2 frog-3 cat-3 animal-3 place-3 thing-3",
                                                                          0.20,  0)

        // Somebody's picked a horse. That's his bell, and he gets it again if he comes second.
        case .pick:      ("desk-0…5",                                     0.40,  0)
        case .placed:    ("desk-0…5",                                     0.40,  0)
        case .again:     ("desk-0",                                       0.40,  0)
        // Three lamps, and the gates.
        case .count:     ("count-0…2",                                    1.00,  0)
        case .call:      ("call",                                         0.65,  0)
        case .gate:      ("gate",                                         0.80,  0)
        // These go round in order, because it takes two of them for all four feet to come down.
        case .gallop:    ("run-0…7",                                      1.30,  0.2)
        // Somebody's hands on their own bit of the rail.
        // Each of these is a fifth of a second of it, two or three of them and never evenly.
        case .soft:      ("rail-soft-0…3",                                1.00,  0.4)
        case .hard:      ("rail-hard-0…5",                                1.00,  0.4)
        case .stand:     ("stand",                                        1.80,  0)
        // The photograph, the shout, and the tune.
        case .flash:     ("flash",                                        0.90,  0)
        case .roar:      ("roar",                                         1.00,  0)
        case .home:      ("home",                                         1.20,  0)

        // The building plays by itself, one thing on each floor. This is how loud those are against each other.
        case .floorKick: ("kick-0…3",                                     0.61,  0.1)
        case .floorSnare: ("snare-0…3",                                   0.31,  0.2)
        case .floorHat:  ("hat-0…3",                                      0.20,  0.4)
        case .floorBass: ("bass-40…64/3",                                 0.61,  0)
        case .floorBell: ("glass-72…77 glass-79…89 glass-91",             0.28,  0)
        // And this is anybody with a phone. They're louder than the building, because everybody wants to hear themselves.
        case .kick:      ("kick-0…3",                                     0.95,  0.1)
        case .snare:     ("snare-0…3",                                    0.70,  0.2)
        case .hat:       ("hat-0…3",                                      0.52,  0.4)
        case .tom:       ("tom-0…3",                                      0.82,  0.2)
        case .clap:      ("clap-0…3",                                     0.52,  0.3)
        case .bell:      ("glass-72…77 glass-79…89 glass-91",             0.56,  0)
        case .lead:      ("lead-60…90/3",                                 0.74,  0)
        case .bass:      ("bass-40…64/3",                                 0.82,  0)
        case .wood:      ("wood-57…90/3",                                 0.82,  0)
        // A window that's gone dark, another page of music, and a bit quicker.
        case .windowOff: ("off",                                          0.70,  1.0)
        case .page:      ("paper",                                        1.00,  0.5)
        case .tempo:     ("tick-0…1",                                     0.50,  0)

        // Six brass bells on a desk, a hand on the wrong one, what he thinks of that, and a key on its hook.
        case .desk:      ("desk-0…5",                                     1.25,  0)
        case .damp:      ("damp",                                         1.00,  0.2)
        case .huh:       ("huh",                                          0.80,  0.4)
        case .key:       ("clink",                                        0.60,  0.5)
        case .done:      ("tune-done",                                    1.25,  0)

        // He clears his throat, picks up a card and reads it out under his breath.
        case .throat:    ("hoo-0…7",                                      0.50,  0.2)
        case .card:      ("paper",                                        1.00,  0.5)
        case .read:      ("hoo-0…7",                                      0.42,  0)
        // Somebody's made up their mind. The clock on the wall, for the last three seconds.
        case .plate:     ("plate-0…3",                                    1.00,  0.4)
        case .tick:      ("tick-0…1",                                     1.40,  0)
        // And they were right: the lamp, then a bell for each of them, and their hands if it was all of them. Or they weren't, and he's delighted.
        case .right:     ("right",                                        1.40,  0)
        case .theirs:    ("desk-0…5",                                     0.60,  0)
        case .hands:     ("clap-0…3",                                     0.30,  1.5)
        case .wrong:     ("wrong",                                        1.20,  0)
        case .ha:        ("ha",                                           0.70,  0.3)
        case .podium:    ("podium",                                       1.30,  0)
        }
    }

    /// Anything that ought to be higher or lower than its files are, in half steps. Higher is brighter, and a bit shorter. `.gallop: 2` is hooves that are less dull.
    static let tuned: [HouseSound: Double] = [:]

    // MARK: Who stands in for whom

    /// Until the real one's in the app. What to play instead, how loud, how far it's bent, and how long after.
    struct Part {
        let file: String, loud: Float
        var bend = 0.0, after = 0.0
        /// On the glass, it's this note. If it doesn't say, it's whatever note the real one would have been.
        var note: Double?
        init(_ file: String, _ loud: Float, bend: Double = 0, after: Double = 0, note: Double? = nil) { (self.file, self.loud, self.bend, self.after, self.note) = (file, loud, bend, after, note) }
    }

    /// By the file's name, or by its name without the number. The crowd hasn't got anybody to stand in for it, so that's silence.
    /// They're only as loud as the real ones ought to be. When every one of those is in the app, this and everything under it can go.
    private static let standIns: [String: [Part]] = {
        var some = most
        for (i, note) in [72.0, 74, 76, 79, 81, 84].enumerated() { some["desk-\(i)"] = [Part("glass", 0.75, note: note)] }
        // Every second one of these is when he's in the air.
        for i in [1, 3, 5, 7] { some["run-\(i)"] = [Part("step-1", 0.12, bend: 6, after: 0.09)] }
        return some
    }()
    private static let most: [String: [Part]] = [
        "come-in":   [Part("knock", 0.36, bend: -7), Part("step-0", 0.43, bend: 4, after: 0.34), Part("step-1", 0.43, bend: 5, after: 0.62)],
        "goodbye":   [Part("step-2", 0.42, bend: 5), Part("step-3", 0.42, bend: 4, after: 0.28), Part("knock", 0.35, bend: -9, after: 0.62)],
        "count":     [Part("on", 2.6, bend: -5), Part("knock", 0.32, bend: -3)],
        "gate":      (0..<6).map { Part("clink", 0.32, bend: 5, after: 0.07 * Double($0)) } + [Part("knock", 0.52, bend: -5, after: 0.46), Part("knock", 0.46, bend: -8, after: 0.5), Part("knock", 0.4, bend: -3, after: 0.53)],
        "run":       [Part("step-0", 0.66, bend: 7), Part("step-1", 0.46, bend: 9, after: 0.07), Part("step-2", 0.6, bend: 6, after: 0.13), Part("step-3", 0.53, bend: 8, after: 0.21)],
        "rail-soft": [Part("knock", 0.16, bend: -4), Part("step-1", 0.36, bend: 8, after: 0.08)],
        "rail-hard": [Part("knock", 0.25, bend: -1), Part("knock", 0.17, bend: -3, after: 0.09)],
        "flash":     [Part("off", 3.2, bend: -7), Part("fold", 6, bend: 5, after: 0.01), Part("off", 2.2, bend: -2, after: 0.09)],
        "home":      winners,
        "podium":    winners + [Part("glass", 0.5, after: 1.4, note: 91)],
        "tune-done": [(72, 0), (74, 0.09), (76, 0.18), (79, 0.27), (81, 0.36), (84, 0.45), (88, 0.75), (79, 0.75)].map { Part("glass", 0.55, after: $1, note: $0) },
        "kick":      [Part("step-0", 2.3, bend: -1), Part("knock", 0.42, bend: -9)],
        "snare":     [Part("fold", 6.5, bend: 7), Part("knock", 0.5, bend: 2)],
        "hat":       [Part("paper", 4.8, bend: 9)],
        "tom":       [Part("knock", 0.64, bend: -8)],
        "clap":      [Part("fold", 5, bend: 4), Part("fold", 4.3, bend: 6, after: 0.012), Part("knock", 0.5, bend: 7)],
        "lead":      [Part("glass", 1)],
        "bass":      [Part("glass", 0.9)],
        "wood":      [Part("glass", 0.62), Part("knock", 0.12, bend: 6)],
        "damp":      [Part("on", 1.6), Part("knock", 0.4, bend: 1, after: 0.02)],
        "huh":       [Part("hoot", 1, bend: 9)],
        "hoo":       [Part("hoot", 1, bend: 12)],
        "ha":        [Part("hoot", 0.8, bend: 12), Part("hoot", 0.7, bend: 11, after: 0.17), Part("hoot", 0.6, bend: 10, after: 0.34)],
        "plate":     [Part("clink", 0.5, bend: -4)],
        "tick":      [Part("off", 2.5, bend: 3)],
        "right":     [Part("on", 1), Part("glass", 0.36, after: 0.07, note: 84), Part("glass", 0.36, after: 0.17, note: 88)],
        "wrong":     [Part("knock", 0.3, bend: -2), Part("knock", 0.27, bend: -6, after: 0.17)]
    ]
    private static let winners = [(72, 0.5, 0), (76, 0.54, 0.13), (79, 0.57, 0.26), (84, 0.72, 0.39), (81, 0.57, 0.78), (84, 0.72, 0.95), (88, 0.72, 1.12), (76, 0.43, 1.12), (79, 0.43, 1.12)]
        .map { Part("glass", $1, after: $2, note: $0) }

    static func standsIn(for file: String) -> [Part] {
        let (family, number) = parts(file)
        guard let some = standIns[file] ?? standIns[family] else { return [] }
        guard let number else { return some }
        // Two of the same family aren't the same person.
        return some.map { part in
            var part = part
            if part.file == "glass" { part.note = part.note ?? Double(number) } else { part.bend += [0, 0.8, -0.6, 1.3, -1.1, 0.4, -0.3, 1.0][number % 8] }
            return part
        }
    }

    // MARK: Reading the list

    /// A line, read once.
    struct Line {
        let files: [String]
        /// The number at the end of each of them. For an instrument that's the note.
        let keys: [Int]
        let loud: Float, give: Double
    }

    static let list = Dictionary(uniqueKeysWithValues: allCases.map { one in
        let line = one.line, files = line.files.split(separator: " ").flatMap { spread(String($0)) }
        return (one, Line(files: files, keys: files.map { parts($0).number ?? 0 }, loud: line.loud, give: line.give))
    })

    /// `count-0…2` is `count-0`, `count-1` and `count-2`.
    private static func spread(_ word: String) -> [String] {
        let ends = word.components(separatedBy: "…")
        guard ends.count == 2, let low = parts(ends[0]).number else { return [word] }
        let top = ends[1].split(separator: "/").compactMap { Int($0) }
        return stride(from: low, through: top.first ?? low, by: top.count > 1 ? top[1] : 1).map { "\(parts(ends[0]).family)-\($0)" }
    }
    private static func parts(_ file: String) -> (family: String, number: Int?) {
        guard let dash = file.lastIndex(of: "-"), let number = Int(file[file.index(after: dash)...]) else { return (file, nil) }
        return (String(file[..<dash]), number)
    }

    /// Whatever's wanted, in the order it'll be wanted in. The loops have to be joined up, and the museum's only opened a tune at a time.
    static let loops = [Self.stand, .air].flatMap { list[$0]!.files }
    static let plain: [String] = {
        var seen = Set(loops)
        // There might be a second one of each of the bells.
        return allCases.filter { $0 != .nextDoor }.flatMap { list[$0]!.files + ($0 == .desk ? list[$0]!.files.map { $0 + "b" } : []) }.filter { seen.insert($0).inserted }
    }()
}
