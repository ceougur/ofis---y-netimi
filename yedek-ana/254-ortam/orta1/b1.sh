export TMPDIR=/root/destek-ortam/ana-yk/ek-tmp/orta1 TZ=Europe/Istanbul NODE_NO_WARNINGS=1 HUKUK_LICENSE_URL=http://127.0.0.1:9
for a in son3 birlesik-254; do cd /root/destek-ortam/ana-yk/$a || exit 1; echo "== $a"; KOK=$PWD bash /root/destek-ortam/yuk-yer.sh timeout -k 5 120 node /root/destek-ortam/254-hazirlik/orta1/b1.mjs 2>&1 | cut -c1-400; done
