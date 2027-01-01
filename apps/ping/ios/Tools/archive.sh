#!/bin/bash
# Makes an unsigned archive for a real iPhone and checks what's in it. Only signing needs Apple.
#   Tools/archive.sh BUILD_NUMBER /absolute/path/Ping.xcarchive
set -euo pipefail
cd "$(dirname "$0")/.."
[[ ${1:-} =~ ^[1-9][0-9]{0,8}$ && ${2:-} == /*.xcarchive && ! -e "$2" ]] || { echo "Usage: Tools/archive.sh BUILD_NUMBER /absolute/path/Ping.xcarchive" >&2; exit 2; }
build=$1
archive=$2
bundle=xyz.officenoun.ping

xcodebuild -version
xcodebuild -quiet archive -project Ping.xcodeproj -scheme Ping -configuration Release \
  -sdk iphoneos -destination "generic/platform=iOS" -archivePath "$archive" \
  -derivedDataPath "$(dirname "$archive")/DerivedData" \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY= DEVELOPMENT_TEAM= \
  CURRENT_PROJECT_VERSION="$build"

app="$archive/Products/Applications/Ping.app"
check() {
  local actual
  actual=$(plutil -extract "$1" raw -o - "$app/Info.plist")
  if [[ "$actual" != "$2" ]]; then
    echo "Unexpected $1: expected $2, got $actual" >&2
    exit 1
  fi
}
check CFBundleIdentifier "$bundle"
check CFBundleVersion "$build"
check CFBundleShortVersionString 1.0.0
check CFBundleDisplayName Ping
check DTPlatformName iphoneos
check ITSAppUsesNonExemptEncryption false
check UIUserInterfaceStyle Light
check UILaunchScreen.UIColorName Paper
check CFBundleIcons.CFBundlePrimaryIcon.CFBundleIconName AppIcon
check CFBundleURLTypes.0.CFBundleURLSchemes.0 officenounping
test -x "$app/Ping"
xcrun lipo "$app/Ping" -verify_arch arm64
test -s "$app/Assets.car"
plutil -lint "$app/PrivacyInfo.xcprivacy"

# Nothing in Ping 1 talks to the internet, so nothing in it should name a server but our own page for links.
if strings "$app/Ping" | grep -E "https?://" | grep -vE "officenoun\.xyz/(ping|privacy|support)/|apple\.com|w3\.org" ; then
  echo "The app names an address that isn't ours." >&2
  exit 1
fi

# Phones older than iOS 26 don't have Apple's age framework, so the app has to be able to start without it.
age=$(xcrun otool -l "$app/Ping" | awk '$1 == "cmd" { kind = $2 } $1 == "name" && /DeclaredAgeRange/ { print kind }' | sort -u)
if [[ -n "$age" && "$age" != LC_LOAD_WEAK_DYLIB ]]; then
  echo "The age framework should be linked weakly, and is: $age" >&2
  exit 1
fi
echo "Verified unsigned iPhone archive for $bundle 1.0.0 ($build), built with $(plutil -extract DTSDKName raw -o - "$app/Info.plist"). Age framework: ${age:-not linked}."
