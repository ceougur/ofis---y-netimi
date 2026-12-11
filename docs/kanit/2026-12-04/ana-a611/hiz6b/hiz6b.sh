#!/bin/bash
# TUR 6–11 birleşim ağacı (yeni) ↔ çalışma dalı (eski): devirsiz eşdeğerlik + hız — TUR 6'nın olc-esdeger6'sı (31 yol), ABBA, her adım taze kopya, flock -x.
# Amaç: BM-D4A6-1 (7) 'devirsiz Cari Listesi +%21 (yük altında)' ve BM-D4A10-1 (8) Cari Bazında Tahsilat'ın yüksüz ölçümü.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
E=/home/user/ofis---y-netimi; Y=/dev/shm/ana-a611; O=$S/ana-a611/hiz6b; V=/dev/shm/ana-hiz6b
B=$Y/docs/kanit/2026-12-03/d4a6-hiz/betik-olc-esdeger6.mjs.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export OLCUM_PAROLA=$(sed -n 's/^const PASS = "\(.*\)";$/\1/p' $S/ana-kabul/betik/olc-kart.mjs)
[ -n "$OLCUM_PAROLA" ] || { echo "parola okunamadı"; exit 1; }
cp $B $O/olc-esdeger6.mjs || exit 1
i=0
for r in $E $Y $Y $E; do i=$((i+1)); ad=$([ $r = $E ] && echo eski || echo yeni)
  flock -x -w 3600 $S/olcum.lock bash -c "
    rm -rf $V && mkdir -p $V/backups && cp -a $S/ana-kabul/temiz-100k/data $V/data || exit 1
    sync
    echo \"=== tur $i · $ad · \$(git -C $r rev-parse --short HEAD) · \$(date -u +%T) · yük \$(cat /proc/loadavg)\" | tee -a $O/calisma.txt
    TZ=UTC timeout -k 5 900 node --disable-warning=ExperimentalWarning $O/olc-esdeger6.mjs $r $V 2026-10-08T12:00:00+03:00 $O/devirsiz-$i-$ad.json > $O/devirsiz-$i-$ad.log 2>&1
    echo \"çıkış \$? · yük (sonda) \$(cat /proc/loadavg)\" | tee -a $O/calisma.txt
    rm -rf $V
  "
done
echo "bitti $(date -u +%T)"
