import Foundation
import ImageIO

/// The old pictures that came with the app. This reads the real list and opens the real files.
enum WallsChecks {
    static func run(_ folder: URL) async throws {
        let gallery = try GalleryReader.unpack(folder, read: .distantPast), pictures = Array(gallery.rooms.joined())
        try check(gallery.rooms.map(\.count) == [16, 16, 16, 16] && gallery.titles?.count == 4, "four rooms of sixteen")
        try check(Set(pictures.map(\.id)).count == 64, "each of them once")
        for title in gallery.titles ?? [] { try voice(title.name, 44); try voice(title.door, 84) }
        for picture in pictures {
            let id = picture.id
            try check(id.range(of: "^[a-z0-9-]+$", options: .regularExpression) != nil && picture.paint != nil, "\(id): its name and its wall")
            try check(picture.page?.scheme == "https" && picture.page?.host()?.contains(".") == true && picture.site == picture.page, "\(id): the museum's own page")
            for (what, words, most) in [("name", picture.name, 44), ("by", picture.by, 60), ("when", picture.when ?? "", 40), ("home", picture.home ?? "", 80), ("alt", picture.alt ?? "", 200)] {
                try check(!words.isEmpty && words.count <= most && words == GalleryReader.plain(words, most: most), "\(id): \(what) is \(words.count) letters")
            }
            for words in [picture.line, picture.know] { try voice(words ?? "", 84) }
            let large = try size(picture.large), small = try size(picture.small)
            try check(large == [picture.width, picture.height] && large.max()! <= 1600, "\(id): it says it's \(picture.width) by \(picture.height), and it's \(large)")
            try check(small.max() == min(640, large.max()!) && abs(Double(small[0]) / Double(small[1]) / picture.shape - 1) < 0.01, "\(id): the small one's \(small)")
        }
        // The room's lit low. A wall has to be as strong as the office's own eight to be a colour at all, and no stronger, or it's brighter than the picture.
        let walls = pictures.map(\.wall)
        for (picture, wall) in zip(pictures, walls) {
            try check((0x4a...0x7e).contains(max((wall >> 16) & 255, (wall >> 8) & 255, wall & 255)), "\(picture.id): a wall you can see, and not one that shouts")
        }
        try check(zip(walls, walls.dropFirst() + walls.prefix(1)).allSatisfy { $0 != $1 }, "never the same wall twice running, even round from the last room to the first")
        let files = try Set(FileManager.default.contentsOfDirectory(atPath: folder.path).filter { !$0.hasPrefix(".") })
        try check(files == Set(pictures.flatMap { [$0.id + ".heic", $0.id + "-small.heic"] } + ["walls.json"]), "and nothing that isn't up")
        try round(gallery)
        try await store(folder)
        print("Walls • four rooms of sixteen that belong to everybody, every file, and what he says about them")
    }

    /// Lower case, short, and the way he'd say it. Money's never mentioned.
    private static func voice(_ words: String, _ most: Int) throws {
        try check(!words.isEmpty && words.count <= most, "\(words.count) letters: \(words)")
        try check(words == words.lowercased() && words.rangeOfCharacter(from: CharacterSet(charactersIn: "'\"!–—")) == nil, "that isn't how he talks: \(words)")
        try check(words.range(of: #"\b(price[sd]?|cost|costs|worth|sold|sells?|buy|bought|auction|money|dollars?|coins?|tokens?|nfts?|crypto)\b|[$€£]"#, options: .regularExpression) == nil, "nothing about money: \(words)")
    }

    private static func size(_ file: URL?) throws -> [Int] {
        guard let file, let source = CGImageSourceCreateWithURL(file as CFURL, nil), let facts = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
              let width = facts[kCGImagePropertyPixelWidth] as? Int, let height = facts[kCGImagePropertyPixelHeight] as? Int else { throw Failure("\(file?.lastPathComponent ?? "a picture") won't open") }
        return [width, height]
    }

    /// Four rooms round and round, and a sign at each door.
    private static func round(_ gallery: Gallery) throws {
        for door in stride(from: 0, to: 17 * 8, by: 17) {
            let room = door / 17 % 4, sign = Placard(at: door, in: gallery, withOwl: false)
            try check(gallery.room(at: door) == (room + 1, 4) && gallery.picture(at: door + 1) == gallery.rooms[room][0], "the round")
            try check(sign?.heading == "room \(Tally.word(room + 1)) of four" && sign?.name == gallery.titles?[room].name && sign?.credits == gallery.titles?[room].door && sign?.extra == nil, "the sign at door \(room + 1)")
            try check(sign?.walls == gallery.rooms[room].map(\.wall), "its squares")
        }
    }

    /// It's all here already, so there's nothing to fetch, and what an earlier copy fetched is gone.
    private static func store(_ crate: URL) async throws {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        try Data("x".utf8).write(to: folder.appendingPathComponent("somebody-elses.webp"))
        let store = GalleryStore(folder: folder, crate: crate)
        try check(!FileManager.default.fileExists(atPath: folder.path), "an artist who hasn't been asked isn't in here")
        guard let kept = await store.kept(), let first = kept.rooms.first?.first else { throw Failure("they aren't up") }
        let file = try await store.file(for: first.small, large: false)
        try check(file == first.small, "handed over as it is")
    }
}
