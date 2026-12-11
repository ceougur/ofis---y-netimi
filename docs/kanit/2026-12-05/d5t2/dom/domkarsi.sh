#!/bin/bash
# senaryo-d5-devirsiz-dom-252 (D5 TUR 1): IST yeniden koşu (yeni kod) + eski ↔ yeni DOM dosyası karşılaştırması (dosyanın başındaki kullanım)
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
mkdir -p $S/d5t2/dom
rm -f $S/d5t2/dom/eski.json $S/d5t2/dom/yeni.json
D5_DOM_OUT=$S/d5t2/dom/yeni.json EKRAN_DIR=$S/d5t2/ekran-k-senaryo-d5-devirsiz-dom-252-ist YUK_KILIT_BEKLE=1200 bash $S/d5t2/kos.sh d5t2-k-senaryo-d5-devirsiz-dom-252-ist Europe/Istanbul 1500 node --disable-warning=ExperimentalWarning test/e2e/senaryo-d5-devirsiz-dom-252.mjs > /dev/null; echo "yeni-ist $?"
DEPO=/dev/shm/d5t2-eski D5_DOM_OUT=$S/d5t2/dom/eski.json EKRAN_DIR=$S/d5t2/dom/ekran-eski YUK_KILIT_BEKLE=1200 bash $S/d5t2/kos.sh d5t2-k-d5-devirsiz-dom-eski-ist Europe/Istanbul 1500 node --disable-warning=ExperimentalWarning test/e2e/senaryo-d5-devirsiz-dom-252.mjs > /dev/null; echo "eski-ist $?"
cmp $S/d5t2/dom/eski.json $S/d5t2/dom/yeni.json && echo "DOM-AYNI $(wc -c < $S/d5t2/dom/yeni.json) bayt" || echo "DOM-FARKLI"
echo bitti
