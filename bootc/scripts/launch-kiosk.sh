#!/bin/bash

# Hide cursor activity when unclutter is installed
if command -v unclutter >/dev/null 2>&1; then
  unclutter -idle 0.1 -root &
fi

# Launch Chromium in kiosk mode. The service runs as root, and
# Chromium refuses to start as root with the sandbox enabled, so
# the sandbox is disabled for this single-purpose kiosk.
chromium-browser \
  --no-sandbox \
  --kiosk \
  --no-first-run \
  --no-errdialogs \
  --disable-infobars \
  --disable-session-crashed-bubble \
  --simulate-outdated-no-au='Tue, 31 Dec 2099 23:59:59 GMT' \
  --window-size=1080,1920 \
  --window-position=0,0 \
  http://localhost:3000
