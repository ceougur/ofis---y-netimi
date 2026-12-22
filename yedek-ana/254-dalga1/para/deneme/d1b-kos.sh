#!/bin/bash
# D1b denemesi: (a) hücreler birleşik kopyada, (b) para kabul betikleri birleşik kopyada, (c) komşu testler yalnız-D1b kopyasında (iki liste).
P=/root/destek-ortam/254-hazirlik/dalga1/para; cd $P; Y=/root/destek-ortam/yuk-yer.sh
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules NODE_NO_WARNINGS=1
bash $Y timeout -k 5 300 bash /root/destek-ortam/ana-yedek/yedek-ana/254-d1b/kos.sh $P/birlesik $P/tmp/d1b-2 > $P/deneme/d1b-birlesik-hucre.out 2>&1; echo "çıkış $?" >> $P/deneme/d1b-birlesik-hucre.out
for b in kabul-d1 kabul-d1-yenile kabul-p1 kabul-d4 kabul-d4-ekran; do KOK=$P/birlesik CIKTI=deneme/d1b-bir-$b.txt SURE=160 bash ../kos.sh para $b.mjs > /dev/null 2>&1; echo "$b çıkış $? $(grep -a '^hücre' deneme/d1b-bir-$b.txt | tail -1)"; done > $P/deneme/d1b-birlesik-kabul.out
for n in 1 2; do ( mkdir -p $P/tmp/t$n; TMPDIR=$P/tmp/t$n KOK=$P/kopya bash $Y timeout -k 5 1500 node deneme/test.mjs $(cat deneme/liste$n) > $P/deneme/d1b-komsu-$n.out 2>&1; echo "çıkış $?" >> $P/deneme/d1b-komsu-$n.out ) & done; wait
