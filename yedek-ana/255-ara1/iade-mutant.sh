#!/bin/bash
# mutant.sh : aday yamanın üç mutantı ayrı kopyada (olcu-eski), aynı test dosyası
D=/root/destek-ortam/ana-yk/ek-tmp/olcu-deneme; E=/root/destek-ortam/ana-yk/ek-tmp/olcu-eski; S=/root/destek-ortam/ana-yk/ek-tmp/ks53
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=UTC
kos() { cp $D/test/gider-alinan-para-255.test.mjs $E/test/; ( cd $E && YER=5 ONCELIK=1 YUK_SINIR=6 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 110 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 test/gider-alinan-para-255.test.mjs > $S/m-$1.txt 2>&1; echo "== $1 çıkış $? · $(grep -E '^# (pass|fail)' $S/m-$1.txt | tr '\n' ' ')"; grep -E '^ *not ok [0-9]+ - [0-9]' $S/m-$1.txt | cut -c1-110 ); }
yaz() { python3 -I - "$1" "$2" "$3" <<'PY'
import sys
f,a,b=sys.argv[1:4]; t=open(f,encoding='utf-8').read(); assert t.count(a)==1,(t.count(a),a); open(f,'w',encoding='utf-8').write(t.replace(a,b))
PY
}
hazir() { cp $D/server/lib/obligation-queue.mjs $E/server/lib/; cp $D/server/lib/expense-payment.mjs $E/server/lib/; }
hazir; kos yamali
hazir; yaz $E/server/lib/expense-payment.mjs '(accountId, null, { history: "all" })' '(accountId)'; kos m1-gecmis-okunmaz
hazir; yaz $E/server/lib/obligation-queue.mjs 'idle.filter(row => row.date <= note.item.date)' 'idle'; kos m2-tarih-yok
hazir; yaz $E/server/lib/obligation-queue.mjs 'row.left -= part;' ''; kos m3-dusmez
hazir; yaz $E/server/lib/obligation-queue.mjs 'row.date <= note.item.date' 'row.date < note.item.date'; kos m4-ayni-gun
