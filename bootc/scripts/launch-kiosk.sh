#!/bin/bash

# Launch Chromium under the Cage Wayland compositor, as the kiosk
# user, with the Chromium sandbox enabled. The page it loads is
# per-host state: KIOSK_URL comes from /etc/kiosk.env via the
# unit's EnvironmentFile, and defaults to the example.net test
# page.
exec cage -- chromium-browser \
  --kiosk \
  --ozone-platform=wayland \
  --no-first-run \
  --no-errdialogs \
  --disable-infobars \
  --disable-session-crashed-bubble \
  --simulate-outdated-no-au='Tue, 31 Dec 2099 23:59:59 GMT' \
  "${KIOSK_URL:-https://example.net}"
