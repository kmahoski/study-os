# Study OS for Apple Platforms

These SwiftUI sources run on a native macOS target and a universal mobile target for iPhone and iPad. Both read the same course catalog as the web app. The app works without a server or account.

## Open in Xcode

From this project's root, use a Mac with full Xcode, its iOS Simulator runtime, and XcodeGen. The deployment targets are macOS 14 and iOS / iPadOS 17. Xcode 15 or newer supports the starter APIs. Use the selected Xcode's current device list. If using Homebrew, install the generator with `brew install xcodegen`.

```sh
cd apps/apple
xcodegen generate --spec project.yml
open StudyOS.xcodeproj
```

| Scheme | Destination | Development bundle ID |
| --- | --- | --- |
| StudyOSMac | My Mac | org.studyos.reader |
| StudyOSMobile | An iPhone or iPad simulator | org.studyos.reader |

Run with Command-R. Edit the tracked project specification and regenerate when changing targets or source file membership. Generated Xcode projects are ignored. The development identifiers are suggestions for local use. Choose a registered identifier and your own team before device builds or distribution. No certificates, paid services or signing team are included.

## Verify

```sh
cd apps/apple
swift test
xcodebuild -version
xcrun simctl list devices available
bash check.sh
```

The commands start from the project root. The script runs the portable tests, generates the Xcode project, builds and tests on macOS and compiles the simulator app and tests. To also execute the test bundles on both devices, use `bash check.sh "$IPHONE_UDID" "$IPAD_UDID"` with the actual simulator identifiers from the device list. The Xcode test bundles compile the core and load a copy of the catalog. SwiftPM runs the same logic tests directly from the checkout. These are model and file tests. Launch each target separately to assess the interface.

## Hands-On Check

1. On each form factor, use the sidebar or the compact back control to open Machine Learning. Choose Graph Neural Networks.
2. Move station B from 6 to 7. With station E at 5, the mean should change from 5.5 to 6. Reset the example.
3. Change serif and column-width preferences, enter a lesson note, bookmark the lesson and answer the three-neighbor question. Select 7 and check the explanation. Mark the lesson complete.
4. Follow a related link. Quit and reopen the app. Check that the new lesson is offered on the desk and that the note, completion, answer and bookmark persist for the original lesson.
5. Check keyboard navigation and resizing on Mac, compact navigation and Dynamic Type on iPhone, and split-screen widths and rotation on iPad.

## Foundation Scope

The Minimal desk uses text, native symbols and progress indicators. The reader shows selectable TeX source and supports a short note per lesson. The course data is bundled at build time from `../../content/courses.json`. The only changes written by the model are small, device-local JSON snapshots under Application Support in `StudyOS/learning-v1.json`. Reader preferences use app defaults. A failed write displays an unsaved-changes warning and offers retry. An unreadable or unsupported file is left untouched at launch.

This is a starter. Test on a Mac before claiming native build results. Further work includes typeset mathematics, multiple anchored notes, imported resources, review scheduling, the optional illustrated appearance, accessible equivalents for formulas, versioned import and export, cross-device sync and distribution assets. Each installation currently maintains its own progress. Use sample data during development.
