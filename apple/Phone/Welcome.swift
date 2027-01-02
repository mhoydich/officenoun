import Foundation
import UIKit

/// Your first few pictures. There's no tour: he says one thing at a time, once each, when it's about something that's just happening.
/// Leave halfway through and he picks it up again next time.
@MainActor
final class Welcome {
    /// In this order, and never two on the same picture.
    enum Thing: Int { case hello, walk, lamp, you, games, desk, magazine, done }

    private let museum: Museum
    private let memory: UserDefaults
    /// Put the phone on its side and the room lies down as well. In the copy with a television it doesn't.
    private let lies: Bool
    /// The picture we were at when he last had something to say.
    private var last: Int?
    /// How many pictures you've stood at with him since you came in.
    private var seen = 0
    /// You were off on your own when he'd have said hello, so he still has to.
    private var owes = false

    init(museum: Museum, memory: UserDefaults, lies: Bool = false) {
        (self.museum, self.memory, self.lies) = (museum, memory, lies)
        museum.regular = next != .hello
        museum.beat = { [weak self] in self?.beat($0) }
    }

    private(set) var next: Thing {
        get { Thing(rawValue: memory.integer(forKey: "met")) ?? .done }
        set { memory.set(newValue.rawValue, forKey: "met") }
    }

    /// The lamp's on and you've had a second to look at it.
    func hello() async {
        (seen, owes) = (0, false)
        guard next == .hello else { return }
        while museum.asleep, !Task.isCancelled { try? await Task.sleep(for: .milliseconds(200)) }
        try? await Task.sleep(for: .seconds(0.9))
        guard !Task.isCancelled else { return museum.regular = true }
        // You're holding the phone sideways, or you've already gone somewhere else. He gets on with the pictures, and says it when you're back.
        guard museum.watched else { return (owes, museum.regular) = (true, true) }
        // If you're off on your own already he'd be talking to himself. It keeps until you're both at the same picture.
        guard museum.withOwl, !museum.atDoor else { return owes = true }
        hi()
        // Who you are comes next, because that's why you'd come back tomorrow. If he's nearly packing up it keeps until the next picture.
        try? await Task.sleep(for: .seconds(4.6))
        if !Task.isCancelled, museum.watched, !told, next == .walk, museum.stop == last, museum.withOwl, museum.step.label, museum.elapsed < 16.5 { you() }
    }

    private func hi() {
        museum.say("hello. this is a museum. everybody’s looking at this one right now.", for: 5)
        (next, last) = (.walk, museum.stop)
    }

    /// Whether you know who you are. In the first two versions it was the third picture before anybody told you.
    private var told: Bool { memory.bool(forKey: "you") || next.rawValue > Thing.you.rawValue }

    private func you() {
        museum.say("that’s you on the right. you’re somebody new every day.", for: 3.8, hopping: true)
        memory.set(true, forKey: "you")
        last = museum.stop
    }

    private func beat(_ step: Round.Step) {
        let here = museum.stop
        if step == .lamp { seen += 1 }
        switch (next, step) {
        case (.hello, .line) where owes:
            hi()
        case (.walk, _) where museum.wandered:
            (next, last) = (.lamp, here) // you've found your feet already
        case (.walk, .leaving):
            // The light's just gone out, and he's about to take you with him.
            museum.say("come with me. or swipe ahead.", for: 3.1)
            (next, last) = (.lamp, here)
        case (.lamp, .line) where here != last && !told, (.you, .line) where here != last && !told:
            you()
        case (.lamp, .lamp) where here != last && told:
            joke()
            (next, last) = (.you, here)
        case (.you, _) where told:
            next = .games
        case (.games, .line) where here != last:
            museum.say("anybody else there? we play after hours.", for: 3.8, winking: true)
            (next, last) = (.desk, here)
        case (.desk, _) where memory.bool(forKey: "desk"):
            next = .magazine // you've found it
        case (.desk, .line) where here != last:
            museum.say("pull down and you’re at the front desk. you can see everything from there.", for: 4.2)
            (next, last) = (.magazine, here)
        case (.magazine, _) where memory.bool(forKey: "magazine"):
            next = .done // and you've had one
        case (.magazine, .line) where here != last:
            museum.say("touch me for a map. there’s a magazine by the way out, and it’s free.", for: 4.2)
            museum.rack = true
            (next, last) = (.done, here)
        case (.done, .line) where here != last && lies && late && !memory.bool(forKey: "side"):
            museum.say("plug the phone in by the bed and lay it on its side. i’m up all night anyway.", for: 4.6)
            memory.set(true, forKey: "side")
            last = here
        case (.done, .lamp) where seen == 3 && memory.integer(forKey: "joked") != OfficeCalendar.day(at: .now):
            joke() // once a day's plenty
        default: break
        }
    }

    /// About when you'd be going up to bed. That's by the clock where you are, and not the one in El Segundo.
    private var late: Bool {
        let hour = Calendar.current.component(.hour, from: museum.time)
        return hour >= 21 || hour < 4
    }

    private func joke() {
        memory.set(OfficeCalendar.day(at: .now), forKey: "joked")
        // You'd have to see it.
        if !UIAccessibility.isVoiceOverRunning { museum.fuse() }
    }
}
