import Foundation

/// How he reads something out, under his breath. It isn't words. It's what words sound like from the next room.
///
/// The ones that matter are higher, louder and slower, and the little ones are mumbled, or left out when there's a lot to get through.
/// His voice sinks as he goes along, he stops for breath, and at the end it goes up, because it's a question.
/// The same question's always the same, so it's what that question sounds like.
enum HouseOwl {
    /// One of the eight. How far it's bent is in half steps.
    struct Hoo { let which: Int, at: Double, bend: Double, loud: Double }

    /// `hoo-0` to `hoo-7`: how long each of them takes him. 4, 1 and 5 are for words that matter, and 2 goes up.
    private static let takes = [0.080, 0.150, 0.095, 0.090, 0.160, 0.130, 0.070, 0.155]
    private static let little = Set("a an the of in on at to is it do did does for or and by he she we you i was as if that this with from be are not then than".split(separator: " ").map(String.init))

    private enum Part { case matters, more, little }
    private struct Syllable { let part: Part, name: Int; var rest = 0.0 }

    /// Never more than fourteen, and about one for every six letters.
    static func reads(_ question: String) -> [Hoo] {
        let all = syllables(question)
        guard all.count > 1 else { return [] }
        let wanted = max(2, min(14, Int((Double(question.count(where: \.isLetter)) / 6).rounded())))
        // The little words go first, and the ends of the long ones, and after that it's every so many of the rest.
        var said = Array(all.indices)
        for part in [Part.little, .more, .matters] {
            let some = said.filter { all[$0].part == part && $0 != all.count - 1 }, out = min(said.count - wanted, some.count)
            guard out > 0 else { continue }
            let gone = Set((0..<out).map { some[($0 * 2 + 1) * some.count / (out * 2)] })
            said.removeAll(where: gone.contains)
        }
        return spoken(all, said, ArcadeRandom(seed: question.utf8.reduce(0xcbf2_9ce4_8422_2325) { ($0 ^ UInt64($1)) &* 0x100_0000_01b3 }))
    }

    private static func spoken(_ all: [Syllable], _ said: [Int], _ dice: ArcadeRandom) -> [Hoo] {
        var dice = dice, hoos: [Hoo] = [], at = 0.0, owed = 0.0, since = 0.0, last = -1
        // There's only so long anybody's going to wait for him, and he doesn't get more than a second of it for breathing.
        let hurry = 1.1 - 0.02 * Double(said.count), breath = hurry / max(1, all.dropLast().map(\.rest).reduce(0, +))
        for i in all.indices {
            if said.contains(i) {
                let one = all[i], end = i == said.last, matters = one.part == .matters
                if owed > 0 { (at, since) = (at + owed, 0) }
                // Never the same one twice running, or it isn't talking.
                let some = end ? [2] : matters ? [4, 1, 5] : [0, 3, 6], usual = some[one.name % some.count]
                let which = usual == last ? some.filter { $0 != last }[dice.unit() < 0.5 ? 0 : 1] : usual
                let high = (1.1 - 0.2 * Double(hoos.count) / Double(said.count - 1) + 0.05 * exp(-since / 1.5)) * (matters ? 1.07 : 0.95) * (end ? 1.18 : 1) * dice.range(0.975, 1.025)
                hoos.append(Hoo(which: which, at: at, bend: 12 * log2(high), loud: end ? 0.85 : matters ? dice.range(0.88, 1) : dice.range(0.35, 0.55)))
                // Any slower than this and he's an instrument, and any quicker and he's a pigeon.
                at += (takes[which] / high * (matters ? dice.range(1.1, 1.32) : dice.range(0.92, 1.08)) + (one.part == .little ? 0.012 : 0.07)) * hurry
                (last, owed, since) = (which, 0, since + 1)
            }
            owed = max(owed, all[i].rest * breath)
        }
        return hoos
    }

    /// A long word's got a bit more to it after the bit that matters.
    private static func syllables(_ question: String) -> [Syllable] {
        var all: [Syllable] = []
        for word in question.split(separator: " ") {
            let bare = word.lowercased().filter { $0.isLetter || $0.isNumber }
            // A dash on its own is somewhere to breathe. So's a comma, and a full stop's more of one.
            let stop = word.last { !"”’\"'".contains($0) }, rest = bare.isEmpty || stop.map(",;:".contains) == true ? 0.22 : stop.map(".?!".contains) == true ? 0.4 : 0
            if !bare.isEmpty {
                let name = bare.unicodeScalars.enumerated().reduce(0) { $0 + Int($1.element.value) * ($1.offset + 3) }
                all.append(Syllable(part: little.contains(bare) ? .little : .matters, name: name))
                if bare.count > 8 { all.append(Syllable(part: .more, name: name + 1)) }
            }
            if !all.isEmpty { all[all.count - 1].rest = max(all[all.count - 1].rest, rest) }
        }
        return all
    }
}
