#!/bin/bash
# What an app's allowed to do is written in its signature, and the archive we make for a phone hasn't got one. Apple's own signing copies
# it from whatever signature is there, so it has to go in first. If it's lost on the way nothing says so: it builds, it uploads, and on the phone
# it does nothing. So it's looked at afterwards as well.
#
#   Tools/allowed.sh put <app>    a plain signature with everything in it, for Apple's signing to copy from
#   Tools/allowed.sh look <app>   say what a finished app is allowed to do, and stop if something's missing
#   Tools/allowed.sh asks <app>   is there anything to put in? It only answers with how it ends
#
# Each part has a file with its own name: Configuration/OfficeNoun.entitlements is the iPhone app's, and Configuration/OfficeNounWidget.entitlements is its
# widget's. With no files there's nothing to put in, and nothing's touched. OFFICE_ALLOWED=<folder> looks for them somewhere else.
set -euo pipefail
case "${1:-}" in put|look|asks) ;; *) echo "Usage: Tools/allowed.sh put|look|asks <app>" >&2; exit 2 ;; esac
app="${2:?Which app?}"
folder="${OFFICE_ALLOWED:-$(cd "$(dirname "$0")/.." && pwd)/Configuration}"
if [[ ! -d "$app" ]]; then echo "There's no app at $app." >&2; exit 1; fi

# What's inside comes first, because the app's own signature covers it.
parts=()
if [[ -d "$app/PlugIns" ]]; then
    while IFS= read -r part; do parts+=("$part"); done < <(find "$app/PlugIns" -maxdepth 1 -name '*.appex' | sort)
fi
parts+=("$app")

file_for() { local name; name=$(basename "$1"); echo "$folder/${name%.*}.entitlements"; }
some=''
for part in "${parts[@]}"; do if [[ -f "$(file_for "$part")" ]]; then some=1; fi; done
if [[ "$1" == asks ]]; then [[ -n "$some" ]]; exit; fi
if [[ -z "$some" ]]; then echo "It doesn't ask Apple for anything."; exit 0; fi

if [[ "$1" == put ]]; then
    for part in "${parts[@]}"; do
        file=$(file_for "$part")
        if [[ -f "$file" ]]; then
            codesign --force --sign - --generate-entitlement-der --entitlements "$file" "$part" 2>/dev/null
        else
            codesign --force --sign - "$part" 2>/dev/null
        fi
    done
fi

for part in "${parts[@]}"; do
    # Only the names. Our team's number is in some of the values, and these logs are public.
    codesign -d --entitlements - --xml "$part" 2>/dev/null | python3 -c '
import os, plistlib, sys
part, file = sys.argv[1:]
said = sys.stdin.buffer.read().strip(b"\0 \n")
has = plistlib.loads(said) if said else {}
want = plistlib.load(open(file, "rb")) if os.path.exists(file) else {}
def there(value, got):
    if isinstance(value, list): return isinstance(got, list) and all(one in got for one in value)
    return type(value) is type(got) and value == got
missing = [name for name, value in want.items() if not there(value, has.get(name))]
name = os.path.basename(part)
if missing: sys.exit(f"{name} has lost {missing}. It would build, and upload, and not work.")
if has.get("get-task-allow"): sys.exit(f"{name} is signed for a developer, not for the store.")
print(f"{name} is allowed: " + (", ".join(sorted(want)) or "nothing special") + ".")
' "$part" "$(file_for "$part")"
done
