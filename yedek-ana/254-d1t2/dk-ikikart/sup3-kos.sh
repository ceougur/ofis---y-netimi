#!/bin/bash
# sup3-kos.sh <etiket> — TEK kartlı, şüphelili müşteri; kart yeni yılda 'Borçta Kalsın' ile kapatılır: 0 kısmi şüpheli + kapat, 1 tamamı şüpheli + kapat, 2 kısmi şüpheli + tahsilat + kapat, 3 kısmi + kapat + sonra tahsilat, 4 vadesi geçmiş taksitli, 5 kart + açık fatura
D=/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk; cd $D || exit 1; A=/root/destek-ortam/ana-yk; E=$1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 NODE_PATH=/home/user/ofis---y-netimi/node_modules TZ=Europe/Istanbul ORTAK=$A/d1t2-254
export ADIMLAR='[
[{"gun":"2026-12-04","tur":"fk","adet":3,"fiyat":100,"taksit":3,"vade":"2027-03-25"},{"gun":"2026-12-10","tur":"sup","tutar":200},{"gun":"2027-01-15","tur":"kap","sira":0}],
[{"gun":"2026-12-04","tur":"fk","adet":3,"fiyat":100,"taksit":3,"vade":"2027-03-25"},{"gun":"2026-12-10","tur":"sup","tutar":300},{"gun":"2027-01-15","tur":"kap","sira":0}],
[{"gun":"2026-12-04","tur":"fk","adet":3,"fiyat":100,"taksit":3,"vade":"2027-03-25"},{"gun":"2026-12-10","tur":"sup","tutar":200},{"gun":"2027-01-11","tur":"tah","tutar":150},{"gun":"2027-01-15","tur":"kap","sira":0}],
[{"gun":"2026-12-04","tur":"fk","adet":3,"fiyat":100,"taksit":3,"vade":"2027-03-25"},{"gun":"2026-12-10","tur":"sup","tutar":200},{"gun":"2027-01-15","tur":"kap","sira":0},{"gun":"2027-01-18","tur":"tah","tutar":150}],
[{"gun":"2026-12-04","tur":"fk","adet":3,"fiyat":100,"taksit":3,"vade":"2026-12-08"},{"gun":"2026-12-10","tur":"sup","tutar":200},{"gun":"2027-01-11","tur":"tah","tutar":150},{"gun":"2027-01-15","tur":"kap","sira":0}],
[{"gun":"2026-12-04","tur":"fk","adet":3,"fiyat":100,"taksit":3,"vade":"2027-03-25"},{"gun":"2026-12-06","tur":"acik","adet":2,"fiyat":100,"vade":"2027-02-10"},{"gun":"2026-12-10","tur":"sup","tutar":250},{"gun":"2027-01-11","tur":"tah","tutar":150},{"gun":"2027-01-15","tur":"kap","sira":0}]]'
bir() { T=$D/tmp-$E-$1; mkdir -p $T; TMPDIR=$T KOD=$2 timeout -k 5 150 node iki.mjs $3 > cikti/$E-$1.txt 2>&1; echo "$1 çıkış $?"; rm -rf "$T"; }
bir siz $A/d1t2-254 devirsiz & bir yeni $A/d1t2-254 devirli & bir b7 $A/b7-eski devirli & wait; bir v253 $A/son3 devirli
for n in 0 1 2 3 4 5; do echo "# müşteri $n"; for f in siz yeni b7 v253; do grep "^$n " cikti/$E-$f.txt | grep -v " 01-07 " | sed "s/^/$f /" | cut -c1-360; done; done
