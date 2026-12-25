// swift-tools-version: 5.9
import PackageDescription

// The app compiles these files directly. SwiftPM is a small, independent logic-test entry point.
let package = Package(
    name: "StudyCore",
    platforms: [.macOS(.v14), .iOS(.v17)],
    targets: [
        .target(name: "StudyCore", path: "Core"),
        .testTarget(name: "StudyCoreTests", dependencies: ["StudyCore"], path: "Tests")
    ]
)
