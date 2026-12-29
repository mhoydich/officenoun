import Foundation

/// What's said at the track. Every line's about something that's really happening.
/// There's no prize. There's a carrot, and everybody gets one.
enum Downs {
    static let places = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"]

    static func name(_ horse: Int) -> String { Track.names.indices.contains(horse) ? Track.names[horse] : "somebody new" }

    /// How far one's in front of another, the way anybody leaning on the rail would say it.
    static func gap(_ lengths: Double) -> String {
        switch lengths {
        case ..<0.08: "a nose"
        case ..<0.2: "a head"
        case ..<0.4: "a neck"
        case ..<0.75: "half a length"
        case ..<1.25: "a length"
        case ..<1.75: "a length and a half"
        case ..<8.5: "\(Tally.word(Int(lengths.rounded()))) lengths"
        default: "a long way"
        }
    }

    /// Minutes and seconds, the way they go up on the board.
    static func time(_ seconds: Double) -> String {
        let tenths = Int((seconds * 10).rounded())
        return "\(tenths / 600):" + String(format: "%02d.%d", tenths % 600 / 10, tenths % 10)
    }

    /// Which race it is, and how long until they're off.
    static func status(_ race: Track, at now: Date) -> String {
        let moment = race.moment(at: now), into = now.timeIntervalSince(Track.start(race.number)), name = "race \(moment.number.formatted(.number.locale(Locale(identifier: "en_US"))))"
        let left = max(0, Int(moment.next)), clock = "\(left / 60):" + String(format: "%02d", left % 60)
        if into < Track.off { return "\(name), off in \(clock)" }
        return moment.scene == "ground" || moment.scene == "wide" ? "\(name), and they’re off" : "\(name) • the next one’s off in \(clock)"
    }

    /// Whoever's got the loudspeaker. A line stays up for five seconds, so it's judged from when it starts and not from whoever's in front this instant.
    static func call(_ race: Track, at now: Date) -> String {
        let start = Track.start(race.number), into = now.timeIntervalSince(start), moment = race.moment(at: now)
        let names = moment.runs.map(name), rests = moment.rests.map(name)
        switch moment.scene {
        case "card":
            if into < 12 { return "here’s who’s in it. nobody knows how this one goes, and that includes us." }
            if into < 24, rests.count == 4 { return "\(rests[0]), \(rests[1]), \(rests[2]) and \(rests[3]) are in the field, eating." }
            let stall = Int(into / 6) % names.count
            return "stall \(Tally.word(stall + 1)), \(names[stall])."
        case "parade": return into < 84 ? "out they come. everybody’s walking. it won’t last." : "\(names[race.number % names.count])’s looking at the crowd. the crowd’s looking back."
        case "photo":
            guard let result = moment.result, let times = moment.times?.sorted() else { return "don’t ask me. there’s a photo." }
            // On the straight they're doing a little over five and a half lengths a second.
            return "it’s \(name(result[0])), by \(gap((times[1] - times[0]) * 5.6))."
        case "result":
            guard let result = moment.result else { return "everybody gets a carrot." }
            return "\(name(result[1])) was second and \(name(result[2])) was third. everybody gets a carrot."
        case "nobody": return "we couldn’t get the number, so nobody was first. everybody gets a carrot."
        case "five": return "there’s another one in a minute. there’s always another one."
        default: break
        }
        let since = into - Track.off
        if since < -2 { return "in they go, one at a time." }
        if since < 0 { return "it’s gone quiet. that’s everybody breathing in." }
        if since < 4 { return "they’re off. most of them on purpose." }
        let beat = race.moment(at: start.addingTimeInterval(Track.off + max(4, (since / 5).rounded(.down) * 5)))
        guard moment.known else { return "no number yet. they’re running for the exercise." }
        let running = beat.order.map { names[$0] }, far = beat.positions[beat.order[0]], by = gap(far - beat.positions[beat.order[1]]), turn = Int(since / 5)
        switch far {
        case ..<48: return "\(running[0])’s out first. it doesn’t mean anything yet."
        case 185..<222: return "halfway, and it’s \(running[0]) by \(by)."
        case 262..<300: return "last bend. \(running[0]) leads by \(by)."
        case 327..<372: return "into the straight, and it’s \(running[0]) by \(by)."
        case 372...: return "\(running[1])’s still coming."
        default: return [ "\(running[0]) leads by \(by). \(running[1])’s second.", "\(running[7])’s last, and having a lovely time.", "\(running[2])’s third and hasn’t said a word."][turn % 3]
        }
    }

    /// How yours is doing.
    static func yours(_ race: Track, stall: Int, at now: Date) -> String? {
        let moment = race.moment(at: now), into = now.timeIntervalSince(Track.start(race.number))
        guard moment.known, into > Track.off + 3, let place = moment.order.firstIndex(of: stall) else { return nil }
        return places[place]
    }
}
