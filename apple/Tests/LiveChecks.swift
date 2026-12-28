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
        // The longer Walls segments run for 30 seconds. Check for decoded video on both sides.
        let duration = station == .walls ? 36.0 : 14.0
        var firstFrame: Double?
        var lastFrame: Double?
        for _ in 0..<800 {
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
                    if firstFrame == nil { firstFrame = time.seconds }
                    lastFrame = time.seconds
                    dimensions = "\(CVPixelBufferGetWidth(frame))×\(CVPixelBufferGetHeight(frame))"
                }
                if let firstFrame, let lastFrame, lastFrame - firstFrame >= duration { break }
            }
            try await Task.sleep(for: .milliseconds(100))
        }
        guard let firstFrame, let lastFrame, lastFrame - firstFrame >= duration,
              let date = item.currentDate() else {
            throw Unavailable("Only \(played)s, \(frames) frames, date \(String(describing: item.currentDate()))")
        }
        print("\(station.name) • \(dimensions), \(frames) decoded samples, \(String(format: "%.1f", played))s, playhead \(date)")
        if station == .walls {
            // A title card is a valid moment. Sample a later frame instead of guessing its artist.
            for attempt in 1...4 {
                controller.lookup()
                for _ in 0..<185 where controller.credit == .loading {
                    try await Task.sleep(for: .milliseconds(100))
                }
                guard case .selection(let moment) = controller.credit else {
                    throw Unavailable("Credit service or playback time unavailable")
                }
                if let piece = moment.now {
                    guard !piece.by.isEmpty, piece.page != nil else { throw Unavailable("Bad credit") }
                    print("Artwork • \(piece.name) by \(piece.by)")
                    break
                }
                guard attempt < 4 else { throw Unavailable("No artwork after four samples") }
                print("Between works • checking again in four seconds")
                try await Task.sleep(for: .seconds(4))
            }
        }
        controller.player.pause()
        try await Task.sleep(for: .milliseconds(500))
        controller.suspend()
        guard controller.phase == .suspended, controller.player.currentItem == nil,
              controller.player.rate == 0, controller.credit == .hidden else {
            throw Unavailable("Player did not preserve pause and release its item and credit")
        }
        controller.prepareRetry()
        guard controller.phase == .tuning else { throw Unavailable("Cannot retry") }
    }
}
