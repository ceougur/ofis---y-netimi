# kos.sh ad argümanlar...
cd /root/destek-ortam/dk2-devir; export TMPDIR=$PWD/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
ad=$1; shift
YER_BEKLE=3000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 300 node --no-warnings betik/seri.mjs "$@" --out cikti/$ad.json > cikti/$ad.log 2>&1; echo "$ad çıkış $?" >> cikti/ozet.txt; tail -1 cikti/$ad.log | cut -c1-700 >> cikti/ozet.txt
