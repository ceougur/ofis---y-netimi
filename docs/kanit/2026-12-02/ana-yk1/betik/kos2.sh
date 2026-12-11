#!/bin/bash
# 2.5.2 ana oturum yeniden koşusu 1 — EK (kos.sh bittikten sonra başlatılır; onun çıktısını BEKLEMEZ, bildirimi gelince elle başlatılır — ders 50):
# (a) cari kâhini 34 G3 SINIFLAMASI: ajanın kanıt düzeniyle (g3.py ham dökümü → g3-neden.py doğrulanmış nedenler → g3-sinif.py --dogrulanmis; ajanda 'sınıflanan 255 · BEKLENMEYEN 0').
# (b) muhasebe kâhini 2–3'ün DOĞRU eski model kırmızısı: YENİ klasör (senaryolar + beklenen + testler) + yalnız t251-kd2'nin model.py'si (/dev/shm/sa252-eski-kd3m).
#     kos.sh'nin kd-eski-kirmizi adımı YANLIŞ kurguydu (eski klasörün senaryoları eskiydi → yeni senaryo testleri hiç üretilmedi, 282 test) — kanıt değil.
# Süreler (ajan kanıtı): g3-neden ~13 sn, g3-sinif < 1 sn, muhasebe test_model ~90 sn; TEST BÖLME gereği her adım ayrı kayıt, her biri < 30 dk.
SA=/dev/shm/sa252
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$SP/k252-yk1/kanit
A=docs/kanit/2026-11-28/kc34-arac
cd "$SA" || exit 1
kos() { # ad tz komut...
  local ad=$1 tz=$2; shift 2
  TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K timeout -k 5 1800 node /home/user/ofis---y-netimi/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1
  echo "$ad çıkış $?" >> "$K/ADIMLAR2.txt"
}
for tz in UTC Europe/Istanbul; do
  t=${tz##*/}
  kos yk1-kc-g3-neden-$t "$tz" python3 -I $A/g3-neden.py /dev/shm/sa252-eski/test/bagimsiz/cari test/bagimsiz/cari "$K/g3-neden-$t.json"
  kos yk1-kc-g3-sinif-$t "$tz" python3 -I $A/g3-sinif.py "$K/yk1-kc-g3-$t.konsol" --dogrulanmis "$K/g3-neden-$t.json"
  kos yk1-kd-eski-model-$t "$tz" python3 -I /dev/shm/sa252-eski-kd3m/test/bagimsiz/muhasebe/test_model.py
done
echo BITTI >> "$K/ADIMLAR2.txt"
