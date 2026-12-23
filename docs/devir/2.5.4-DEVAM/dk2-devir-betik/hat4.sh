B="bash /root/destek-ortam/dk2-devir/betik/kos.sh"
for k in "yeni 0" "eski 3" "yeni 3" "son3 3"; do set -- $k; $B t6-$1-$2 --kod $1 --devir $2 --oku 3 --tohum 6 --n 18; done
$B t3-yenile --kod yeni --devir 2 --tohum 3 --n 25 --yenile 1 --gerial 1
