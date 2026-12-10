#!/bin/bash
# dk-s7 (a)/(l) sürücüsü: her eski sürüm fikstürü × kod (KODLAR: ad=kök ...) × TZ → l-dok.mjs dökümü. Kullanım: KODLAR="yeni=<kök> eski=<kök>" bash l-kos.sh <çıktı klasörü>
O=$1
B=/home/user/ofis---y-netimi/.claude/worktrees/agent-a1a9c2810013d71d2/docs/kanit/2026-12-10/dk-s7/l-dok.mjs
F=/home/user/ofis---y-netimi/.claude/worktrees/agent-a1a9c2810013d71d2/test/fixtures
export TMPDIR=/root/destek-ortam/dk-s7/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
mkdir -p "$O"
for f in $(cd $F && find . -name "destekofis.sqlite.gz" -o -name "*-kilit*.sqlite.gz" -o -name "v249-251.sqlite.gz" -o -name "v249-kilitsiz-251.sqlite.gz" | grep -v gonderim | sort); do
  ad=$(echo "$f" | sed 's#^\./##;s#/#__#g;s#\.sqlite\.gz##')
  for kv in $KODLAR; do
    kod=${kv%%=*}; R=${kv#*=}
    for tz in UTC Europe/Istanbul; do
      t=${tz##*/}
      ROOT=$R OUT=$O/$ad--$kod--$t.json TZ=$tz bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 300 node --disable-warning=ExperimentalWarning $B $F/$f > /dev/null 2>> $O/hata.log
      echo "$ad $kod $t çıkış $?"
    done
  done
done
