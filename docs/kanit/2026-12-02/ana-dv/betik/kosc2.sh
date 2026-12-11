#!/bin/bash
# 2.5.2 ana oturum — (c) devir birleşimi, kalan parçalar (sınama ağacı /dev/shm/sa-dv = 94aef13c + t251-sur + t252-d4a1-uc + t252-d4b1-uc; bellekte).
# Kullanım: bash kosc2.sh P3 P4 …  (sırayla; her adım ayrı kanıt kaydı, her biri < 30 dk — TEST BÖLME; yük → olcum.lock paylaşımlı).
#  P3: devir sürücüsü — kâhinin devirli senaryoları × iki TZ (sur raporu §19; ~25 dk, --paralel 2)
#  P4: sürücünün öz denetimi + yeniden üretim (P-1, R-1) + muhasebe kâhininin öz testi iki TZ
#  P5a/P5b/P5c: G5 GERİLEME — AYNI sürücüyle (sa-dv) bütün senaryolar UTC: yeni program (sa-dv) ↔ taban program (94aef13c = çalışma dalı, birleşimlerden önce); her parça ~1/3 senaryo
#  P6: mutasyon — D4a tur 1 (13 mutant, iki TZ) ve D4b tur 1 (19 mutant, UTC) — ajanların betikleri, ağaç yolu kendi kopyama çevrilmiş (k252-dv/mutant-*.py)
#  P7a…P7d: TAM npm test (ders 41) dört parça — test/**/*.test.mjs sıralı listenin dörtte biri, --test-concurrency=1 (package.json 'test' ile aynı bayraklar)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-dv
K=$D/kanit
ANA=/home/user/ofis---y-netimi
AG=/dev/shm/sa-dv
mkdir -p "$K" /dev/shm/dv-tmp
kos() { # ağaç ad tz sınır komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/dv-tmp timeout -k 5 "$sinir" flock -s "$SP/olcum.lock" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-160)" >> "$K/ADIMLAR.txt"
}
devirli() { ( cd $AG && python3 -I -c "import json,glob;print(','.join(f.split('/')[-1][:-5] for f in sorted(glob.glob('test/bagimsiz/muhasebe/senaryolar/*.json')) if any(o['tur'] in ('devir','devri_yenile','devri_geri_al') for o in json.load(open(f))['olaylar'])))" ); }
ucte() { ( cd $AG && python3 -I -c "import glob,sys;n=int(sys.argv[1]);a=sorted(f.split('/')[-1][:-5] for f in glob.glob('test/bagimsiz/muhasebe/senaryolar/*.json'));k=(len(a)+2)//3;print(','.join(a[n*k:(n+1)*k]))" "$1" ); }
dortte() { ( cd $AG && python3 -I -c "import glob,sys;n=int(sys.argv[1]);a=sorted(glob.glob('test/**/*.test.mjs',recursive=True));k=(len(a)+3)//4;print(' '.join(a[n*k:(n+1)*k]))" "$1" ); }
for parca in "$@"; do
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  case $parca in
  P3)
    S=$(devirli); echo "devirli senaryo sayısı $(echo $S | tr ',' '\n' | wc -l)" >> "$K/ADIMLAR.txt"
    kos $AG dv-sur-devirli UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$S" --cikti $D/sur-devir --paralel 2 ;;
  P3a|P3b)
    # TEST BÖLME (18:03 UTC): kâhin bakımı 3'ten sonra devirli senaryo 44 → 69 — iki TZ tek parçada 30 dk'yı aşar; her TZ ayrı parça, çıktı aynı klasörün TZ alt klasörüne (kos.mjs CIKTI/<tz>).
    S=$(devirli); echo "devirli senaryo sayısı $(echo $S | tr ',' '\n' | wc -l)" >> "$K/ADIMLAR.txt"
    if [ $parca = P3a ]; then tz=UTC; else tz=Europe/Istanbul; fi
    kos $AG dv-sur-devirli-${tz##*/} UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$S" --tz $tz --cikti $D/sur-devir --paralel 2 ;;
  P4)
    kos $AG dv-sur-oz-denetim UTC 900 python3 -I test/bagimsiz/muhasebe-surucu/devir_oz_denetim.py --kok . --cikti $D/sur-devir
    kos $AG dv-sur-yeniden-uret UTC 900 python3 -I test/bagimsiz/muhasebe-surucu/devir_yeniden_uret.py --kok . --cikti $D/sur-yeniden
    for tz in UTC Europe/Istanbul; do t=${tz##*/}; kos $AG dv-kd-model-$t $tz 900 python3 -I test/bagimsiz/muhasebe/test_model.py; done ;;
  P5a|P5b|P5c)
    n=$(( $(printf '%d' "'${parca:2:1}") - 97 )); S=$(ucte $n)
    TB=/dev/shm/sa-dv-g5taban
    if [ ! -e $TB ]; then mkdir $TB && git -C $ANA archive 94aef13c6 | tar -x -C $TB --exclude=docs/kanit || { echo "g5 taban KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }; fi
    kos $AG dv-g5-yeni-$parca UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$S" --tz UTC --cikti $D/g5-yeni-$parca --paralel 3
    kos $AG dv-g5-taban-$parca UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$S" --tz UTC --cikti $D/g5-taban-$parca --program $TB --paralel 3
    kos $AG dv-g5-gerileme-$parca UTC 600 python3 -I test/bagimsiz/muhasebe-surucu/gerileme.py $D/g5-taban-$parca $D/g5-yeni-$parca ;;
  P6)
    MT=/dev/shm/sa-dv-mut
    if [ ! -e $MT ]; then mkdir $MT && git -C $ANA archive 3ec4d7395 | tar -x -C $MT --exclude=docs/kanit && ln -s $ANA/node_modules $MT/node_modules || { echo "mutasyon kopyası KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }; fi
    kos $AG dv-mut-d4a1 UTC 1800 python3 -I $D/mutant-d4a1.py $D/mut-d4a1
    kos $AG dv-mut-d4b1 UTC 1800 python3 -I $D/mutant-d4b1.py $D/mut-d4b1 ;;
  P7a|P7b|P7c|P7d)
    n=$(( $(printf '%d' "'${parca:2:1}") - 97 ))
    kos $AG dv-tam-$parca UTC 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(dortte $n) ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
