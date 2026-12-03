#!/bin/bash
# kc35: KD3-01c (index 367) yeni testle yeniden + muhasebe test_model tamamı — iki TZ, her koşu kanit ile, flock -s ile.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a8ddd36a58c42634b
cd "$W/test/bagimsiz/muhasebe" || exit 1
echo "yük $(cut -d' ' -f1 /proc/loadavg)"
for tz in UTC Europe/Istanbul; do
  k=$([ $tz = UTC ] && echo utc || echo ist)
  TZ=$tz MUTASYON_ARALIK=367:368 MUTASYON_HIZLI=1 MUTASYON_PARALEL=1 KANIT_DIR=$S/kc35-a/kanit \
    flock -s -w 3600 $S/olcum.lock timeout -k 5 600 node ../../../tools/kanit.mjs kos kc35-muh-kd301c-$k -- python3 -I -B mutasyon.py > $S/kc35-a/kanit/muh-kd301c-$k.out 2>&1
  echo "kd301c-$k cikis $?"; tail -6 $S/kc35-a/kanit/muh-kd301c-$k.out | cut -c1-250
done
cd "$W" || exit 1
for tz in UTC Europe/Istanbul; do
  k=$([ $tz = UTC ] && echo utc || echo ist)
  TZ=$tz KANIT_DIR=$S/kc35-a/kanit flock -s -w 3600 $S/olcum.lock timeout -k 5 900 node tools/kanit.mjs kos kc35-muh-test-son2-$k -- python3 -I -B test/bagimsiz/muhasebe/test_model.py > $S/kc35-a/kanit/muh-test-son2-$k.out 2>&1
  echo "test-son2-$k cikis $?"; tail -6 $S/kc35-a/kanit/muh-test-son2-$k.out | cut -c1-250
done
