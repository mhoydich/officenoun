#!/usr/bin/env bash
# Starts an emulated phone for Tools/walk.py and waits until it's ready: a Pixel 6 on Android 14, with no window.
# It needs the Android SDK (ANDROID_HOME) and a machine that lets the emulator use its processor.
#
#   Tools/emulator.sh <file for the emulator's own log>
set -euo pipefail

log="${1:-emulator.log}"
sdk="${ANDROID_HOME:?ANDROID_HOME isn't set, so the Android SDK can't be found}/cmdline-tools/latest/bin"
image="system-images;android-34;google_apis;x86_64"
export PATH="$ANDROID_HOME/platform-tools:$PATH"
# The tool that makes the phone and the emulator that runs it look in different folders unless they're both told.
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$ANDROID_AVD_HOME"

# "yes" is stopped as soon as the installer has finished reading, and that mustn't count as the installer failing.
(yes || true) | "$sdk/sdkmanager" --install "$image" emulator platform-tools > "$log.sdk" 2>&1 || { tail -30 "$log.sdk"; exit 1; }
echo no | "$sdk/avdmanager" create avd --force --name ping --package "$image" --device pixel_6
"$ANDROID_HOME/emulator/emulator" -accel-check || true

nohup "$ANDROID_HOME/emulator/emulator" -avd ping -no-window -no-audio -no-boot-anim -no-snapshot \
  -gpu swiftshader_indirect -camera-back none -camera-front none > "$log" 2>&1 &

said() { echo "The emulator said:"; tail -60 "$log"; }
# Every wait here has an end, so a phone that never starts fails in minutes and says why.
timeout 240 adb wait-for-device || { echo "No phone appeared."; said; exit 1; }
timeout 420 bash -c 'until [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d "\r")" = "1" ]; do sleep 3; done' \
  || { echo "The phone appeared and never finished starting."; said; exit 1; }
sleep 20
adb shell input keyevent 82

# The screen stays on until the walk turns it off. Left alone it sleeps after a minute, and the touch that wakes it
# is thrown away, which cost one walk its first press.
adb shell svc power stayon true
adb shell settings put system screen_off_timeout 1800000
# The phone's own window animations are turned off so the walk doesn't have to wait for them.
# The one Ping reads, for its ring, is left on.
adb shell settings put global window_animation_scale 0
adb shell settings put global transition_animation_scale 0
echo "Android $(adb shell getprop ro.build.version.release | tr -d '\r') is up."
