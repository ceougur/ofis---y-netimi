#!/bin/bash
# 10.12.2026 — ders 58: KTB'nin O2 testini (test/devir-ktb-o2-iki-sirket.test.mjs) çalışma dalına TEK BAŞINA göndermeden önce kaynak tarayan
#   testler, O2 kopyasında (çalışma dalı dadb5f026 + yalnız O2 test dosyası). Tarayıcılar saat dilimine bağlı değil — tek TZ (UTC).
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/yk-ktb
KD=$D/kanit
O2=/root/destek-ortam/ana-yk/o2-calisma
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/dev/shm/ana-yk-tmp-ktb
OZ=$D/ozet-tarayici.txt
mkdir -p "$KD" "$TMPDIR" || exit 1
cd "$O2" || exit 1
[ "$(git rev-parse --short=9 HEAD)" = dadb5f026 ] || { echo "O2 HEAD beklenmedik" > "$OZ"; exit 1; }
[ "$(git status --porcelain | grep -v '^?? node_modules$' | tr '\n' ';')" = "?? test/devir-ktb-o2-iki-sirket.test.mjs;" ] || { echo "O2 ağacı beklenmedik: $(git status --porcelain | tr '\n' ';')" > "$OZ"; exit 1; }
echo "$(date -u +%H:%M:%S) BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
# 06:40 UTC: ilk deneme ölçüm kilidini (ajanın hız ölçümü) beklerken dış 900 sn sınırına takıldı, test KOŞMADI (çıkış 124, çıktı boş) —
#   sınır artık yalnız testte; kilit beklemesi yuk-kilit.sh'nin kendi sınırıyla.
# 07:40 UTC: ikinci deneme 3600 sn içinde paylaşılan kilidi alamadı (çıkış 75; iki ajanın hız ölçümleri arka arkaya kilidi tuttu) — test
#   KOŞMADI; bekleme sınırı TARAYICI_BEKLE ile verilir (varsayılan 3600).
TZ=UTC KANIT_DIR="$KD" YUK_KILIT_BEKLE=${TARAYICI_BEKLE:-3600} bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node "$ANA/tools/kanit.mjs" kos yk-ktb-o2-tarayicilar -- node --test test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs > "$D/yk-ktb-o2-tarayicilar.out" 2>&1
r=$?
echo "$(date -u +%H:%M:%S) BİTTİ çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$D/yk-ktb-o2-tarayicilar.out" | tr '\n' ' ')" >> "$OZ"
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/yk-ktb && git commit -q -m "yedek-ana: O2 testi kaynak tarayıcıları (ders 58) 10.12" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) >> "$D/yedek.log" 2>&1
exit $r
