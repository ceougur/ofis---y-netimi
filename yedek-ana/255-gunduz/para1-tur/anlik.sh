#!/bin/bash
# anlik.sh <kaynak ağaç> <hedef klasör (ek-tmp altında)>: uzun koşu için o anki kodun kopyası (ağaçta düzenleme sürebilsin)
H=/root/destek-ortam/ana-yk/ek-tmp/$2; case "$2" in ""|*/*|.*) exit 1;; esac
rm -rf "$H" && mkdir -p "$H" && tar -C "$1" --exclude=./node_modules --exclude=./.git --exclude=./docs/kanit -cf - . | tar -C "$H" -xf - && ln -s /home/user/ofis---y-netimi/node_modules "$H/node_modules"
