#!/usr/bin/env bash
# Looks inside a built Ping and stops if it asks for more than Ping means it to.
# Libraries can add permissions of their own when the app is put together, so this reads the finished app, not the manifest in the source.
set -euo pipefail

apk="${1:?usage: check-apk.sh path/to/app.apk}"
tools="${ANDROID_HOME:?ANDROID_HOME isn't set, so the Android build tools can't be found}/build-tools"
aapt2="$(ls "$tools"/*/aapt2 | sort -V | tail -1)"

"$aapt2" dump badging "$apk" | grep -E "^(package|sdkVersion|targetSdkVersion|application-label):" || true

asked="$("$aapt2" dump permissions "$apk" | sed -n "s/^uses-permission: name='\([^']*\)'.*/\1/p" | sort -u)"
echo "It asks for:"
echo "$asked" | sed 's/^/  /'

# Notifications for a later ping, the motor, and setting later pings again after a restart. The fourth is one that
# AndroidX adds for itself: it keeps the app's own receivers private, and it reaches nothing.
allowed=" android.permission.POST_NOTIFICATIONS android.permission.VIBRATE android.permission.RECEIVE_BOOT_COMPLETED xyz.officenoun.ping.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION "
for permission in $asked; do
  case "$allowed" in
    *" $permission "*) ;;
    *) echo "The app asks for $permission, and Ping doesn't mean to." >&2; exit 1 ;;
  esac
done
for wanted in android.permission.POST_NOTIFICATIONS android.permission.VIBRATE android.permission.RECEIVE_BOOT_COMPLETED; do
  echo "$asked" | grep -qx "$wanted" || { echo "The app doesn't ask for $wanted, and a later ping needs it." >&2; exit 1; }
done
echo "No internet permission, no exact-alarm permission, and nothing else that wasn't meant."
