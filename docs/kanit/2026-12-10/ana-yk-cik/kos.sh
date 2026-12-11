#!/bin/bash
# 10.12.2026 — ana oturum yeniden koşusu (ders 16; ajan raporu kanıt değil):
#   KTA-HAZIR uç 53cbdc316 (taban t252-d2b = fdc1f9dd8): dört yeni test + uyarlanan devir-d4a12-is5, iki TZ; tabanda AYRI kopyada (ders 23) yeni testler → beklenen 13 / 17 kırmızı.
#   CIK uç 4af093024 (taban t252-d2-birlesim = c5579a16e): edm-gercek-duzenek + mobil-ozet-olcek-247, iki TZ (beklenen 22 / 22);
#     eski kod kırmızısı İŞ 1: eski kopyaya ESKİ test + yalnız yeni ön yükleme (ders 51), yavaş EDM yolu zorla (ders 20) → A02–A20 ASKIDA;
#     eski kod kırmızısı İŞ 2: a3a5f814b + yeni mobil test → "tek turu" kırmızı.
# Her koşu yuk-kilit sarıcısıyla (ders 52), kendi kanit.mjs kaydıyla; her koşudan sonra kanıt yedek dalına (kesintiye karşı).
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/yk-1210
KD=$D/kanit
K=/dev/shm/ana-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/dev/shm/ana-yk-tmp
OZ=$D/ozet.txt
mkdir -p "$KD" "$TMPDIR" "$K" || exit 1

yedekle() {
  ( cd "$Y" && git add yedek-ana/d2/yk-1210 && git commit -q -m "yedek-ana: yeniden koşu 10.12 — $1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done ) >> "$D/yedek.log" 2>&1
}
kopya() {
  local p=$K/$1
  [ -e "$p" ] && { echo "KOPYA ZATEN VAR: $p" >> "$OZ"; return 1; }
  git -C "$ANA" worktree add -q --detach "$p" "$2" || return 1
  ln -s "$ANA/node_modules" "$p/node_modules" || return 1
  echo "$(date -u +%H:%M:%S) KOPYA $1 = $(git -C "$p" rev-parse --short=9 HEAD)" >> "$OZ"
}
kos() {
  local c=$1 ad=$2 tz=$3 sn=$4; shift 4
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$K/$c" && TZ=$tz KANIT_DIR="$KD" timeout -k 5 "$sn" bash /root/destek-ortam/yuk-kilit.sh node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r" >> "$OZ"
  yedekle "$ad çıkış $r"
}

echo "$(date -u +%H:%M:%S) BAŞLADI; yük $(cat /proc/loadavg); bellek $(free -g | awk 'NR==2{print $7}') GB; disk $(df -h / | awk 'NR==2{print $4}')" > "$OZ"
kopya ktah-yeni 53cbdc316ad64cbffe5c295b1931917340dd9a36 || exit 1
kopya ktah-eski fdc1f9dd8 || exit 1
KTAF="test/devir-kta-is9-mahsup.test.mjs test/devir-kta-ks362-tur.test.mjs test/devir-kta-yenile-geri-al.test.mjs test/devir-kta-v251.test.mjs test/devir-d4a12-is5.test.mjs"
for f in $KTAF; do cp "$K/ktah-yeni/$f" "$K/ktah-eski/$f" || exit 1; done
cp -r "$K/ktah-yeni/test/fixtures/kta-v251" "$K/ktah-eski/test/fixtures/" || exit 1
git -C "$K/ktah-eski" status -s > "$D/ktah-eski-durum.txt"
kopya cik-yeni 4af09302466d8c23a9f33e3e18cee3ed1fca1487 || exit 1
kopya cik-eski c5579a16e || exit 1
cp "$K/cik-yeni/test/fixtures/edm-yavas-yol.mjs" "$K/cik-eski/test/fixtures/" || exit 1
git -C "$K/cik-eski" status -s > "$D/cik-eski-durum.txt"
kopya mobil-eski a3a5f814b || exit 1
cp "$K/cik-yeni/test/mobil-ozet-olcek-247.test.mjs" "$K/mobil-eski/test/" || exit 1
git -C "$K/mobil-eski" status -s > "$D/mobil-eski-durum.txt"
yedekle "kopyalar kuruldu"

for tz in UTC Europe/Istanbul; do
  n=${tz//\//_}
  kos ktah-yeni yk-ktah-yeni-$n "$tz" 900 node --test --test-reporter=tap $KTAF
  kos ktah-eski yk-ktah-eski-$n "$tz" 900 node --test --test-reporter=tap $KTAF
  kos cik-yeni yk-cik-yeni-$n "$tz" 1200 node --disable-warning=ExperimentalWarning --test --test-reporter=tap --test-concurrency=1 test/edm-gercek-duzenek.test.mjs test/mobil-ozet-olcek-247.test.mjs
done
kos cik-eski yk-cik-eski-yavas-UTC UTC 900 env "NODE_OPTIONS=--import=file://$K/cik-eski/test/fixtures/edm-yavas-yol.mjs" EDM_YAVAS_MS=3200 EDM_YAVAS_ILK=1 EDM_YAVAS_SON=20 node --test --test-reporter=tap "--test-name-pattern=testin dişi" test/edm-gercek-duzenek.test.mjs
kos mobil-eski yk-mobil-eski-UTC UTC 600 node --test --test-reporter=tap "--test-name-pattern=tek turu" test/mobil-ozet-olcek-247.test.mjs
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "hepsi bitti"
