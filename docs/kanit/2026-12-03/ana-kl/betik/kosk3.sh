#!/bin/bash
# 2.5.2 ana oturum — KİLİT PAKETİ tur 1 + 2 + 3 yeniden koşusu (sınama ağacı /dev/shm/sa-kl = sa-dv 37893ab8 + t252-kilit3-uc, birleşim 67b4de43; bellekte).
# Kullanım: bash kosk3.sh K1 K2 …  (sırayla; her adım ayrı kanıt kaydı, her biri < 30 dk — TEST BÖLME; yük → olcum.lock paylaşımlı, ders 52).
#  K1 / K2: kilit paketinin yeni + değişen testleri (tur 1–3; 21 dosya) — UTC / İstanbul
#  K3 / K4: ESKİ KOD (kilitsiz: 37893ab8'in git archive kopyası) + tur 1–3'ün YENİ testleri ve fikstürleri — UTC / İstanbul (beklenen: kırmızı, nedeni okunur — ders 7, 38)
#  K5: ESKİ KOD tur 3 (t252-kilit3-taban kopyası) + tur 3'ün 3 testi + fikstürü — iki TZ (ajan: 17 testte 8 kırmızı)
#  K6: ekran senaryoları (kural farkı 12, bağ izi 7, takvim 9) iki TZ + takvim senaryosu eski tur 3 kodunda (ajan: 4 kırmızı)
#  K7 / K8: mutasyon (24 mutant) — UTC / İstanbul (kopya: 67b4de43'ün git archive'ı)
#  K9: v2.5.0 sınıf karşılaştırması (132) iki TZ
#  K10: gerçek veri (devir D3, tohum 11) UTC
#  K11 / K12: cari kâhini ↔ program (bütün senaryolar) UTC / İstanbul;  K13: defter kâhini iki TZ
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
YENI12="test/kilit-bm-t5-3-251.test.mjs test/kilit-s-kd2-3-251.test.mjs test/kilit-s-kd3-1-251.test.mjs test/kilit-s-t4-1-251.test.mjs test/kilit2-bag-izi-251.test.mjs test/kilit2-devir-sonradan-kilit-251.test.mjs test/kilit2-ileti-adimlari-251.test.mjs test/kilit2-s-sur-1-251.test.mjs test/kilit2-s-t4-1-k-251.test.mjs test/kilit3-s255-kilit-252.test.mjs test/kilit3-sk65-252.test.mjs test/kilit3-zincir-252.test.mjs"
DEGISEN="test/c6h-kural-farki-fis.test.mjs test/c6h-tek-okuma.test.mjs test/devir-d3-kural.test.mjs test/kural-farki-duzeltme-250.test.mjs test/kural-farki-yil-250.test.mjs test/obligation-input-250.test.mjs test/tyk-250.test.mjs test/tyk-kilit-olcum-250.test.mjs test/tyk-tur2b1-250.test.mjs"
FIKSTUR="test/fixtures/eski-kilit-yolu.mjs test/fixtures/kilit-siniflar.mjs test/fixtures/kilit-v250-beklenen-farklar.json test/fixtures/kilit3-zincir.mjs"
TUR3="test/kilit3-s255-kilit-252.test.mjs test/kilit3-sk65-252.test.mjs test/kilit3-zincir-252.test.mjs"
kopya() { # yer etiket — git archive (docs/kanit hariç) + node_modules bağı
  local yer=$1 et=$2
  [ -e $yer ] && return 0
  mkdir $yer && git -C $ANA archive $et server client test tools package.json package-lock.json | tar -x -C $yer && ln -s $ANA/node_modules $yer/node_modules || { echo "$(date -u +%H:%M) $yer KURULAMADI" >> "$K/ADIMLAR.txt"; return 1; }
}
kalan=("$@")
for parca in "$@"; do
  # ORTAM DENETİMİ: yük > 4 iken yeni yük başlatılmaz — bekleme döngüsü YOK (ders 50): kalan parçalar ertelenir, ana oturum bildirimle yeniden başlatır.
  if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — ERTELENDİ: ${kalan[*]}" >> "$K/ADIMLAR.txt"; exit 3; fi
  kalan=("${kalan[@]:1}")
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  case $parca in
  K1|K2)
    if [ $parca = K1 ]; then tz=UTC; else tz=Europe/Istanbul; fi
    kos $AG kl-yeni-degisen-${tz##*/} $tz 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $YENI12 $DEGISEN ;;
  K3|K4)
    E=/dev/shm/kl-eski12; kopya $E 37893ab85 || exit 1
    for f in $YENI12 $FIKSTUR; do [ -e $E/$f ] || cp $AG/$f $E/$f || exit 1; done  # hepsi tur 1–3'te YENİ (A) — eski kopyada yok (ders 51: var olan teste dokunulmaz)
    if [ $parca = K3 ]; then tz=UTC; else tz=Europe/Istanbul; fi
    kos $E kl-eski12-${tz##*/} $tz 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $YENI12 ;;
  K5)
    E=/dev/shm/kl-eski3; kopya $E t252-kilit3-taban || exit 1
    for f in $TUR3 test/fixtures/kilit3-zincir.mjs test/e2e/senaryo-kilit3-takvim-252.mjs; do cp $AG/$f $E/$f || exit 1; done
    for tz in UTC Europe/Istanbul; do kos $E kl-eski3-${tz##*/} $tz 1200 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $TUR3; done ;;
  K6)
    for tz in UTC Europe/Istanbul; do t=${tz##*/}
      for s in senaryo-kilit-kural-farki-251 senaryo-kilit2-bag-izi-251 senaryo-kilit3-takvim-252; do kos $AG kl-e2e-$s-$t $tz 900 node --disable-warning=ExperimentalWarning test/e2e/$s.mjs; done
    done
    E=/dev/shm/kl-eski3; kopya $E t252-kilit3-taban || exit 1; cp $AG/test/e2e/senaryo-kilit3-takvim-252.mjs $E/test/e2e/ || exit 1
    kos $AG kl-e2e-takvim-ESKI3-UTC UTC 900 env DEPO=$E node --disable-warning=ExperimentalWarning test/e2e/senaryo-kilit3-takvim-252.mjs ;;
  K7|K8)
    MT=/dev/shm/kl-mut; kopya $MT 67b4de43a || exit 1
    if [ $parca = K7 ]; then tz=UTC; else tz=Europe/Istanbul; fi
    kos $AG kl-mutasyon-${tz##*/} $tz 1800 node --disable-warning=ExperimentalWarning test/kilit-mutasyon-251.mjs --kopya $MT ;;
  K9)
    V=/dev/shm/v250; kopya $V v2.5.0 || exit 1
    for tz in UTC Europe/Istanbul; do kos $AG kl-v250-sinif-${tz##*/} $tz 1500 node --disable-warning=ExperimentalWarning test/kilit-v250-sinif.mjs --eski $V; done ;;
  K10)
    V=/dev/shm/v250; kopya $V v2.5.0 || exit 1
    kos $AG kl-gercek-veri-t11-UTC UTC 1800 node --disable-warning=ExperimentalWarning test/devir-d3-gercek-veri.mjs --eski $V --tohum 11 ;;
  K11|K12)
    if [ $parca = K11 ]; then tz=UTC; else tz=Europe/Istanbul; fi
    kos $AG kl-kahin-cari-${tz##*/} $tz 1800 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs ;;
  K13)
    for tz in UTC Europe/Istanbul; do kos $AG kl-kahin-defter-${tz##*/} $tz 1200 node --disable-warning=ExperimentalWarning test/bagimsiz/defter/kos.mjs; done ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
