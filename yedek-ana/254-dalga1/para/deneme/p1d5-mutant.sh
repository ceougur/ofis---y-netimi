#!/bin/bash
# p1d5-mutant.sh <mutant…> — D5 + P1 EKİ'nin kasıtlı bozmaları (küçük kopyada); her biri iki kalıcı testte koşar. Beklenen: KIRMIZI. "eski-p1": P1 EKİ'siz kod (D5'li), "eski-d5": D5'siz.
K=/root/destek-ortam/ana-yk/d5-mut; S=/root/destek-ortam/ana-yk/para254-d5; O=/root/destek-ortam/ana-yk/para254-tmp/d1; OZ=$O/p1d5-mutant.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul
mkdir -p $K $O/tmp-mut || exit 1; [ -e $K/package.json ] || { (cd $S && git archive HEAD | tar -x -C $K --exclude='docs/kanit') && ln -sfn /home/user/ofis---y-netimi/node_modules $K/node_modules; }
for m in "$@"; do
  for f in server/lib/obligation-queue.mjs server/routes/plans.mjs server/routes/invoices.mjs test/d5-iade-son-taksit-254.test.mjs test/p1-ikinci-kesim-254.test.mjs test/fixtures/para-254-ortak.mjs; do cp $S/$f $K/$f; done
  python3 -I - $K $m <<'PY' || { echo "$m UYGULANAMADI" | tee -a $OZ; continue; }
import io,sys
k,m=sys.argv[1:3]; Q="/server/lib/obligation-queue.mjs"; P="/server/routes/plans.mjs"; I="/server/routes/invoices.mjs"
M={
"d5-devral":(Q,"let capped = trimless(prepaid);","let capped = prepaid;"),
"d5-bos":(Q,"let capped = trimless(prepaid);","let capped = null;"),
"d5-kirpma-kalir":(Q,"{ advance: value.advance, trim: 0 }","{ advance: value.advance, trim: value.trim }"),
"p1-kilitte-atla":(P,"    const covered = covering.reduce(","    if (kept.size || leftOf.pend?.()) return [];\n    const covered = covering.reduce("),
"p1-bekleyensiz":(P," - (pending.get(plan.id) || 0) - share"," - share"),
"p1-paysiz":(P," - (pending.get(plan.id) || 0) - share"," - (pending.get(plan.id) || 0)"),
"p1-korunan-gorunen":(P,"open ? Math.min(left, [","open ? Math.min(Infinity, ["),
"p1-kesileni-say":(I,"if (!done[planId]) out.set(planId","out.set(planId"),
"p1-paylassiz-cagri":(I,"{ keep: keptIds, keepShare: keptCovers }","{ keep: keptIds }"),
}
f,a,b=M[m]; s=io.open(k+f,encoding="utf-8").read(); assert s.count(a)==1,(m,s.count(a)); io.open(k+f,"w",encoding="utf-8").write(s.replace(a,b))
PY
  (cd $K && TMPDIR=$O/tmp-mut bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 400 node --test --test-concurrency=1 --test-reporter=tap test/d5-iade-son-taksit-254.test.mjs test/p1-ikinci-kesim-254.test.mjs > $O/mut-$m.out 2>&1); k=$?
  echo "$m çıkış $k · $(grep -aE '^\s+not ok ' $O/mut-$m.out | grep -oE '\([A-Z0-9]+\)' | tr '\n' ' ')" | tee -a $OZ
done
