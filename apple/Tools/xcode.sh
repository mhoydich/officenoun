# Read by the build scripts. If this Mac's chosen Xcode is older than 26, use the newest one beside it.
# GitHub's macos-15 machines have both, and there are nights when the macos-26 ones are all busy.
chosen=$(xcodebuild -version 2>/dev/null | sed -n '1s/^Xcode \([0-9]*\).*/\1/p' || true)
if [[ "${chosen:-0}" -lt 26 ]]; then
    newest=$(find /Applications -maxdepth 1 -name 'Xcode_2[6-9]*.app' 2>/dev/null | sort -V | tail -n 1 || true)
    if [[ -n "$newest" ]]; then export DEVELOPER_DIR="$newest/Contents/Developer"; fi
fi
