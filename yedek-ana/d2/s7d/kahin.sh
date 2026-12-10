#!/bin/bash
# 10.12.2026 — 7. ADIM ağacı s7-d (= t252-s7-c + CI listesi b59399ef5 + koşucu düzeltmesi 83887143b + yapım listesi; D BM-S7C-KAHIN): kâhin ↔ program (AKIŞ: birleştirmeden ÖNCE yerelde; ders 5, 6, 38).
#   bash kahin.sh <TZ>        → kahin-defter + kahin-cari (o TZ'da)
#   bash kahin.sh yapim       → muhasebe kâhini öz testi (UTC) + YAPIM AŞAMASI listesinin yeniden üretimi (--yapim-asamasi-yaz) + eski listeyle fark dökümü
#   bash kahin.sh surucu <TZ> → muhasebe sürücüsü (test:surucu-muhasebe) o TZ'da
#   Ağaç: /root/destek-ortam/ana-yk/s7c-ci (diskte); kanıt bu klasörde (kanit/), ana yedek dalına (S-YEDEK-1). Süre sınırı ders 55: her çağrı ayrı arka plan işi.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/s7d
KD=$D/kanit
A=/root/destek-ortam/ana-yk/s7c-ci
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/root/destek-ortam/ana-yk/tmp-s7d
mkdir -p "$KD" "$TMPDIR" || exit 1
OZ=$D/ozet.txt
# s7-d: 'yapim' kipinde ağaç koşucu commit'inde (83887143b = s7-c + CI listesi b59399ef5 + koşucu düzeltmesi), öbür kiplerde t252-s7-d (+ yapım listesi)
if [ "$1" = yapim ]; then BEK=83887143b; else BEK=$(git -C "$ANA" rev-parse --short=9 t252-s7-d 2>/dev/null); fi
[ -n "$BEK" ] && [ "$(git -C "$A" rev-parse --short=9 HEAD)" = "$BEK" ] || { echo "$(date -u +%H:%M:%S) s7c-ci beklenen commit ($BEK) DEĞİL — DUR" >> "$OZ"; exit 1; }
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/s7d && git commit -q -m "yedek-ana: 7. adım s7d kâhin — $1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ "$1" ) >> "$D/yedek.log" 2>&1
}
kos() {
  local ad=$1 tz=$2 sn=$3; shift 3
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$A" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(tail -3 "$D/$ad.out" | tr '\n' ' ' | cut -c1-400)" >> "$OZ"
  yedekle "$ad çıkış $r"
}
case "$1" in
  UTC|Europe/Istanbul)
    n=${1//\//_}
    kos s7d-kahin-defter-$n "$1" 1200 npm run test:kahin-defter
    kos s7d-kahin-cari-$n "$1" 3000 npm run test:kahin-cari ;;
  yapim)
    kos s7d-muh-model-UTC UTC 1200 python3 -I -B test/bagimsiz/muhasebe/test_model.py
    cp "$A/test/bagimsiz/cari/YAPIM-ASAMASI.json" "$D/yapim-once.json" || exit 1
    kos s7d-yapim-yaz-UTC UTC 3000 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz
    cp "$A/test/bagimsiz/cari/YAPIM-ASAMASI.json" "$D/yapim-sonra.json" || exit 1
    git -C "$A" status -s > "$D/durum-yapim-sonrasi.txt"
    echo "$(date -u +%H:%M:%S) YAPIM: önce $(python3 -I -c 'import json,sys; print(len(json.load(open(sys.argv[1]))["kayitlar"]))' "$D/yapim-once.json") kayıt, sonra $(python3 -I -c 'import json,sys; print(len(json.load(open(sys.argv[1]))["kayitlar"]))' "$D/yapim-sonra.json") kayıt; ağaç: $(grep -vc '^?? node_modules$' "$D/durum-yapim-sonrasi.txt") değişik satır" >> "$OZ"
    yedekle "yapım listesi" ;;
  surucu)
    [ -n "$2" ] || { echo "TZ ver" >> "$OZ"; exit 2; }
    n=${2//\//_}
    kos s7d-surucu-$n "$2" 6600 npm run test:surucu-muhasebe ;;
  *) echo "kullanım: UTC | Europe/Istanbul | yapim | surucu <TZ>" >> "$OZ"; exit 2 ;;
esac
