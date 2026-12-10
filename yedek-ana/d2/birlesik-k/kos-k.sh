#!/bin/bash
# 10.12.2026 — BİRLEŞİK DÜZELTME TURU K raporunun ANA OTURUM dar yeniden koşusu (iş listesi D BM-BIRLESIK-K-R; ders 7 / 16 / 38; ÖZ ELEŞTİRİ (5):
#   değişen alanın testleri + eski kod kırmızısı burada; ağır kapı — tam test, komşu (ders 10 / 60), gerçek veri, ekran, hız, kâhin / sürücü iki TZ —
#   birleşik ağaçta (s7-d + K + D + sur8 + KC-39) BİR KEZ).
#   K ucu 07f78882f (taban t252-s7-d = c319431b4). Adımlar sırayla, her biri kendi süre sınırıyla (her biri birkaç dakika — TEST BÖLME):
#     yeni-UTC / yeni-IST : K ucunda kta2-d81 (beklentisi S-KTA2-1 = B ile değişti), S7-B1'in üç dosyası (kilit günü denetimi çıktı → yeşil olmalı),
#                           kilit ailesi kilit4b* + kta2-* — beklenen: hepsi geçer, atlanan 0
#     eski-UTC / eski-IST : t252-s7-d kopyasına (s7c-ci) K'nin YENİ kta2-d81 testi kopyalanır (program farkı obligation-queue'da; test makinesi değişmedi —
#                           ders 51 değil) → beklenen 15 / 18, üç kırmızı beklenen nedenle (birim writeLock '2026-12-31' ≠ {lockable:false}; v2.5.1 iki
#                           testi yeni = KURAL ≠ ESKI_GIBI); sonra dosya geri alınır, ağaç temiz denetlenir
#     d82-<TZ>-<prog>-<sen>: kâhin koşucusu (K ucunun — test/bagimsiz K'de değişmedi) d82 ve kilitsiz eşi (d82 eksi kilit adımı; ana oturum farkı okudu);
#                           program v2.5.1 (git archive kopyası — ders 23) ve K ucu; SIP / TFP / SIR açık ve P / R bakiye çıkarılır (BM-D82'nin düzeltmesi)
#     iz                  : git grep (accounts-at-lock / ktb-kilit-cari / Kilit Günündeki Cari) K ucunda BOŞ olmalı
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/birlesik-k
KD=$D/kanit
W=/root/destek-ortam/ana-yk/k-uc
E=/root/destek-ortam/ana-yk/s7c-ci
V=/root/destek-ortam/ana-yk/v251-k
UC=07f78882f
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/root/destek-ortam/ana-yk/tmp-k
OZ=$D/ozet.txt
mkdir -p "$KD" "$TMPDIR" "$D/d82" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/birlesik-k "yedek-ana: birleşik tur K yeniden koşu 10.12 — $1" ) >> "$D/yedek.log" 2>&1
}
kos() {
  local ad=$1 tz=$2 sn=$3 dir=$4; shift 4
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$dir" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$D/$ad.out" | tr '\n' ' ')" >> "$OZ"
}
kahin() {
  local ad=$1 tz=$2 prog=$3 sen=$4
  local cikti=$D/d82/$ad
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz, program $prog) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  if [ "$prog" = v251 ]; then
    ( cd "$W" && TZ=$tz KAHIN_PROGRAM_KOKU="$V" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node test/bagimsiz/cari/kos.mjs "$sen" --mutasyonsuz --cikti "$cikti" ) > "$D/d82/$ad.out" 2>&1
  else
    ( cd "$W" && TZ=$tz YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node test/bagimsiz/cari/kos.mjs "$sen" --mutasyonsuz --cikti "$cikti" ) > "$D/d82/$ad.out" 2>&1
  fi
  local r=$?
  local deger
  deger=$(python3 -I - "$cikti" <<'PY'
import json, os, re, sys
anah = re.compile(r'(?:^|:)(cari:P:bakiye|fatura:TFP:acik|fatura:SIP:acik|fatura:SIP:gosterilen|fatura:SIP:liste:gosterilen|cari:R:bakiye|fatura:SIR:acik)$')
bulunan = {}
for kok, _, dosyalar in os.walk(sys.argv[1]):
    for f in sorted(dosyalar):
        if 'program' in f and f.endswith('.json'):
            try:
                v = json.load(open(os.path.join(kok, f), encoding='utf-8'))
            except Exception as e:
                print('OKUNAMADI', f, e); continue
            if isinstance(v, dict):
                for k, x in v.items():
                    m = anah.search(k)
                    if m: bulunan[k] = x
print(' '.join(f'{k}={bulunan[k]}' for k in sorted(bulunan)) or 'PROGRAM DEĞERİ BULUNAMADI')
PY
)
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -m1 -E 'tuttu' "$D/d82/$ad.out" | cut -c1-200); $deger" >> "$OZ"
}
echo "$(date -u +%H:%M:%S) BAŞLADI kos-k; yük $(cat /proc/loadavg); disk $(df -h / | awk 'NR==2{print $4}')" >> "$OZ"
# Hazırlık: K ucu ağacı, eski kopya denetimi, v2.5.1 kopyası
if [ ! -d "$W" ]; then git -C "$ANA" worktree add --detach "$W" "$UC" >> "$OZ" 2>&1 || exit 1; fi
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$UC" ] || { echo "K ağacı $UC değil" >> "$OZ"; exit 1; }
[ -L "$W/node_modules" ] || ln -s "$ANA/node_modules" "$W/node_modules" || exit 1
[ -z "$(git -C "$W" status --porcelain | grep -v node_modules)" ] || { echo "K ağacı temiz değil" >> "$OZ"; exit 1; }
[ "$(git -C "$E" rev-parse --short=9 HEAD)" = "c319431b4" ] || { echo "eski kopya t252-s7-d değil" >> "$OZ"; exit 1; }
[ -z "$(git -C "$E" status --porcelain | grep -v node_modules)" ] || { echo "eski kopya temiz değil" >> "$OZ"; exit 1; }
if [ ! -f "$V/package.json" ]; then mkdir -p "$V" && git -C "$ANA" archive v2.5.1 | tar -x -C "$V" || exit 1; fi
[ -L "$V/node_modules" ] || ln -s "$ANA/node_modules" "$V/node_modules" || exit 1
grep -q '"version": "2.5.1"' "$V/package.json" || { echo "v2.5.1 kopyası 2.5.1 değil" >> "$OZ"; exit 1; }
cp "$D/d82-kilitsiz.json" "$TMPDIR/d82-kilitsiz.json" || exit 1
SEN_D82=$W/test/bagimsiz/cari/senaryolar/d82-c5c-fazla-odeme-taksitli-fatura-iadesi.json
[ -f "$SEN_D82" ] || { echo "d82 senaryosu yok" >> "$OZ"; exit 1; }
YENI=$(cd "$W" && ls test/kta2-*.test.mjs test/kilit4b*.test.mjs test/s127-tek-kez-250.test.mjs test/banka-210-onarim.test.mjs test/t3hiz-esdegerlik-250.test.mjs | LC_ALL=C sort -u | tr '\n' ' ')
echo "$(date -u +%H:%M:%S) DOSYALAR: $YENI" >> "$OZ"
yedekle "hazırlık"
# 1) Değişen + kabul testleri, iki TZ
for tz in UTC Europe/Istanbul; do
  kos "k-yeni-${tz//\//_}" "$tz" 1500 "$W" node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $YENI
