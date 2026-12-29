import SwiftUI

/// Office Blitz. The owl asks, everybody looks up at the same question, and the lamp over it goes down while they think.
struct BigQuiz: View {
    let evening: Evening
    @State private var night = BigQuizNight()
    @State private var soft: BigQuizSoft?
    /// What's up on the wall. It's changed in the dark, a moment after they've been told.
    @State private var shown: QuizQuestion?
    @State private var room = 0
    /// They've been told what it was.
    @State private var told = false
    /// That was the last one, and the lights have gone up on whoever won.
    @State private var over = false
    /// How much of the lamp's left, whether somebody's turned it off, and when it last shook.
    @State private var level = 1.0
    @State private var out = false
    @State private var shook: Date?
    /// How many of the plates are on.
    @State private var plates = 0
    /// How far through the answer it is: who jumped, what the owl's got to say, why, changing places, and there.
    @State private var step = 0
    /// Whoever's only just said, and hasn't looked up from their phone.
    @State private var busy: Set<UUID> = []
    /// Which plate the remote's on. It's always on something, so with phones in the room there's only a light on it once somebody's moved it.
    @State private var aimed: Int?
    @State private var last: Int?
    @State private var pushed: Int?
    @State private var used: Date?

    init(evening: Evening) {
        self.evening = evening
        // They might only have been to look at something else, and then it's the way they left it.
        if quiz.phase == .question || quiz.phase == .reveal { _night = State(initialValue: BigQuizNight(people, quiz.scores)) }
    }

    private var quiz: QuizSnapshot { evening.world.quiz }
    /// The remote's only playing if somebody's been answering with it.
    private var remote: Bool { quiz.answers[evening.me.id] != nil || quiz.streaks[evening.me.id] != nil }
    private var people: [UUID] { evening.playing(remote).map(\.id) }

    var body: some View {
        ZStack {
            if over {
                BigQuizEnd(evening: evening, order: evening.playing(remote)).opacity(out ? 0 : 1).transition(.asymmetric(insertion: .opacity.animation(.easeOut(duration: 0.45)), removal: .opacity.animation(.easeOut(duration: 0.2))))
            } else {
                // By then there's nothing on, so there's nothing to fade.
                wall.transition(.asymmetric(insertion: .opacity.animation(.easeOut(duration: 0.3)), removal: .identity))
            }
        }
        .frame(width: Big.size.width, height: Big.size.height)
        .task { soft = await BigQuizSoft.made() }
        .task(id: used) {
            guard used != nil else { return }
            try? await Task.sleep(for: .seconds(12))
            if !Task.isCancelled { used = nil }
        }
        .onChange(of: people, initial: true) { night.come(people) }
        .task(id: night.leaving) {
            guard !night.leaving.isEmpty else { return }
            try? await Task.sleep(for: .seconds(1.8))
            if !Task.isCancelled { night.left(night.leaving) }
        }
        .task(id: Moment(phase: quiz.phase, round: quiz.roundIndex, id: quiz.question?.id)) { await go() }
        .onChange(of: quiz.secondsRemaining) { _, left in tick(left) }
        .onChange(of: quiz.answers) { old, new in said(new.keys.filter { old[$0] == nil }) }
        .saidAloud(aloud)
    }

    private struct Moment: Equatable { let phase: QuizSnapshot.Phase, round: Int, id: String? }

    // MARK: One thing after another

