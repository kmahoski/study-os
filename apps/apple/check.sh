#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ "$(uname -s)" != Darwin ]]; then
    printf '%s\n' "Native builds need macOS with Xcode. Foundation tests can run with swift test."
    exit 1
fi
for tool in xcodegen xcodebuild swift; do
    command -v "$tool" >/dev/null || { printf 'Missing %s\n' "$tool" >&2; exit 1; }
done
test -s ../../content/courses.json
swift test
xcodegen generate --spec project.yml
project=StudyOS.xcodeproj
derived="$PWD/DerivedData"
xcodebuild -project "$project" -scheme StudyOSMac -configuration Debug \
    -derivedDataPath "$derived" -destination 'platform=macOS' \
    CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO build test
xcodebuild -project "$project" -scheme StudyOSMobile -configuration Debug \
    -derivedDataPath "$derived" -destination 'generic/platform=iOS Simulator' build-for-testing

if [[ $# -eq 0 ]]; then
    printf '%s\n' 'Simulator tests were not run. Pass available iPhone and iPad simulator UDIDs to this script.'
fi
for device in "$@"; do
    xcodebuild -project "$project" -scheme StudyOSMobile -configuration Debug \
        -derivedDataPath "$derived" -destination "platform=iOS Simulator,id=$device" test
done
