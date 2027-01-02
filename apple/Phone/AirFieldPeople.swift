import SwiftUI

extension AirField {
    /// Somebody in a goal. Only their squares and the colour of their glasses, because the light does the rest.
    struct Keeper {
        /// Red, green, blue, and how much of a pair of glasses it is. Thirty-two rows of thirty-two.
        let bytes: [UInt8]
        /// Each side of their glasses, which is each side of the ring they play with.
        let left: SIMD3<Float>, right: SIMD3<Float>
        /// What shows when they blink, on each side.
        let lids: (left: SIMD3<Float>, right: SIMD3<Float>)

        static func visitor(on day: Int, _ roster: Roster) -> Keeper {
            func color(_ index: UInt8) -> UInt32? { index == 0 ? nil : roster.palette[Int(index)] }
            let frames = roster.glasses(on: day).map { Squares($0.map(color)) }
            return Keeper(Squares(roster.noun(on: day).pixels.map(color)), frames, lids: (frames?[11, 12], frames?[11, 19]))
        }

        /// He plays when there's nobody to play with. His frames are a bit narrower, and he has feathers for eyelids.
        static func owl(_ folder: URL) -> Keeper? {
            guard let squares = Look.sprite(folder.appendingPathComponent("Guard.png")).flatMap(Squares.init) else { return nil }
            let frames = squares.kept { row, column, color in (11...16).contains(row) && (10...22).contains(column) && [0xd19a54, 0xffffff, 0x000000].contains(color) }
            return Keeper(squares, frames, lids: (0xeeb78c, 0xeeb78c))
        }

        private init(_ all: Squares, _ glasses: Squares?, lids: (UInt32?, UInt32?)) {
            bytes = (0..<1024).flatMap { i -> [UInt8] in
                guard let color = all[i / 32, i % 32] else { return [0, 0, 0, 0] }
                return [UInt8((color >> 16) & 255), UInt8((color >> 8) & 255), UInt8(color & 255), glasses?[i / 32, i % 32] == nil ? 128 : 255]
            }
            left = Self.light(glasses, (10...15))
            right = Self.light(glasses, (17...22))
            self.lids = (Self.fours(lids.0 ?? 0x888888), Self.fours(lids.1 ?? 0x888888))
        }

        /// Two rings nobody could tell apart. It'd happen about one night in eight.
        func clashes(with other: Keeper) -> Bool {
            let far = (left + right).squareRoot() - (other.left + other.right).squareRoot()
            return (far * far).sum() < 0.26
        }

        /// Glasses as light. Black ones have something in them that isn't, or else they're cream.
        private static func light(_ glasses: Squares?, _ columns: ClosedRange<Int>) -> SIMD3<Float> {
            var best = SIMD3<Float>(1, 0.94, 0.84), most: Float = 0
            for row in 11...16 {
                for column in columns {
                    guard let color = glasses?[row, column] else { continue }
                    let value = fours(color, straight: false), top = value.max(), spread = top - value.min()
                    // The frame counts for more than whatever's in the eyes, and a grey frame's still a frame.
                    let eye = (12...15).contains(row) && ((11...14).contains(column) || (18...21).contains(column))
                    let worth = top < 0.3 ? 0 : eye ? spread * 0.5 : 0.6 + spread
                    if worth > most { (best, most) = (value / top, worth) }
                }
            }
            // Light's never quite as pure as paint.
            let lifted = best * 0.9 + 0.1
            return lifted * lifted.pow()
        }

        /// A colour as three parts, straight enough to add up as light.
        private static func fours(_ color: UInt32, straight: Bool = true) -> SIMD3<Float> {
            let red = Float((color >> 16) & 255), green = Float((color >> 8) & 255), blue = Float(color & 255)
            let value = SIMD3<Float>(red, green, blue) / 255
            return straight ? value * value.pow() : value
        }
    }
}

private extension SIMD3<Float> {
    /// The other 1.2 of 2.2.
    func pow() -> SIMD3<Float> { SIMD3(powf(x, 1.2), powf(y, 1.2), powf(z, 1.2)) }
}
