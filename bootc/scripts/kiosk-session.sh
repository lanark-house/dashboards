#!/bin/bash

# The session Cage runs as its single client. The output transform
# is applied first: the panel is portrait-mounted and takes a
# standard landscape signal, so the compositor output is rotated
# to fill it. Chromium then runs as the session's application.
wlr-randr --output HDMI-A-1 --transform 270

exec chromium-browser \
  --kiosk \
  --ozone-platform=wayland \
  --no-first-run \
  --no-errdialogs \
  --disable-infobars \
  --disable-session-crashed-bubble \
  --simulate-outdated-no-au='Tue, 31 Dec 2099 23:59:59 GMT' \
  "${KIOSK_URL:-https://example.net}"
