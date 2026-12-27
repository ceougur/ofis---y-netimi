cd /root/destek-ortam/yer-ekran-diger-curut; export TMPDIR=$PWD/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
for a in $PWD $PWD/denek; do echo "== $a"; AGAC=$a SON=1 node veri/adim3.mjs guncel veri/a20d.json; echo cikis $?; done > cikti/a20d.txt 2>&1
