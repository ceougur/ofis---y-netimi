#!/bin/bash
# 2.5.3 P1e — yapım listesindeki 20 YENİ kaydın ayrımı (ders 6 / 38): AYNI kâhin (p1e-b = P1e + KB-1f bakımı 46) ile
# (E) P1e'den ÖNCEKİ program t253-p1e-taban (71360f6f6) ve (Y) P1e programı (p1e-b'nin kendisi) — senaryolar: d82, k40-01..04, k46-01, k42-01, k42-04. TZ UTC.
S=/root/destek-ortam/ana-yk/p1e-b
E=/root/destek-ortam/ana-yk/p1e-eski
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1e-yk/kahin-ayir
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC
SN=$S/test/bagimsiz/cari/senaryolar
L="$SN/d82-c5c-fazla-odeme-taksitli-fatura-iadesi.json $SN/k40-01-c5c-2b-s3-ornek-ve-geri-odenen-iade.json $SN/k40-02-c5c-c7b-kilitsiz-iade-15-01.json $SN/k40-03-c5c-c7b-kilitsiz-iade-15-02.json $SN/k40-04-c5c-c7b-kilitsiz-iade-15-03.json $SN/k46-01-c5c-y46-1-geri-alma-sonra-ileri-alma-ic-ve-dis-bag.json $SN/k42-01-c5c-ks41-1-kilitli-iade-artani-avans-kilit-kalkar.json $SN/k42-04-c5c-ks41-3-odenmis-taksit-kartta-kalir.json"
for f in $L; do [ -f "$f" ] || { echo "YOK $f" >> $O/ozet.txt; exit 1; }; done
for ad in eski yeni; do
  T=/root/destek-ortam/ana-yk/tmp-kahin-ayir-$ad; rm -rf $T; mkdir -p $T
  if [ $ad = eski ]; then K="KAHIN_PROGRAM_KOKU=$E"; else K=""; fi
  ( cd $S && env $K TMPDIR=$T bash /root/destek-ortam/yuk-kilit.sh node test/bagimsiz/cari/kos.mjs --mutasyonsuz $L ) > $O/$ad.txt 2>&1
  echo "$(date -u +%H:%M:%S) $ad çıkış $? · $(grep -c 'tuttu' $O/$ad.txt) senaryo satırı" >> $O/ozet.txt
  grep -E 'tuttu|^  ✗' $O/$ad.txt | cut -c1-260 >> $O/ozet.txt
  rm -rf $T
done
echo "bitti $(date -u +%H:%M:%S)" >> $O/ozet.txt
