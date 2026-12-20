#!/usr/bin/env bash
# Run only on a disposable X display. Check the packaged binary, the
# WebKit renderer, keyboard handling and Rust window commands together.
set -euo pipefail
export GDK_BACKEND=x11 GDK_SCALE=1 WEBKIT_DISABLE_DMABUF_RENDERER=1
root=$(mktemp -d)
export XDG_DATA_HOME="$root/data" XDG_CONFIG_HOME="$root/config"
dpkg-deb -x src-tauri/target/release/bundle/deb/*.deb "$root/app"
"$root/app/usr/bin/opendive-ghost" &
app=$!
trap 'kill "$app" 2>/dev/null || true' EXIT
id=$(timeout 45 xdotool search --sync --onlyvisible --name '^OpenDive Ghost$' | head -1)
xdotool windowfocus --sync "$id"
geometry(){
  xdotool getwindowgeometry "$id" | grep -q "Geometry: $1"
}
wait_for_size(){
  for i in {1..50}; do
    if geometry "$1"; then return; fi
    sleep .2
  done
  xdotool getwindowgeometry "$id"
  echo "Expected $1" >&2
  exit 1
}
wait_for_size 404x616
# Wait for the first paint. The GTK window can exist before WebKit loads.
for i in {1..24}; do
  sleep .5
  if geometry 148x158; then break; fi
  xdotool key --clearmodifiers Escape
done
wait_for_size 148x158
xdotool mousemove --window "$id" 74 75
sleep .3
xdotool click 1
wait_for_size 404x616
echo 'Native desktop window opened, switched to mini mode and reopened.'
