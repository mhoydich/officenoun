import ImageIO
import Observation
import SwiftUI
import UniformTypeIdentifiers

/// What whoever's on the front desk knows: when you came in, what's on both channels, what's in the paper, and who'd like a call about what.
/// It has a look round when you come in, and keeps looking only while you're standing at the desk.
@MainActor @Observable
final class Lobby {
    /// Channel one has the coin's numbers on the screen all day, and small print to go with them. So it goes where the office's own coin goes, which is on our own phones. `Shop` has the other half of this.
    /// Channel two's a film of our own collection, and most of those artists haven't been asked about anybody else's phone. So the store's copy of the app hasn't got a television, and on its walls are the old pictures that came with it.
    /// It's the one switch. The walls, the desk, the television, the bells, the links and the line on the way in all ask here.
    #if OFFICE_COIN
    nonisolated static let everything = Channel.allCases
    #else
    nonisolated static let everything: [Channel] = []
    #endif
    let channels: [Channel]

    private(set) var card: TimeCard
    private(set) var calls: Calls
    private(set) var answer = Calls.Answer.notAsked
    private(set) var bulletin = Bulletin(office: nil, walls: nil)
    private(set) var wire: Wire?
    /// What's on in the screening room, and the poster for the first of them.
    private(set) var bill: FilmBill?
    private(set) var poster: CGImage?
    /// You've just come in, and this is what's on your card. There's nothing here once you've seen it.
    private(set) var arrival: TimeCard.Arrival?
    /// What he's got to say about the bell you've just touched.
    private(set) var word: String?
    /// The phone's been told not to ring, and only the phone can change that.
    private(set) var shut = false

    @ObservationIgnored let exchange: any Exchange
    @ObservationIgnored private let museum: Museum
    @ObservationIgnored private let roster: Roster
    @ObservationIgnored private let memory: UserDefaults
    @ObservationIgnored private let bulletins: BulletinStore
    @ObservationIgnored private let papers: WireStore
    @ObservationIgnored private let films: FilmStore
    @ObservationIgnored private var step = Doorstep()
    @ObservationIgnored private var inside = false
    @ObservationIgnored private var looking: Task<Void, Never>?
    @ObservationIgnored private var saying: Task<Void, Never>?
    @ObservationIgnored private var asked = Date.distantPast

    init(museum: Museum, roster: Roster, memory: UserDefaults, channels: [Channel] = Lobby.everything, exchange: (any Exchange)? = nil, bulletins: BulletinStore = .standard(), papers: WireStore = .standard(), films: FilmStore = .standard()) {
        (self.museum, self.roster, self.memory, self.channels, self.bulletins, self.papers, self.films) = (museum, roster, memory, channels, bulletins, papers, films)
        self.exchange = exchange ?? Switchboard.shared
        func kept<Thing: Decodable>(_ name: String) -> Thing? { memory.data(forKey: name).flatMap { try? JSONDecoder().decode(Thing.self, from: $0) } }
        card = kept("timecard") ?? TimeCard()
        calls = kept("calls") ?? Calls()
    }

    private func keep(_ thing: some Encodable, _ name: String) { memory.set(try? JSONEncoder().encode(thing), forKey: name) }

    /// The office's clock, which is the owl's.
    var now: Date { museum.time }

    // MARK: Coming in

    /// You've come in out of nowhere. The card's stamped either way, and you're shown it if there's nothing better to do.
    func arrive(listening: Bool) {
        if museum.cold, !inside {
            let stamped = card.stamp(at: now)
            keep(card, "timecard")
            if step.knock(regular: museum.regular, dark: true, listening: listening) {
                arrival = stamped
                (museum.expecting, museum.held) = (true, true)
                // Whatever else is going on, it's over in three seconds.
                Task { [weak self] in
                    try? await Task.sleep(for: .seconds(Opening.whole + 0.4))
                    if self?.arrival == stamped { self?.seen() }
                }
            } else if museum.regular, listening, !step.sent {
                tell(stamped)
            }
        }
        inside = true
        look()
    }

    /// Somebody sent you, so you've got somewhere to be.
    func sent() {
        step.sentFor()
        seen()
    }

    func seen() {
        arrival = nil
        (museum.expecting, museum.held) = (false, false)
    }

    func leave() {
        inside = false
        step.gone()
        seen()
        looking?.cancel()
    }

    /// The same card, read out.
    private func tell(_ arrival: TimeCard.Arrival) {
        let noun = roster.noun(on: arrival.day)
        let missed = arrival.missed.map { "while you were out, \(Brief.missed($0.count)). " } ?? ""
        Task {
            try? await Task.sleep(for: .seconds(1.2))
            AccessibilityNotification.Announcement("day \(arrival.day). \(PassCopy.quiet(noun.headLabel)), \(PassCopy.quiet(noun.department)), clocked in at \(TimeCard.time(arrival.stamps.last ?? now)). \(missed)\(hello)").post()
        }
    }

    // MARK: Having a look round

    private func look() {
        looking?.cancel()
        looking = Task {
            if bulletin.office == nil, bulletin.walls == nil { hear(await bulletins.kept()) }
            if wire == nil { wire = await papers.kept() }
            answer = await exchange.answer()
            if answer == .yes { shut = false }
            await book()
            await ask()
        }
    }

    /// Both channels every few minutes, and the paper when it's likely to have changed.
    private func ask() async {
        asked = now
        let heard = await bulletins.refresh(at: now, channels: channels)
        guard !Task.isCancelled else { return }
        hear(heard)
        if wire.map({ now.timeIntervalSince($0.read) > 1200 }) ?? true, let paper = try? await papers.refresh(at: now), !Task.isCancelled { wire = paper }
    }

