for t in 3 4; do for k in "yeni 0" "eski 2" "yeni 2" "son3 2"; do set -- $k; bash /root/destek-ortam/dk2-devir/betik/kos.sh t$t-$1-$2 --kod $1 --devir $2 --tohum $t --n 25; done; done
