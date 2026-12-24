#!/bin/bash
# Y1 denemesi (nr-255; birleşmez): yedi örnek + ilgili testler
cd /root/destek-ortam/ana-yk/ek-tmp; mkdir -p tmp-y1e
TMPDIR=$PWD/tmp-y1e HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 ONCELIK=3 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 280 node y1c.mjs /root/destek-ortam/ana-yk/nr-255 > y1e.txt 2>&1; echo "örnekler çıkış $?"
cut -c1-330 y1e.txt
L=$(cd /root/destek-ortam/ana-yk/nr-255 && grep -rlE "S-255-19|S-255-7|S-255-29" test/*.test.mjs | tr '\n' ' ')
ES=2 SURE=900 ONCELIK=4 bash kos.sh /root/destek-ortam/ana-yk/nr-255 y1-testler $L
