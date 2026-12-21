#!/bin/bash

# Launch the kiosk session under the Cage Wayland compositor, as
# the kiosk user, with the Chromium sandbox enabled. The page it
# loads is per-host state: KIOSK_URL comes from /etc/kiosk.env via
# the unit's EnvironmentFile, and defaults to the example.net test
# page.
exec cage -- /usr/local/bin/kiosk-session.sh
