#!/bin/bash
# Ana oturum: DALGA 2 dar kontrol bulgularının yeniden üretimi (B1, B4, B2, B3). Kod: /dev/shm/ana-dk2 = t252-d2-birlesim (c5579a16e) + ortam değişkenine bağlı iki mutasyon (mutasyon.diff; yalnız bu kopyada).
D=/root/destek-ortam/ana-dk2
cd /dev/shm/ana-dk2 || exit 1
export ROOT=/dev/shm/ana-dk2 HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/ana-dk2-tmp
mkdir -p $TMPDIR
kos() { ad=$1; shift; echo "== $ad $(date -u +%H:%M:%S) yük $(cut -d' ' -f1 /proc/loadavg)"; bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 env "$@" > $D/$ad.json 2> $D/$ad.err; echo "   çıkış $?"; }
kos b1-mutsuz   TZ=Europe/Istanbul node $D/k12-yenile.mjs
kos b1-mut-plan TZ=Europe/Istanbul DKD2_MUT=plan node $D/k12-yenile.mjs
kos b4-kurus    TZ=Europe/Istanbul DKD2_MUT=kurus ONKOSUL=kurus node $D/k12-yenile.mjs
kos b2-bayat    TZ=Europe/Istanbul KIP=bayat node $D/d-kdv-bayat.mjs
kos b2-bayat-utc TZ=UTC KIP=bayat node $D/d-kdv-bayat.mjs
kos b3-iade     TZ=Europe/Istanbul node $D/h-iade.mjs
echo "== bitti $(date -u +%H:%M:%S)"
