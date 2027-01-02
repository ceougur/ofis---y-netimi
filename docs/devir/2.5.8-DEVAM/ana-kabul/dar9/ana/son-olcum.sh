# Hazır düzeltmenin (birlesim3, h81) son ölçümü: 1.500 rastgele dizi + modelin iki yeni tohumu + aynı gün dizileri + gider sınamaları İstanbul saatiyle
G=/tmp/claude-0/s/464153500745/scratchpad/kabul258/kurt/gs; B=$G/../..; Y="bash /root/destek-ortam/yuk-kilit.sh"
python3 -I $G/hakem-uret.py 3 150 $G/hk3.json 0; python3 -I $G/hakem-uret.py 4 150 $G/hk4.json 1
$Y bash $G/hakem-kos.sh $G/agac2 $G/hk2b.json yeni2b
$Y bash $G/hakem-kos.sh $G/agac2 $G/hk3.json yeni3
$Y bash $G/hakem-kos.sh $G/agac2 $G/hk4.json yeni4
bash $G/fark140.sh $G/agac2 B:63:500 B:31:300 A:64:300 A:62:400
cd $B/birlesim3; $Y bash $B/kurt/kos.sh $B/birlesim3 h81i Europe/Istanbul $(eval "$(sed -n 2p $B/kurt/h71-komsu.sh)"; echo $G)
