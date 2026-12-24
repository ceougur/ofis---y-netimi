#!/bin/bash
# 2.5.5 HIZ KABULÜ — hiz-255.sh <yeni ağaç> <etiket> [adımlar: "yeniler devir ekran"]   (eski = yayındaki 2.5.4: ana-yk/rest-dene, ace3aad17)
# Makine BOŞKEN: bütün koşu yerleri ve ölçüm kilidi alınır, yük > 1,0 iken başlamaz. SIRA="yeni eski" ters sırayla ölçer. BULGU = en az 1 sn VE en az %20 yavaşlama (HIZ İLKESİ);
# yeni raporların bütçesi: Gelir Tablosu 5 sn, Bilanço 7 sn, Büyük Defter 3 sn. Çıktı /root/destek-ortam/255-hiz/<etiket>/ ; özet ozet.txt
Y=${1:?yeni ağaç}; E=${2:?etiket}; ADIM=${3:-"yeniler devir ekran"}
ESKI=/root/destek-ortam/ana-yk/rest-dene; H=/root/destek-ortam/ana-yedek/yedek-ana/255-ara1/hiz; B4=/root/destek-ortam/ana-yedek/yedek-ana/254-hiz; S=/root/destek-ortam/255-hiz/$E
mkdir -p "$S/tmp"; OZ=$S/ozet.txt
yaz() { echo "$(date -u +%H:%M:%S) $*" | tee -a "$OZ"; }
export TMPDIR=$S/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules NODE_NO_WARNINGS=1
for i in 1 2 3 4; do eval "exec 2$i>/root/destek-ortam/yer-$i.lock"; flock -w 7200 2$i || { yaz "yer-$i alınamadı: ÖLÇÜLMEDİ"; exit 3; }; done
exec 28>/root/destek-ortam/olcum.lock; flock -x -w 3600 28 || { yaz "ölçüm kilidi alınamadı: ÖLÇÜLMEDİ"; exit 3; }
yaz "yer ve kilit alındı · eski $(git -C $ESKI log -1 --format=%h) · yeni $(git -C "$Y" log -1 --format=%h)"
veri() { rm -rf "$S/veri" && mkdir -p "$S/veri/backups" && cp -a /root/destek-ortam/temiz-100k/data "$S/veri/data" && rm -f "$S"/veri/data/*.sqlite-shm && sync; }
sakin() { for n in $(seq 1 80); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 5; done; onc=$(cut -d' ' -f1 /proc/loadavg); yaz "=== $1 · başta yük $onc · $(awk -v y="$onc" 'BEGIN{print (y > 2.0) ? "GEÇERSİZ" : "GEÇERLİ"}')"; }
for a in $ADIM; do for ad in ${SIRA:-eski yeni}; do [ $ad = eski ] && R=$ESKI || R=$Y
  [ -s "$S/$a-$ad.json" ] && { yaz "ATLANDI $a $ad (ölçümü var)"; continue; }
  case $a in yeniler|devir) veri ;; esac; sakin "$a $ad"
  case $a in
    yeniler) (cd "$R" && TZ=UTC timeout -k 5 1800 node "$H/olc-255.mjs" "$R" "$S/veri" "$S/yeniler-$ad.json") > "$S/yeniler-$ad.out" 2>&1 ;;
    devir) (cd "$R" && TZ=UTC timeout -k 5 2400 node "$B4/olc-p345-254.mjs" "$R" "$S/veri" "$S/devir-$ad.json") > "$S/devir-$ad.out" 2>&1
      yaz "devir çıkış $? · $(tail -1 "$S/devir-$ad.out" | cut -c1-160)"; sakin "yenile $ad"; (cd "$R" && TZ=UTC timeout -k 5 1800 node "$B4/hiz-yenile.mjs" "$R" "$S/veri" "$S/yenile-$ad.json") > "$S/yenile-$ad.out" 2>&1 ;;
    ekran) (cd "$R" && TZ=Europe/Istanbul KOK=$R timeout -k 5 1200 node "$B4/hiz-ekran.mjs" "$S/ekran-$ad.json" ${N_SATIR:-3000}) > "$S/ekran-$ad.out" 2>&1 ;;
  esac
  yaz "çıkış $? · $(tail -1 "$S/$a-$ad.out" | cut -c1-200) · sonda yük $(cut -d' ' -f1-3 /proc/loadavg)"
done; done
rm -rf "$S/veri" "$S/tmp"
python3 -I "$H/hiz-ozet.py" "$S" >> "$OZ"
tail -1 "$OZ"
