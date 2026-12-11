#!/bin/bash
# 2.5.2 ana oturum — d75 (kilit ileri zinciri; cari kâhini 34 senaryosu) KİLİT PAKETİ TUR 2 kodunda: /dev/shm/sa252-kl = sa252 (956e030f) + t251-kilit-tur2 (yalnız yerel ölçüm).
# Amaç: yapım aşaması listesinin AYRIŞTIRILMADI d75 kayıtlarının paketini KANITLA ayırmak (ders 6; YAPIM AŞAMASI LİSTESİ KURALI). Tek senaryo, birkaç dakika (sınır 900 sn).
SA=/dev/shm/sa252-kl
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$SP/k252-yk1/kanit
O=$SP/k252-yk1/d75-kilit2
cd "$SA" || exit 1
for tz in UTC Europe/Istanbul; do
  t=${tz##*/}
  TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K timeout -k 5 900 node /home/user/ofis---y-netimi/tools/kanit.mjs kos yk1-d75-kilit2-$t -- node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs test/bagimsiz/cari/senaryolar/d75-c5c-kilit-ileri-zincir.json --mutasyonsuz --cikti "$O/$t" > "$K/yk1-d75-kilit2-$t.konsol" 2>&1
  echo "yk1-d75-kilit2-$t çıkış $?" >> "$K/ADIMLAR5.txt"
done
echo BITTI >> "$K/ADIMLAR5.txt"
