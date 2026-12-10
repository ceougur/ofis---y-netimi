#!/bin/bash
# 10.12.2026 — KTA-2 (Devir Kod Turu A kalanı) ANA OTURUM YENİDEN KOŞUSU (D BM-KTA2-R (12)).
#   YENI = KTA-2 yedek dalı ucu bfa7d0816 (claude/ajan-252-kta2; ürün kodu 79e266bd8) — git worktree (v2.5.1 etiketi görünür; d81 testinin
#          v2.5.1 bölümü etiketsiz kopyada SESSİZ atlanıyor — rapor §14 notu).
#   ESKI = taban 2b5262568 (t252-kta2-taban) + KTA-2'nin YENİ altı testi + e2e + beklentisi değişen sekiz test (değişiklik ürün davranışına ait:
#          ileti cümlesi / iade işareti — ders 51 uygulanmaz: eski kodda kırmızı beklenir, nedeni okunur; t3hiz eşdeğerlik testi eski kodda
#          yeşil kalabilir — hakem yalnız yeni alanı da okuyor).
#   Kopyalar DİSKTE (bellek grubu sınırı; BM-ORTAM-OOM). Her parça ≤ 30 dk (30 dk bölme kuralı); her parçadan sonra yedek dalına.
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/yk-kta2
KD=$D/kanit
YENI=/root/destek-ortam/ana-yk/kta2-yeni
ESKI=/root/destek-ortam/ana-yk/kta2-eski
CG=/sys/fs/cgroup/memory$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
grup() { echo "grup bellek $(( $(cat $CG/memory.usage_in_bytes) / 1048576 )) / $(( $(cat $CG/memory.limit_in_bytes) / 1048576 )) MB, failcnt $(cat $CG/memory.failcnt)"; }
UC=bfa7d0816
TABAN=2b5262568
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/root/destek-ortam/ana-yk/tmp-kta2
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
OZ=$D/ozet.txt
YENI_T="test/kta2-d81-iade-bag-252.test.mjs test/kta2-devir-denetimi-ileti-252.test.mjs test/kta2-devirli-cari-silme-252.test.mjs test/kta2-kc37-pos-iade-252.test.mjs test/kta2-kdv-mahsup-sonrasi-252.test.mjs test/kta2-yenile-denetim-252.test.mjs"
DEGISEN_T="test/devir-d3-ileti-tum.test.mjs test/devir-d3-ileti.test.mjs test/devir-d4a6-iletiler.test.mjs test/devir-d4b1-durma.test.mjs test/devir-d4b1-sinif.test.mjs test/devir-d4b2-takas.test.mjs test/devir-d5-saf.test.mjs test/t3hiz-esdegerlik-250.test.mjs"
E2E=test/e2e/senaryo-kta2-ileti-252.mjs
mkdir -p "$KD" "$TMPDIR" /root/destek-ortam/ana-yk || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/yk-kta2 "yedek-ana: KTA-2 yeniden koşusu 10.12 — $1" ) >> "$D/yedek.log" 2>&1
}
kos() {
  local ad=$1 tz=$2 sn=$3 yer=$4; shift 4
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg); $(grup)" >> "$OZ"
  # Kilit beklemesi süreye SAYILMAZ (10.12 06:40 dersi): yuk-kilit dışta, timeout yalnız testte.
  ( cd "$yer" && TZ=$tz KANIT_DIR="$KD" YUK_KILIT_BEKLE=5400 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "$sn" node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$D/$ad.out" | tr '\n' ' '); $(grup)" >> "$OZ"
  yedekle "$ad çıkış $r"
}
kopya() {
  local yer=$1 rev=$2
  if [ -e "$yer" ]; then
    [ "$(git -C "$yer" rev-parse HEAD)" = "$(git -C "$ANA" rev-parse "$rev^{commit}")" ] || { echo "$yer başka commit'te" >> "$OZ"; return 1; }
    git -C "$yer" checkout -q -- . && git -C "$yer" clean -qfd -e node_modules || return 1
    echo "$(date -u +%H:%M:%S) $yer yeniden kullanıldı" >> "$OZ"
  else
    git -C "$ANA" worktree add -q --detach "$yer" "$rev" || return 1
  fi
  [ -L "$yer/node_modules" ] || ln -s "$ANA/node_modules" "$yer/node_modules" || return 1
}
echo "$(date -u +%H:%M:%S) BAŞLADI; yük $(cat /proc/loadavg); disk $(df -h / | awk 'NR==2{print $4}'); $(grup)" > "$OZ"
git -C "$ANA" fetch -q origin claude/ajan-252-kta2 || exit 1
[ "$(git -C "$ANA" rev-parse --short=9 FETCH_HEAD)" = "$UC" ] || { echo "yedek dalı ucu $UC değil: $(git -C "$ANA" rev-parse --short=9 FETCH_HEAD)" >> "$OZ"; exit 1; }
kopya "$YENI" "$UC" || { echo "YENİ kopya kurulamadı" >> "$OZ"; exit 1; }
kopya "$ESKI" "$TABAN" || { echo "ESKİ kopya kurulamadı" >> "$OZ"; exit 1; }
for f in $YENI_T $DEGISEN_T $E2E; do mkdir -p "$ESKI/$(dirname "$f")" && git -C "$ANA" show "$UC:$f" > "$ESKI/$f" || { echo "eski kopyaya $f yazılamadı" >> "$OZ"; exit 1; }; done
[ "$(git -C "$YENI" rev-parse --short v2.5.1)" = "$(git -C "$ANA" rev-parse --short v2.5.1)" ] || { echo "YENİ kopyada v2.5.1 etiketi yok" >> "$OZ"; exit 1; }
echo "$(date -u +%H:%M:%S) KOPYALAR: YENİ $(git -C "$YENI" rev-parse --short=9 HEAD) (v2.5.1 görünür), ESKİ $(git -C "$ESKI" rev-parse --short=9 HEAD) + $(git -C "$ESKI" status --porcelain | grep -vc node_modules) dosya; ürün kodu farkı taban↔uç: $(git -C "$ANA" diff --stat "$TABAN" "$UC" -- server client | tail -1)" >> "$OZ"
yedekle "kopyalar kuruldu"
for tz in UTC Europe/Istanbul; do
  z=${tz//\//_}
  kos yk-kta2-yeni-$z "$tz" 1500 "$YENI" node --test --test-concurrency=2 $YENI_T
  kos yk-kta2-degisen-$z "$tz" 1500 "$YENI" node --test --test-concurrency=2 $DEGISEN_T
  kos yk-kta2-e2e-$z "$tz" 900 "$YENI" node $E2E
  kos yk-kta2-eski-$z "$tz" 1500 "$ESKI" node --test --test-concurrency=2 $YENI_T
  kos yk-kta2-eski-degisen-$z "$tz" 1500 "$ESKI" node --test --test-concurrency=2 $DEGISEN_T
  kos yk-kta2-eski-e2e-$z "$tz" 900 "$ESKI" node $E2E
done
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "yeniden koşu bitti"
