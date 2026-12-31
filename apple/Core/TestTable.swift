#if OFFICE_COIN || !os(iOS) // The games on the television. The store's copy for iPhone and iPad goes without them, and `Game` in Phone/Hours.swift says why.
import Foundation

/// Somewhere for the tests to meet. A simulator can't always find a television by name, so when there's a table the television leaves a note on it that says which door it's behind, and nobody looks round the network.
/// The app people get hasn't got one.
enum TestTable {
    struct Note: Codable, Equatable {
        let code: String, name: String, port: UInt16
    }

    /// Where the note goes, or nil if this isn't a test.
    static var note: URL? {
        #if DEBUG
        ProcessInfo.processInfo.environment["OFFICE_TABLE"].map { URL(fileURLWithPath: $0, isDirectory: true).appendingPathComponent("door.json") }
        #else
        nil
        #endif
    }

    static func leave(_ words: Note) {
        guard let note, let data = try? JSONEncoder().encode(words) else { return }
        try? data.write(to: note, options: .atomic)
    }

    static func read() -> Note? {
        note.flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONDecoder().decode(Note.self, from: $0) }
    }
}
#endif
