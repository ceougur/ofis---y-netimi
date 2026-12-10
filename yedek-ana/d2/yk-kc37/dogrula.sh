#!/bin/bash
# 10.12.2026 — KC-37 BİRLEŞİMİNİN SON İÇERİĞİ (deneme 2): deneme birleşimi 551378bc1 + yeniden üretilmiş liste + etiket.py (d81 paketleri, elle etiket geri)
#   yerel commit (gönderilmez; içerik iki üstten + yapim-sonra.json + etiket.py ile yeniden kurulabilir). Koşular: liste kapısı testi + ders 58'in beş
#   kaynak tarayıcısı (KC-37 yeni senaryo dosyaları ekliyor), sonra CI'nin kâhin cari adımı İKİ TZ (yeni listeyle 0 fark beklenir).
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/yk-kc37
KD=$D/kanit
C=/dev/shm/ana-yk/kc37-den
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/dev/shm/ana-yk-tmp-den
OZ=$D/ozet-dogrula.txt
mkdir -p "$KD" "$TMPDIR" || exit 1
yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/yk-kc37 "yedek-ana: KC-37 son içerik doğrulaması 10.12 — $1" ) >> "$D/yedek-dogrula.log" 2>&1
}
kos() {
  local ad=$1 tz=$2 sn=$3; shift 3
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$C" && TZ=$tz KANIT_DIR="$KD" timeout -k 5 "$sn" bash /root/destek-ortam/yuk-kilit.sh node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r" >> "$OZ"
  yedekle "$ad çıkış $r"
}
echo "$(date -u +%H:%M:%S) BAŞLADI; yük $(cat /proc/loadavg); bellek $(free -g | awk 'NR==2{print $7}') GB; disk $(df -h / | awk 'NR==2{print $4}')" > "$OZ"
cd "$C" || exit 1
[ "$(git rev-parse HEAD)" = "$(git rev-parse 551378bc1)" ] || { echo "HEAD deneme birleşimi değil: $(git rev-parse --short=9 HEAD)" >> "$OZ"; exit 1; }
[ "$(git status --porcelain | grep -vc '^?? node_modules$')" = 2 ] || { echo "beklenmeyen ağaç durumu: $(git status --porcelain | tr '\n' ';')" >> "$OZ"; exit 1; }
git add test/bagimsiz/cari/YAPIM-ASAMASI.json test/bagimsiz/cari/kos.mjs || exit 1
git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "deneme 2 (yerel, gönderilmez): KC-37 yapım aşaması listesi yeniden üretildi + d81 paketleri (BM-KC37-D81)" || exit 1
echo "$(date -u +%H:%M:%S) DENEME2 = $(git rev-parse --short=9 HEAD); liste sha256 $(sha256sum test/bagimsiz/cari/YAPIM-ASAMASI.json | cut -c1-16); kos.mjs sha256 $(sha256sum test/bagimsiz/cari/kos.mjs | cut -c1-16)" >> "$OZ"
yedekle "deneme 2 kuruldu"
kos yk-kc37-d2-tarayicilar UTC 900 node --test test/yapim-asamasi-kapisi.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs
for tz in UTC Europe/Istanbul; do
  kos yk-kc37-d2-kahin-cari-${tz//\//_} "$tz" 2400 npm run test:kahin-cari
done
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "doğrulama bitti"
