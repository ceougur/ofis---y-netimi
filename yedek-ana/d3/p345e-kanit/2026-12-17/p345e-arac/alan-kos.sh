#!/bin/bash
# P345e değişen alan koşusu: her parça × TZ ayrı kanıt kaydı (tools/kanit.mjs kos); sıra: UTC p00–p05, sonra Europe/Istanbul p00–p05; en sonda beş kaynak tarayıcı (iki TZ).
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-ac9bc557a60a488e4
cd $W || exit 1
for tz in UTC Europe/Istanbul; do
  tzn=${tz//\//-}
  for i in 00 01 02 03 04 05; do
    TZ=$tz TMPDIR=/root/destek-ortam/p345e/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/root/destek-ortam/p345e/kanit/alan timeout -k 5 1700 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos p345e-alan-$tzn-p$i -- node --test $(cat /root/destek-ortam/p345e/alan/alan-liste-p$i.txt) > /root/destek-ortam/p345e/kanit/alan/p345e-alan-$tzn-p$i.out 2>&1
    echo "$tzn p$i $? $(date -u +%H:%M)"
  done
done
for tz in UTC Europe/Istanbul; do
  tzn=${tz//\//-}
  TZ=$tz TMPDIR=/root/destek-ortam/p345e/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/root/destek-ortam/p345e/kanit/alan timeout -k 5 900 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos p345e-kaynak-tarayicilar-$tzn -- node --test test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs > /root/destek-ortam/p345e/kanit/alan/p345e-kaynak-tarayicilar-$tzn.out 2>&1
  echo "$tzn kaynak-tarayicilar $? $(date -u +%H:%M)"
done
