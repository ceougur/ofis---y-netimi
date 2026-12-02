#!/bin/bash
# 2.5.2 ana oturum — KDV-7 + KDV-7 tur 2 BİRLİKTE yeniden koşu. Sınama ağacı /dev/shm/sa-kdv = çalışma dalı 54d558e3 + t252-kdv7t2-uc birleşimi (bellekte).
# Kullanım: bash kosk.sh A C   ya da   bash kosk.sh B D   (parçalar sırayla; her adım ayrı kanıt kaydı, her biri < 30 dk — TEST BÖLME).
#  A: deterministik (22/22), yeni ekran senaryosu (22/22), 40 komşu (438/438), V1–V6 yeniden üretim (bsecenek-UTC.txt ile aynı) — iki TZ
#  B: rastgele dosyanın tamamı (3/3, ~10 dk / TZ) — iki TZ
#  C: taban kırmızısı — t252-kdv7t2-taban (KDV-7 ucu) + tur 2'nin 3 test dosyası: deterministik 14/22, rastgele KDV-7 sınıfı 37 sapma, ekran 19/22;
#     t252-kdv7-taban (9f560d9f) + KDV-7'nin 3 test dosyası: deterministik 3/11, rastgele KDV-7 sınıfı 60 sapma, ekran 5/16
#  D: KDV'ye dokunan dokuz ekran senaryosu (UTC; hepsi ci.yml'de)
# Yük koşusu → olcum.lock paylaşımlı (ders 52). Eski kod ayrı kopyada (ders 23), kopyaya yalnız yeni test dosyaları (ders 51: düzeltme üründe).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-kdv
K=$D/kanit
ANA=/home/user/ofis---y-netimi
AG=/dev/shm/sa-kdv
mkdir -p "$K"
kos() { # ağaç ad tz sınır komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K timeout -k 5 "$sinir" flock -s "$SP/olcum.lock" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  echo "$(date -u +%H:%M) $ad çıkış $?" >> "$K/ADIMLAR.txt"
}
for parca in "$@"; do
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  case $parca in
  A)
    for tz in UTC Europe/Istanbul; do
      t=${tz##*/}
      kos $AG kdv-yk-$t $tz 900 node --test test/kdv-ozeti-kayitsiz-atlama-252.test.mjs
      kos $AG kdv-e2e-$t $tz 1200 node test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs
      kos $AG kdv-komsu-$t $tz 1800 node --test $(cat $D/komsu-40.txt)
      kos $AG kdv-uretim-$t $tz 900 env ROOT=$AG node docs/kanit/2026-12-02/kdv7-uretim/yeniden-uretim.mjs
      if diff <(grep -v -e '^\[kanit\]' -e '^ROOT=' -e '^$' "$K/kdv-uretim-$t.konsol") <(grep -v -e '^ROOT=' -e '^$' $AG/docs/kanit/2026-12-02/kdv7-uretim/bsecenek-UTC.txt) > "$K/kdv-uretim-$t.fark" 2>&1; then
        echo "$(date -u +%H:%M) kdv-uretim-$t bsecenek-UTC.txt ile AYNI" >> "$K/ADIMLAR.txt"
      else
        echo "$(date -u +%H:%M) kdv-uretim-$t bsecenek-UTC.txt ile FARKLI (kdv-uretim-$t.fark)" >> "$K/ADIMLAR.txt"
      fi
    done ;;
  B)
    for tz in UTC Europe/Istanbul; do
      t=${tz##*/}
      kos $AG kdv-rastgele-$t $tz 1800 node --test test/kdv-ozeti-rastgele-251.test.mjs
    done ;;
  C)
    T2=/dev/shm/sa-kdv-t2t; T1=/dev/shm/sa-kdv-t1t
    if [ ! -e $T2 ]; then
      mkdir $T2 && git -C $ANA archive t252-kdv7t2-taban | tar -x -C $T2 --exclude=docs/kanit && ln -s $ANA/node_modules $T2/node_modules \
        && cp $AG/test/kdv-ozeti-kayitsiz-atlama-252.test.mjs $AG/test/kdv-ozeti-rastgele-251.test.mjs $T2/test/ && cp $AG/test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs $T2/test/e2e/ \
        || { echo "$(date -u +%H:%M) t2t kopyası KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }
    fi
    if [ ! -e $T1 ]; then
      mkdir $T1 && git -C $ANA archive t252-kdv7-taban | tar -x -C $T1 --exclude=docs/kanit && ln -s $ANA/node_modules $T1/node_modules \
        && git -C $ANA show t252-kdv7-uc:test/kdv-ozeti-kayitsiz-atlama-252.test.mjs > $T1/test/kdv-ozeti-kayitsiz-atlama-252.test.mjs \
        && git -C $ANA show t252-kdv7-uc:test/kdv-ozeti-rastgele-251.test.mjs > $T1/test/kdv-ozeti-rastgele-251.test.mjs \
        && git -C $ANA show t252-kdv7-uc:test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs > $T1/test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs \
        || { echo "$(date -u +%H:%M) t1t kopyası KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }
    fi
    for tz in UTC Europe/Istanbul; do
      t=${tz##*/}
      kos $T2 kdv-t2t-yk-$t $tz 900 node --test test/kdv-ozeti-kayitsiz-atlama-252.test.mjs
      kos $T2 kdv-t2t-rastgele-$t $tz 1200 node --test --test-name-pattern=KDV-7 test/kdv-ozeti-rastgele-251.test.mjs
      kos $T1 kdv-t1t-yk-$t $tz 900 node --test test/kdv-ozeti-kayitsiz-atlama-252.test.mjs
      kos $T1 kdv-t1t-rastgele-$t $tz 1200 node --test --test-name-pattern=KDV-7 test/kdv-ozeti-rastgele-251.test.mjs
    done
    kos $T2 kdv-t2t-e2e-UTC UTC 1200 node test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs
    kos $T1 kdv-t1t-e2e-UTC UTC 1200 node test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs ;;
  D)
    for s in senaryo-kdv-mahsup-sonrasi-251 senaryo-kdv-zincir-251 senaryo-kdv-devreden-251 senaryo-kdv-donemi-250 senaryo-ui251-gorunum senaryo-defter-243 senaryo-c7b-kabul-250 senaryo-mobil-247 senaryo-banka-210; do
      kos $AG kdv-komsu-e2e-$s UTC 1500 node test/e2e/$s.mjs
    done ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
