#!/bin/bash
# KTB mutant koşusu: her mutant ayrı kopyada (/dev/shm/ktb-mut) uygulanır, ilgili testler iki TZ'de koşulur, dosya geri alınır.
M=/dev/shm/ktb-mut
O=/root/destek-ortam/ktb/mutant
mkdir -p $O || exit 1
export KTB_AGAC=$M KTB_KANIT=$O/kanit
kos() { # kos <mutant> <dosya> <testler...>
  mut=$1; dosya=$2; shift 2
  python3 -I /root/destek-ortam/ktb/mut.py $M $mut > $O/$mut.uygula.txt 2>&1 || { echo "$mut: UYGULANAMADI $(cat $O/$mut.uygula.txt)"; git -C $M checkout -- $dosya; return; }
  for tz in UTC Europe/Istanbul; do
    s=$(echo $tz | tr -dc 'A-Za-z' | head -c3)
    bash /root/destek-ortam/ktb/kos.sh mut-$mut-$s $tz "$@" > $O/$mut-$s.txt 2>&1
    echo "$mut $tz: $(grep -E '^\[kanit\] mut-' $O/$mut-$s.txt | tail -1)"
  done
  git -C $M checkout -- $dosya
  git -C $M status -s | grep -v node_modules
}
kos a1-onceki-yil server/routes/tax.mjs test/devir-ktb-sirayla-mahsup.test.mjs
kos a2-iki-kez server/routes/tax.mjs test/devir-ktb-sirayla-mahsup.test.mjs
kos a3-geri-alir server/routes/tax.mjs test/devir-ktb-sirayla-mahsup.test.mjs
kos b1-bugun server/lib/integrity.mjs test/devir-ktb-kilit-cari.test.mjs
kos b2-yalniz-tutar server/lib/integrity.mjs test/devir-ktb-kilit-cari.test.mjs
kos c1-oteki-sirket server/app.mjs test/devir-ktb-o2-iki-sirket.test.mjs
kos d1-devir-once server/lib/receivable-aging.mjs test/devir-ktb-tur11-kabul.test.mjs
# (d) overview düzeltmesi geri: tabanın dosyası
git -C $M show t252-ktb-taban:server/routes/overview.mjs > $M/server/routes/overview.mjs || exit 1
for tz in UTC Europe/Istanbul; do
  s=$(echo $tz | tr -dc 'A-Za-z' | head -c3)
  bash /root/destek-ortam/ktb/kos.sh mut-d2-overview-geri-$s $tz test/devir-ktb-tur11-kabul.test.mjs > $O/d2-overview-geri-$s.txt 2>&1
  echo "d2-overview-geri $tz: $(grep -E '^\[kanit\] mut-' $O/d2-overview-geri-$s.txt | tail -1)"
done
git -C $M checkout -- server/routes/overview.mjs
git -C $M status -s | grep -v node_modules
echo BITTI
