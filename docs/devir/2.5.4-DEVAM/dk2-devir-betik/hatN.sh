B="bash /root/destek-ortam/dk2-devir/betik/kos.sh"
for k in "yeni 0" "son3 2" "eski 2" "yeni 2"; do set -- $k; $B N-$1-$2 --kod $1 --devir $2 --tohum 1 --ozel 1 --yalniz N_; done
