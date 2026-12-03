#!/bin/bash
# Ana oturum — kullanıcı isteği (03.12 ~03:47 UTC "genelde tarih yazarken rerend ediyor"): BKT-1 taramasının ekranları, yazımın ORTASINDA zorla canlı yenileme
# (live:resync + workspace / overview / ledger olayları). Y = yeni kod (sa-f), E = eski kod (t252-bkt1-taban; yalnız stil-uyum yardımcısı kopyalandı — ders 51). flock -s (ders 52).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-f; K=$D/kanit; ANA=/home/user/ofis---y-netimi; E=$D/ekran
mkdir -p "$K" /dev/shm/f-tmp
[ $# -eq 0 ] && set -- Y E
for t in "$@"; do
  case $t in Y) agac=/dev/shm/sa-f; ad=f-canli-yeni-UTC ;; E) agac=/dev/shm/f-eski-canli; ad=f-canli-eski-UTC ;; *) continue ;; esac
  rm -rf "$E/$ad" && mkdir -p "$E/$ad" || exit 1
  ( cd "$agac" && DEPO=$agac EKRAN_DIR="$E/$ad" TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/f-tmp timeout -k 5 1500 flock -s "$SP/olcum.lock" node $ANA/tools/kanit.mjs kos "$ad" -- node "$D/tarih-canli-tarama-f.mjs" > "$K/$ad.konsol" 2>&1 )
  echo "$(date -u +%H:%M) $ad çıkış $? · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"
done
