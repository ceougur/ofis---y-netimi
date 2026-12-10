#!/bin/bash
# 10.12.2026 — BİRLEŞİK DÜZELTME TURU D raporunun ANA OTURUM dar yeniden koşusu (iş listesi D BM-BIRLESIK-D-R; ders 7 / 16 / 38 / 51; ÖZ ELEŞTİRİ (5):
#   değişen alanın testleri + eski kod kırmızısı burada; ağır kapı — tam test, komşu (ders 10 / 60), gerçek veri, ekran, hız, kâhin / sürücü iki TZ,
#   K × D etkileşimi — birleşik ağaçta (s7-d + K + D + sur8 + KC-39) BİR KEZ).
#   D ucu 8ac7a85e6 (taban t252-s7-d = c319431b4). Adımlar sırayla, her biri kendi süre sınırıyla (ajanın ölçümüyle her biri dakikalar — TEST BÖLME):
#     d-yeni-<TZ> : D ucunda 5 YENİ test + beklentisi BİLEREK değişen 2 test + test/banka-210-post-statik (K6 izin satırı posTraceBondsCut) —
#                   beklenen: hepsi geçer, iptal 0, atlanan 0
#     d-eski-<TZ> : t252-s7-d kopyasına (s7c-ci) 5 YENİ test + beklentisi değişen 2 testin YENİ hâli kopyalanır (program farkı server/lib/devir/** ve
#                   report-center'da; testlerin yardımcıları değişmedi — ders 51 değil) → beklenen kırmızılar NEDENİYLE: kdv-olgu 'durdurur []';
#                   eiv 'Devir Denetimi Tutmadı' (invoice:offset); ktaiade (a) açık kalem yok / (c) ayrı kalem yok; ktb-supheli vade ''; ktaiade-c /
#                   ktb-tur11 yeni beklenti; pos-iptal tabanda da YEŞİL (kod değişmedi — gerileme bekçisi). Sonra yeni dosyalar TAM yolla silinir,
#                   değişen iki dosya geri alınır, ağaç temiz denetlenir.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/birlesik-d
KD=$D/kanit
W=/root/destek-ortam/ana-yk/d-uc
E=/root/destek-ortam/ana-yk/s7c-ci
UC=8ac7a85e6
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/root/destek-ortam/ana-yk/tmp-d
OZ=$D/ozet.txt
mkdir -p "$KD" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/birlesik-d "yedek-ana: birleşik tur D yeniden koşu 10.12 — $1" ) >> "$D/yedek.log" 2>&1
}
kos() {
  local ad=$1 tz=$2 sn=$3 dir=$4; shift 4
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$dir" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$D/$ad.out" | tr '\n' ' ')" >> "$OZ"
}
echo "$(date -u +%H:%M:%S) BAŞLADI kos-d; yük $(cat /proc/loadavg); disk $(df -h / | awk 'NR==2{print $4}')" >> "$OZ"
# Hazırlık: D ucu ağacı, eski kopya denetimi
if [ ! -d "$W" ]; then git -C "$ANA" worktree add --detach "$W" "$UC" >> "$OZ" 2>&1 || exit 1; fi
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$UC" ] || { echo "D ağacı $UC değil" >> "$OZ"; exit 1; }
[ -L "$W/node_modules" ] || ln -s "$ANA/node_modules" "$W/node_modules" || exit 1
[ -z "$(git -C "$W" status --porcelain | grep -v node_modules)" ] || { echo "D ağacı temiz değil" >> "$OZ"; exit 1; }
[ "$(git -C "$E" rev-parse --short=9 HEAD)" = "c319431b4" ] || { echo "eski kopya t252-s7-d değil" >> "$OZ"; exit 1; }
[ -z "$(git -C "$E" status --porcelain | grep -v node_modules)" ] || { echo "eski kopya temiz değil" >> "$OZ"; exit 1; }
YENI="test/birlesik-d-eiv-pos-bag-252.test.mjs test/birlesik-d-kdv-olgu-252.test.mjs test/birlesik-d-ktaiade-252.test.mjs test/birlesik-d-ktb-supheli-252.test.mjs test/birlesik-d-pos-iptal-252.test.mjs"
DEGISEN="test/devir-ktaiade-c-iade-kalemi.test.mjs test/devir-ktb-tur11-kabul.test.mjs"
for f in $YENI $DEGISEN test/banka-210-post-statik.test.mjs; do [ -f "$W/$f" ] || { echo "$f D ağacında yok" >> "$OZ"; exit 1; }; done
for f in $YENI; do [ ! -e "$E/$f" ] || { echo "$f eski kopyada zaten var" >> "$OZ"; exit 1; }; done
echo "$(date -u +%H:%M:%S) YENİ: $YENI | DEĞİŞEN: $DEGISEN" >> "$OZ"
yedekle "hazırlık"
# 1) D ucunda yeni + değişen + K6 tarayıcısı, iki TZ
for tz in UTC Europe/Istanbul; do
  kos "d-yeni-${tz//\//_}" "$tz" 1800 "$W" node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $YENI $DEGISEN test/banka-210-post-statik.test.mjs
done
yedekle "yeni iki TZ"
# 2) Eski kod kırmızısı: yeni + değişen testler t252-s7-d kopyasında
for f in $YENI $DEGISEN; do cp "$W/$f" "$E/$f" || exit 1; done
for tz in UTC Europe/Istanbul; do
  kos "d-eski-${tz//\//_}" "$tz" 1800 "$E" node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $YENI $DEGISEN
done
for f in $YENI; do rm -f "$E/$f"; done
git -C "$E" checkout -- $DEGISEN || exit 1
[ -z "$(git -C "$E" status --porcelain | grep -v node_modules)" ] && echo "$(date -u +%H:%M:%S) eski kopya geri alındı, temiz" >> "$OZ" || echo "$(date -u +%H:%M:%S) UYARI eski kopya temiz DEĞİL" >> "$OZ"
echo "$(date -u +%H:%M:%S) kos-d BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "bitti"
