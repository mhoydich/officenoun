#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d "${TMPDIR:-/tmp}/officenoun-art.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
swiftc -O -parse-as-library -swift-version 6 -warnings-as-errors -module-cache-path "${OFFICE_MODULE_CACHE:-$work/cache}" Core/ArcadeTypes.swift Core/Channel.swift Core/Collection.swift Tools/Owl.swift Tools/Shelf.swift Tools/Brand.swift -o "$work/brand"
"$work/brand" "$PWD/Resources" "$work/OfficeNoun.iconset"
iconutil -c icns "$work/OfficeNoun.iconset" -o Resources/OfficeNoun.icns