    private func go() async {
        switch quiz.phase {
        case .lobby:
            if over {
                withAnimation(.easeOut(duration: 0.14)) { out = true }
                try? await Task.sleep(for: .seconds(0.2))
                if Task.isCancelled { return }
            }
            (shown, plates, step, level) = (nil, 0, 0, 1)
            (told, out, over) = (false, false, false)
            night.begin()
        case .question:
            let first = shown == nil && !over && plates == 0 && level == 1 && quiz.secondsRemaining < 13
            busy = []
            if !first {
                // Out, and while it's out it's somewhere else. An old television might need a moment longer to get it out.
                withAnimation(.easeOut(duration: 0.14)) { (level, plates, out) = (0, 0, true) }
                try? await Task.sleep(for: .seconds(0.3))
                if Task.isCancelled { return }
            }
            (shown, room, step) = (quiz.question, quiz.roundIndex, 0)
            (told, over) = (false, false)
            if quiz.roundIndex == 0 { night.begin() }
            withAnimation(.lamp(true)) { (level, out) = (Double(quiz.secondsRemaining) / Double(ArcadeEngine.quizSeconds), false) }
            if first { plates = 4; return }
            try? await Task.sleep(for: .seconds(0.3))
            for i in 1...4 where !Task.isCancelled {
                plates = i
                try? await Task.sleep(for: .seconds(0.09))
            }
        case .reveal:
            (shown, room, plates, step) = (quiz.question, quiz.roundIndex, 4, 0)
            (told, over) = (true, false)
            withAnimation(.lamp(true)) { (level, out) = (1, false) }
            let right = people.filter { quiz.answers[$0] == quiz.question?.correctIndex }
            try? await Task.sleep(for: .seconds(0.06))
            night.hop(right)
            if right.count == people.count { night.hop([Self.owl]) }
            for (next, wait) in [(1, 0.3), (2, word == nil ? 0.9 : 1.5), (3, word == nil ? 2.2 : 1.7), (4, 1.7)] {
                try? await Task.sleep(for: .seconds(wait))
                if Task.isCancelled { return }
                if next == 1 { night.hop(right) }
                if next == 3 { night.settle(quiz.scores) }
                step = next
            }
        case .podium:
            if shown != nil {
                withAnimation(.easeOut(duration: 0.1)) { (level, plates, out) = (0, 0, true) }
                try? await Task.sleep(for: .seconds(0.12))
                if Task.isCancelled { return }
            }
            (shown, step, told, over, out) = (nil, 0, false, true, false)
        }
    }

    /// It's a second lower every second, but it gets there smoothly.
    private func tick(_ left: Int) {
        guard quiz.phase == .question, left < ArcadeEngine.quizSeconds, shown?.id == quiz.question?.id else { return }
        withAnimation(.linear(duration: 1)) { level = max(0, Double(left - 1) / Double(ArcadeEngine.quizSeconds)) }
        guard left <= 3 else { return }
        shook = .now
        // Anybody who's still thinking jumps when it does.
        night.hop(people.filter { quiz.answers[$0] == nil })
    }

    private func said(_ who: [UUID]) {
        guard quiz.phase == .question, !who.isEmpty else { return }
        busy.formUnion(who)
        Task {
            try? await Task.sleep(for: .seconds(1.2))
            busy.subtract(who)
        }
    }

    // MARK: The wall

    private var board: BigQuizBoard { BigQuizBoard(beside: shown.flatMap { BigQuizPicture($0, answered: false) } != nil) }
    private var places: BigQuizPlaces { shown == nil ? BigQuizPlaces(waiting: night.order) : BigQuizPlaces(night.order, night.points) }
    /// He hops when they've all got it.
    private static let owl = UUID(uuidString: "00000000-0000-4000-8000-0000000000FF")!

    @ViewBuilder private var wall: some View {
        let board = board, places = places
        BigQuizWall(soft: soft, room: shown == nil ? BigQuizWall.rooms[6] : BigQuizWall.rooms[room % BigQuizWall.rooms.count], x: shown == nil ? Self.waiting.midX - 960 : board.lamp.x, wide: board.lamp.wide, level: level, out: out, shook: shook, still: evening.still)
        if let shown {
            asked(shown, board).opacity(out ? 0 : 1).id(shown.id).transition(.opacity.animation(.easeOut(duration: 0.16)))
            let answers = board.answers(shown)
            ForEach(answers.indices, id: \.self) { i in
                BigQuizPlate(i: i, words: answers[i], size: board.plate(i).size, narrow: board.beside, lit: lit(i), right: told && !out && i == shown.correctIndex, down: pushed == i, halo: soft?.halo).equatable().placed(board.plate(i))
            }
        } else { waiting.opacity(out ? 0 : 1) }
        best(places)
        BigQuizRow(places: places, evening: evening, hops: night.hops, climbing: night.climbing, leaving: night.leaving, halo: soft?.halo) { place in
            var how = manner(place, places)
            if out { how.light *= 0.2 }
            return how
        }
        // There's only one of him. The big one's gone before the small one's there.
        BigQuizOwl(square: 15, light: out ? 0.2 : 1, still: evening.still).equatable().offset(x: 275 - 960, y: 936 - 240 - 540).opacity(shown == nil ? 1 : 0).animation(.easeOut(duration: 0.1), value: shown == nil)
        BigBellsWalk(to: places.owl, square: 8, still: evening.still) { _ in BigQuizOwl(square: 8, light: out ? 0.2 : 1, hops: night.hops[Self.owl] ?? 0, still: evening.still).equatable() }.id(shown == nil)
            .offset(y: 936 - 128 - 540).opacity(shown == nil ? 0 : 1).animation(.easeOut(duration: 0.1), value: shown == nil)
        let number = !out && (quiz.phase == .lobby || told && step >= 2)
        BigNumber(evening: evening).opacity(number ? 1 : 0).animation(number ? .easeOut(duration: 0.3).delay(0.1) : .easeOut(duration: 0.1), value: number)
        buttons(board)
    }

