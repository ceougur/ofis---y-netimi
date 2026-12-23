B="bash /root/destek-ortam/dk2-devir/betik/kos.sh"
for t in 7 8; do for k in "yeni 0" "eski 2" "yeni 2"; do set -- $k; $B t$t-$1-$2 --kod $1 --devir $2 --tohum $t --n 30; done; done
