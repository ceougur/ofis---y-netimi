#!/bin/bash
# Hız betiğinin DENEMESİ (sayı geçersiz; yalnız betik çalışıyor mu): iki ağaç, her okuma bir kez
D=/root/destek-ortam/ana-yk/ek-tmp/hiz-duman; mkdir -p $D
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=UTC HIZLI=1
for ad in yeni:/root/destek-ortam/ana-yk/aday-255 eski:/root/destek-ortam/ana-yk/rest-dene; do
  a=${ad%%:*}; r=${ad#*:}
  rm -rf $D/veri-$a; mkdir -p $D/veri-$a/backups $D/tmp-$a; cp -a /root/destek-ortam/temiz-100k/data $D/veri-$a/data
  (cd $r && TMPDIR=$D/tmp-$a timeout 420 node /root/destek-ortam/ana-yedek/yedek-ana/255-ara1/hiz/olc-255.mjs $r $D/veri-$a $D/yeniler-$a.json) > $D/$a.out 2>&1; echo "$a çıkış $?"
  rm -rf $D/veri-$a $D/tmp-$a
done
python3 -I /root/destek-ortam/ana-yedek/yedek-ana/255-ara1/hiz/hiz-ozet.py $D
