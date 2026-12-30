import Foundation

/// What's on, in words short enough to go under a small screen.
struct Showing: Equatable, Sendable {
    /// Which of the two channels, or nothing if it's the lecture hall.
    var channel: Channel?
    /// Nothing if we can't tell from here.
    var title: String?
    var by: String?
    /// How far through it is.
    var part: Double?
    var next: String?
    var nextAt: Date?
}

/// What the office is doing right now, as whoever's on the front desk would tell you.
enum Brief {
    /// The bulletin's own words for something it would rather not name.
    private static let hush = "on office tv"
    private static func named(_ title: String?) -> String? { title.flatMap { $0 == hush ? nil : $0 } }

    // MARK: Both channels

    /// The film that's on, the bit of it that's on, and what's after that.
    static func office(_ bulletin: Bulletin, at now: Date) -> Showing {
        var showing = Showing(channel: .office)
        guard let office = bulletin.office else { return showing }
        let film = office.guide.last { $0.at <= now }, later = office.guide.first { $0.at > now }
        if let moment = office.moment(at: now) {
            showing.title = named(moment.now.name) ?? named(film?.title)
            // The film's own chapters come round quickly. What's on next is the next one with a name.
            showing.next = named(moment.next?.name) ?? named(later?.title)
            showing.nextAt = moment.next.flatMap { named($0.name) } == nil ? later?.at : now.addingTimeInterval(moment.nextIn)
            let index = office.chapters.lastIndex { $0 == moment.now }, long = office.duration ?? 0
            let ends = index.map { $0 + 1 < office.chapters.count ? office.chapters[$0 + 1].at : long } ?? 0, length = ends - moment.now.at
            showing.part = length > 0 ? min(1, max(0, 1 - moment.nextIn / length)) : nil
        } else if let film, now.timeIntervalSince(office.read) < 86_400 {
            showing.title = named(film.title)
            (showing.next, showing.nextAt) = (named(later?.title), later?.at)
            showing.part = later.map { min(1, max(0, now.timeIntervalSince(film.at) / max(1, $0.at.timeIntervalSince(film.at)))) }
        }
        return showing
    }

    /// The owl's round and The Walls are the same thing, so the phone already knows. Without any walls, there's what the bulletin says.
    static func walls(_ gallery: Gallery?, stop: Int, elapsed: Double, bulletin: Bulletin) -> Showing {
        var showing = Showing(channel: .walls)
        guard let gallery else {
            (showing.title, showing.by, showing.next) = (bulletin.walls?.now?.name, bulletin.walls?.now?.by, bulletin.walls?.next?.name)
            return showing
        }
        let following = (1...2).lazy.compactMap { gallery.picture(at: stop + $0) }.first
        if let picture = gallery.picture(at: stop) {
            (showing.title, showing.by) = (picture.name, picture.by.isEmpty ? nil : picture.by)
            showing.part = min(1, max(0, elapsed / Round.each))
        } else {
            showing.title = "room \(Tally.word(gallery.room(at: stop).number))"
            showing.part = min(1, max(0, elapsed / Round.hello))
        }
        showing.next = following?.name
        return showing
    }

    /// Everybody's in the same class, and there's a new one every thirty-two seconds.
    static func lecture(_ lessons: [Lesson], at now: Date) -> Showing {
        guard !lessons.isEmpty else { return Showing() }
        let clock = LessonClock(date: now, count: lessons.count)
        return Showing(title: lessons[clock.index].title, part: clock.lessonProgress, next: lessons[(clock.index + 1) % lessons.count].title, nextAt: now.addingTimeInterval(Double(clock.remaining)))
    }

