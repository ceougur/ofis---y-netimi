#!/bin/bash
# 2.5.2 ana oturum — KİLİT TUR 4b-1 AKIŞ yeniden koşusu (EK: EE düzeltildi — 16:54 EE-U yardımcı dosya eksikliğiyle düştü, kırmızı sayılmaz) (ders 16: ajan raporu kanıt değil).
# Yeni kod: /dev/shm/k4b1-yeni = git worktree t252-k4b1-uc (273454fe4) · Eski kod: /dev/shm/k4b1-eski = git worktree t252-k4b1-taban (ff173dc6d)
# (git worktree: tablo testi v2.5.1 etiketini git'ten okur — git archive kopyasında atlanır). İkisi de etiketten yeniden kurulur (/dev/shm silinirse).
# Çalışma dalında t252-k4b1-taban'dan beri kod değişikliği YOK (yalnız belge) → sınama ağacı = t252-k4b1-uc.
# Her parça ≤ ~30 dk (TEST BÖLME). Kullanım: bash kosb.sh <parça>...
#  T-U T-I (tablo, yeni) · TE-U TE-I (tablo, eski — kırmızı + neden) · KM-U KM-I (13 komşu dosya) · E-U E-I (ekran senaryosu, yeni) · EE-U (ekran senaryosu, eski)
#  EK-U EK-I (KİLİT 4a ve Kural Farkı 2.5.1 ekran komşuları) · MT-U MT-I (mutasyon T1–T9) · MR-U MR-I (mutasyon M/N/R 14)
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-k4b1
K=$D/kanit
ANA=/home/user/ofis---y-netimi
Y=/dev/shm/k4b1-yeni
E=/dev/shm/k4b1-eski
PW=$SP/pw-1194
mkdir -p "$K" /dev/shm/k4b1-tmp
kos() { # dizin ad tz sınır komut...
  local dizin=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$dizin" && TZ=$tz LANG=C.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$PW KANIT_DIR=$K TMPDIR=/dev/shm/k4b1-tmp flock -s -w 3600 "$SP/olcum.lock" timeout -k 5 "$sinir" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-150) · son: $(grep -av '^\[kanit\]' "$K/$ad.konsol" | grep -a . | tail -1 | cut -c1-140)" >> "$K/ADIMLAR.txt"
}
kur1() { # yer etiket
  [ -e $1/server/routes/ledger.mjs ] && return 0
  git -C $ANA worktree add -q --detach $1 $2 || return 1
  ln -s $ANA/node_modules $1/node_modules || return 1
  echo "$(date -u +%H:%M) kopya $1 = $2 ($(git -C $1 rev-parse --short HEAD))" >> "$K/ADIMLAR.txt"
}
KOMSU="test/kilit4a-s-kldk-1-252.test.mjs test/kilit-s-kd2-3-251.test.mjs test/kilit-bm-t5-3-251.test.mjs test/kilit2-ileti-adimlari-251.test.mjs test/c6h-kural-farki-fis.test.mjs test/c6h-tek-okuma.test.mjs test/c6h-alt-hesap-farki.test.mjs test/kural-farki-duzeltme-250.test.mjs test/kural-farki-yil-250.test.mjs test/kural-farki-alarm-250.test.mjs test/kural-farki-kapi-disi-250.test.mjs test/donmus-defter-kilit-ucu-250.test.mjs test/acilis-duzeni-v249-250.test.mjs"
tz() { case ${1: -1} in U) echo UTC;; I) echo Europe/Istanbul;; esac; }
kur1 $Y t252-k4b1-uc && kur1 $E t252-k4b1-taban || { echo "$(date -u +%H:%M) KOPYA KURULAMADI" >> "$K/ADIMLAR.txt"; exit 5; }
ilk=1
for parca in "$@"; do
  # önceki parçanın yükü sönsün: 60 sn; yük > 4 ise TEK seferlik 120 sn daha (döngü yok — ders 50)
  [ $ilk = 0 ] && sleep 60; ilk=0
  awk '{exit !($1 > 4.0)}' /proc/loadavg && sleep 120
  if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "$(date -u +%H:%M) YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — ERTELENDİ: $parca ve sonrası" >> "$K/ADIMLAR.txt"; exit 3; fi
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  T=$(tz $parca); s=${parca: -1}
  case $parca in
  T-?)  kos $Y k4b1-tablo-yeni-$s $T 1200 node --test --test-concurrency=1 test/kilit4b1-tablo-252.test.mjs ;;
  TE-?) cp $Y/test/kilit4b1-tablo-252.test.mjs $E/test/ && cp $Y/test/fixtures/kilit4b1-veri251.mjs $E/test/fixtures/ \
          && kos $E k4b1-tablo-eski-$s $T 1200 node --test --test-concurrency=1 test/kilit4b1-tablo-252.test.mjs
        rm -f $E/test/kilit4b1-tablo-252.test.mjs $E/test/fixtures/kilit4b1-veri251.mjs ;;
  KM-?) kos $Y k4b1-komsu-$s $T 1500 node --test --test-concurrency=2 $KOMSU ;;
  E-?)  kos $Y k4b1-ekran-yeni-$s $T 1200 env CIKTI=$D/ekran-yeni-$s node test/e2e/senaryo-kilit4b1-252.mjs ;;
  EE-?) # senaryo veriyi DEPO'dan içe aktarır (test/fixtures/kilit4b1-veri251.mjs) → yalnız o yardımcı eski kopyaya kopyalanır (ders 51), sonra silinir
        cp $Y/test/fixtures/kilit4b1-veri251.mjs $E/test/fixtures/ \
          && kos $Y k4b1-ekran-eski-$s $T 1200 env DEPO=$E CIKTI=$D/ekran-eski-$s node test/e2e/senaryo-kilit4b1-252.mjs
        rm -f $E/test/fixtures/kilit4b1-veri251.mjs ;;
  EK-?) kos $Y k4b1-e2e-kilit4a-$s $T 1200 node test/e2e/senaryo-kilit4a-252.mjs
        kos $Y k4b1-e2e-kural-farki-251-$s $T 900 node test/e2e/senaryo-kilit-kural-farki-251.mjs ;;
  MT-?) M=/dev/shm/k4b1-mut-$s; [ -e $M/server ] || { git -C $ANA worktree add -q --detach $M t252-k4b1-uc && ln -s $ANA/node_modules $M/node_modules; }
        kos $Y k4b1-mut-T-$s $T 1800 node test/kilit-mutasyon-251.mjs --kopya $M --secim T1,T2,T3,T4,T5,T6,T7,T8,T9 ;;
  MR-?) M=/dev/shm/k4b1-mut-$s; [ -e $M/server ] || { git -C $ANA worktree add -q --detach $M t252-k4b1-uc && ln -s $ANA/node_modules $M/node_modules; }
        kos $Y k4b1-mut-MNR-$s $T 900 node test/kilit-mutasyon-251.mjs --kopya $M --secim M7,M8,M9,M11,N7,R1,R2,R3,R4,R5,R6,R7,R8,R9 ;;
  *) echo "$(date -u +%H:%M) bilinmeyen parça $parca" >> "$K/ADIMLAR.txt" ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
