import Foundation

@main
struct TrackDump {
    static func main() throws {
        let encoder = JSONEncoder()
        for line in 0..<256 {
            let early = [1, 877, 2893, 2, 3, 4]
            let number = line < early.count ? early[line] : line * 7919 + 1
            let start = Track.start(number)
            let hex = String(repeating: String(format: "%08x", number), count: 8)
            let seed = String(hex.prefix(32)) + String(repeating: "0123456789abcdef", count: 2)
            let seen = start.addingTimeInterval(145)
            let race = Track(number: number, hex: seed, seen: seen)
            let loose = Track(number: number)
            for offset in [0, 70, 100, 114, 115, 121.25, 146.5, 164.75, 184, 190, 205, 255, 299.875] {
                let date = start.addingTimeInterval(offset)
                for run in [race, loose] {
                    let moment = run.moment(at: date)
                    let json = String(decoding: try encoder.encode(moment), as: UTF8.self)
                    print("\(Int(date.timeIntervalSince1970 * 1000))\t\(Track.number(at: date))\t\(Int(Track.release(number).timeIntervalSince1970 * 1000))\t\(json)")
                }
            }
        }
    }
}
