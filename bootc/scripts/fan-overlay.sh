#!/bin/sh
# The firmware partition is not part of the bootc image. The case
# fan's control wire is on GPIO 14; the gpio-fan overlay in
# config.txt is what connects it, with the fan on at 60°C. The
# firmware applies overlays at boot, so a line added by this
# service takes effect on the next boot.
test -f /boot/efi/config.txt || exit 0
grep -qxF 'dtoverlay=gpio-fan,gpiopin=14,temp=60000' /boot/efi/config.txt || echo 'dtoverlay=gpio-fan,gpiopin=14,temp=60000' >> /boot/efi/config.txt
