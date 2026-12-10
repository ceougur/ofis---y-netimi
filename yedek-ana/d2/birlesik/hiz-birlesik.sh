#!/bin/bash
# 10.12.2026 — BİRLEŞİK AĞAÇ (7244baf60; D BM-BIRLESIK-AGAC) HIZ KABULÜ — ana oturum (ders 15 / 47 / 52 / 53 (a); BM-SORU-28 (a); S-KTB-1 / BM-HIZ-D2 'bu civarda' ölçütü).
#   Ölçüm betikleri AJANLARIN KENDİ betikleri (birleşik ağacın docs/kanit'inden buraya kopyalanır; kod kökü bağımsız — aynı betik üç ağaçta):
#     K = docs/kanit/2026-12-10/birlesik-k-2/hiz/olc-k.mjs (kilitli / kilitsiz Mutabakat tam taraması, açılış sonrası yazım, Cari Listesi, cari kartı, Açık Faturalar, Genel Bakış;
#         ISARETSIZ=1: 2.5.1 verisi gibi işaretsiz satış iadeleri — S-KTA2-1 yolu)
#     D = docs/kanit/2026-12-10/birlesik-d-8/olc-birlesik-d.mjs.txt (devirsiz okumalar, devir ön izleme, kuru koşu, Devir Raporu, devir takas, Devri Yenile, devirli okumalar)
#   Ağaçlar: ONCESI = t252-s7-oncesi (476cae1d2), S7D = t252-s7-d (c319431b4), BIR = birleşik (7244baf60).
#   Sıra: K UTC oncesi → s7d → bir; K İstanbul bir → s7d → oncesi; K ISARETSIZ UTC s7d → bir; D UTC s7d → bir; D İstanbul bir → s7d (12 koşu).
#   Her koşu TAZE 100 bin kopyası (kaynak /root/destek-ortam/temiz-100k salt okunur) DİSKTE, koşudan sonra TAM yolla silinir. Özel ölçüm kilidi (flock -x -w 3600);
#   her koşudan önce 1 dk yük ≤ 1,0 beklenir (en çok 10 dk); başta yük > 2 olan koşu GEÇERSİZ (ders 52); dış süreçlerin işlemci dökümü yazılır.
#   Geçici parola her koşuda bellekte üretilir, yalnız ölçüm kopyasının admin satırına yazılır (ajanların düzeni; hiçbir dosyaya yazılmaz).
#   BEKLENEN (koşmadan önce yazıldı): kilitli Mutabakat tam taraması BIR ≈ ONCESI (K'de +4 % UTC / +11 % İstanbul kalıntı — 'bu civarda'), S7D'den hızlı;
#   kilitli Cari Listesi (K: +50–90 ms) ve İstanbul cari kartı (K: tek koşu 289 ms) K'nin ölçümleri civarında; D'nin devir yolları S7D ile aynı civarda
#   (D: ön izleme ~15 sn, kuru koşu ~50 sn, takas ~53 sn, Devri Yenile ~85 sn). Belirgin kötüleşme (iki sırada aynı yönde, gürültünün üstünde) → kullanıcıya sorulur.
Y2=/root/destek-ortam/ana-yedek
D=$Y2/yedek-ana/d2/birlesik/hiz
B=/root/destek-ortam/ana-yk/hiz-birlesik
ONCESI=/root/destek-ortam/ana-yk/s7d-eski-oncesi
S7D=/root/destek-ortam/ana-yk/s7c-ci
BIR=/root/destek-ortam/ana-yk/birlesik
KAYNAK=/root/destek-ortam/temiz-100k/data
export HUKUK_LICENSE_URL=http://127.0.0.1:9
mkdir -p "$D" "$B/tmp" || exit 1
OUT=$D/hiz.txt
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)"; }
yedekle() {
  ( cd "$Y2" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/birlesik/hiz && git commit -q -m "yedek-ana: birleşik ağaç hız — $1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ "$1" ) >> "$D/yedek.log" 2>&1
}
for p in "$ONCESI:476cae1d2" "$S7D:c319431b4" "$BIR:7244baf60"; do R=${p%%:*}; H=${p##*:}
  [ "$(git -C "$R" rev-parse --short=9 HEAD)" = "$H" ] || { echo "ağaç $R $H değil" >> "$OUT"; exit 1; }
  [ -z "$(git -C "$R" status --porcelain | grep -v node_modules)" ] || { echo "ağaç temiz değil: $R" >> "$OUT"; exit 1; }
  [ -e "$R/node_modules" ] || { echo "node_modules yok: $R" >> "$OUT"; exit 1; }
done
cp "$BIR/docs/kanit/2026-12-10/birlesik-k-2/hiz/olc-k.mjs" "$D/olc-k.mjs" && cp "$BIR/docs/kanit/2026-12-10/birlesik-d-8/olc-birlesik-d.mjs.txt" "$D/olc-birlesik-d.mjs" || exit 1
echo "HIZ birleşik · $(date -u +%H:%M:%S) · $(yuk) · bellek boş $(free -g | awk 'NR==2{print $7}') GB · disk boş $(df -h / | awk 'NR==2{print $4}') · betik sha $(sha256sum "$D/olc-k.mjs" "$D/olc-birlesik-d.mjs" | cut -c1-12 | tr '\n' ' ')" >> "$OUT"
exec 9>>/root/destek-ortam/olcum.lock; t0=$(date +%s)
flock -x -w 3600 9 || { echo "ÖLÇÜLMEDİ — kilit 3600 sn içinde alınamadı" >> "$OUT"; yedekle "kilit alınamadı"; exit 3; }
echo "özel kilit alındı $(date -u +%H:%M:%S) · bekleme $(( $(date +%s) - t0 )) sn · $(yuk)" >> "$OUT"
kos() {  # kos <sıra no> <betik: k | d> <TZ> <ağaç adı: oncesi | s7d | bir> [ISARETSIZ]
  local i=$1 b=$2 tz=$3 ad=$4 isa=${5:-0} R P SN
  case $ad in oncesi) R=$ONCESI;; s7d) R=$S7D;; bir) R=$BIR;; esac
  case $b in k) P=$D/olc-k.mjs; SN=1500;; d) P=$D/olc-birlesik-d.mjs; SN=1700;; esac
  local tze=$(echo "$tz" | tr '/' '-') V=$B/veri
  local O=$D/hiz-$i-$b-$ad-$tze$([ "$isa" = 1 ] && echo -isaretsiz)
  rm -rf "$V" && mkdir -p "$V/backups" && cp -a "$KAYNAK" "$V/data" && sync || exit 1
  local n; for n in $(seq 1 40); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 15; done
  local onc=$(cut -d' ' -f1 /proc/loadavg)
  local gec=$(awk -v y="$onc" 'BEGIN{print (y > 2.0) ? "GEÇERSİZ (başta yük > 2)" : "GEÇERLİ (başta yük ≤ 2)"}')
  echo "=== $i $b $ad TZ=$tz ISARETSIZ=$isa · $(date -u +%H:%M:%S) · başta yük $onc · $gec" >> "$OUT"
  OLCUM_PAROLA=$(openssl rand -hex 16) || exit 1
  ( cd "$R" && OLCUM_PAROLA=$OLCUM_PAROLA ISARETSIZ=$isa TZ=$tz TMPDIR=$B/tmp timeout -k 5 $SN node --disable-warning=ExperimentalWarning "$P" "$R" "$V" "$O.json" ) > "$O.log" 2>&1
  echo "çıkış $? · sonda $(yuk)" >> "$OUT"
  grep -v '^\s*$' "$O.log" | cut -c1-260 | sed 's/^/    /' >> "$OUT"
  echo "  dış süreçler (işlemci > %5): $(ps -eo pcpu,args --sort=-pcpu | awk 'NR>1 && $1>5 && $0 !~ /olc-(k|birlesik-d)\.mjs/ {printf "%s %s; ", $1, substr($2,1,40)}' | head -c 300)" >> "$OUT"
  rm -rf "$V"
  yedekle "koşu $i $b $ad $tze"
}
kos 1 k UTC oncesi; kos 2 k UTC s7d; kos 3 k UTC bir
kos 4 k Europe/Istanbul bir; kos 5 k Europe/Istanbul s7d; kos 6 k Europe/Istanbul oncesi
kos 7 k UTC s7d 1; kos 8 k UTC bir 1
kos 9 d UTC s7d; kos 10 d UTC bir
kos 11 d Europe/Istanbul bir; kos 12 d Europe/Istanbul s7d
echo "bitti $(date -u +%H:%M:%S) · $(yuk)" >> "$OUT"
yedekle "bitti"
