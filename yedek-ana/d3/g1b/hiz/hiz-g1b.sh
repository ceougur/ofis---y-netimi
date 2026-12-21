#!/bin/bash
# 2.5.3 G1 + G1b HIZ KABULÜ — TEK GEÇİŞ (21.12.2026, ana oturum). HIZ İLKESİ (kullanıcı 21.12.2026 ~12:27 UTC, AYNEN: "Kullanıcının farkedemeyeceği yavaşlıkları düzeltmeye çalışma. Ms niyeleri insan
# gözü farkedemez"; tek geçiş — D BM-253-SORU-HIZ-MS). TABAN = t253-g1-taban (0f07fcb3d = P1f birleşim ağacı), YENİ = t253-g1b-aday (816a18861 = taban + G1 yedi madde + G1b). G1'in hız geçişi
# ayrıca koşulmadı: bu tek geçiş G1 ve G1b'nin bütün değişen okuma yollarını birlikte kapsar (hiz-g1.sh'nin başlığındaki G1 yolları AYNEN + G1b). Ölçüm betikleri hiz-p1/ (olc-k8p1 / olc-p345)
# AYNEN; yöntem hiz-g1.sh ile AYNI (TAZE temiz-100k kopyası, özel kilit, yük ≤ 1 beklemesi, başta yük > 2 GEÇERSİZ).
# G1b'nin DEĞİŞEN okuma yolları (ders 53 (a)): kart görünümü (kart penceresi ve kayıt sayfasının kart planı — taksit tahsilat formunun sınırı / önerisi / not bayrağı: kart başına sınır hesabı),
# cari kartı ve fatura penceresi (kilit kesim notunun cümlesi kilit gününe göre). Kart listesi, Nakit Akış, takvim G1'den (G1b dokunmadı). olc-k8p1: kart görünümü, kart listesi, cari kartı,
# kilitliyken taksit tahsilatı; olc-p345: devirsiz + devirli Nakit Akış, takvim, cari kartı, Açık Faturalar, Cari Listesi, Alacak Yaşlandırma, Gelir Tablosu / Bilanço / stok.
#
# ÖNCEDEN YAZILAN BEKLENEN (BAŞ MİMAR — koşudan ÖNCE, 21.12.2026 ~16:20 UTC):
#  Bulgu YALNIZ kullanıcının fark edeceği (saniye düzeyi) kötüleşme: bir okuma / yazım / açılış YENİ'de TABAN'dan ≥ 1 sn VE ≥ %20 yavaşsa bulgudur (ders 47 / 53 onlar için AYNEN); daha küçük
#  farklar yalnız rapora yazılır (HIZ İLKESİ). YANIT ÖZETİ: FARKLI olabilecekler — kart görünümü (G1b: tahsilat formunun sınırı / önerisi / not bayrağı; G1: Tahsil Edilen / İade ile Kapanan
#  ayrımı, iade satırları), kart listesi (G1 ayrımı), cari kartı (G1: kalan sınırı, POS iadesi kaleminin Kalan'ı, kilit kesimi bayrağı; G1b: kilit kesim notunun cümlesi), devirli Nakit Akış ve
#  takvim (G1: kısmen kapanmış devir kaleminde '(kalan)' / kısmi bayrağı). AYNI beklenenler — kilitliyken taksit tahsilatının kabul / ret kararları ve durumları (G1b sınırı forma GÖSTERİR, kabul
#  kuralını değiştirmez), Açık Faturalar, Cari Listesi, Alacak Yaşlandırma, Gelir Tablosu, Bilanço, stok okumaları, devir adımları (kalıcı Devir Raporu taban koşuları arasında da değişebilir —
#  BM-253-P345F-HIZ-EKRAN). Bakiye / tutar toplamları AYNI. Başka her yanıt farkı nedeni okunmadan kabul edilmez (ders 6).
T=${1:?kullanım: hiz-g1b.sh <tür:i:ad> ...}
ANA=/home/user/ofis---y-netimi
Y2=/root/destek-ortam/ana-yedek
S=$Y2/yedek-ana/d3/g1b/hiz
H=$Y2/yedek-ana/d3/hiz-p1
W=$Y2/yedek-ana/d3/p1f/hiz/olc-wa.mjs
B=/root/destek-ortam/ana-yk/hiz-g1b-kabul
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
TABAN=$(kopya t253-g1-taban taban) || exit 1
YENI=$(kopya t253-g1b-aday g1b) || exit 1
veri() { rm -rf "$B/veri" && mkdir -p "$B/veri/backups" && cp -a /root/destek-ortam/temiz-100k/data "$B/veri/data" && rm -f "$B"/veri/data/*.sqlite-shm && sync; }
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)"; }
yedekle() {
  ( cd "$Y2" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d3/g1b/hiz && git commit -q -m "yedek-ana: 2.5.3 G1 + G1b hız kabulü (tek geçiş) — $1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-253-ana && break; sleep $((2**i)); done' _ "$1" ) >> "$S/yedek.log" 2>&1
}
echo "HIZ G1+G1b TEK GEÇİŞ · taban $(git -C "$TABAN" rev-parse --short=9 HEAD) · yeni $(git -C "$YENI" rev-parse --short=9 HEAD) · N $N · $* · $(date -u +%H:%M:%S) · bellek boş $(free -g | awk 'NR==2{print $7}') GB · disk boş $(df -BG / | awk 'NR==2{print $4}')" >> "$OUT"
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