    /// The question, and once it's been answered, why.
    @ViewBuilder private func asked(_ question: QuizQuestion, _ board: BigQuizBoard) -> some View {
        let late = !board.beside && told && step >= 2 ? BigQuizPicture(question, answered: true) : nil
        ZStack {
            if board.beside, let picture = BigQuizPicture(question, answered: false) {
                BigQuizHung(picture: picture, library: evening.library, square: BigQuizBoard.square, soft: soft, level: level).placed(board.picture)
            }
            if !told || step == 0 || (step == 1 && word == nil) {
                BigQuizText(words: board.asked(question), along: board.beside ? .leading : .center)
                    .foregroundStyle(Look.cream).opacity(told ? 0.5 : 0.66 + 0.34 * min(1, level / 0.5)).animation(.easeOut(duration: 0.2), value: told)
                    .placed(board.question, board.beside ? .leading : .center).transition(Self.turn)
            } else if step == 1, let word {
                BigWords(text: word, size: CGSize(width: min(1300, board.question.width - 40), height: 178)).placed(board.question).transition(Self.turn)
            } else {
                let alone = !board.beside && late == nil
                BigQuizText(words: board.why(question), bold: false, along: alone ? .center : .leading)
                    .foregroundStyle(Look.cream).placed(board.why(late != nil), alone ? .center : .leading).transition(Self.turn)
                if let late { BigQuizHung(picture: late, library: evening.library, square: BigQuizBoard.small, soft: soft, lamp: false).placed(board.late).transition(Self.turn) }
            }
        }
    }

    /// One thing's gone before the next one's there, or you'd be reading both.
    private static let turn = AnyTransition.asymmetric(insertion: .opacity.animation(.easeOut(duration: 0.24).delay(0.1)), removal: .opacity.animation(.easeOut(duration: 0.1)))

    /// When it's all of them, or none of them, or only one, he's got something to say about it.
    private var word: String? {
        guard let question = quiz.question, people.count > 1 else { return nil }
        let right = people.filter { quiz.answers[$0] == question.correctIndex }
        return switch right.count {
        case 0: "nobody."
        case people.count: people.count == 2 ? "both of you." : "all of you."
        case 1 where people.count > 2: "just \(evening.name(right[0]))."
        default: nil
        }
    }

    private static let waiting = CGRect(x: 560, y: 190, width: 1264, height: 270)
    @ViewBuilder private var waiting: some View {
        BigQuizText(words: BigQuizWords.set("i’ve got eight questions. they’re not all about owls.", Self.waiting.width, Self.waiting.height, most: 120)).foregroundStyle(Look.cream).placed(Self.waiting).transition(.opacity.animation(.easeOut(duration: 0.16)))
    }

    /// Whoever's winning is standing in his light.
    @ViewBuilder private func best(_ places: BigQuizPlaces) -> some View {
        let xs = night.best.compactMap { places.x($0) }
        if shown != nil, let from = xs.min(), let to = xs.max(), let halo = soft?.halo {
            Image(decorative: halo, scale: 1).resizable().renderingMode(.template).foregroundStyle(Color(rgb: 0xffd28c)).frame(width: to - from + places.square * 44, height: 132).offset(y: -34)
                .frame(width: to - from + places.square * 44, height: 100, alignment: .top).clipped()
                .offset(x: (from + to) / 2, y: 941 - 540 + 50).opacity(0.55)
                .animation(.easeInOut(duration: 0.8), value: night.order).transition(.opacity)
        }
    }

    // MARK: Light

    private var alone: Bool { evening.phones.isEmpty }
    private var using: Bool { alone || used != nil }

    private func lit(_ i: Int) -> Double {
        guard plates > i else { return 0 }
        if told { return i == shown?.correctIndex ? 1 : alone && i == quiz.answers[evening.me.id] ? 0.3 : 0.02 }
        if let said = quiz.answers[evening.me.id] { return alone ? (i == said ? 1 : 0.06) : 0.86 }
        return !using || aimed == nil ? 0.86 : aimed == i ? 1 : 0.32
    }

