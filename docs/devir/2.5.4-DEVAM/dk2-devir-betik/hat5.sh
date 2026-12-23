B="bash /root/destek-ortam/dk2-devir/betik/kos.sh"
for k in "yeni 0" "eski 2" "yeni 2" "son3 2"; do set -- $k; $B ozel-$1-$2 --kod $1 --devir $2 --tohum 1 --ozel 1; done
$B ozel-son3eski --kod son3 --gecis eski --devir 2 --tohum 1 --ozel 1
$B ozel-son3yeni --kod son3 --gecis yeni --devir 2 --tohum 1 --ozel 1
