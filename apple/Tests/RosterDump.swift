import Foundation

/// Machine-readable test adapter for the website's original JavaScript renderer.
@main
struct RosterDump {
    static func main() throws {
        let library = try StationLibrary(directory: URL(fileURLWithPath: CommandLine.arguments[1]))
        for day in 1...1024 {
            let noun = library.roster.noun(on: day)
            var rgb = Data()
            for p in noun.pixels {
                let value = library.roster.palette[Int(p)]
                rgb.append(UInt8(truncatingIfNeeded: value >> 16))
                rgb.append(UInt8(truncatingIfNeeded: value >> 8))
                rgb.append(UInt8(truncatingIfNeeded: value))
                rgb.append(p == 0 ? 0 : 255)
            }
            print("\(day)\t\(noun.traits)\t\(rgb.base64EncodedString())")
        }
    }
}
