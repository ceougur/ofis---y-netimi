#!/bin/bash
# 2.5.2 ana oturum — kilit + sürücü bakımı 7 birleşimi: S4d — devir DIŞI gerileme, taban sürücü GIT WORKTREE kopyasında (ders 54).
# S4c de GEÇERSİZ: tam git archive kopyası git deposu değildi → eski veri senaryoları (26) 'v2.4.9 etiketi bu depoda yok' ile çıktısız (kurulum hatası, gerileme değil).
# Taban = git worktree add --detach /dev/shm/kl-sur7-taban4 t252-sur7-taban (etiketler ortak); program = kendi ağacı (server/client/tools sa-kl ile BİREBİR — 03.12 denetlendi).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-kl3; K=$D/kanit; ANA=/home/user/ofis---y-netimi; AG=/dev/shm/sa-kl; TB4=/dev/shm/kl-sur7-taban4
mkdir -p "$K" /dev/shm/kl-tmp
kos() { local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/kl-tmp timeout -k 5 "$sinir" flock -s "$SP/olcum.lock" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?; echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"; }
if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK — ERTELENDİ: S4d" >> "$K/ADIMLAR.txt"; exit 3; fi
echo "$(date -u +%H:%M) PARÇA S4d başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
if [ ! -e $TB4 ]; then git -C $ANA worktree add --detach $TB4 t252-sur7-taban > /dev/null 2>&1 && ln -s $ANA/node_modules $TB4/node_modules || { echo "$(date -u +%H:%M) taban worktree KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }; fi
[ "$(git -C $TB4 rev-parse HEAD)" = "$(git -C $ANA rev-parse 't252-sur7-taban^{commit}')" ] || { echo "$(date -u +%H:%M) taban worktree yanlış commit" >> "$K/ADIMLAR.txt"; exit 1; }
S=$( cd $AG && python3 -I -c "
import json,glob
t=[f.split('/')[-1][:-5] for f in sorted(glob.glob('test/bagimsiz/muhasebe/senaryolar/*.json'))]
d=[x for x in t if any(o['tur'] in ('devir','devri_yenile','devri_geri_al') for o in json.load(open('test/bagimsiz/muhasebe/senaryolar/'+x+'.json'))['olaylar'])]
print(','.join(x for x in t if x not in d))" ) || exit 1
kos $TB4 kl4-sur7-disi-taban4-UTC UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$S" --tz UTC --cikti $D/sur7-disi-taban4 --paralel 3
kos $AG kl4-sur7-disi-gerileme4 UTC 600 python3 -I test/bagimsiz/muhasebe-surucu/gerileme.py $D/sur7-disi-taban4 $D/sur7-disi-yeni UTC
echo "$(date -u +%H:%M) PARÇA S4d bitti" >> "$K/ADIMLAR.txt"
