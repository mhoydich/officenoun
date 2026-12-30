import Foundation

/// Everything the television says, and what it says it with. This is the page to change by ear.
///
/// Three things on every line. The first is which files: `count-0…2` is three of them, and `wood-57…90/3` is every third one from 57 to 90.
/// They're in Resources/Station/Sounds, and if they aren't, they're in Resources/Phone/Sounds. A name with nothing behind it is only silence, so there's a test that looks for all of them.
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
    case pick, again, count, call, gate, gallop, straight, over, soft, hard, stand, flash, roar, home, placed
    // The lights
    case floorKick, floorSnare, floorHat, floorBass, floorBell
    case kick, snare, hat, tom, snap, bell, lead, bass, wood, windowOff, page, tempo
    // The desk bells
    case desk, damp, huh, key, done
    // The questions
    case throat, card, read, plate, tick, right, theirs, wrong, podium

    private var line: (files: String, loud: Float, give: Double) {
        switch self {
        // The room's never quite silent, or some televisions stop listening, and then they miss the start of whatever's next.
        case .air:       ("air",                                          1.50,  0)
        // Somebody's phone comes in, he says hello, and they go home.
        case .comeIn:    ("come-in",                                      1.00,  0.3)
        case .hoot:      ("hoot",                                         0.70,  0)
        case .goodbye:   ("goodbye",                                      0.80,  0.3)
        // A lamp, for a game going on and coming off.
        case .turnOn:    ("on-0…2",                                       1.00,  0.2)
        case .turnOff:   ("off-0…2",                                      1.00,  0.2)
        // The museum's still open, and you can hear it through the wall.
        case .nextDoor:  ("frog cat skeleton dozen animal place thing present frog-2 cat-2 skeleton-2 dozen-2 animal-2 place-2 thing-2 present-2 frog-3 cat-3 animal-3 place-3",
                                                                          0.20,  0)

        // Somebody's picked a horse. That's his bell, and he gets it again if he comes second.
        case .pick:      ("desk-0…5",                                     0.40,  0)
        case .placed:    ("desk-0…5",                                     0.40,  0)
        case .again:     ("desk-0",                                       0.40,  0)
        // Three lamps, and the gates.
        case .count:     ("count-0…2",                                    1.00,  0)
        case .call:      ("call",                                         0.65,  0)
        case .gate:      ("gate",                                         0.80,  0)
        // These go round in order, because it takes two of them for all four feet to come down. Then the last straight, which is louder already. And then they pull up.
        case .gallop:    ("run-0…11",                                     1.30,  0.2)
        case .straight:  ("fast-0…11",                                    1.30,  0.2)
        case .over:      ("over-0…2",                                     1.30,  0.2)
        // Somebody's hands on their own bit of the rail.
        // Each of these is a fifth of a second of it, two or three of them and never evenly.
        case .soft:      ("rail-soft-0…3",                                1.00,  0.4)
        case .hard:      ("rail-hard-0…5",                                1.00,  0.4)
        case .stand:     ("stand",                                        2.90,  0)
        // The photograph, the shout, and the tune.
        case .flash:     ("flash",                                        0.90,  0)
        case .roar:      ("roar",                                         1.00,  0)
        case .home:      ("home",                                         1.20,  0)

        // The building plays by itself, one thing on each floor. This is how loud those are against each other, and how hard each note's hit is in Feel.json.
        case .floorKick: ("kick-0…3",                                     0.56,  0)
        case .floorSnare: ("snare-0…3",                                   0.24,  0)
        case .floorHat:  ("hat-0…3",                                      0.12,  0)
        case .floorBass: ("bass-40…64/3",                                 0.60,  0)
        case .floorBell: ("glass-72…77 glass-79…89 glass-91",             0.27,  0)
        // And this is anybody with a phone. They're louder than the building, because everybody wants to hear themselves.
        case .kick:      ("kick-0…3",                                     0.95,  0.1)
        case .snare:     ("snare-0…3",                                    0.70,  0.2)
        case .hat:       ("hat-0…3",                                      0.52,  0.4)
        case .tom:       ("tom-0…3",                                      0.82,  0.2)
        case .snap:      ("snap-0…3",                                     0.82,  0.3)
        case .bell:      ("glass-72…77 glass-79…89 glass-91",             0.56,  0)
        case .lead:      ("lead-60…90/3",                                 0.74,  0)
        case .bass:      ("bass-40…64/3",                                 0.82,  0)
        case .wood:      ("wood-57…90/3",                                 0.82,  0)
        // A window that's gone dark, another page of music, and a bit quicker.
        case .windowOff: ("off-0…2",                                      0.70,  1.0)
        case .page:      ("paper-0…2",                                    1.00,  0.5)
        case .tempo:     ("tick-0…1",                                     0.50,  0)

        // Six brass bells on a desk, a hand on the wrong one, what he thinks of that, and a key on its hook.
        case .desk:      ("desk-0…5",                                     1.25,  0)
        case .damp:      ("damp",                                         1.00,  0.2)
        case .huh:       ("huh",                                          0.80,  0)
        case .key:       ("clink-0…2",                                    0.60,  0.5)
        case .done:      ("tune-done",                                    1.25,  0)

        // He clears his throat, picks up a card and reads it out under his breath.
        case .throat:    ("hoo-3 hoo-7",                                  0.50,  0)
        case .card:      ("paper-0…2",                                    1.00,  0.5)
        case .read:      ("hoo-0…7",                                      0.42,  0)
        // Somebody's made up their mind. The clock on the wall, for the last three seconds.
        case .plate:     ("plate-0…3",                                    1.00,  0.4)
        case .tick:      ("tick-0…1",                                     1.40,  0)
        // And they were right: a lamp goes on, and its switch is in there, and then there's a small bell for each of them, going up. Or they weren't: the plate swings on its hook and he looks up, and he's in there as well.
        case .right:     ("right",                                        1.40,  0)
        case .theirs:    ("yes-0…7",                                      1.00,  0)
        case .wrong:     ("wrong",                                        1.20,  0)
        case .podium:    ("podium",                                       1.30,  0)
        }
    }

    /// Anything that ought to be higher or lower than its files are, in half steps. Higher is brighter, and a bit shorter. `.gallop: 2` is hooves that are less dull.
    static let tuned: [HouseSound: Double] = [:]

    /// He's in all of these, and he says everything at his own speed. Whatever it says up there, nobody ever bends him.
    static let his: Set<HouseSound> = [.hoot, .huh, .throat, .read, .wrong]

    /// While one of these is at its loudest, which is from then until then, everything else is turned down to this, so that together they're never too loud.
    /// The tunes don't turn anybody down, but nobody turns them down either.
    static let clears: [HouseSound: (to: Float, when: ClosedRange<Double>)] = [.gate: (0.5, 0.4...1.1), .flash: (0.5, 0...0.4), .roar: (0.5, 0...2.1), .call: (1, 0...0), .home: (1, 0...0)]

    /// There are two of each of these, by two fingers, and they take turns. The other one's got a `b` on the end.
    private static let twice: Set = ["desk", "bass"]
    /// These have been played softly as well, which isn't the same as quietly. That's another set of them: `snare-soft-2`, and not `snare-2` turned down.
    private static let softly: Set = ["snare", "lead", "wood"]

    // MARK: Reading the list

    /// A line, read once.
    struct Line {
        let files: [String]
        /// The number at the end of each of them. For an instrument that's the note.
        let keys: [Int]
        let loud: Float, give: Double
        /// The same ones by the other finger, and the same ones played softly, if there are any.
        let others, soft: [String]?
        var all: [String] { files + (others ?? []) + (soft ?? []) }
    }

    static let list = Dictionary(uniqueKeysWithValues: allCases.map { one in
        let line = one.line, files = line.files.split(separator: " ").flatMap { spread(String($0)) }, keys = files.map { parts($0).number ?? 0 }, family = parts(files[0]).family
        return (one, Line(files: files, keys: keys, loud: line.loud, give: line.give, others: twice.contains(family) ? files.map { $0 + "b" } : nil, soft: softly.contains(family) ? keys.map { "\(family)-soft-\($0)" } : nil))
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
        return allCases.filter { $0 != .nextDoor }.flatMap { list[$0]!.all }.filter { seen.insert($0).inserted }
    }()
}
