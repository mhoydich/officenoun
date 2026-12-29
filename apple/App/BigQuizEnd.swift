import SwiftUI

/// Eight questions later. They're standing the way they were, only now whoever knew the most is as big as the wall, and it goes down from there.
/// It's how it ended, so nobody comes off it because they've gone to put the kettle on.
struct BigQuizEnd: View {
    let evening: Evening
    /// Everybody who's here.
    let order: [PlayerIdentity]
    /// Everybody who was when it finished, and what they'd got.
    @State private var there: [PlayerIdentity]
    @State private var scores: [UUID: Int]
    /// Whoever's come in since.
    @State private var late: Set<UUID> = []
    @State private var hops = 0
    @State private var named = false
    @State private var soft: BigQuizSoft?

    /// Where somebody is, how big they are, and how much room there is for their name.
    private struct Spot: Identifiable {
        let who: PlayerIdentity
        let square: CGFloat, x: CGFloat, room: CGFloat
        var id: UUID { who.id }
    }

    init(evening: Evening, order: [PlayerIdentity]) {
        (self.evening, self.order) = (evening, order)
        _there = State(initialValue: order)
        _scores = State(initialValue: evening.world.quiz.scores)
    }

    private func points(_ one: PlayerIdentity) -> Int { scores[one.id] ?? 0 }
    private func called(_ one: PlayerIdentity) -> String { evening.who(one.id) == nil ? one.name.lowercased() : evening.name(one.id) }

    var body: some View {
        let sorted = there.enumerated().sorted { a, b in points(a.element) == points(b.element) ? a.offset < b.offset : points(a.element) > points(b.element) }.map(\.element)
        let most = sorted.first.map(points) ?? 0, best = most > 0 ? sorted.filter { points($0) == most } : [], rest = sorted.filter { one in !best.contains(one) }
        ZStack {
            // If nobody knew any of them, somebody has to have.
            BigWinner(name: best.isEmpty ? "the owl" : names(best, of: sorted.count), line: best.isEmpty ? "it was all on the clipboard." : best.count > 1 ? "there’s only one torch." : Remark.podium(1, of: sorted.count),
                      tint: best.first?.colorHex ?? 0xf39d44) { people(best, rest) }
            // Their name goes right across, so it's under that, and it's dark because all the lights are on.
            BigNumber(evening: evening).colorMultiply(Look.ink).opacity(named ? 0.9 : 0).animation(.easeOut(duration: 0.4), value: named).offset(y: 226)
            BigButton(name: "quiz.again", says: "Again", first: true) { evening.send(.quizStart) } inside: { BigPlate(text: "again", size: 48) }
                .frame(width: 300, alignment: .trailing).offset(x: 960 - Big.side - 150, y: 1000 - 540)
        }
        .task { soft = await BigQuizSoft.made() }
        .onChange(of: order) { _, now in
            let new = now.filter { one in !there.contains { $0.id == one.id } }
            late.formUnion(new.map(\.id))
            var all = there.map { one in now.first { $0.id == one.id } ?? one } + new
            let most = all.map(points).max() ?? 0
            // There's only so much wall. If it's full, whoever's gone home and knew the least makes room, but not whoever won.
            while all.count > 8, let gone = all.indices.filter({ i in !now.contains { $0.id == all[i].id } && (most == 0 || points(all[i]) < most) }).min(by: { points(all[$0]) < points(all[$1]) }) { all.remove(at: gone) }
            there = all
        }
        .task {
            for wait in [0.35, 0.5, 0.5] {
                try? await Task.sleep(for: .seconds(wait))
                if Task.isCancelled { return }
                hops += 1
            }
            named = true
        }
    }

    private func names(_ best: [PlayerIdentity], of many: Int) -> String {
        if many == 1 { return "you" }
        let names = best.map(called)
        return switch names.count {
        case 1: names[0]
        case many: many == 2 ? "both of you" : "all of you"
        case 2: "\(names[0]) and \(names[1])"
        case 3: "\(names[0]), \(names[1]) and \(names[2])"
        default: "\(["four", "five", "six", "seven"][min(3, names.count - 4)]) of you"
        }
    }

    /// The owl, whoever won, and then the others going along, each a square smaller than whoever they're behind.
    private func spots(_ best: [PlayerIdentity], _ rest: [PlayerIdentity]) -> (owl: CGFloat, square: CGFloat, big: [Spot], small: [Spot]) {
        let him: CGFloat = best.isEmpty ? 18 : 8, gap: CGFloat = rest.isEmpty ? 0 : 20, whole = Big.size.width - Big.side * 2 - gap, most: CGFloat = [18, 15, 12, 10][min(3, max(0, best.count - 1))]
        let square = min(most, ((whole - him * 24 - CGFloat(rest.count) * 138) / CGFloat(max(1, best.count)) / 23.5).rounded(.down)), wide = square * 23.5
        let left = him * 24 + CGFloat(best.count) * wide, room = whole - left
        var above: [Int] = []
        for one in rest where above.last != points(one) { above.append(points(one)) }
        // Everybody has twenty-three squares across, and whoever's got a longer name needs a bit more, within reason.
        let names = rest.map { min(244, BigQuizNames.wide(BigQuizNames.short(called($0), 0)) + 24) }, tops = stride(from: CGFloat(13), through: 6, by: -1)
        func sized(_ top: CGFloat) -> [CGFloat] { rest.map { max(6, top - CGFloat(above.firstIndex(of: points($0)) ?? 0)) } }
        func more(_ sizes: [CGFloat]) -> [CGFloat] { zip(names, sizes).map { max(0, $0 - $1 * 23) } }
        let sizes = sized(tops.first { top in sized(top).reduce(0, +) * 23 + more(sized(top)).reduce(0, +) <= room } ?? tops.first { sized($0).reduce(0, +) * 23 <= room } ?? 6), needs = more(sizes)
        var spare = room - sizes.reduce(0, +) * 23, shares = sizes.map { $0 * 23 }
        // The shortest get theirs first, so one very long one doesn't cost everybody else theirs.
        for (n, i) in needs.indices.sorted(by: { needs[$0] < needs[$1] }).enumerated() {
            let some = min(needs[i], spare / CGFloat(rest.count - n))
            shares[i] += some
            spare -= some
        }
        let over = min(3, spare / max(1, sizes.reduce(0, +)))
        for i in shares.indices { shares[i] += sizes[i] * over }
        let all = left + gap + shares.reduce(0, +)
        var x = (-all / 2).rounded(), big: [Spot] = [], small: [Spot] = []
        let owl = x + him * 11
        x += him * 24
        // They've got their phone out to one side, so that's the side they need the room.
        for one in best { big.append(Spot(who: one, square: square, x: x + square * 13, room: wide)); x += wide }
        x += gap
        for (i, one) in rest.enumerated() { small.append(Spot(who: one, square: sizes[i], x: (x + shares[i] / 2).rounded(), room: shares[i] - 24)); x += shares[i] }
        return (owl, him, big, small)
    }

