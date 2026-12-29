import SwiftUI

extension BigLights {
    /// Who works where. It's always the same one in the same window, whoever puts the light on.
    @MainActor enum Staff {
        /// From the ground up: the heavy ones, the snappy ones, the quick ones, the deep ones, and the ones who twinkle.
        private static let floors: [[String]] = [
            ["boxing glove", "bear", "whale", "piano", "volcano", "igloo", "moose", "vending machine", "dinosaur", "burger", "fire hydrant", "wolf", "treasure chest", "taxi", "trash can", "bigfoot"],
            ["stapler", "chef", "crocodile", "toaster", "hot pepper", "camera", "ketchup", "skateboard", "robot", "lipstick", "car", "video game", "cash register", "mosquito", "tiger", "brick wall"],
            ["coffee", "bat", "snake", "rabbit", "helicopter", "toothbrush", "mouse", "chicken", "shower", "high heel", "egg", "cactus", "plane", "pillow", "traffic cone", "garlic"],
            ["shark", "cow", "watermelon", "cat", "black hole", "panda", "wizard", "dog", "frog", "washing machine", "crystal ball", "goat", "laptop", "capybara", "pickle", "mailbox"],
            ["unicorn", "heart", "snow globe", "bubble gum", "ufo", "birthday cake", "rainbow", "ghost", "flower", "mushroom", "snowman", "jellyfish", "flamingo", "garden gnome", "cotton candy", "brain"]
        ]
        /// The ones who never go home. You can see their glasses from the street.
        static let late: Set<Int> = [3, 26, 37, 45, 52, 59, 71, 76]
        private static let intake = Cast.folder.flatMap { try? Intake(reading: $0.appendingPathComponent("Heads.json")) }

        private struct Key: Hashable { let floor: Int, step: Int, up: Int, shut: Bool, light: UInt32?, hot: Bool }
        private static var people: [Int: [UInt32?]] = [:]
        private static var drawn: [Key: CGImage] = [:]

        /// Their own head, somebody's shirt, an office ID, and the glasses that make them one of us.
        static func person(_ floor: Int, _ step: Int) -> [UInt32?] {
            let place = floor * Plan.steps + step
            if let known = people[place] { return known }
            people[place] = dress(place, floors[floor % floors.count][step % Plan.steps])
            return people[place] ?? []
        }

        private static func dress(_ place: Int, _ name: String) -> [UInt32?] {
            guard let roster = Cast.roster else { return [] }
            guard let intake, let one = intake.heads.first(where: { $0.name == name }) else { return roster.noun(on: place + 1).pixels.map { $0 == 0 ? nil : roster.palette[Int($0)] } }
            let shirts = roster.bodies.filter { !["dark gray body", "ink body", "gray body"].contains($0.label) }
            var cells = [UInt32?](repeating: nil, count: 1024)
            func wear(_ squares: some Sequence<UInt8>, _ palette: [UInt32]) { for (i, color) in squares.enumerated() where color != 0 { cells[i] = palette[Int(color)] } }
            wear(shirts[place * 3 % shirts.count].pixels, roster.palette)
            wear(roster.accessories.first { $0.label == "office ID" }?.pixels ?? Data(), roster.palette)
            wear(one.squares, intake.palette)
            wear(roster.glasses.first { $0.label == one.glasses + " noggles" }?.pixels ?? Data(), roster.palette)
            return cells
        }

        /// Nothing but those.
        static func glasses(_ cells: [UInt32?]) -> [UInt32?] {
            guard cells.count == 1024 else { return cells }
            return cells.enumerated().map { i, color in (11...16).contains(i / 32) && (10...22).contains(i % 32) && (i / 32 != 16 || i % 32 != 16) ? color : nil }
        }

        /// As much of them as you'd see from the street. `up` is how many squares off the floor they are.
        static func picture(_ floor: Int, _ step: Int, up: Int = 0, shut: Bool = false, light: UInt32? = nil, hot: Bool = false) -> CGImage? {
            let key = Key(floor: floor, step: step, up: up, shut: shut, light: light, hot: hot)
            if let known = drawn[key] { return known }
            // Nobody'll ever have this many of them in the air at once.
            if drawn.count > 400 { drawn = [:] }
            var page = BigDots(Plan.glass.wide, Plan.glass.tall)
            // The lamp's over their heads, so there's less of it the lower down you look.
            draw(person(floor, step), up: up, shut: shut, on: &page, 0, 0) { color, _, row in Horse.mix(Horse.mix(color, light ?? 0xffd9a0, 0.1), light.map { Horse.mix($0, 0, 0.75) } ?? 0x3a1608, (hot ? 0 : 0.12) + (hot ? 0.2 : 0.32) * Double(row * row) / 289) }
            drawn[key] = page.image(4)
            return drawn[key]
        }

        /// From the tops of their heads to their collars, with the glasses in the middle of the glass.
        static func draw(_ cells: [UInt32?], up: Int = 0, shut: Bool = false, on page: inout BigDots, _ x: Int, _ y: Int, _ color: (UInt32, Int, Int) -> UInt32) {
            guard cells.count == 1024 else { return }
            let rim = cells[11 * 32 + 12] ?? 0x888888
            for row in 0..<Plan.glass.tall {
                for column in 0..<Plan.glass.wide {
                    let from = (row: row + 3 + up, column: column + 6)
                    guard from.row < 32, var paint = cells[from.row * 32 + from.column] else { continue }
                    if shut, (12...15).contains(from.row), (11...14).contains(from.column) || (18...21).contains(from.column) { paint = from.row == 14 ? Squares.darker(rim) : rim }
                    page[x + column, y + row] = color(paint, column, row)
                }
            }
        }
    }
}
