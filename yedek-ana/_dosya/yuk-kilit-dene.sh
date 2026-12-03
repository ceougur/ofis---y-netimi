#!/bin/bash
# yuk-kilit.sh sınaması: okur tutar → yazar bekler → kibar okur yazardan SONRA almalı
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
F=$SP/yuk-kilit-dene.lock; rm -f "$F"; touch "$F"; t0=$(date +%s)
flock -s "$F" sleep 20 &
sleep 2
( flock -x -w 60 "$F" bash -c 'echo "yazar aldı $(( $(date +%s) - '$t0' ))"; sleep 20; echo "yazar bıraktı $(( $(date +%s) - '$t0' ))"' ) &
sleep 2
YUK_KILIT_DOSYA=$F YUK_KILIT_BEKLE=120 bash $SP/yuk-kilit.sh bash -c 'echo "kibar okur aldı $(( $(date +%s) - '$t0' ))"'
echo "kibar okur çıkış $?"
( flock -s -n "$F" true && echo "kaba okur hemen aldı (beklenen: yazar beklerken alabilir — Linux)" ) 
wait
YUK_KILIT_DOSYA=$F YUK_KILIT_BEKLE=20 bash $SP/yuk-kilit.sh true; echo "boş kilitte çıkış $?"
flock -x "$F" bash -c "YUK_KILIT_DOSYA=$F YUK_KILIT_BEKLE=5 bash $SP/yuk-kilit.sh true; echo \"tutulan özel kilitte çıkış \$? (beklenen 75)\""
rm -f "$F"
