#!/bin/bash
# tek.sh <kök> <etiket> <ad deseni> — D1 testinin yalnız adı uyan bölümünü koşar
P=/root/destek-ortam/ana-yk/para254; O=$P-tmp/d1; K=$1; et=$2
[ "$K" != "$P" ] && [ ! -e "$K/.git" ] && for f in test/fixtures/para-254-ortak.mjs test/d1-supheli-fatura-devir-254.test.mjs; do cp $P/$f $K/$f; done
mkdir -p $O/tmp-$et; cd $K; TMPDIR=$O/tmp-$et HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 500 node --test --test-reporter=tap --test-name-pattern="$3" test/d1-supheli-fatura-devir-254.test.mjs > $O/$et.out 2>&1; echo "çıkış $?"
grep -E "^\s+(not )?ok |^# (tests|pass|fail)" $O/$et.out | cut -c1-200; grep -A 30 "error:" $O/$et.out | cut -c1-900 | head -${4:-34}