done
yedekle "yeni iki TZ"
# 2) Eski kod kırmızısı: K'nin yeni kta2-d81 testi t252-s7-d kopyasında
cp "$W/test/kta2-d81-iade-bag-252.test.mjs" "$E/test/kta2-d81-iade-bag-252.test.mjs" || exit 1
for tz in UTC Europe/Istanbul; do
  kos "k-eski-kta2d81-${tz//\//_}" "$tz" 900 "$E" node --disable-warning=ExperimentalWarning --test --test-concurrency=1 test/kta2-d81-iade-bag-252.test.mjs
done
git -C "$E" checkout -- test/kta2-d81-iade-bag-252.test.mjs || exit 1
[ -z "$(git -C "$E" status --porcelain | grep -v node_modules)" ] && echo "$(date -u +%H:%M:%S) eski kopya geri alındı, temiz" >> "$OZ" || echo "$(date -u +%H:%M:%S) UYARI eski kopya temiz DEĞİL" >> "$OZ"
yedekle "eski iki TZ"
# 3) d82: v2.5.1 ve K ucu, d82 aynen + kilitsiz eşi, iki TZ
for tz in UTC Europe/Istanbul; do
  for prog in v251 k; do
    kahin "d82-${tz//\//_}-$prog-aynen" "$tz" "$prog" "$SEN_D82"
    kahin "d82-${tz//\//_}-$prog-kilitsiz" "$tz" "$prog" "$TMPDIR/d82-kilitsiz.json"
  done
done
yedekle "d82"
# 4) İz taraması
if git -C "$W" grep -n -I -e 'accounts-at-lock' -e 'ktb-kilit-cari' -e 'Kilit Günündeki Cari' -- server client test tools .github package.json > "$D/iz.txt" 2>&1; then
  echo "$(date -u +%H:%M:%S) İZ TARAMASI: EŞLEŞME VAR ($(wc -l < "$D/iz.txt") satır) — iz.txt" >> "$OZ"
else
  echo "$(date -u +%H:%M:%S) İZ TARAMASI: boş (git grep çıkış $?)" >> "$OZ"
fi
echo "$(date -u +%H:%M:%S) kos-k BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "bitti"
