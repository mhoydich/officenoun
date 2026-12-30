import Foundation

/// Two frames, two people, and which one each of them picked.
struct Choosing: Equatable, Sendable {
    enum Side: CaseIterable, Sendable { case left, right }
    enum Person: CaseIterable, Sendable { case first, second }
    /// The first plate goes on, and comes off again. The phone changes hands. The second plate goes on, and then they both are.
    enum Step: Sendable { case first, plate, handover, reply, both }

    private(set) var step = Step.first
    /// How many pairs have been and gone.
    private(set) var pair = 0
    private let seed: UInt32
    /// What the first person said. Nothing outside this file can ask, and `shows` won't tell until they've both picked.
    private var one: Side?
    private var two: Side?

    init(seed: UInt32 = .random(in: 0 ... .max)) { self.seed = seed }

    mutating func touch(_ side: Side) {
        switch step {
        case .first: (one, step) = (side, .plate)
        case .handover: (two, step) = (side, .reply)
        case .both: (one, two, pair, step) = (nil, nil, pair + 1, .first)
        // A second tap while the hammer's still going isn't somebody else's.
        case .plate, .reply: break
        }
    }

    /// How long it stays like that, in seconds, if it won't stay like it for good.
    var lasts: Double? { step == .plate ? 1.2 : step == .reply ? 0.75 : nil }
    mutating func next() {
        if step == .plate { step = .handover }
        if step == .reply { step = .both }
    }

    /// Whether somebody's plate is on a frame. The first one, the first time, is only ever there for whoever put it there:
    /// it isn't on a picture of the page, or on a page that somebody's turning.
    func shows(_ person: Person, on side: Side, looking: Bool) -> Bool {
        switch step {
        case .first, .handover: false
        case .plate: looking && person == .first && one == side
        case .reply: person == .second && two == side
        case .both: (person == .first ? one : two) == side
        }
    }

    var says: String {
        switch step {
        case .first, .plate: "don’t ask what they cost."
        case .handover, .reply: "good eye. hand it over, and don’t say which."
        case .both: one == two ? "the same one. you could share a wall." : "the other one. that’s two walls."
        }
    }

    /// The way it was when it had got to some other pair, with nothing on them.
    func before(_ pair: Int) -> Choosing {
        var it = Choosing(seed: seed)
        it.pair = pair
        return it
    }

    /// Who's in the frames, by their places in the list of everybody. Nobody comes back until everybody's been.
    func hung(of count: Int) -> (left: Int, right: Int) {
        let (time, place) = pair.quotientAndRemainder(dividingBy: max(1, count / 2))
        var dice = Dice(seed &+ UInt32(truncatingIfNeeded: time)), all = Array(0..<max(2, count))
        for i in stride(from: all.count - 1, to: 0, by: -1) { all.swapAt(i, dice.between(0, i)) }
        return (all[place * 2], all[place * 2 + 1])
    }
}
