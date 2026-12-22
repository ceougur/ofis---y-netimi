#!/bin/bash
# kos.sh <ad> <betik.mjs> [argümanlar] — kabul / deneme betiğini doğru ortamla ve yük kilidiyle koşar; çıktı <betik>.out (CIKTI= ile değişir). KOK = program kökü (varsayılan son3; operator'da site deposu).
# Aynı anda en çok 3 koşu sürer; yer yoksa sıra bekler (en çok 8 dk). Bekleme koşunun süresine (SURE, 110 sn) girmez.
ad=$1; b=$2; shift 2; D=/root/destek-ortam/254-hazirlik/dalga2; K=$D/$ad; mkdir -p "$K/tmp"; cd "$K" || exit 1
[ "$ad" = operator ] && KOK=${KOK:-/home/user/destekofis}
export TMPDIR=$K/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules NODE_NO_WARNINGS=1 KOK=${KOK:-/root/destek-ortam/ana-yk/oh-taban}
o=${CIKTI:-${b%.mjs}.out}; yer=0
for i in 1 2 3; do exec 9>"$D/yer-$i"; flock -n 9 && { yer=$i; break; }; done
[ $yer = 0 ] && { exec 9>"$D/yer-$((RANDOM%3+1))"; flock -w 480 9 || { echo "YER YOK: 8 dakikada sıra gelmedi (koşulmadı)"; exit 75; }; }
timeout -k 5 "${SURE:-110}" bash /root/destek-ortam/yuk-kilit.sh node "$b" "$@" > "$o" 2>&1 9>&-; k=$?; echo "çıkış $k" >> "$o"; tail -c 7000 "$o"; exit $k
