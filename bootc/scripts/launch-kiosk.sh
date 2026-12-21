#!/bin/bash

# Hide cursor activity when unclutter is installed
if command -v unclutter >/dev/null 2>&1; then
  unclutter -idle 0.1 -root &
fi

# Launch Chromium in kiosk mode, as the kiosk user, with the
# Chromium sandbox enabled. The page it loads is per-host state:
# KIOSK_URL comes from /etc/kiosk.env via the unit's
# EnvironmentFile, and defaults to the example.net test page.
chromium-browser \
  --kiosk \
  --no-first-run \
  --no-errdialogs \
  --disable-infobars \
  --disable-session-crashed-bubble \
  --simulate-outdated-no-au='Tue, 31 Dec 2099 23:59:59 GMT' \
  --window-size=1080,1920 \
  --window-position=0,0 \
  "${KIOSK_URL:-https://example.net}"
