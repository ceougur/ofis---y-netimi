#!/bin/bash
for i in 1 2 3 4 5; do bash /home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar9/kos.sh ilk-acilis-kart "$@"; c=$?; [ $c -eq 75 ] || exit $c; done; exit 75
