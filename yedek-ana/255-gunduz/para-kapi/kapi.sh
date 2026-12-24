#!/bin/bash
# para-1 ÖLÇÜM KAPISI (iş emri 3.0): kapi.sh <yeni ağaç> <etiket> ["eski yeni"]. Dört koşu yeri + ölçüm kilidi alınır, yük ≤ 1,0 beklenir (> 2,0 ise GEÇERSİZ). Her sürüm hazir'ın kendi kopyasında koşar.
KA=/root/destek-ortam/255-dalga1/para/kapi; Y=${1:?yeni ağaç}; E=${2:?etiket}; SIRA=${3:-eski yeni}; ESKI=/root/destek-ortam/ana-yk/zemin-255
S=$KA/sonuc-$E; mkdir -p "$S" "$KA/tmp/is"; OZ=$S/ozet.txt
yaz() { echo "$(date -u +%H:%M:%S) $*" | tee -a "$OZ"; }
export TMPDIR=$KA/tmp/is HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=UTC
for i in 1 2 3 4; do eval "exec 2$i>/root/destek-ortam/yer-$i.lock"; flock -w 7000 2$i || { yaz "yer-$i alınamadı: ÖLÇÜLMEDİ"; exit 3; }; done
exec 28>/root/destek-ortam/olcum.lock; flock -x -w 3600 28 || { yaz "ölçüm kilidi alınamadı: ÖLÇÜLMEDİ"; exit 3; }
yaz "yer ve kilit alındı · eski $(git -C $ESKI log -1 --format=%h) · yeni $(git -C "$Y" log -1 --format=%h) · sıra $SIRA"
sakin() { for n in $(seq 1 120); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 5; done; onc=$(cut -d' ' -f1 /proc/loadavg); yaz "=== $1 · başta yük $onc · $(awk -v y="$onc" 'BEGIN{print (y > 2.0) ? "GEÇERSİZ" : "GEÇERLİ"}')"; }
for ad in $SIRA; do [ $ad = eski ] && R=$ESKI || R=$Y
  rm -rf /root/destek-ortam/255-dalga1/para/kapi/tmp/veri
  cp -a $KA/hazir /root/destek-ortam/255-dalga1/para/kapi/tmp/veri && sync || { yaz "kopya alınamadı"; exit 4; }
  sakin $ad; bas=$(date +%s)
  (cd "$KA" && timeout -k 5 1800 node olc.mjs "$R" /root/destek-ortam/255-dalga1/para/kapi/tmp/veri "$S/$ad.json") > "$S/$ad.out" 2>&1; C=$?
  yaz "$ad çıkış $C · $(( $(date +%s) - bas )) sn · $(tail -n 1 "$S/$ad.out" | cut -c1-200) · sonda yük $(cut -d' ' -f1-3 /proc/loadavg)"
done
rm -rf /root/destek-ortam/255-dalga1/para/kapi/tmp/veri /root/destek-ortam/255-dalga1/para/kapi/tmp/is
python3 -I $KA/karsilastir.py "$S" | tee -a "$OZ"
