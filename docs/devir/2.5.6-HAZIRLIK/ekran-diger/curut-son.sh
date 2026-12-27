B=/root/destek-ortam/yer-ekran-diger-curut; cd $B; export TMPDIR=$B/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 YALNIZ=1
for a in $B $B/denek; do echo "== $a"; AGAC=$a node veri/ekran.mjs 2>&1; done > cikti/ekran2.txt
unset YALNIZ; bash veri/d.sh
