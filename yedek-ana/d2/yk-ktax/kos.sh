#!/bin/bash
# 10.12.2026 — ana oturum yeniden koşusu (ders 16; ajan raporu kanıt değil):
#   KTA-X uç f0ddf68a5 (taban fdc1f9dd8 = t252-d2b): yeni test devir-kta-x-pos iki TZ (beklenen 25 / 25); tabanda AYRI kopyada (ders 23) yeni test
#     → beklenen 1 geçti / 2 başarısız / 22 iptal, neden 409 'Ön Denetim Devri Durdurdu' + pos-bekleyen (ders 38 — neden satırları sayılır);
#   yeni e2e senaryo-kta-x-pos-devir-252 iki TZ (beklenen 23 / 23) + tabanda (beklenen kırmızı 3 / 8);
#   BİRLEŞİK KISA SINAMA: çalışma dalı ucu + KTA-X + KTA-HAZIR (53cbdc316) YEREL birleşim (gönderilmez, etiket yok; içerik üç üstten yeniden kurulabilir) —
#     iki işin yeni / değişen testleri + beş kaynak tarayıcı (ders 58) iki TZ, e2e bir kez. Tam komşu 7. adımda.
# Her koşu yuk-kilit sarıcısıyla (ders 52), kendi kanit.mjs kaydıyla; her koşudan sonra kanıt yedek dalına (kesintiye karşı).
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/yk-ktax
KD=$D/kanit
K=/dev/shm/ana-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/dev/shm/ana-yk-tmp
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
OZ=$D/ozet.txt
mkdir -p "$KD" "$TMPDIR" "$K" || exit 1

yedekle() {
  ( cd "$Y" && git add yedek-ana/d2/yk-ktax && git commit -q -m "yedek-ana: KTA-X yeniden koşusu 10.12 — $1" -m "Co-Authored-By: Claude <noreply@anthropic.com>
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
neden() {
  local f; f=$(ls "$KD"/*/"$1".log 2>/dev/null | head -1)
  if [ -z "$f" ]; then echo "$(date -u +%H:%M:%S) NEDEN $1: günlük OKUNAMADI" >> "$OZ"; return; fi
  echo "$(date -u +%H:%M:%S) NEDEN $1: 'Ön Denetim Devri Durdurdu' $(grep -c 'Ön Denetim Devri Durdurdu' "$f") satır; 'pos-bekleyen' $(grep -c 'pos-bekleyen' "$f") satır; 'Bankaya Geçmemiş POS' $(grep -c 'Bankaya Geçmemiş POS' "$f") satır" >> "$OZ"
}

echo "$(date -u +%H:%M:%S) BAŞLADI; yük $(cat /proc/loadavg); bellek $(free -g | awk 'NR==2{print $7}') GB; disk $(df -h / | awk 'NR==2{print $4}')" > "$OZ"
kopya ktax-yeni f0ddf68a5 || exit 1
kopya ktax-eski fdc1f9dd8 || exit 1
cp "$K/ktax-yeni/test/devir-kta-x-pos.test.mjs" "$K/ktax-eski/test/" || exit 1
cp -r "$K/ktax-yeni/test/fixtures/kta-x-v251" "$K/ktax-eski/test/fixtures/" || exit 1
cp "$K/ktax-yeni/test/e2e/senaryo-kta-x-pos-devir-252.mjs" "$K/ktax-eski/test/e2e/" || exit 1
git -C "$K/ktax-eski" status -s > "$D/ktax-eski-durum.txt"
UC=$(git -C "$ANA" rev-parse HEAD)
kopya birlesik "$UC" || exit 1
git -C "$K/birlesik" -c user.name=Claude -c user.email=noreply@anthropic.com merge -q --no-ff -m "sınama (yerel, gönderilmez): KTA-X f0ddf68a5" f0ddf68a5 >> "$OZ" 2>&1 || { echo "ÇAKIŞMA: KTA-X" >> "$OZ"; yedekle "KTA-X çakışma"; exit 1; }
git -C "$K/birlesik" -c user.name=Claude -c user.email=noreply@anthropic.com merge -q --no-ff -m "sınama (yerel, gönderilmez): KTA-HAZIR 53cbdc316" 53cbdc316 >> "$OZ" 2>&1 || { echo "ÇAKIŞMA: KTA-HAZIR" >> "$OZ"; yedekle "KTA-HAZIR çakışma"; exit 1; }
echo "$(date -u +%H:%M:%S) BİRLEŞİK = $(git -C "$K/birlesik" rev-parse --short=9 HEAD) (üstler: $UC + f0ddf68a5 + 53cbdc316); ağaç $(git -C "$K/birlesik" status -s | grep -vc '^?? node_modules$') değişik" >> "$OZ"
yedekle "kopyalar kuruldu"

XT=test/devir-kta-x-pos.test.mjs
for tz in UTC Europe/Istanbul; do
  n=${tz//\//_}
  kos ktax-yeni yk-ktax-yeni-$n "$tz" 900 node --test --test-reporter=tap $XT
  kos ktax-eski yk-ktax-eski-$n "$tz" 900 node --test --test-reporter=tap $XT
  neden yk-ktax-eski-$n
done
for tz in UTC Europe/Istanbul; do
  n=${tz//\//_}
  kos ktax-yeni yk-ktax-e2e-yeni-$n "$tz" 900 node --disable-warning=ExperimentalWarning test/e2e/senaryo-kta-x-pos-devir-252.mjs
done
kos ktax-eski yk-ktax-e2e-eski-UTC UTC 900 node --disable-warning=ExperimentalWarning test/e2e/senaryo-kta-x-pos-devir-252.mjs
neden yk-ktax-e2e-eski-UTC
BT="test/devir-kta-x-pos.test.mjs test/devir-d4a7-on-izleme-nedenleri.test.mjs test/devir-d3-ileti-tum.test.mjs test/devir-d4b2-ileti.test.mjs test/defter-kaynak-iz-250.test.mjs test/devir-hiz-onizleme.test.mjs test/banka-210-post-statik.test.mjs test/devir-kta-is9-mahsup.test.mjs test/devir-kta-ks362-tur.test.mjs test/devir-kta-yenile-geri-al.test.mjs test/devir-kta-v251.test.mjs test/devir-d4a12-is5.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs"
for tz in UTC Europe/Istanbul; do
  n=${tz//\//_}
  kos birlesik yk-kta-birlesik-$n "$tz" 1800 node --test --test-reporter=tap --test-concurrency=2 $BT
done
kos birlesik yk-kta-birlesik-e2e-UTC UTC 900 node --disable-warning=ExperimentalWarning test/e2e/senaryo-kta-x-pos-devir-252.mjs
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "hepsi bitti"