    private func hear(_ heard: Bulletin) { bulletin = Bulletin(office: channels.contains(.office) ? heard.office : nil, walls: channels.contains(.walls) ? heard.walls : nil) }

    /// There's a poster up in the screening room. It's only fetched if you've come to the desk, where you can see it.
    private func postbill() async {
        if bill == nil { bill = await films.kept() }
        if bill.map({ now.timeIntervalSince($0.read) > 21_600 }) ?? true, let fresh = try? await films.refresh(at: now) { bill = fresh }
        guard poster == nil, let first = bill?.films.first, let file = try? await films.poster(for: first) else { return }
        poster = await Task.detached { Look.open(file, most: 520) }.value
    }

    /// While there's somebody at the desk.
    func mind() async {
        memory.set(true, forKey: "desk")
        let bill = Task { await postbill() }
        defer { bill.cancel() }
        await keepUp()
    }

    /// While there's somebody who'd like to know what's on.
    func keepUp() async {
        while !Task.isCancelled {
            if now.timeIntervalSince(asked) > 240 { await ask() }
            try? await Task.sleep(for: .seconds(5))
        }
    }

    // MARK: What there is to say

    var owl: Brief.Owl? { museum.gallery.map { .init(room: $0.room(at: museum.owlStop).number, here: museum.owlHere) } }

    /// The one line there's time for on the way in.
    var hello: String { Brief.hello(Brief.office(bulletin, at: now), owl: owl, race: Brief.race(at: now)) }
    /// His note, unless you've just asked him something.
    func note(at now: Date) -> String { word ?? Brief.note(at: now, owl: owl, special: Brief.special(bulletin, at: now), race: Brief.race(at: now)) }

    func showing(_ channel: Channel, at now: Date) -> Showing {
        channel == .office ? Brief.office(bulletin, at: now) : Brief.walls(museum.gallery, stop: museum.owlStop, elapsed: museum.elapsed, bulletin: bulletin)
    }

    // MARK: Bells

    func ringMornings() async {
        guard await flip({ $0.mornings.toggle() }) else { return }
        say(calls.mornings ? "nine every morning, then, with whoever’s clocked in. a week without you and i’ll stop ringing." : "right. no more mornings.")
    }

    func ring(about show: Calls.Show) async {
        guard await flip({ $0.flip(show) }) else { return }
        say(calls.wants(show) ? "\(show.title), \(Brief.when(show, from: now)). i’ll ring a minute before." : "right. i won’t ring.")
    }

    /// Nobody's asked until they've touched a bell, and that's the only time they are.
    private func flip(_ change: (inout Calls) -> Void) async -> Bool {
        var wanted = calls
        change(&wanted)
        let more = (wanted.mornings && !calls.mornings) || wanted.shows.count > calls.shows.count
        if more {
            answer = await exchange.answer()
            if answer == .notAsked { answer = await exchange.ask() ? .yes : .no }
            guard answer == .yes else {
                shut = true
                say("your phone’s asked me not to ring. it’s in its settings, if you change your mind.", for: 9)
                return false
            }
        }
        shut = false
        calls = wanted
        keep(calls, "calls")
        await book()
        return true
    }

    private func say(_ line: String, for time: Double = 6) {
        word = line
        AccessibilityNotification.Announcement(line).post()
        saying?.cancel()
        saying = Task { [weak self] in
            try? await Task.sleep(for: .seconds(time))
            if !Task.isCancelled, let self { (word, shut) = (nil, false) }
        }
    }

    /// A week's worth, from today. It's done again each time you come in, and nothing's touched if it'd come out the same.
    private func book() async {
        var tidied = calls
        tidied.tidy(at: now, channels: channels)
        if tidied != calls { calls = tidied; keep(calls, "calls") }
        let plan = calls.plan(at: now, roster: roster, answer: answer), booked = await exchange.booked()
        guard Set(plan.map(\.slip)) != booked else { return }
        await exchange.book(plan, pictures: Dictionary(plan.filter(\.isMorning).compactMap { call in picture(of: call).map { (call.reminder.id, $0) } }, uniquingKeysWith: { a, _ in a }))
    }

    /// Whoever it is, to go next to the words. The phone takes the file away with it.
    private func picture(of call: Calls.Call) -> URL? {
        let noun = roster.noun(on: OfficeCalendar.day(at: call.reminder.fire))
        let file = FileManager.default.temporaryDirectory.appendingPathComponent("\(call.reminder.id).png")
        guard let face = roster.portrait(noun, side: 512), let page = CGImageDestinationCreateWithURL(file as CFURL, UTType.png.identifier as CFString, 1, nil) else { return nil }
        CGImageDestinationAddImage(page, face, nil)
        return CGImageDestinationFinalize(page) ? file : nil
    }
}

/// Ring me about this. It's a small brass one, and it's lit when it's on.
struct Bell: View {
    let on: Bool
    /// On paper it's drawn in ink.
    var dark = false
    let name: String
    let act: () -> Void

    var body: some View {
        Button(action: act) {
            Image(systemName: on ? "bell.fill" : "bell").font(.system(size: 16, weight: .semibold))
                .contentTransition(.symbolEffect(.replace))
                .foregroundStyle(on ? (dark ? Look.rust : Look.gilt) : (dark ? Look.pencil : Look.cream.opacity(0.7)))
                .frame(width: 44, height: 44)
                .contentShape(Rectangle())
        }
        .buttonStyle(Pressed())
        .accessibilityLabel(name)
        .accessibilityValue(on ? "on" : "off")
        .accessibilityAddTraits(.isToggle)
    }
}
