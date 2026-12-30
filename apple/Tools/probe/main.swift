import Foundation
import ImageIO

setvbuf(stdout, nil, _IOLBF, 0)
let began = Date()
func note(_ words: String) { print(String(format: "note: %.2f ", Date().timeIntervalSince(began)) + words) }

func open(_ file: URL, most: Int) -> CGImage? {
    guard let source = CGImageSourceCreateWithURL(file as CFURL, nil) else { return nil }
    return CGImageSourceCreateThumbnailAtIndex(source, 0, [
        kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceCreateThumbnailWithTransform: true,
        kCGImageSourceThumbnailMaxPixelSize: most, kCGImageSourceShouldCacheImmediately: true
    ] as CFDictionary)
}

let files = CommandLine.arguments.dropFirst().map { URL(fileURLWithPath: $0) }
note("\(ProcessInfo.processInfo.activeProcessorCount) cores, \(ProcessInfo.processInfo.operatingSystemVersionString)")
// One at a time, each on a thread of its own, so one that never comes back doesn't stop the rest.
for file in files {
    let done = DispatchSemaphore(value: 0), from = Date()
    let thread = Thread {
        let image = open(file, most: file.lastPathComponent.contains("small") ? 640 : 1600)
        note("\(file.lastPathComponent): \(image.map { "\($0.width) x \($0.height)" } ?? "nothing") in \(String(format: "%.3f", Date().timeIntervalSince(from)))")
        done.signal()
    }
    thread.stackSize = 4 << 20
    thread.start()
    if done.wait(timeout: .now() + 20) == .timedOut { note("\(file.lastPathComponent): never came back") }
}
// All of them at once, the way the app does it.
let all = DispatchSemaphore(value: 0)
Task.detached {
    await withTaskGroup(of: Void.self) { group in
        for file in files { group.addTask(priority: .userInitiated) { let from = Date(); _ = open(file, most: 1600); note("together, \(file.lastPathComponent) in \(String(format: "%.3f", Date().timeIntervalSince(from)))") } }
    }
    all.signal()
}
if all.wait(timeout: .now() + 30) == .timedOut { note("together: they never all came back") }
note("done")
exit(0)
