import SwiftUI

/// Somebody who's just started, drawn once: their own head, an office ID, and the glasses that make them one of us.
@MainActor
struct Newcomer {
    let poses: Cast.Poses
    /// Nothing but the glasses, for when the person who has to guess is still looking.
    let secret: Cast.Poses
    let wall: SIMD3<Double>
    /// The squares they take up, so they can be drawn as big as the phone allows.
    let columns: ClosedRange<Int>
    let top: Int
    /// The biggest piece of them you can't see through, in squares, and what's on it. It's what colours the wall behind them.
    let solid: CGRect
    let glow: CGImage?

    init(_ starter: Starter, _ intake: Intake, _ roster: Roster) {
        func layer(_ pixels: some Sequence<UInt8>, _ palette: [UInt32]) -> [UInt32?] { pixels.map { $0 == 0 ? nil : palette[Int($0)] } }
        // Everybody's shirt is somebody else's by the end of the week.
        let place = intake.heads.firstIndex(of: starter) ?? 0, shirts = roster.bodies.filter { !["dark gray body", "ink body"].contains($0.label) }
        let glasses = layer(roster.glasses.first { $0.label == starter.glasses + " noggles" }?.pixels ?? Data(count: 1024), roster.palette)
        var cells = [UInt32?](repeating: nil, count: 1024)
        for drawn in [layer(shirts[place % shirts.count].pixels, roster.palette), layer(roster.accessories.first { $0.label == "office ID" }?.pixels ?? Data(), roster.palette), layer(starter.squares, intake.palette), glasses] {
            for (i, color) in drawn.enumerated() where color != nil { cells[i] = color }
        }
        let all = Squares(cells), frames = Squares(glasses), rim = frames[11, 12] ?? 0x888888
        poses = Cast.poses(all, glasses: frames, lid: rim, line: Squares.darker(rim))
        // They're all there is to see in the dark, so when they blink it's only their eyes that go.
        let dim = Squares.darker(rim), lids = Cast.poses(frames, glasses: frames, lid: dim, line: Squares.darker(dim)).lids
        secret = Cast.Poses(standing: poses.glasses, left: poses.glasses, right: poses.glasses, glasses: nil, lids: lids)
        wall = Look.wall(starter.wall)
        let used = cells.indices.filter { cells[$0] != nil }
        columns = (used.map { $0 % 32 }.min() ?? 0)...(used.map { $0 % 32 }.max() ?? 31)
        top = (used.first ?? 0) / 32
        solid = Self.solid(all)
        glow = poses.standing?.cropping(to: solid.applying(CGAffineTransform(scaleX: 12, y: 12)))
    }

    /// Starts between their eyes and spreads until it would show the wall.
    private static func solid(_ all: Squares) -> CGRect {
        func full(_ rows: ClosedRange<Int>, _ columns: ClosedRange<Int>) -> Bool { rows.allSatisfy { row in columns.allSatisfy { all[row, $0] != nil } } }
        var best = CGRect(x: 11, y: 22, width: 11, height: 9)
        guard full(12...15, 11...21) else { return best }
        for up in 1...12 {
            for down in 15...24 where full(up...down, 11...21) {
                var left = 11, right = 21
                while left > 0, full(up...down, left - 1...left - 1) { left -= 1 }
                while right < 31, full(up...down, right + 1...right + 1) { right += 1 }
                let one = CGRect(x: left, y: up, width: right - left + 1, height: down - up + 1)
                if one.width * one.height > best.width * best.height { best = one }
            }
        }
        return best
    }
}