    // MARK: People

    private func manner(_ place: BigQuizPlaces.Place, _ places: BigQuizPlaces) -> BigQuizGuest.Manner {
        guard let shown else { return .init(eyes: .ahead, turned: true, phone: 0.75) }
        let said = quiz.answers[place.id], inward = place.x > 0
        if !told {
            guard said != nil else { return .init(turned: inward, phone: 0.8, high: 1, thinking: true, hurried: quiz.secondsRemaining <= 5) }
            guard !busy.contains(place.id) else { return .init(eyes: .down, turned: inward, light: 0.4, phone: 1) }
            // They've said, so now they've got time to see who hasn't.
            let slow = places.people.filter { quiz.answers[$0.id] == nil }.min { abs($0.x - place.x) < abs($1.x - place.x) }
            return .init(eyes: slow == nil ? .down : .ahead, turned: slow.map { $0.x < place.x } ?? inward, light: 0.4, phone: 0.35)
        }
        let right = said == shown.correctIndex
        switch step {
        case 0, 1: return .init(eyes: right ? .up : .shut, turned: inward, light: right ? 1 : 0.55, phone: right ? 1 : 0.3, high: step == 0 ? 5 : 3, said: said, right: right)
        case 2: return .init(eyes: .up, turned: inward, light: right ? 1 : 0.75, phone: right ? 0.9 : 0.4, said: said, right: right)
        default:
            // Whoever's gone the furthest is who you'd look at, and while they're on their way they've got most of the light.
            let to = night.climbing.compactMap { places.x($0) }.min() ?? places.people.first?.x ?? 0, past = step == 3 && !night.climbing.isEmpty && !night.climbing.contains(place.id)
            return .init(eyes: .ahead, turned: to == place.x ? false : to < place.x, light: past ? 0.5 : 1, phone: past ? 0.4 : 0.75)
        }
    }

    // MARK: Words

    private var aloud: String {
        guard let question = quiz.question else { return quiz.phase == .lobby ? "i’ve got eight questions. they’re not all about owls." : "" }
        let letters = ["a", "b", "c", "d"]
        if quiz.phase == .reveal { return "it was \(letters[question.correctIndex % 4]), \(question.options[question.correctIndex]). \(BigQuizWords.quiet(question.explanation))" }
        return BigQuizWords.quiet(question.prompt) + " " + zip(letters, question.options).map { "\($0), \($1)." }.joined(separator: " ")
    }

    // MARK: The remote

    @ViewBuilder private func buttons(_ board: BigQuizBoard) -> some View {
        if quiz.phase == .lobby {
            BigButton(name: "quiz.start", says: "Ask us something", first: true) { evening.send(.quizStart) } inside: { BigPlate(text: "ask us something", size: 48) }
                .offset(x: Self.waiting.midX - 960, y: 560 - 540)
        } else {
            let options = (quiz.question ?? shown)?.options ?? []
            ForEach(options.indices, id: \.self) { i in
                BigButton(name: "quiz.\(i)", says: "\(BigQuizPlate.letters[i % 4]), \(options[i])", first: i == 0) { evening.send(.quizAnswer(i)) } inside: {
                    Under(on: { aim(i, $0) }, push: { push(i, $0) }).frame(width: board.plate(i).width, height: board.plate(i).height)
                }
                .accessibilityValue(quiz.phase == .reveal && i == quiz.question?.correctIndex ? "That was it" : "")
                .placed(board.plate(i))
            }
        }
    }

    private func aim(_ i: Int, _ on: Bool) {
        guard on else { if aimed == i { aimed = nil }; return }
        if let last, last != i { used = .now }
        (aimed, last) = (i, i)
    }
    private func push(_ i: Int, _ down: Bool) {
        if down { used = .now }
        pushed = down ? i : pushed == i ? nil : pushed
    }

    /// There's nothing to see here. It only says where the remote is, and the plate under it does the rest.
    private struct Under: View {
        let on: (Bool) -> Void, push: (Bool) -> Void
        @Environment(\.aimed) private var aimed
        @Environment(\.pushed) private var pushed
        var body: some View { Color.clear.onChange(of: aimed, initial: true) { on(aimed) }.onChange(of: pushed) { push(pushed) } }
    }
}
