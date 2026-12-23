#!/bin/bash
# uzun-yerel.sh <ağaç> <etiket> <iş…> — Uzun Doğrulama'nın rastgele koşularından seçilenler, GitHub'a gitmeden ÖNCE yerelde ve AYNI komutla (2.5.3'te tohum 2 ve 3 ilk kez GitHub'da kırmızı görülmüş, bir gün yitirilmişti).
# İş adı: m<tohum> = mutabakat 5.000 işlem · g<tohum>b = güvenilirlik 10.000, boş taban · g<tohum>z = güvenilirlik 10.000, 2.0.19 zinciri. Ortak kuyruktan, aynı anda en çok N (varsayılan 1: ajanlara yer kalsın); özet: <etiket>/ozet.txt
A=$1; E=$2; shift 2; O=/root/destek-ortam/254-hazirlik/uzun-yerel/$E; mkdir -p "$O" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=UTC YER_BEKLE=7000 ONCELIK=${ONCELIK:-7}
echo "$(date -u +%H:%M:%S) BAŞLADI $(git -C "$A" log -1 --format=%h) · $*" >> "$O/ozet.txt"
N=${N:-1}
for i in "$@"; do t=${i//[!0-9]/}; while [ "$(jobs -rp | wc -l)" -ge "$N" ]; do wait -n; done
  case $i in m*) K="npm run test:mutabakat -- --islem 5000 --tohum $t --tohumlar 1" ;; g*b) K="npm run test:guvenilirlik -- --islem 10000 --tohum $t --tohumlar 1 --taban bos" ;; g*z) K="npm run test:guvenilirlik -- --islem 10000 --tohum $t --tohumlar 1 --taban surum-2.0.19-zincir" ;; *) echo "bilinmeyen iş $i"; exit 2 ;; esac
  ( mkdir -p "$O/tmp-$i"; b=$(date +%s); cd "$A" && TMPDIR=$O/tmp-$i KANIT_DIR=$O/kanit bash /root/destek-ortam/yuk-yer.sh timeout -k 5 6600 node tools/kanit.mjs kos "yerel-$i" -- $K > "$O/$i.out" 2>&1; c=$?
    echo "$(date -u +%H:%M:%S) $i · çıkış $c · $(( $(date +%s) - b )) sn · $(grep -E '^\[kanit\]' "$O/$i.out" | tail -1 | cut -c1-200)" >> "$O/ozet.txt"
    [ $c = 0 ] || grep -E '✗|✖|KIRMIZI|BULGU|Error' "$O/$i.out" | head -12 | cut -c1-300 | sed 's/^/      /' >> "$O/ozet.txt" ) &
done; wait; echo "$(date -u +%H:%M:%S) BİTTİ" >> "$O/ozet.txt"; tail -40 "$O/ozet.txt"
