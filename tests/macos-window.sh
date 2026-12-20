#!/usr/bin/env bash
# Check the actual DMG, not a local debug build.
set -euo pipefail
mount=$(mktemp -d)
hdiutil attach -nobrowse -readonly -mountpoint "$mount" src-tauri/target/release/bundle/dmg/*.dmg
app="$mount/OpenDive Ghost.app"
trap 'if [[ -n "${pid:-}" ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" || true; fi; hdiutil detach "$mount"' EXIT
codesign --verify --deep --strict "$app"
cmp LICENSE "$app/Contents/Resources/LICENSE"
"$app/Contents/MacOS/opendive-ghost" &
pid=$!
sleep 8
kill -0 "$pid"
echo 'Verified the application signature and launched Ghost from the mounted DMG.'
