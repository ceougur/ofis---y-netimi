#!/bin/bash
# Ders 58: yeni test / e2e dosyası ekleyen işin dar testine kaynak tarayan testler (yeni kod, iki TZ).
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098
K=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt3/kanit
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K
cd "$W" || exit 1
for tz in UTC Europe/Istanbul; do
  t=${tz//\//_}
  for f in lisans-servisi-izolasyonu platform-tasinabilirlik yazim-duzeni ci-kapi-listesi kanit-araci; do
    TZ=$tz timeout -k 5 900 node "$W/tools/kanit.mjs" kos "bkt3-tarayici-$f-$t" -- node --test "test/$f.test.mjs"
    echo "tarayici $f $tz çıkış $?"
  done
done
