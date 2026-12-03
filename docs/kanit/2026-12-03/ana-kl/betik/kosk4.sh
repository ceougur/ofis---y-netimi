#!/bin/bash
# 2.5.2 ana oturum — KİLİT + SÜRÜCÜ BAKIMI 7 birleşiminin (1. tur) kalan yeniden koşuları; sınama ağacı /dev/shm/sa-kl = 991786633
# (37893ab8 + kilit tur 1–3 + sürücü bakımı 7 + CI listeleri + yapım aşaması listesi). Kullanım: bash kosk4.sh K14 K15 S1 S2 S3 S4 P7a P7b P7c P7d
#  K14: cari kâhini ↔ program (UTC, CI gibi) yeni yapım aşaması listesiyle — beklenen GEÇTİ (0 fark)
#  K15: ci-kapi-listesi testi iki TZ (yeni üç ekran senaryosu)
#  S1 / S2: sürücü bakımı 7 — devirli 69 senaryo UTC / İstanbul (beklenen SINIFLANMADI 0)
#  S3: sürücünün öz denetimi (S1 + S2 çıktısı) — beklenen bütün bozmalar KIRMIZI
#  S4: devir DIŞI gerileme (UTC): taban sürücüsü (t252-sur7-taban'ın test/bagimsiz'i) ↔ yeni sürücü, AYNI program (sa-kl)
#  P7a…P7d: TAM npm test dört parça (ders 41)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-kl3
K=$D/kanit
ANA=/home/user/ofis---y-netimi
AG=/dev/shm/sa-kl
mkdir -p "$K" /dev/shm/kl-tmp
kos() { # ağaç ad tz sınır komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/kl-tmp timeout -k 5 "$sinir" flock -s "$SP/olcum.lock" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"
}
liste() { ( cd $AG && SEC=$1 python3 -I -c "
import json,glob,os
sec=os.environ['SEC']
t=[f.split('/')[-1][:-5] for f in sorted(glob.glob('test/bagimsiz/muhasebe/senaryolar/*.json'))]
d=[x for x in t if any(o['tur'] in ('devir','devri_yenile','devri_geri_al') for o in json.load(open('test/bagimsiz/muhasebe/senaryolar/'+x+'.json'))['olaylar'])]
print(','.join(d if sec=='devirli' else [x for x in t if x not in d]))" ); }
dortte() { ( cd $AG && python3 -I -c "import glob,sys;n=int(sys.argv[1]);a=sorted(glob.glob('test/**/*.test.mjs',recursive=True));k=(len(a)+3)//4;print(' '.join(a[n*k:(n+1)*k]))" "$1" ); }
kalan=("$@")
for parca in "$@"; do
  if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — ERTELENDİ: ${kalan[*]}" >> "$K/ADIMLAR.txt"; exit 3; fi
  kalan=("${kalan[@]:1}")
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  case $parca in
  K14) kos $AG kl4-kahin-cari-UTC UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs ;;
  K15) for tz in UTC Europe/Istanbul; do kos $AG kl4-ci-kapi-${tz##*/} $tz 600 node --disable-warning=ExperimentalWarning --test test/ci-kapi-listesi.test.mjs; done ;;
  S1|S2)
    if [ $parca = S1 ]; then tz=UTC; else tz=Europe/Istanbul; fi
    kos $AG kl4-sur7-devirli-${tz##*/} UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$(liste devirli)" --tz $tz --cikti $D/sur7-devirli --paralel 2 ;;
  S3) kos $AG kl4-sur7-oz-denetim UTC 1200 python3 -I test/bagimsiz/muhasebe-surucu/devir_oz_denetim.py --kok . --cikti $D/sur7-devirli ;;
  S4)
    TB=/dev/shm/kl-sur7-taban
    if [ ! -e $TB ]; then mkdir $TB && git -C $ANA archive t252-sur7-taban test/bagimsiz | tar -x -C $TB || { echo "$(date -u +%H:%M) taban sürücü KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }; fi
    S=$(liste disi)
    kos $AG kl4-sur7-disi-yeni-UTC UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$S" --tz UTC --cikti $D/sur7-disi-yeni --paralel 3
    kos $AG kl4-sur7-disi-taban-UTC UTC 1800 node --disable-warning=ExperimentalWarning $TB/test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$S" --tz UTC --cikti $D/sur7-disi-taban --program $AG --paralel 3
    kos $AG kl4-sur7-disi-gerileme UTC 600 python3 -I test/bagimsiz/muhasebe-surucu/gerileme.py $D/sur7-disi-taban $D/sur7-disi-yeni UTC ;;
  S4b)
    # S4'ün taban kopyası yalnız test/bagimsiz'i içeriyordu → taban sürücü test/guvenilirlik/surumler.mjs'i bulamadı, 26 senaryo ÇIKTISIZ (ERR_MODULE_NOT_FOUND; ana oturumun
    # kurulum hatası, gerileme değil). Taban sürücü bu kez test/ klasörünün TAMAMIYLA + node_modules bağıyla; yeni sürücünün çıktısı (S4) aynen kullanılır.
    TB2=/dev/shm/kl-sur7-taban2
    if [ ! -e $TB2 ]; then mkdir $TB2 && git -C $ANA archive t252-sur7-taban test package.json | tar -x -C $TB2 && ln -s $ANA/node_modules $TB2/node_modules || { echo "$(date -u +%H:%M) taban sürücü (tam test/) KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }; fi
    S=$(liste disi)
    kos $AG kl4-sur7-disi-taban2-UTC UTC 1800 node --disable-warning=ExperimentalWarning $TB2/test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$S" --tz UTC --cikti $D/sur7-disi-taban2 --program $AG --paralel 3
    kos $AG kl4-sur7-disi-gerileme2 UTC 600 python3 -I test/bagimsiz/muhasebe-surucu/gerileme.py $D/sur7-disi-taban2 $D/sur7-disi-yeni UTC ;;
  P7a|P7b|P7c|P7d)
    n=$(( $(printf '%d' "'${parca:2:1}") - 97 ))
    kos $AG kl4-tam-$parca UTC 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(dortte $n) ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
