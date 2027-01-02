import Foundation
import Observation

/// The winter issue: sixteen pages, who's in it, and everything anybody's done to it.
/// The pages only draw what's in here, so a page and a picture of that page on its way over look the same.
@MainActor @Observable
final class Issue {
    /// They come in fours, or there'd be nothing to put the staples through.
    nonisolated static let count = 16
    /// The page on top, from 1.
    var page: Int
    /// Somebody on a page has asked for another one. The paper goes there, and then this is nothing again.
    var wanted: Int?
    /// It's down on the table, and it's yours.
    var down = false
    /// Somebody on the back cover has finished with it. Whoever's holding it puts it back on the rack.
    var putBack = false
    /// Somebody's got hold of something on the page: a hand of the clock, or the pencil. Until they let go of it the paper stays put.
    @ObservationIgnored var held = false

    var reader = Reader()
    var choosing = Choosing()
    var fortnight = Fortnight()
    var tuesday = Tuesday()
    var squad = Squad()
    var doors = Doors()
    var sketch = Sketch()

    @ObservationIgnored let folder: URL
    @ObservationIgnored let roster: Roster
    @ObservationIgnored let memory: UserDefaults
    @ObservationIgnored let touch = Touch()
    @ObservationIgnored let band: Band
    @ObservationIgnored private let intake: Intake?
    @ObservationIgnored private var drawn: [String: Newcomer] = [:]

    init(folder: URL, roster: Roster, page: Int = 1, memory: UserDefaults = .standard) {
        (self.folder, self.roster, self.memory) = (folder, roster, memory)
        self.page = min(Self.count, max(1, page))
        band = Band(folder: folder.appendingPathComponent("Sounds", isDirectory: true))
        intake = try? Intake(reading: folder.appendingPathComponent("Heads.json"))
        fortnight = Fortnight(saved: memory.string(forKey: "fortnight") ?? "")
    }

    /// Everybody who could be in it, by what a stranger would call them.
    var everybody: [String] { intake?.heads.map(\.name) ?? [] }

    func who(_ name: String) -> Newcomer? {
        if let known = drawn[name] { return known }
        guard let intake, let one = intake.heads.first(where: { $0.name == name }) else { return nil }
        let made = Newcomer(one, intake, roster)
        drawn[name] = made
        return made
    }
}
