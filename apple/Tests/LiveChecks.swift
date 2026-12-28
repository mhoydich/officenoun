import Foundation
import AVFoundation

/// Optional first-party integration check for macOS. Plays silently and drops the decoded frames.
@main
struct LiveChecks {
    struct Unavailable: Error, CustomStringConvertible {
        let description: String
        init(_ description: String) { self.description = description }
    }

    @MainActor static func main() async {
        let service = BroadcastService(cacheURL: nil)
        var failures = [String]()
        do {
            let guide = try await service.guide()
            for channel in Channel.allCases {
                guard let listing = guide.current(channel, at: Date()) else {
                    throw Unavailable("No current listing for \(channel.name)")
                }
                print("\(channel.name) • \(listing.title)")
            }
        } catch { failures.append("Guide • \(error)") }
        for station in Channel.allCases {
            do { try await play(station, service: service) }
            catch { failures.append("\(station.name) • \(error)") }
        }
        for error in failures { print(error) }
        exit(failures.isEmpty ? 0 : 1)
    }

    @MainActor static func play(_ station: Channel, service: BroadcastService) async throws {
        let controller = Playback(channel: station, service: service)
        controller.player.isMuted = true
        let task = Task { await controller.monitor() }
        defer {
            task.cancel()
            controller.stop()
        }
        await Task.yield()
        for _ in 0..<50 where controller.player.currentItem == nil {
            try await Task.sleep(for: .milliseconds(100))
        }
        guard let item = controller.player.currentItem else { throw Unavailable("No AVPlayerItem") }
        let output = AVPlayerItemVideoOutput(pixelBufferAttributes: nil)
        item.add(output)
        var first: Double?
        var frames = 0
        var dimensions = ""
        var played = 0.0
        for _ in 0..<400 {
            if controller.phase == .failed || controller.phase == .stalled {
                throw Unavailable("Playback \(controller.phase) • \(item.error?.localizedDescription ?? "no response")")
            }
            let time = item.currentTime()
            if controller.phase == .ready && time.isNumeric {
                if first == nil { first = time.seconds }
                played = time.seconds - (first ?? time.seconds)
                if output.hasNewPixelBuffer(forItemTime: time),
                   let frame = output.copyPixelBuffer(forItemTime: time, itemTimeForDisplay: nil) {
                    frames += 1
                    dimensions = "\(CVPixelBufferGetWidth(frame))×\(CVPixelBufferGetHeight(frame))"
                }
                if played >= 7 && frames >= 2 { break }
            }
            try await Task.sleep(for: .milliseconds(100))
        }
        guard played >= 7, frames >= 2, let date = item.currentDate() else {
            throw Unavailable("Only \(played)s, \(frames) frames, date \(String(describing: item.currentDate()))")
        }
        print("\(station.name) • \(dimensions), \(frames) decoded samples, \(String(format: "%.1f", played))s, playhead \(date)")
        if station == .walls {
            controller.lookup()
            for _ in 0..<180 where controller.lookingUp {
                try await Task.sleep(for: .milliseconds(100))
            }
            guard let piece = controller.credit, !piece.by.isEmpty, piece.page != nil else {
                throw Unavailable("No artist credit at playback timestamp")
            }
            print("Artwork • \(piece.name) by \(piece.by)")
        }
        controller.stop()
        guard controller.player.currentItem == nil, controller.player.rate == 0 else {
            throw Unavailable("Player did not release its item")
        }
    }
}
