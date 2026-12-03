#!/bin/bash
# 2.5.2 ana oturum — BİRLEŞİM (f) yeniden koşusu: D4b tur 2 + D4c tur 1 (t252-d4c1-uc) + Mİ-2 (d) (t252-mi2d-uc) + BKT-1 (t252-bkt1-uc),
# sınama ağacı /dev/shm/sa-f = t252-f-sinama1 (18b0a947: kilit birleşimi 7ca05f6c + üç birleşim + CI listesi). Her parça ≤ ~25 dk (TEST BÖLME).
# Kullanım: bash kosf.sh <parça>...   (iki kol ayrı arka plan işi; bir kolun sıradaki çağrısı öncekinin bildirimi gelince — ders 50)
#  KOL A (ekran, tek tek):  E1 E2 (yeni 4 senaryo UTC / İstanbul) · EE (eski kod ekran kırmızısı, UTC) · EK1..EK4 (84 komşu senaryo, UTC; e2e-parcalar.json)
#  KOL B (birim):           Y1 Y2 (yeni + bilerek değişen birim testleri UTC / İstanbul) · EB (eski kod birim kırmızısı) · M1..M4 (mutasyon) ·
#                           P8a..P8d (TAM npm test dört parça, UTC) · KC (kâhin ↔ program: cari + defter, UTC — CI gibi)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-f
K=$D/kanit
ANA=/home/user/ofis---y-netimi
AG=/dev/shm/sa-f
MUT=/dev/shm/f-mut
mkdir -p "$K" /dev/shm/f-tmp
kos() { # ağaç ad tz sınır komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K TMPDIR=/dev/shm/f-tmp timeout -k 5 "$sinir" flock -s "$SP/olcum.lock" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"
}
dortte() { ( cd $AG && python3 -I -c "import glob,sys;n=int(sys.argv[1]);a=sorted(glob.glob('test/**/*.test.mjs',recursive=True));k=(len(a)+3)//4;print(' '.join(a[n*k:(n+1)*k]))" "$1" ); }
# Eski kod kopyası: ayrı worktree (ders 23), yalnız kod + test klasörleri; yeni test dosyaları iş ucundan; node_modules ana ağaca bağ (npm ci YOK — ders 29).
eski_kur() { # yer taban uç dosya...
  local yer=$1 taban=$2 uc=$3; shift 3
  [ -e "$yer" ] && { echo "$(date -u +%H:%M) $yer zaten var — yeniden kurulmadı" >> "$K/ADIMLAR.txt"; return 0; }
  git -C $ANA worktree add -q --detach --no-checkout "$yer" "$(git -C $ANA rev-parse "$taban^{commit}")" || return 1
  git -C "$yer" sparse-checkout set server client test tools package.json package-lock.json || return 1
  git -C "$yer" checkout -q || return 1
  for f in "$@"; do mkdir -p "$yer/$(dirname $f)" && git -C $ANA show "$uc:$f" > "$yer/$f" || return 1; done
  ln -s $ANA/node_modules "$yer/node_modules" || return 1
  echo "$(date -u +%H:%M) eski kopya $yer = $taban ($(git -C "$yer" rev-parse --short HEAD)) + $# dosya ($uc)" >> "$K/ADIMLAR.txt"
}
mut_kur() {
  [ -e $MUT ] && return 0
  git -C $ANA worktree add -q --detach --no-checkout $MUT "$(git -C $ANA rev-parse 't252-f-sinama1^{commit}')" || return 1
  git -C $MUT sparse-checkout set server client test tools package.json package-lock.json || return 1
  git -C $MUT checkout -q || return 1
  ln -s $ANA/node_modules $MUT/node_modules || return 1
  echo "$(date -u +%H:%M) mutasyon kopyası $MUT = $(git -C $MUT rev-parse --short HEAD)" >> "$K/ADIMLAR.txt"
}
mut_temiz() { # bir mutasyon parçasından sonra kopya temiz olmalı (yarıda kalan mutant dosyayı bozuk bırakmasın)
  local kirli; kirli=$(git -C $MUT status --porcelain | grep -vx '?? node_modules')
  [ -z "$kirli" ] && return 0
  echo "$(date -u +%H:%M) MUTASYON KOPYASI KİRLİ — DURDU: $kirli" | head -5 >> "$K/ADIMLAR.txt"; exit 4
}
D4B2_YENI="test/devir-d4b2-takas.test.mjs test/devir-d4b2-kesinti.test.mjs test/devir-d4b2-dosya.test.mjs test/devir-d4b2-ileti.test.mjs test/devir-d3-ileti-tum.test.mjs test/devir-d2-bakim-250.test.mjs test/devir-d4b1-uygula.test.mjs test/devir-d4b1-durma.test.mjs test/devir-d4b1-sinif.test.mjs test/maliyet-bagsizlik.test.mjs test/devir-d3-damga-kaynak.test.mjs"
D4C1_YENI="test/devir-d4c1-geri-al.test.mjs test/devir-d4c1-geri-al-yollar.test.mjs test/devir-d4c1-kesinti.test.mjs test/devir-d4c1-ileti.test.mjs test/devir-d4c1-whatsapp.test.mjs"
MI2D_YENI="test/mi2d-grup-raporu-252.test.mjs test/raporlar-224.test.mjs test/banka-rapor-243.test.mjs test/mobil-247.test.mjs test/mi2-grup-ozeti-251.test.mjs"
YENI_E2E="senaryo-grup-raporu-252 senaryo-bkt1-cari-252 senaryo-bkt1-bildirim-252 tarih-elle-tarama-252"
kalan=("$@")
for parca in "$@"; do
  if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — ERTELENDİ: ${kalan[*]}" >> "$K/ADIMLAR.txt"; exit 3; fi
  kalan=("${kalan[@]:1}")
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  case $parca in
  Y1|Y2)
    if [ $parca = Y1 ]; then tz=UTC; else tz=Europe/Istanbul; fi
    kos $AG f-d4b2-yeni-${tz##*/} $tz 900 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-timeout=240000 $D4B2_YENI
    kos $AG f-d4c1-yeni-${tz##*/} $tz 600 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $D4C1_YENI
    kos $AG f-mi2d-yeni-${tz##*/} $tz 600 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $MI2D_YENI ;;
  E1|E2)
    if [ $parca = E1 ]; then tz=UTC; else tz=Europe/Istanbul; fi
    for s in $YENI_E2E; do kos $AG f-e2e-$s-${tz##*/} $tz 900 node --disable-warning=ExperimentalWarning test/e2e/$s.mjs; done ;;
  EB)
    eski_kur /dev/shm/f-eski-d4b2 t252-d4b2-taban t252-d4c1-taban test/devir-d4b2-takas.test.mjs test/devir-d4b2-kesinti.test.mjs test/devir-d4b2-dosya.test.mjs test/devir-d4b2-ileti.test.mjs test/fixtures/devir-d4b2-ortak.mjs || { echo "$(date -u +%H:%M) eski d4b2 KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }
    for t in takas kesinti dosya ileti; do kos /dev/shm/f-eski-d4b2 f-eski-d4b2-$t-UTC UTC 600 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-timeout=240000 test/devir-d4b2-$t.test.mjs; done
    eski_kur /dev/shm/f-eski-d4c1 t252-d4c1-taban t252-d4c1-uc test/devir-d4c1-geri-al.test.mjs test/devir-d4c1-geri-al-yollar.test.mjs test/devir-d4c1-kesinti.test.mjs test/devir-d4c1-ileti.test.mjs test/devir-d4c1-whatsapp.test.mjs test/fixtures/devir-d4c1-ortak.mjs || { echo "$(date -u +%H:%M) eski d4c1 KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }
    for t in geri-al geri-al-yollar kesinti ileti whatsapp; do kos /dev/shm/f-eski-d4c1 f-eski-d4c1-$t-UTC UTC 600 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 test/devir-d4c1-$t.test.mjs; done
    eski_kur /dev/shm/f-eski-mi2d t252-mi2d-taban t252-mi2d-uc test/mi2d-grup-raporu-252.test.mjs test/e2e/senaryo-grup-raporu-252.mjs || { echo "$(date -u +%H:%M) eski mi2d KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }
    for tz in UTC Europe/Istanbul; do kos /dev/shm/f-eski-mi2d f-eski-mi2d-api-${tz##*/} $tz 600 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 test/mi2d-grup-raporu-252.test.mjs; done ;;
  EE)
    eski_kur /dev/shm/f-eski-mi2d t252-mi2d-taban t252-mi2d-uc test/mi2d-grup-raporu-252.test.mjs test/e2e/senaryo-grup-raporu-252.mjs || { echo "$(date -u +%H:%M) eski mi2d KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }
    kos /dev/shm/f-eski-mi2d f-eski-e2e-grup-raporu-UTC UTC 900 node --disable-warning=ExperimentalWarning test/e2e/senaryo-grup-raporu-252.mjs
    eski_kur /dev/shm/f-eski-bkt1 t252-bkt1-taban t252-bkt1-uc test/e2e/senaryo-bkt1-cari-252.mjs test/e2e/senaryo-bkt1-bildirim-252.mjs test/e2e/tarih-elle-tarama-252.mjs test/e2e/stil-uyum.mjs || { echo "$(date -u +%H:%M) eski bkt1 KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }
    for s in senaryo-bkt1-cari-252 senaryo-bkt1-bildirim-252 tarih-elle-tarama-252; do kos /dev/shm/f-eski-bkt1 f-eski-e2e-$s-UTC UTC 900 node --disable-warning=ExperimentalWarning test/e2e/$s.mjs; done ;;
  EK1|EK2|EK3|EK4)
    n=$(( ${parca:2:1} - 1 ))
    for f in $(python3 -I -c "import json,sys;print(' '.join(json.load(open(sys.argv[1]))[int(sys.argv[2])]))" $D/e2e-parcalar.json $n); do
      b=$(basename $f .mjs)
      kos $AG f-k-$b-UTC UTC 1200 node --disable-warning=ExperimentalWarning $f
    done ;;
  M1|M2)
    mut_kur || { echo "$(date -u +%H:%M) mutasyon kopyası KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }
    if [ $parca = M1 ]; then tz=UTC; else tz=Europe/Istanbul; fi
    for p in 1 2 3 4; do
      kos $MUT f-mut-d4b2-p$p-${tz##*/} $tz 1500 python3 -I $AG/docs/kanit/2026-12-02/d4b2-mutant.py.txt $MUT $tz $p $D/mut-d4b2-${tz##*/}
      mut_temiz
    done ;;
  M3|M4)
    mut_kur || { echo "$(date -u +%H:%M) mutasyon kopyası KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }
    if [ $parca = M3 ]; then tz=UTC; else tz=Europe/Istanbul; fi
    kos $MUT f-mut-d4c1-${tz##*/} $tz 1500 python3 -I $AG/docs/kanit/2026-12-03/d4c1-mutasyon.py.txt $MUT $tz $D/mut-d4c1-${tz##*/}.json
    mut_temiz
    if [ $parca = M3 ]; then kos $MUT f-mut-mi2d-UTC UTC 900 python3 -I $AG/docs/kanit/2026-12-02/mi2d-mutasyon-betigi.py.txt $MUT; mut_temiz; fi ;;
  P8a|P8b|P8c|P8d)
    n=$(( $(printf '%d' "'${parca:2:1}") - 97 ))
    kos $AG f-tam-$parca UTC 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(dortte $n) ;;
  KC)
    kos $AG f-kahin-cari-UTC UTC 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs
    kos $AG f-kahin-defter-UTC UTC 900 node --disable-warning=ExperimentalWarning test/bagimsiz/defter/kos.mjs ;;
  *) echo "$(date -u +%H:%M) bilinmeyen parça $parca" >> "$K/ADIMLAR.txt" ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
