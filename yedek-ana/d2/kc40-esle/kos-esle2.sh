#!/bin/bash
# 2.5.2 — kos-esle.sh'in ikinci koşusu (11.12 ~16:50 UTC): deney senaryolarının adı benzersiz (ilk koşuda üçü aynı adla birbirinin üstüne yazdı) +
# farkı kalan 30 senaryonun 2.5.1'in gerçek koduyla (v251-k) koşusu — her fark 2.5.1 ile karşılaştırılır (ders 6). Kullanım: bash kos-esle2.sh <TZ>
TZV=${1:-UTC}; E=/root/destek-ortam/ana-yk/kc40-esle; X=/root/destek-ortam/ana-yk/kc40-deney; D=/root/destek-ortam/ana-yedek/yedek-ana/d2/kc40-esle
O=$D/cikti-${TZV//\//_}; mkdir -p "$O"; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/root/destek-ortam/ana-yk/tmp-kc40-esle; mkdir -p "$TMPDIR"
cd "$E" || exit 1
S=test/bagimsiz/cari/senaryolar
liste=$(ls $S | grep -E '^(k40-|d8-c5-tanimsiz|d54-|d58-|d59-|d71-|d82-)' | sed "s#^#$S/#")
for P in aday v251; do
  [ $P = v251 ] && export KAHIN_PROGRAM_KOKU=/root/destek-ortam/ana-yk/v251-k || unset KAHIN_PROGRAM_KOKU
  rm -rf "$O/deney2-$P"
  TZ=$TZV bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs $X/x1-kilit-sabit-kontrol.json $X/x2-kilit-sabit-tahsilat.json $X/x3-kilit-oneye-kontrol.json --mutasyonsuz --cikti "$O/deney2-$P" > "$O/deney2-$P.out" 2>&1
  echo "$(date -u +%T) BİTTİ deney2 $P $TZV çıkış $?" >> $D/ozet.txt
done
export KAHIN_PROGRAM_KOKU=/root/destek-ortam/ana-yk/v251-k
TZ=$TZV bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs $liste --mutasyonsuz --cikti "$O/esle-v251" > "$O/esle-v251.out" 2>&1; echo "$(date -u +%T) BİTTİ esle-v251 $TZV çıkış $? $(grep -E '^ÖZET' "$O/esle-v251.out" | cut -c1-160)" >> $D/ozet.txt
