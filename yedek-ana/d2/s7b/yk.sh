#!/bin/bash
# 10.12.2026 — 7. ADIM ağacı t252-s7-b (= t252-s7-a + KTA-POS2 54553459a + G1 068f98305; D BM-KTAPOS2-R, BM-G1-R): ana oturumun YENİDEN KOŞUSU (ders 16).
#   bash yk.sh yeni  → s7b'de, iki TZ: (1) S7-B1'in üç dosyası (G1 kapatıyor mu? — BM-G1-R (2)); (2) G1 + KTA-POS2 yeni / beklentisi değişen testleri + etkileşen devir testleri.
#   bash yk.sh eski  → eski kod kırmızısı (ders 7, 23, 38, 51): KTA-POS2'nin yeni testleri t252-ktapos2-taban kopyasında; G1 testi t252-s7-a kopyasında (G1'in tabanı). İki TZ; NEDEN okunur.
#   Kopyalar ayrı worktree, diskte (ders 23, 25); kanıt bu klasörde, ana yedek dalına (S-YEDEK-1).
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/s7b
B=/root/destek-ortam/ana-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=$B/tmp-s7b
mkdir -p "$TMPDIR" || exit 1
GRUP=$1
OZ=$D/ozet-$GRUP.txt
S7B1="test/banka-210-onarim.test.mjs test/s127-tek-kez-250.test.mjs test/t3hiz-esdegerlik-250.test.mjs"
G1="test/kta2-g1-252.test.mjs test/devir-d4a13-o1.test.mjs"
POS2="test/devir-ktapos2.test.mjs test/devir-ktapos2-goc.test.mjs test/devir-ktapos.test.mjs test/banka-210-goc.test.mjs test/banka-210-post-statik.test.mjs test/devir-d4a1-goc.test.mjs test/devir-d4a2-goc.test.mjs test/devir-d4a6-v251-zincir.test.mjs test/devir-d4c3-v251.test.mjs test/donmus-defter-250.test.mjs test/donmus-defter-yasam-250.test.mjs test/kural-farki-kapi-disi-250.test.mjs"
ETK="test/devir-kta-is9-mahsup.test.mjs test/devir-kta-x-pos.test.mjs test/devir-ktaiade-a-acik.test.mjs test/devir-ktaiade-b-alis.test.mjs test/devir-ktaiade-b-iade.test.mjs test/devir-ktaiade-b-v251.test.mjs test/devir-ktaiade-b-yenile.test.mjs test/devir-ktaiade-c-iade-kalemi.test.mjs"
kur() { local ad=$1 rev=$2; [ -d "$B/$ad" ] || git -C "$ANA" worktree add --detach "$B/$ad" "$rev" >/dev/null 2>&1 || { echo "worktree $ad kurulamadı" >> "$OZ"; exit 1; }
  [ "$(git -C "$B/$ad" rev-parse --short=9 HEAD)" = "$(git -C "$ANA" rev-parse --short=9 "$rev")" ] || { echo "$ad yanlış commit" >> "$OZ"; exit 1; }
  [ -e "$B/$ad/node_modules" ] || ln -s "$ANA/node_modules" "$B/$ad/node_modules" || exit 1; }
kos() { local agac=$1 etiket=$2 sinir=$3; shift 3
  for tz in UTC Europe/Istanbul; do
    local ad="$etiket-$(echo $tz | tr '/' '-')"
    ( cd "$B/$agac" && TZ=$tz YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sinir" node --disable-warning=ExperimentalWarning --test --test-concurrency=1 "$@" ) > "$D/$ad.tap" 2>&1
    local r=$?
    echo "$(date -u +%H:%M:%S) $ad çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped|duration_ms) ' "$D/$ad.tap" | tr '\n' ' '); party:accounts-at-lock: $(grep -c 'party:accounts-at-lock' "$D/$ad.tap")" >> "$OZ"
    grep -E '^not ok|^    not ok|^        not ok' "$D/$ad.tap" | cut -c1-200 | sed 's/^/    /' >> "$OZ"
  done; }
echo "$(date -u +%H:%M:%S) $GRUP BAŞLADI yük $(cut -d' ' -f1-3 /proc/loadavg); s7b $(git -C "$B/s7b" rev-parse --short=9 HEAD)" > "$OZ"
[ "$(git -C "$B/s7b" rev-parse --short=9 HEAD)" = "$(git -C "$ANA" rev-parse --short=9 t252-s7-b)" ] || { echo "s7b t252-s7-b değil" >> "$OZ"; exit 1; }
case "$GRUP" in
  yeni)
    kos s7b s7b1-uc 900 $S7B1
    kos s7b g1-pos2 2400 $G1 $POS2 $ETK ;;
  eski)
    kur s7b-eski-pos2 t252-ktapos2-taban
    cp "$B/s7b/test/devir-ktapos2.test.mjs" "$B/s7b/test/devir-ktapos2-goc.test.mjs" "$B/s7b/test/devir-ktapos.test.mjs" "$B/s7b-eski-pos2/test/" || exit 1
    mkdir -p "$B/s7b-eski-pos2/test/fixtures/ktapos2-v251" && cp "$B/s7b/test/fixtures/ktapos2-v251/"* "$B/s7b-eski-pos2/test/fixtures/ktapos2-v251/" || exit 1
    kos s7b-eski-pos2 eski-pos2 1500 test/devir-ktapos2.test.mjs test/devir-ktapos2-goc.test.mjs test/devir-ktapos.test.mjs
    kur s7b-eski-g1 t252-s7-a
    cp "$B/s7b/test/kta2-g1-252.test.mjs" "$B/s7b-eski-g1/test/" || exit 1
    kos s7b-eski-g1 eski-g1 900 test/kta2-g1-252.test.mjs ;;
  *) echo "grup: yeni | eski" >> "$OZ"; exit 2 ;;
esac
echo "$(date -u +%H:%M:%S) $GRUP BİTTİ" >> "$OZ"
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/s7b && git commit -q -m "yedek-ana: 7. adım s7b yeniden koşu ('"$GRUP"')" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) > "$D/yedek-$GRUP.log" 2>&1
