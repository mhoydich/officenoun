#!/usr/bin/env bash
# Makes gradlew and its small jar from the Gradle that's already on this machine. Neither is kept in the
# repository, so there's no binary in here to take on trust. The Gradle that then does the building is the
# one pinned in gradle/wrapper/gradle-wrapper.properties, whatever this machine has.
set -euo pipefail

here="$(cd "$(dirname "$0")/.." && pwd)"
version="$(sed -n 's/^distributionUrl=.*gradle-\(.*\)-bin\.zip$/\1/p' "$here/gradle/wrapper/gradle-wrapper.properties")"
if [ -z "$version" ]; then
  echo "Couldn't read the Gradle version from gradle/wrapper/gradle-wrapper.properties." >&2
  exit 1
fi
if ! command -v gradle >/dev/null; then
  echo "There's no gradle on this machine to make the wrapper with. Opening the folder in Android Studio needs neither." >&2
  exit 1
fi

scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT

# It's made in an empty folder, so the Gradle on this machine never reads Ping's own build files. Those want the pinned version.
(cd "$scratch" && : > settings.gradle && gradle wrapper --gradle-version "$version" --distribution-type bin --no-daemon --quiet "$@")

cp "$scratch/gradlew" "$here/gradlew"
cp "$scratch/gradle/wrapper/gradle-wrapper.jar" "$here/gradle/wrapper/gradle-wrapper.jar"
chmod +x "$here/gradlew"
echo "Made gradlew for Gradle $version."
