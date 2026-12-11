#!/bin/bash
# 2.5.2 ana oturum — kilit + sürücü bakımı 7 birleşimi (1. tur): S4c — devir DIŞI gerileme, AYNI program + taban sürücü (UTC).
# S4 ve S4b GEÇERSİZ: taban sürücü program ağacı olmadan kurulmuştu; eski veri / geri yükleme senaryoları (26) sürücünün KENDİ ağacındaki server/app.mjs'i
# (test/guvenilirlik/surumler.mjs üzerinden) içe aktarıyor → ERR_MODULE_NOT_FOUND, çıktısız (ana oturumun kurulum hatası, gerileme değil).
# Bu kez taban = t252-sur7-taban'ın TAM kopyası: server / client / tools sa-kl ile BİREBİR (git diff t252-sur7-taban t252-kl-sinama1 -- server client tools BOŞ — 03.12 denetlendi);
# sürücü ve program aynı ağaçta. Yeni sürücünün çıktısı (S4: sur7-disi-yeni, sa-kl'de) aynen kullanılır.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-kl3
K=$D/kanit
ANA=/home/user/ofis---y-netimi
AG=/dev/shm/sa-kl
TB3=/dev/shm/kl-sur7-taban3
mkdir -p "$K" /dev/shm/kl-tmp
kos() { # ağaç ad tz sınır komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/kl-tmp timeout -k 5 "$sinir" flock -s "$SP/olcum.lock" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"
}
if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — ERTELENDİ: S4c" >> "$K/ADIMLAR.txt"; exit 3; fi
echo "$(date -u +%H:%M) PARÇA S4c başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
if [ ! -e $TB3 ]; then
  mkdir $TB3 && git -C $ANA archive t252-sur7-taban server client test tools package.json package-lock.json | tar -x -C $TB3 && ln -s $ANA/node_modules $TB3/node_modules \
    || { echo "$(date -u +%H:%M) taban sürücü (tam kopya) KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }
fi
S=$( cd $AG && python3 -I -c "
import json,glob
t=[f.split('/')[-1][:-5] for f in sorted(glob.glob('test/bagimsiz/muhasebe/senaryolar/*.json'))]
d=[x for x in t if any(o['tur'] in ('devir','devri_yenile','devri_geri_al') for o in json.load(open('test/bagimsiz/muhasebe/senaryolar/'+x+'.json'))['olaylar'])]
print(','.join(x for x in t if x not in d))" ) || exit 1
kos $TB3 kl4-sur7-disi-taban3-UTC UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$S" --tz UTC --cikti $D/sur7-disi-taban3 --paralel 3
kos $AG kl4-sur7-disi-gerileme3 UTC 600 python3 -I test/bagimsiz/muhasebe-surucu/gerileme.py $D/sur7-disi-taban3 $D/sur7-disi-yeni UTC
echo "$(date -u +%H:%M) PARÇA S4c bitti" >> "$K/ADIMLAR.txt"
