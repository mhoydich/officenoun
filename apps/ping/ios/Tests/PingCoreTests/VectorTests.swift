import XCTest
@testable import PingCore

/// Holds the iPhone app to public/ping/vectors.json, the same worked examples the web page and the Android app answer.
final class VectorTests: XCTestCase {
    private func vectors() throws -> [String: Any] {
        var url = URL(fileURLWithPath: #filePath)
        for _ in 0..<6 { url.deleteLastPathComponent() }
        url.appendPathComponent("public/ping/vectors.json")
        let data = try Data(contentsOf: url)
        return try XCTUnwrap(try JSONSerialization.jsonObject(with: data) as? [String: Any], "vectors.json isn't an object")
    }

    private func rows(_ key: String) throws -> [[String: Any]] {
        let found = try XCTUnwrap(try vectors()[key] as? [[String: Any]], "no \(key) in vectors.json")
        XCTAssertGreaterThanOrEqual(found.count, 6, key)
        return found
    }

    private func wall(_ parts: [Int], in calendar: Calendar) throws -> Date {
        var c = DateComponents()
        c.year = parts[0]
        c.month = parts[1]
        c.day = parts[2]
        c.hour = parts.count > 3 ? parts[3] : 0
        c.minute = parts.count > 4 ? parts[4] : 0
        c.second = parts.count > 5 ? parts[5] : 0
        return try XCTUnwrap(calendar.date(from: c))
    }

    private var losAngeles: Calendar {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "America/Los_Angeles") ?? .current
        return calendar
    }

    func testTheNumbersEverybodySharesAreTheSame() throws {
        let all = try vectors()
        XCTAssertEqual(all["version"] as? String, Ping.version)
        XCTAssertEqual(all["home"] as? String, Ping.home)
        let limits = try XCTUnwrap(all["limits"] as? [String: Int])
        XCTAssertEqual(limits["from"], Ping.maxFrom)
        XCTAssertEqual(limits["say"], Ping.maxSay)
        XCTAssertEqual(limits["lamp"], Ping.maxLamp)
        XCTAssertEqual(limits["unitMs"], Ping.unitMs)
        XCTAssertEqual(all["lines"] as? [String], Ping.lines)
        let later = try XCTUnwrap(all["later"] as? [[String: Any]])
        XCTAssertEqual(later.count, Ping.later.count)
        for (theirs, ours) in zip(later, Ping.later) {
            XCTAssertEqual(theirs["key"] as? String, ours.key)
            XCTAssertEqual(theirs["label"] as? String, ours.label)
            XCTAssertEqual(theirs["minutes"] as? Int, ours.minutes)
        }
        XCTAssertLessThan(1000.0 / (2.0 * Double(Ping.unitMs)), 3, "slower than three flashes a second")
    }

    func testWhatPeopleTypeIsTidiedTheSameWay() throws {
        for row in try rows("clean") {
            let text = try XCTUnwrap(row["in"] as? String), limit = try XCTUnwrap(row["max"] as? Int)
            XCTAssertEqual(Ping.clean(text, limit), row["out"] as? String, "clean(\(text.debugDescription), \(limit))")
        }
    }

    func testTheLampSendsTheSameMorse() throws {
        for row in try rows("lamp") {
            let text = try XCTUnwrap(row["in"] as? String)
            XCTAssertEqual(Ping.lampText(text), row["text"] as? String, text.debugDescription)
            let run = try XCTUnwrap(row["run"] as? [[Int]]).map { Ping.Mark(on: $0[0] == 1, units: $0[1]) }
            XCTAssertEqual(Ping.morse(text), run, text.debugDescription)
            XCTAssertEqual(Ping.units(Ping.morse(text)), row["units"] as? Int, text.debugDescription)
            XCTAssertEqual(Ping.dots(text), row["dots"] as? String, text.debugDescription)
        }
    }

    func testAPingGoesIntoALinkTheSameWay() throws {
        for row in try rows("pack") {
            let from = try XCTUnwrap(row["from"] as? String), say = try XCTUnwrap(row["say"] as? String)
            XCTAssertEqual(Ping.pack(from: from, say: say), row["packed"] as? String, "\(from.debugDescription), \(say.debugDescription)")
            XCTAssertEqual(Ping.link(from: from, say: say), row["link"] as? String)
            XCTAssertEqual(Ping.unpack("#p=" + Ping.pack(from: from, say: say)), Ping.Arrived(from: Ping.clean(from, Ping.maxFrom), say: Ping.clean(say, Ping.maxSay)))
        }
    }

    func testALinkComesOutTheSameOrNotAtAll() throws {
        for row in try rows("unpack") {
            let hash = try XCTUnwrap(row["in"] as? String)
            if let out = row["out"] as? [String: String] {
                XCTAssertEqual(Ping.unpack(hash), Ping.Arrived(from: out["from"] ?? "?", say: out["say"] ?? "?"), hash)
            } else {
                XCTAssertTrue(row["out"] is NSNull, hash)
                XCTAssertNil(Ping.unpack(hash), hash)
            }
        }
    }

