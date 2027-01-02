import Foundation

/// Somebody who's just started at the office: what a stranger would call them, and how hard that is to act out.
struct Starter: Decodable, Equatable, Identifiable, Sendable {
    enum Grade: String, Decodable, Sendable { case easy, middling, hard }

    let name: String
    let grade: Grade
    let silly: Bool
    /// The glasses they came in, and which of the museum's walls shows them off.
    let glasses: String
    let wall: Picture.Kind
    /// Their head the way the Nouns keep it: top, right, bottom, left, and then how many squares of which colour.
    private let runs: [UInt8]
    var id: String { name }

    private enum CodingKeys: String, CodingKey { case name, grade, silly, glasses, wall, squares }

    init(from decoder: Decoder) throws {
        let row = try decoder.container(keyedBy: CodingKeys.self)
        name = try row.decode(String.self, forKey: .name)
        grade = try row.decode(Grade.self, forKey: .grade)
        silly = try row.decodeIfPresent(Bool.self, forKey: .silly) ?? false
        glasses = try row.decode(String.self, forKey: .glasses)
        wall = try row.decode(Picture.Kind.self, forKey: .wall)
        runs = Array(try row.decode(Data.self, forKey: .squares))
        guard runs.count > 5, runs.count.isMultiple(of: 2), runs[3] < runs[1], runs[1] <= 32, runs[0] <= runs[2], runs[2] < 32 else { throw StationError.badCollection }
    }

    /// Thirty-two rows of thirty-two. Nought is nothing there.
    var squares: [UInt8] {
        var all = [UInt8](repeating: 0, count: 1024)
        var x = Int(runs[3]), y = Int(runs[0])
        for i in stride(from: 4, to: runs.count, by: 2) {
            for _ in 0..<runs[i] where y < 32 {
                all[y * 32 + x] = runs[i + 1]
                x += 1
                if x == runs[1] { (x, y) = (Int(runs[3]), y + 1) }
            }
        }
        return all
    }
}

/// Everybody who could be new, from Heads.json, and the order they come in. A night is the same in every house.
struct Intake: Decodable, Sendable {
    let palette: [UInt32]
    let heads: [Starter]

    private enum Part: CaseIterable { case easy, middling, hard, silly }
    /// How a ten goes. Two to warm up, the silly ones in the middle, a hard one when you think you've got the hang of it, and one to go out on.
    private static let shape: [Part] = [.easy, .easy, .middling, .middling, .silly, .silly, .middling, .easy, .hard, .easy]
    static let ten = shape.count
    var nights: Int { heads.count / Self.ten }

    init(reading file: URL) throws {
        self = try JSONDecoder().decode(Self.self, from: Data(contentsOf: file))
        for part in Part.allCases where pile(part).count != nights * Self.shape.count(where: { $0 == part }) { throw StationError.badCollection }
    }

    private func pile(_ part: Part) -> [Starter] {
        heads.filter { part == ($0.silly ? .silly : $0.grade == .easy ? .easy : $0.grade == .hard ? .hard : .middling) }
    }

    /// Everybody, in tens. Tonight's first, then the nights furthest from this one, so tomorrow's is the last you'd get to.
    func tens(on day: Int) -> [[Starter]] {
        let (time, night) = (max(1, day) - 1).quotientAndRemainder(dividingBy: nights)
        // Nobody comes back until everybody's been, and then they're dealt again. There are two halves, always the same two
        // and always in that order, so it's a week at the very least before you see somebody again.
        var first = Dice(state: 1), dice = Dice(state: UInt64(time))
        var piles = Part.allCases.map { part in
            let all = first.shuffle(pile(part)), half = all.count / 2
            return dice.shuffle(Array(all[half...])) + dice.shuffle(Array(all[..<half]))
        }
        let all = (0..<nights).map { _ in Self.shape.map { part in piles[Part.allCases.firstIndex(of: part)!].removeLast() } }
        let others = (1..<nights).sorted { (abs(nights - 2 * $0), $0) < (abs(nights - 2 * $1), $1) }
        return ([0] + others).map { all[(night + $0) % nights] }
    }

    /// A phone's own dice land differently in every house, and Swift won't promise its shuffle stays the same. These are ours.
    private struct Dice {
        var state: UInt64
        mutating func roll(_ sides: Int) -> Int {
            state &+= 0x9e37_79b9_7f4a_7c15
            var x = state
            x = (x ^ (x >> 30)) &* 0xbf58_476d_1ce4_e5b9
            x = (x ^ (x >> 27)) &* 0x94d0_49bb_1331_11eb
            return Int((x ^ (x >> 31)) % UInt64(sides))
        }
        mutating func shuffle(_ pile: [Starter]) -> [Starter] {
            var pile = pile
            for i in stride(from: pile.count - 1, to: 0, by: -1) { pile.swapAt(i, roll(i + 1)) }
            return pile
        }
    }
}

/// Tonight, and who's been introduced already, so nobody has to be introduced twice.
struct Rota: Sendable {
    let day: Int
    private let tens: [[Starter]]
    private(set) var met: [String]

    /// What was saved last night doesn't count tonight.
    init(_ intake: Intake, day: Int, saved: String = "") {
        self.day = day
        tens = intake.tens(on: day)
        let parts = saved.split(separator: ":", maxSplits: 1), known = Set(intake.heads.map(\.name))
        guard parts.count == 2, Int(parts[0]) == day else { met = []; return }
        met = parts[1].split(separator: ",").map(String.init).filter(known.contains)
    }

    var saved: String { "\(day):" + met.joined(separator: ",") }

    mutating func meet(_ starter: Starter) {
        if !met.contains(starter.name) { met.append(starter.name) }
    }

    /// Who's in line for the next go. A ten nobody's started keeps its shape, so those go first. Then whoever's left over,
    /// and once you've met the lot, the ones you met longest ago.
    var line: [Starter] {
        let known = Set(met), fresh = tens.filter { ten in !ten.contains { known.contains($0.name) } }
        let begun = tens.filter { ten in ten.contains { known.contains($0.name) } }.joined()
        let again = met.compactMap { name in begun.first { $0.name == name } }
        return fresh.flatMap { $0 } + begun.filter { !known.contains($0.name) } + again
    }
}
