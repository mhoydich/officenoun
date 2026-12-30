import Foundation

/// How the building plays: who's a bit early and who's a bit late, what they lean on, and where they leave some room. It's in Feel.json, next to the sounds, because the two of them were made together.
/// What everything in it means is written at the top of it. After four bars it comes round again.
struct HouseFeel: Decodable, Sendable {
    /// One of the tunes the building knows.
    struct Tune: Decodable, Sendable {
        let bpm: Int
        /// How late each step of a bar is, as a part of one. That's all that somebody tapping along has to know.
        let swing: [Double]
        /// How much later than that everybody is, in thousandths of a second, how hard they hit it, and which of the four hits it is.
        private let late, loud: [String: [Double]], which: [String: [Int]]

        func late(_ track: JamTrack, _ step: Int) -> Double { (late["\(track)"]?[step] ?? 0) / 1000 }
        func loud(_ track: JamTrack, _ step: Int) -> Double { loud["\(track)"]?[step] ?? 0 }
        func which(_ track: JamTrack, _ step: Int) -> Int { which["\(track)"]?[step] ?? 0 }

        fileprivate var isWhole: Bool {
            swing.count == ArcadeEngine.jamSteps && JamTrack.allCases.allSatisfy { track in
                let steps = HouseFeel.bars * ArcadeEngine.jamSteps, which = which["\(track)"]
                return late["\(track)"]?.count == steps && loud["\(track)"]?.count == steps && which?.count ?? steps == steps && which?.allSatisfy((0..<4).contains) ?? true
            }
        }
    }

    static let bars = 4
    private let grooves: [String: Tune]
    /// Under the first of these it's the ones that were played softly. A window somebody's lit by hand is never under the second, or they'd light it and hear nothing. And the building's turned down to the third while anybody's playing with it.
    let softUnder, litByHand, hush: Double
    private let top: [String: Int], holds: [String: [Double]]

    /// The highest note there is on the building's glass. And when there's a hand on it, if nobody's played another one by then, and how quickly it stops.
    var highest: Int { top["bells"] ?? .max }
    var hand: (after: Double, quickly: Double)? { holds["bells"].flatMap { $0.count == 2 ? ($0[0], $0[1]) : nil } }

    /// Anything that isn't one of the three, or isn't at its own speed, is played the way the night shift does it.
    func tune(_ groove: JamGroove?, at bpm: Int) -> Tune? {
        let own = groove.flatMap { grooves[$0.name.lowercased().replacingOccurrences(of: " ", with: "-")] }
        return own?.bpm == bpm ? own : grooves["night-shift"]
    }

    /// From whichever of the folders has got it. If there's something missing out of it, that's the same as not having one.
    static func read(in folders: [URL]) -> Self? {
        let decoder = JSONDecoder()
        decoder.keyDecodingStrategy = .convertFromSnakeCase
        return folders.lazy.compactMap { try? decoder.decode(Self.self, from: Data(contentsOf: $0.appendingPathComponent("Feel.json"))) }.first { $0.grooves.values.allSatisfy(\.isWhole) }
    }
}
