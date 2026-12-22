#!/bin/bash
# kos.sh <ad> <betik.mjs> [argümanlar] — kabul / deneme betiğini doğru ortamla ve yük kilidiyle koşar; çıktı <betik>.out (CIKTI= ile değişir). KOK = program kökü (varsayılan son3; operator'da site deposu).
# Ortak sıra (yuk-yer.sh, bütün oturumda en çok 3 yük koşusu); yer yoksa bekler.
ad=$1; b=$2; shift 2; D=/root/destek-ortam/254-hazirlik/dalga2; K=$D/$ad; mkdir -p "$K/tmp"; cd "$K" || exit 1
[ "$ad" = operator ] && KOK=${KOK:-/home/user/destekofis}
export TMPDIR=$K/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules NODE_NO_WARNINGS=1 KOK=${KOK:-/root/destek-ortam/ana-yk/oh-taban}
o=${CIKTI:-${b%.mjs}.out}
# 22.12.2026 (kullanıcı uyarısı, D BM-254-KALITE): ana oturumun koşuları da ajanlarla AYNI üç yerlik sıraya girer; süre sınırı içeride, bekleme süreye girmez.
ONCELIK=${ONCELIK:-9} YER_BEKLE=${YER_BEKLE:-900} bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "${SURE:-110}" node "$b" "$@" > "$o" 2>&1; k=$?; echo "çıkış $k" >> "$o"; tail -c 7000 "$o"; exit $k