    /// The two films take turns all day, and nobody needs reminding of those. Now and then there's something else on, or there's company at the track.
    static func specials(_ bulletin: Bulletin, at now: Date, most: Int = 2) -> [Calls.Show] {
        var shows = [guests(at: now)].compactMap(\.self)
        if let office = bulletin.office, office.guide.count > 10, now.timeIntervalSince(office.read) < 86_400 {
            let times = Dictionary(office.guide.map { ($0.title, 1) }, uniquingKeysWith: +)
            shows += office.guide.filter { times[$0.title]! <= 2 && named($0.title) != nil && $0.at.timeIntervalSince(now) > 120 }.map { Calls.Show(channel: .office, at: $0.at, title: $0.title) }
        }
        return Array(shows.sorted { $0.at < $1.at }.prefix(most))
    }
    /// Eight from out of town, one race only. It's worth saying so for the week before.
    static func guests(at now: Date) -> Calls.Show? {
        Track.guests.keys.map(Track.start).filter { (120..<7 * 86_400).contains($0.timeIntervalSince(now)) }.min().map { Calls.Show(channel: nil, at: $0, title: "company at the track") }
    }
    /// "3:00 pm", or "sunday, 3:00 pm" if it isn't today.
    static func when(_ show: Calls.Show, from now: Date) -> String {
        guard !OfficeCalendar.calendar.isDate(show.at, inSameDayAs: now) else { return TimeCard.time(show.at) }
        return show.at.formatted(Date.FormatStyle(locale: Locale(identifier: "en_US"), timeZone: OfficeCalendar.calendar.timeZone).weekday(.wide)).lowercased() + ", " + TimeCard.time(show.at)
    }
    /// One of those, and it's on now.
    static func special(_ bulletin: Bulletin, at now: Date) -> String? {
        guard let office = bulletin.office, office.guide.count > 10, now.timeIntervalSince(office.read) < 86_400, let film = office.guide.last(where: { $0.at <= now }) else { return nil }
        return office.guide.count { $0.title == film.title } <= 2 ? named(film.title) : nil
    }

    // MARK: In a sentence or two

    /// Where the owl is.
    struct Owl: Equatable, Sendable {
        let room: Int
        /// You're standing next to him.
        let here: Bool
    }

    /// The first thing you read at the desk. It's his note, so it's him talking.
    static func note(at now: Date, owl: Owl?, special: String?, race: TimeInterval?) -> String {
        let place = owl.map { ($0.here ? "we’re" : "i’m") + " in room \(Tally.word($0.room))" }
        let running = race.map { $0 <= 0 ? "they’re off at the track" : $0 < 45 ? "they’re at the gate at the track" : "there’s a race in \(minutes($0))" }
        let first = "it’s \(TimeCard.time(now)) in el segundo" + (special.map { ", and \($0) is on." } ?? ".")
        let rest = [place, running].compactMap(\.self).joined(separator: ", and ")
        return rest.isEmpty ? first : first + " " + rest + "."
    }

    /// The one line there's time for on the way in.
    static func hello(_ showing: Showing, owl: Owl?, race: TimeInterval?) -> String {
        let place = owl.map { "i’m in room \(Tally.word($0.room))" }
        // There's only a moment to read it, so a long title stops at its first comma.
        if let title = showing.title.map({ $0.count > 28 ? String($0.prefix { $0 != "," }) : $0 }) { return (["on tv, \(title)"] + [place].compactMap(\.self)).joined(separator: ". ") + "." }
        let running = race.map { $0 <= 0 ? "they’re off at the track" : "there’s a race in \($0 < 45 ? "a moment" : minutes($0))" }
        let both = [place, running].compactMap(\.self).joined(separator: ", and ")
        return both.isEmpty ? "come in. mind the step." : both + "."
    }

    /// How long until they're off at the track, or nought and under while they're running. Everybody's on the same clock, so there's nothing to look up.
    static func race(at now: Date) -> TimeInterval {
        let into = now.timeIntervalSince(Track.start(Track.number(at: now))) - Track.off
        return into < 70 ? -into : 300 - into
    }

    /// What it says on the pink slip.
    static func missed(_ many: Int) -> String { many == 1 ? "somebody clocked in" : "\(Tally.word(many)) people clocked in" }

    private static func minutes(_ time: TimeInterval) -> String {
        let count = max(1, Int((time / 60).rounded()))
        return count == 1 ? "a minute" : "\(Tally.word(count)) minutes"
    }
}
