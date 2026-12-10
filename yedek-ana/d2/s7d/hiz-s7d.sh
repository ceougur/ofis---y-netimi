#!/bin/bash
# 7. ADIM (t252-s7-d) — HIZ KABUL + DEVİRSİZ EŞDEĞERLİK, ana oturum 10.12.2026 (ders 15 / 47 / 52 / 53 (a); dar kontrol (a) — devirsiz dosyada sayılar birebir).
# TABAN = t252-s7-oncesi (476cae1d2; /root/destek-ortam/ana-yk/s7d-eski-oncesi), YENİ = t252-s7-d (c319431b4; /root/destek-ortam/ana-yk/s7c-ci).
# Veri /root/destek-ortam/temiz-100k (OKUNUR); her koşu TAZE kopya, DİSKTE (/dev/shm YOK — BM-ORTAM-OOM). TZ=UTC.
# Kullanım:
#   bash hiz-s7d.sh es                 → EŞDEĞERLİK: taban + yeni, tekrar 1, paylaşılan kilitle (yük sayılır); ilk yanıt gövdeleri karşılaştırılır (es-fark.txt).
#   bash hiz-s7d.sh olc <i:ad> ...     → ÖLÇÜM: ör. 'olc 1:taban 2:yeni' sonra 'olc 3:yeni 4:taban' (ABBA); özel kilit; her koşudan önce 1 dk yük ≤ 1,0
#                                        beklenir (en çok 10 dk); başta yük > 2 olan koşu GEÇERSİZ (ders 52); dış süreçlerin işlemci dökümü yazılır.
K=${1:?kip: es | olc}; shift
S=/root/destek-ortam/ana-yedek/yedek-ana/d2/s7d
D=$S/hiz
B=/root/destek-ortam/ana-yk/hiz-s7d
P=$S/olc-s7d.mjs
T=/root/destek-ortam/ana-yk/s7d-eski-oncesi
Y=/root/destek-ortam/ana-yk/s7c-ci
Y2=/root/destek-ortam/ana-yedek
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=$B/tmp
mkdir -p "$D" "$B/tmp" || exit 1
[ "$(git -C $T rev-parse --short=9 HEAD)" = "476cae1d2" ] || { echo "taban ağacı t252-s7-oncesi değil" >> $D/hiz.txt; exit 1; }
[ "$(git -C $Y rev-parse --short=9 HEAD)" = "c319431b4" ] || { echo "yeni ağaç t252-s7-d değil" >> $D/hiz.txt; exit 1; }
for R in $T $Y; do [ -z "$(git -C $R status --porcelain | grep -v node_modules)" ] || { echo "ağaç temiz değil: $R" >> $D/hiz.txt; exit 1; }; [ -e $R/node_modules ] || { echo "node_modules yok: $R" >> $D/hiz.txt; exit 1; }; done
veri() { rm -rf "$B/veri" && mkdir -p "$B/veri/backups" && cp -a /root/destek-ortam/temiz-100k/data "$B/veri/data" && sync; }
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)"; }
yedekle() {
  ( cd "$Y2" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/s7d/hiz && git commit -q -m "yedek-ana: 7. adım hız / eşdeğerlik — $1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ "$1" ) >> "$D/yedek.log" 2>&1
}
case $K in
  es)
    OUT=$D/es.txt
    echo "EŞDEĞERLİK 7. adım · $(date -u +%H:%M:%S) · $(yuk) · bellek boş $(free -g | awk 'NR==2{print $7}') GB" >> $OUT
    for ad in taban yeni; do [ $ad = taban ] && R=$T || R=$Y
      veri || exit 1
      echo "=== es $ad · $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
      ( cd $R && YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1800 node --disable-warning=ExperimentalWarning $P $R $B/veri $D/es-$ad.json $B/govde-es-$ad 1 ) > $D/es-$ad.log 2>&1
      echo "çıkış $? · $(tail -1 $D/es-$ad.log | cut -c1-300)" >> $OUT
    done
    python3 -I $S/es-fark.py $B/govde-es-taban $B/govde-es-yeni > $D/es-fark.txt 2>&1; echo "karşılaştırma çıkış $? · $(tail -1 $D/es-fark.txt)" >> $OUT
    rm -rf "$B/veri"; echo "bitti $(date -u +%H:%M:%S)" >> $OUT
    yedekle "eşdeğerlik" ;;
  olc)
    OUT=$D/hiz.txt
    echo "HIZ 7. adım · $* · $(date -u +%H:%M:%S) · bellek boş $(free -g | awk 'NR==2{print $7}') GB" >> $OUT
    exec 9>/root/destek-ortam/olcum.lock; t0=$(date +%s)
    flock -x -w 3600 9 || { echo "ÖLÇÜLMEDİ — kilit (3600 sn)" >> $OUT; yedekle "kilit alınamadı"; exit 3; }
    echo "özel kilit alındı $(date -u +%H:%M:%S) · bekleme $(( $(date +%s) - t0 )) sn · $(yuk)" >> $OUT
    for is in "$@"; do i=${is%%:*}; ad=${is#*:}; [ $ad = taban ] && R=$T || R=$Y
      veri || exit 1
      for n in $(seq 1 40); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 15; done
      onc=$(cut -d' ' -f1 /proc/loadavg); gec=$(awk -v y=$onc 'BEGIN{print (y > 2.0) ? "GEÇERSİZ (başta yük > 2)" : "GEÇERLİ (başta yük ≤ 2)"}')
      echo "=== $i $ad · $(date -u +%H:%M:%S) · başta yük $onc · $gec" >> $OUT
      ( cd $R && timeout -k 5 1800 node --disable-warning=ExperimentalWarning $P $R $B/veri $D/k-$i-$ad.json $B/govde-$i-$ad 5 ) > $D/k-$i-$ad.log 2>&1
      echo "çıkış $? · $(tail -1 $D/k-$i-$ad.log | cut -c1-300) · sonda $(yuk)" >> $OUT
      echo "  dış süreçler (işlemci > %5, ölçüm dışı): $(ps -eo pcpu,args --sort=-pcpu | awk 'NR>1 && $1>5 && $0 !~ /olc-s7d/ {printf "%s %s; ", $1, substr($2,1,40)}' | head -c 300)" >> $OUT
      rm -rf "$B/govde-$i-$ad"
    done
    rm -rf "$B/veri"; echo "bitti $(date -u +%H:%M:%S)" >> $OUT
    yedekle "ölçüm $*" ;;
  *) echo "bilinmeyen kip $K"; exit 2 ;;
esac
