#!/bin/bash
# 2.5.2 ana oturum — etiket değişikliğinden (781cad52, BM-KS-2: d71 taksit kartı → 'K1–K5 birleşik tur') SONRA, sınama ağacında /dev/shm/sa252:
# (1) d71 tek senaryo kâhin ↔ program iki TZ (yalnız etiket değişti; beklenen: 0 fark, d71'in yapım kayıtları aynen sınıflanır, liste yüklemesinde 'paket bilinmiyor' yok);
# (2) yapım aşaması kapısı birim testi iki TZ. Süreler: d71 ~1 dk, kapı testi saniyeler. Yük koşusu → olcum.lock paylaşımlı (ders 52). Her adım ayrı kanıt kaydı, sınır 900 sn.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$SP/k252-yk1/kanit
kos() { # ağaç ad tz komut...
  local agac=$1 ad=$2 tz=$3; shift 3
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K timeout -k 5 900 flock -s "$SP/olcum.lock" node /home/user/ofis---y-netimi/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  echo "$ad çıkış $?" >> "$K/ADIMLAR7.txt"
}
for tz in UTC Europe/Istanbul; do
  t=${tz##*/}
  kos /dev/shm/sa252 yk1-k15-d71-$t "$tz" node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs test/bagimsiz/cari/senaryolar/d71-c5c-mahsup-kilit-komsular.json --mutasyonsuz --cikti "$SP/k252-yk1/d71-k15/$t"
  kos /dev/shm/sa252 yk1-k15-kapi-$t "$tz" node --test test/yapim-asamasi-kapisi.test.mjs
done
echo BITTI >> "$K/ADIMLAR7.txt"
