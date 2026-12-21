#!/bin/bash
# 2.5.3 P1f HIZ KABULÜ — TEK GEÇİŞ (21.12.2026, ana oturum). HIZ İLKESİ (kullanıcı 21.12.2026 ~12:27 UTC, AYNEN: "Kullanıcının farkedemeyeceği yavaşlıkları düzeltmeye çalışma. Ms niyeleri insan
# gözü farkedemez"; BAŞ MİMAR YORUMU: ms hassasiyeti gerekmediği için ABBA yerine tek geçiş — 2.5.3 iş listesi D BM-253-SORU-HIZ-MS). TABAN = t253-p1-hiz-taban (dfbd45800; sunucu kodu c030d1351 —
# P345 ailesi, hızı BM-253-P345F-HIZ-EKRAN ile kabul), YENİ = t253-p1f-aday (56b8dbc6f = taban + P1 ailesi P1…P1f + kâhin bakımları). Ölçüm betikleri hiz-p1/ (olc-k8p1 / olc-p345 / olc-yas) ve
# p1f/hiz/olc-wa.mjs AYNEN; yöntem hiz-p1.sh ile AYNI (TAZE temiz-100k kopyası, özel kilit, yük ≤ 1 beklemesi, başta yük > 2 GEÇERSİZ).
#
# ÖNCEDEN YAZILAN BEKLENEN (BAŞ MİMAR — koşudan ÖNCE, 21.12.2026 ~13:05 UTC):
#  Bulgu YALNIZ kullanıcının fark edeceği (saniye düzeyi) kötüleşme: bir okuma / yazım / açılış YENİ'de TABAN'dan ≥ 1 sn VE ≥ %20 yavaşsa bulgudur (ders 47 / 53 onlar için AYNEN); daha küçük
#  farklar yalnız rapora yazılır (HIZ İLKESİ). 08:45'te yazılan "temiz-100k'da Dönem Kilidi altında yazılmış iade YOK → yanıt özetleri AYNI" beklentisinin dayanağı YANLIŞTI (veride 2.438
#  işaretli iade var; kilit veri aracınca veri tabanına doğrudan boşaltılmış, kartlar yeniden kurulmamış — 2.5.3 iş listesi D BM-253-P1F-KOK): Cari Listesi / WhatsApp / yaşlandırma özetleri
#  işaretli iadeli carilerde FARKLI beklenir (c030'un açılış onarımı 424 kartı dinamik keser, P1f yalnız kesim kaydı olanları); bakiye / alacak / borç / gecikmiş TUTAR toplamları AYNI beklenir.
#  Başka her yanıt farkı nedeni okunmadan kabul edilmez (ders 6). Açılış YENİ'de göç 68'i içerir (2.438 işaretli iade, 2.331 Mutabakat Günlüğü satırı).
T=${1:?kullanım: hiz-p1f.sh <tür:i:ad> ...}
ANA=/home/user/ofis---y-netimi
Y2=/root/destek-ortam/ana-yedek
S=$Y2/yedek-ana/d3/p1f/hiz/kabul
H=$Y2/yedek-ana/d3/hiz-p1
W=$Y2/yedek-ana/d3/p1f/hiz/olc-wa.mjs
B=/root/destek-ortam/ana-yk/hiz-p1f-kabul
N=${HIZ_N:-200}
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=$B/tmp
mkdir -p "$S" "$B/tmp" || exit 1
OUT=$S/hiz.txt
kopya() {  # $1 ref $2 ad → ayrı git worktree (ders 23 / 54); node_modules ana depodan
  local e=$B/kod-$2
  [ -d "$e" ] || git -C "$ANA" worktree add --detach "$e" "$1" >/dev/null 2>&1 || { echo "kopya kurulamadı: $1" >> "$OUT"; return 1; }
  [ "$(git -C "$e" rev-parse HEAD)" = "$(git -C "$ANA" rev-parse "$1^{commit}")" ] || { echo "kopya yanlış commit: $1" >> "$OUT"; return 1; }
  [ -e "$e/node_modules" ] || ln -s "$ANA/node_modules" "$e/node_modules" || return 1
  [ -z "$(git -C "$e" status --porcelain | grep -v node_modules)" ] || { echo "kopya temiz değil: $1" >> "$OUT"; return 1; }
  echo "$e"
}
TABAN=$(kopya t253-p1-hiz-taban taban) || exit 1
YENI=$(kopya t253-p1f-aday p1f) || exit 1
veri() { rm -rf "$B/veri" && mkdir -p "$B/veri/backups" && cp -a /root/destek-ortam/temiz-100k/data "$B/veri/data" && rm -f "$B"/veri/data/*.sqlite-shm && sync; }
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)"; }
yedekle() {
  ( cd "$Y2" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d3/p1f/hiz/kabul && git commit -q -m "yedek-ana: 2.5.3 P1f hız kabulü (tek geçiş) — $1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-253-ana && break; sleep $((2**i)); done' _ "$1" ) >> "$S/yedek.log" 2>&1
}
echo "HIZ P1f TEK GEÇİŞ · taban $(git -C "$TABAN" rev-parse --short=9 HEAD) · yeni $(git -C "$YENI" rev-parse --short=9 HEAD) · N $N · $* · $(date -u +%H:%M:%S) · bellek boş $(free -g | awk 'NR==2{print $7}') GB · disk boş $(df -BG / | awk 'NR==2{print $4}')" >> "$OUT"
exec 9>/root/destek-ortam/olcum.lock; t0=$(date +%s)
flock -x -w 3600 9 || { echo "ÖLÇÜLMEDİ — kilit (3600 sn)" >> "$OUT"; yedekle "kilit alınamadı"; exit 3; }
echo "özel kilit alındı $(date -u +%H:%M:%S) · bekleme $(( $(date +%s) - t0 )) sn · $(yuk)" >> "$OUT"
for is in "$@"; do tur=${is%%:*}; r=${is#*:}; i=${r%%:*}; ad=${r#*:}; [ "$ad" = taban ] && R=$TABAN || R=$YENI
  veri || exit 1
  for n in $(seq 1 40); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 15; done
  onc=$(cut -d' ' -f1 /proc/loadavg); gec=$(awk -v y="$onc" 'BEGIN{print (y > 2.0) ? "GEÇERSİZ (başta yük > 2)" : "GEÇERLİ (başta yük ≤ 2)"}')
  echo "=== $tur $i $ad · $(date -u +%H:%M:%S) · başta yük $onc · $gec" >> "$OUT"
  case "$tur" in
    k8) ( cd "$R" && timeout -k 5 2400 node --disable-warning=ExperimentalWarning "$H/olc-k8p1.mjs" "$R" "$B/veri" "$S/k8-$i-$ad.json" "$N" ) > "$S/k8-$i-$ad.log" 2>&1 ;;
    yas) ( cd "$R" && timeout -k 5 1200 node --disable-warning=ExperimentalWarning "$H/olc-yas.mjs" "$R" "$B/veri" "$S/yas-$i-$ad.json" ) > "$S/yas-$i-$ad.log" 2>&1 ;;
    wa) ( cd "$R" && timeout -k 5 1200 node --disable-warning=ExperimentalWarning "$W" "$R" "$B/veri" "$S/wa-$i-$ad.json" ) > "$S/wa-$i-$ad.log" 2>&1 ;;
    *) ( cd "$R" && timeout -k 5 1800 node --disable-warning=ExperimentalWarning "$H/olc-p345.mjs" "$R" "$B/veri" "$S/p4b-$i-$ad.json" ) > "$S/p4b-$i-$ad.log" 2>&1 ;;
  esac
  echo "çıkış $? · $(tail -1 "$S/$tur-$i-$ad.log" | cut -c1-300) · sonda $(yuk)" >> "$OUT"
  echo "  dış süreçler (işlemci > %5, ölçüm dışı): $(ps -eo pcpu,args --sort=-pcpu | awk 'NR>1 && $1>5 && $0 !~ /olc-(k8p1|p345|yas|wa)/ {printf "%s %s; ", $1, substr($2,1,40)}' | head -c 300)" >> "$OUT"
  yedekle "$tur $i $ad"
done
rm -rf "$B/veri"; echo "bitti $(date -u +%H:%M:%S)" >> "$OUT"
yedekle "zincir bitti $*"
