#!/bin/bash
D=/root/destek-ortam/255-hazirlik/soru; K=/root/destek-ortam/ana-yk/aday2-254; export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul TMPDIR=$D/tmp
timeout -k 5 100 node $D/dene.mjs $K > $D/dene.txt 2>&1; C=$?; echo "çıkış $C" >> $D/dene.txt
timeout -k 5 60 node $D/hatirlatma.mjs $K > $D/hatirlatma.txt 2>&1; C=$?; echo "çıkış $C" >> $D/hatirlatma.txt
