import Foundation

/// Don't Wake the Owl, played by nobody, a few thousand times.
enum NapChecks {
    static func run() throws {
        try same()
        try fair()
        try face()
        try music()
        try creeping()
        print("Nap • the same night for the same number, a fair one, and a lullaby that stops when he wakes")
    }

    private static let nights = (0..<2000).map { Night(UInt32($0) &* 2_654_435_761) }

    private static func same() throws {
        try check(Night(7) == Night(7), "one number is one night")
        try check(Set(nights.map { $0.naps.map(\.lamp) }).count == nights.count, "different numbers are different nights")
        // The web page works these out for itself. If they change here they have to change there.
        var dice = Dice(1)
        try check((0..<3).map { _ in dice.roll() } == [2_693_262_067, 11_749_833, 2_265_367_787], "the dice JavaScript has")
    }

    private static func fair() throws {
        var snaps = 0, stirs = 0, twice = 0, long = 0, all = 0
        for night in nights {
            try check(night.naps[0].from == 0 && night.dawn == night.naps.last!.until && (150_000..<164_000).contains(night.dawn), "a night's length")
            try check(zip(night.naps, night.naps.dropFirst()).allSatisfy { $0.until == $1.from }, "no gaps in it")
            for (n, nap) in night.naps.enumerated() {
                let sleep = nap.lamp - nap.from, look = nap.until - nap.lamp
                try check(nap.isDoubleTake ? (550...750).contains(sleep) : (1700...5800).contains(sleep), "a nap of \(sleep)")
                try check((2200...7200).contains(look), "a look of \(look)")
                try check(n > 1 || (nap.slows == 1300 && !nap.isDoubleTake), "the first two are easy to read")
                try check(!nap.isDoubleTake || !night.naps[n - 1].isDoubleTake, "never three clicks in a row")
                try check(nap.slows + Night.hush < sleep || nap.slows == 0, "it has started before it slows")
                if let stir = nap.stir { try check(stir >= nap.from + Night.hush && stir + Night.peep <= nap.lamp, "one eye, while he's asleep") }
                try check(nap.glances.allSatisfy { ($0.at == nap.lamp || $0.at >= nap.lamp + 450) && $0.at < nap.until - 600 && abs($0.head) == 1 && (0...2).contains($0.eyes) }, "where he looks")
                try check(zip(nap.glances, nap.glances.dropFirst()).allSatisfy { $0.at < $1.at && ($0.head != $1.head || $0.eyes != $1.eyes) }, "every glance is somewhere new")
                all += 1
                snaps += nap.slows == 0 && !nap.isDoubleTake ? 1 : 0
                stirs += nap.stir == nil ? 0 : 1
                twice += nap.isDoubleTake ? 1 : 0
                long += look > 5000 ? 1 : 0
            }
        }
        func share(_ count: Int) -> Double { Double(count) / Double(all) }
        try check((0.12...0.26).contains(share(snaps)) && (0.08...0.22).contains(share(stirs)) && (0.06...0.15).contains(share(twice)) && (0.06...0.14).contains(share(long)),
                  "enough tricks and not too many: \(share(snaps)) \(share(stirs)) \(share(twice)) \(share(long))")
    }

    private static func face() throws {
        for night in nights.prefix(60) {
            for time in stride(from: 0, to: night.dawn, by: 10) {
                let nap = night.nap(at: time)!, face = night.face(at: time), awake = time >= nap.lamp
                try check(face.lamp == awake, "the lamp's on when he's awake")
                try check(awake ? face.left != .shut && face.right != .shut : face.left == .shut || face.right == .shut, "two eyes awake, one at most asleep")
                try check(night.gets(at: time) == (time < nap.lamp + Night.grace), "who gets who")
            }
            try check(!night.gets(at: night.dawn) && night.face(at: night.dawn).lamp, "morning")
            try check(night.looks(by: 0) == 0 && night.looks(by: night.naps[0].lamp) == 1 && night.looks(by: night.dawn) == night.naps.count, "counting his looks")
        }
    }

    private static func music() throws {
        let glass: Set = [77, 79, 81, 82, 84, 86, 88, 89]
        for night in nights.prefix(200) {
            let notes = MusicBox.play(night)
            try check(notes.count > 150 && zip(notes, notes.dropFirst()).allSatisfy { $0.at <= $1.at }, "a night's worth of notes, in order")
            try check(notes.filter(\.sings).allSatisfy { glass.contains($0.key) }, "the tune's on the glass we have")
            try check(notes.filter(\.sings).prefix(8).map(\.key) == [81, 81, 84, 81, 81, 84, 81, 84], "you know this one")
            for note in notes {
                let nap = night.nap(at: note.at)!
                try check(note.at < nap.lamp && note.at >= nap.from + Night.hush && !nap.isDoubleTake, "nothing plays while he's awake")
            }
            for nap in night.naps where !nap.isDoubleTake {
                let here = notes.filter { $0.at >= nap.from && $0.at < nap.lamp }
                try check(!here.isEmpty && here[0].at < nap.from + Night.hush + 900, "you hear it soon after the lamp goes")
                // Winding down has to be something you can hear.
                let end = nap.lamp - (nap.slows > 0 ? 240 : 0)
                try check(nap.slows == 0 || MusicBox.pace(nap, end - 5, end) < 0.3, "it runs down")
            }
        }
    }

    /// Somebody creeping, who starts and stops a little late, always gets there. How long it takes is what the game feels like.
    private static func creeping() throws {
        func arrive(_ night: Night, metres: Double, speed: Double) -> Int? {
            var left = metres
            for time in stride(from: 0, to: night.dawn, by: 20) {
                guard let nap = night.nap(at: time) else { return nil }
                if time >= nap.from + Night.hush + 300, time < nap.lamp + 200, !nap.isDoubleTake { left -= speed * 0.02 }
                if left <= 0, night.gets(at: time) { return time }
            }
            return nil
        }
        let times = nights.prefix(500).map { arrive($0, metres: 5, speed: 0.55) }
        try check(times.allSatisfy { $0 != nil }, "the far wall is never too far")
        let sorted = times.compactMap { $0 }.sorted()
        try check((18_000...32_000).contains(sorted[250]) && sorted[499] < 60_000, "across a room in \(sorted[250] / 1000) seconds, \(sorted[499] / 1000) at worst")
        try check(nights.prefix(500).allSatisfy { arrive($0, metres: 3, speed: 0.25) != nil }, "very small feet get there too")
    }
}