    func testLaterMeansWhatItSaysOnTheButton() throws {
        let calendar = losAngeles
        for row in try rows("due") {
            let key = try XCTUnwrap(row["key"] as? String)
            let now = try wall(try XCTUnwrap(row["now"] as? [Int]), in: calendar)
            let due = Ping.due(key, now: now, calendar: calendar)
            if let out = row["out"] as? [Int] {
                XCTAssertEqual(due, try wall(out, in: calendar), "\(key) from \(row["now"] ?? "")")
            } else {
                XCTAssertNil(due, key)
            }
        }
    }

    func testTheCalendarFileIsTheSameToTheByte() throws {
        for row in try rows("ics") {
            let at = try XCTUnwrap(row["atMs"] as? NSNumber).int64Value, now = try XCTUnwrap(row["nowMs"] as? NSNumber).int64Value
            let say = try XCTUnwrap(row["say"] as? String)
            XCTAssertEqual(Ping.ics(atMs: at, say: say, nowMs: now), row["out"] as? String, say.debugDescription)
        }
        for row in try rows("fold") {
            let line = try XCTUnwrap(row["in"] as? String)
            XCTAssertEqual(Ping.fold(line), row["out"] as? [String], line)
            for part in Ping.fold(line) { XCTAssertLessThanOrEqual(part.utf8.count, 75) }
        }
    }

    func testTheDeskSaysTheSameThingAndStartsAgainEachMorning() throws {
        for row in try rows("line") {
            let n = try XCTUnwrap(row["n"] as? Int)
            XCTAssertEqual(Ping.line(n), row["out"] as? String, "\(n)")
        }
        let calendar = losAngeles
        for row in try rows("bump") {
            let now = try wall(try XCTUnwrap(row["now"] as? [Int]), in: calendar)
            var tally: Ping.Tally?
            if let given = row["tally"] as? [String: Int], let day = given["day"], let n = given["n"] { tally = Ping.Tally(day: day, n: n) }
            let out = try XCTUnwrap(row["out"] as? [String: Int])
            XCTAssertEqual(Ping.bump(tally, now: now, calendar: calendar), Ping.Tally(day: out["day"] ?? 0, n: out["n"] ?? 0))
        }
    }

    func testTheOfficeKeepsTheSameDayAndPrintsTheNounInTheSameInks() throws {
        let desk = try XCTUnwrap(try vectors()["desk"] as? [String: Any])
        let office = try XCTUnwrap(desk["office"] as? [String: String])
        XCTAssertEqual(office["start"], DeskNoun.start)
        XCTAssertEqual(office["zone"], DeskNoun.zone)
        let at = try XCTUnwrap(desk["at"] as? [String: Int])
        XCTAssertEqual([at["x"] ?? -1, at["y"] ?? -1, at["cell"] ?? -1, at["line"] ?? -1], [DeskNoun.x, DeskNoun.y, DeskNoun.cell, DeskNoun.line])
        let named: ([Character: String]) -> [String: String] = { inks in Dictionary(uniqueKeysWithValues: inks.map { (String($0.key), $0.value) }) }
        XCTAssertEqual(desk["pale"] as? [String: String], named(DeskNoun.pale))
        XCTAssertEqual(desk["inked"] as? [String: String], named(DeskNoun.inked))
        for row in try rows("officeDay") {
            let ms = try XCTUnwrap(row["ms"] as? NSNumber).doubleValue
            XCTAssertEqual(DeskNoun.officeDay(Date(timeIntervalSince1970: ms / 1000)), row["day"] as? Int, "the office's day at \(ms)")
        }
    }

    func testTheSameDayDealsTheSameNoun() throws {
        var drawn = 0
        for row in try rows("noun") {
            let day = try XCTUnwrap(row["day"] as? Int)
            guard let out = row["out"] as? [String: Any] else {
                XCTAssertNil(DeskNoun.at(day), "day \(day) was drawn by hand")
                continue
            }
            drawn += 1
            let noun = try XCTUnwrap(DeskNoun.at(day), "day \(day)")
            XCTAssertEqual(noun.day, day)
            XCTAssertEqual(noun.says, out["says"] as? String, "day \(day)")
            XCTAssertEqual(noun.rows, out["rows"] as? [String], "day \(day)")
            // It's the whole Noun, never a face or a pair of noggles alone.
            XCTAssertEqual(noun.rows.count, DeskNoun.size)
            XCTAssertTrue(noun.rows.contains { $0.contains("g") }, "day \(day) has noggles")
            XCTAssertTrue(noun.rows.prefix(11).contains { $0.contains { "0123".contains($0) } }, "day \(day) has a head")
            XCTAssertTrue((noun.rows.last ?? "").contains { "0123".contains($0) }, "day \(day) has a body")
        }
        XCTAssertGreaterThanOrEqual(drawn, 10)
        for day in -3...10 { XCTAssertNil(DeskNoun.at(day)) }
    }
}
