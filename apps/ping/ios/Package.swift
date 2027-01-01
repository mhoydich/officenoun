// swift-tools-version: 5.9
import PackageDescription

// The rules, with no screen in them. `swift test` checks them against public/ping/vectors.json,
// the same file the web page and the Android app are held to.
let package = Package(
    name: "PingKit",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [
        .library(name: "PingCore", targets: ["PingCore"])
    ],
    targets: [
        .target(name: "PingCore", path: "Sources/PingCore"),
        .testTarget(name: "PingCoreTests", dependencies: ["PingCore"], path: "Tests/PingCoreTests")
    ]
)