    @ViewBuilder private func people(_ best: [PlayerIdentity], _ rest: [PlayerIdentity]) -> some View {
        let all = spots(best, rest), floor: CGFloat = 936 - 540
        ZStack {
            if all.big.count > 1 { shared(all.big) }
            BigQuizOwl(square: all.square, hops: hops, still: evening.still).equatable().offset(x: all.owl, y: floor - all.square * 16)
            // If it only says how many of them there are, then it says who they are as well.
            ForEach(all.big) { one in guest(one, .init(eyes: .up, turned: false, phone: 1), hops, 0.45, named: best.count > 1 && (rest.isEmpty || best.count > 3)) }
            ForEach(all.small) { one in guest(one, .init(eyes: .ahead, turned: true, phone: 1), 0, 0.3, named: true) }
        }
        .frame(width: Big.size.width, height: Big.size.height)
    }

    /// More than one of them, so it's half one colour and half the other, or as many as there are.
    private func shared(_ big: [Spot]) -> some View {
        let far = Big.size.width + Big.spill * 2, foot = Big.size.height - 936 + Big.spill, high = 936 + Big.spill
        func across(_ mix: UInt32, _ much: Double) -> LinearGradient {
            var stops: [Gradient.Stop] = []
            for (i, one) in big.enumerated() {
                let color = Color(rgb: Horse.mix(one.who.colorHex, mix, much))
                func at(_ x: CGFloat) -> CGFloat { (x + far / 2) / far }
                if i > 0 { stops.append(.init(color: color, location: at((big[i - 1].x + one.x) / 2 + 34 - one.square * 1.5))) }
                if i + 1 < big.count { stops.append(.init(color: color, location: at((one.x + big[i + 1].x) / 2 - 34 - one.square * 1.5))) }
            }
            return LinearGradient(stops: stops, startPoint: .leading, endPoint: .trailing)
        }
        return ZStack {
            across(0xffffff, 0.1).frame(width: far, height: high).offset(y: 936 - 540 - high / 2)
            if let halo = soft?.halo { Image(decorative: halo, scale: 1).resizable().renderingMode(.template).foregroundStyle(Color(rgb: 0xfffaf0)).frame(width: 2100, height: 1100).offset(y: 20).opacity(0.62) }
            across(0x000000, 0.42).frame(width: far, height: foot).offset(y: 936 - 540 + foot / 2)
        }
    }

    /// Anybody who comes in now walks in on the end, and whoever's in the way moves up.
    private func guest(_ one: Spot, _ manner: BigQuizGuest.Manner, _ hops: Int, _ hot: Double, named: Bool) -> some View {
        BigBellsWalk(to: one.x, square: one.square, from: late.contains(one.id) ? 1160 : nil, still: evening.still) { going in
            var how = manner
            if going != 0 { (how.eyes, how.turned) = (.ahead, going < 0) }
            return ZStack {
                BigQuizGuest(day: one.who.nounDay, name: "", room: 10, tint: one.id == evening.me.id ? nil : one.who.colorHex, square: one.square, manner: how, hops: hops, halo: soft?.halo, hot: hot, still: evening.still).equatable()
                    .accessibilityLabel(called(one.who))
                if named {
                    Text(BigQuizNames.short(called(one.who), one.room)).font(Big.bold(BigQuizNames.size)).foregroundStyle(Look.ink).lineLimit(1).truncationMode(.tail).frame(width: one.room, height: 48)
                        .offset(y: one.square * CGFloat(BigQuizHead.over(one.who.nounDay) - 16) - 34)
                        .opacity(self.named ? 1 : 0).animation(.easeOut(duration: 0.4), value: self.named)
                        .accessibilityHidden(true)
                }
            }
        }
        .offset(y: 936 - 540 - one.square * 16)
    }
}

/// How many squares of nothing there are over somebody's head. Some of them have got a lot of hat.
@MainActor
enum BigQuizHead {
    private static var known: [Int: Int] = [:]

    static func over(_ day: Int) -> Int {
        if let row = known[day] { return row }
        if known.count > 40 { known = [:] }
        let row = (Cast.roster?.noun(on: day).pixels.firstIndex { $0 != 0 } ?? 0) / 32
        known[day] = row
        return row
    }
}
