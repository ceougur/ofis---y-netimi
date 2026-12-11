#!/bin/bash
# 2.5.2 — aday 3 kapısının kâhin-cari farkları (11.12 ~16:40 UTC): KC-40 birleşimi koşucu eşlemesi (taksitli faturanın kendi kartı her faturada okunur) +
# değer farklarının deneyi (k40-15/16'nın kilit 31.12 sabit / kilit 15.12'ye alınmış varyantları), aday programı ve 2.5.1'in gerçek kodu (v251-k).
# Ağaç: /root/destek-ortam/ana-yk/kc40-esle (fef57a73a + yalnız test/bagimsiz/cari/kos.mjs eşlemesi). Kullanım: bash kos-esle.sh <TZ>
TZV=${1:-UTC}; E=/root/destek-ortam/ana-yk/kc40-esle; X=/root/destek-ortam/ana-yk/kc40-deney; D=/root/destek-ortam/ana-yedek/yedek-ana/d2/kc40-esle
O=$D/cikti-${TZV//\//_}; mkdir -p "$O"; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/root/destek-ortam/ana-yk/tmp-kc40-esle; mkdir -p "$TMPDIR"
cd "$E" || exit 1
S=test/bagimsiz/cari/senaryolar
liste=$(ls $S | grep -E '^(k40-|d8-c5-tanimsiz|d54-|d58-|d59-|d71-|d82-)' | sed "s#^#$S/#")
echo "$(date -u +%T) BAŞLA esle $TZV yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $D/ozet.txt
TZ=$TZV bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs $liste --mutasyonsuz --cikti "$O/esle" > "$O/esle.out" 2>&1; echo "$(date -u +%T) BİTTİ esle $TZV çıkış $? $(grep -E '^ÖZET' "$O/esle.out" | cut -c1-200)" >> $D/ozet.txt
for P in aday v251; do
  [ $P = v251 ] && export KAHIN_PROGRAM_KOKU=/root/destek-ortam/ana-yk/v251-k || unset KAHIN_PROGRAM_KOKU
  TZ=$TZV bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs $X/x1-kilit-sabit-kontrol.json $X/x2-kilit-sabit-tahsilat.json $X/x3-kilit-oneye-kontrol.json --mutasyonsuz --cikti "$O/deney-$P" > "$O/deney-$P.out" 2>&1
  echo "$(date -u +%T) BİTTİ deney $P $TZV çıkış $?" >> $D/ozet.txt
done
unset KAHIN_PROGRAM_KOKU
git -C "$E" status -s >> $D/ozet.txt
