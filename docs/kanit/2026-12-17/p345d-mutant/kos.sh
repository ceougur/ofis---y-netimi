#!/bin/bash
# Kullanım: kos.sh <mutant-adı>  — mut kopyasına uygular, test dosyasını UTC'de koşar, geri alır
M=/root/destek-ortam/p345d/mut
cd $M || exit 1
ad=$1
python3 -I - "$ad" <<'PY' || exit 3
import sys; sys.path.insert(0,'/root/destek-ortam/p345d/mutant')
exec(open('/root/destek-ortam/p345d/mutant/tanim.py').read())
f,a,b=M[sys.argv[1]]
p='/root/destek-ortam/p345d/mut/'+f; s=open(p).read()
assert s.count(a)==1, ('eşleşme', s.count(a)); open(p,'w').write(s.replace(a,b))
PY
TZ=UTC TMPDIR=/root/destek-ortam/p345d/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 1200 bash /root/destek-ortam/yuk-kilit.sh node --test test/devir-p4a-yaslandirma-253.test.mjs > /root/destek-ortam/p345d/mutant/$ad.out 2>&1
echo "$ad çıkış $?"
git -C $M checkout -- server/lib/obligation-queue.mjs server/lib/receivable-aging.mjs server/routes/accounts.mjs server/lib/devir/plan.mjs
git -C $M status -s | grep -v node_modules
grep -E "^# (tests|pass|fail|cancelled|skipped)" /root/destek-ortam/p345d/mutant/$ad.out
grep -E "^not ok|^    not ok|^  not ok" /root/destek-ortam/p345d/mutant/$ad.out | cut -c1-200
