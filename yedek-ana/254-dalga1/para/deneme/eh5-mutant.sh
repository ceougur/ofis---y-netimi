#!/bin/bash
# eh5-mutant.sh <mutant…> — 2.5.4 EH-5 (eksi kasayla devir) kasıtlı bozmaları; KOPYA=<git worktree, etiketleri gören>. Beklenen: hepsi KIRMIZI. Özet para254-tmp/eh5-mutant.txt
K=${KOPYA:?}; OZ=/root/destek-ortam/ana-yk/para254-tmp/eh5-mutant.txt; export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul; mkdir -p $K/tmp
for m in "$@"; do
  git -C $K checkout -q -f || exit 1
  python3 -I - $K $m <<'PY' || { echo "$m UYGULANAMADI" | tee -a $OZ; continue; }
import io,sys
k,m=sys.argv[1:3]; L="/server/lib/"
M={
"yon-ters":(L+"general-ledger.mjs",'row.kind === "in" ? [moneyOf(row), OPENING_GL] : [OPENING_GL, moneyOf(row)]','[moneyOf(row), OPENING_GL]'),
"gidere-duser":(L+"general-ledger.mjs",'    if (Number(row.isOpening) === 1) {\n      const [debit','    if (row.kind === "in" && Number(row.isOpening) === 1) {\n      const [debit'),
"karsilik-isaretsiz":(L+"ledger-opening.mjs","CASE kind WHEN 'in' THEN 1 ELSE -1 END * ",""),
"acilis-yalniz-giris":(L+"cash-opening.mjs",'(row.kind !== "in" && row.kind !== "out")','row.kind !== "in"'),
"tarih-yalniz-giris":(L+"cash-opening.mjs","AS d FROM cash_entries WHERE is_opening = 1 AND (method","AS d FROM cash_entries WHERE is_opening = 1 AND kind = 'in' AND (method"),
"tutar-isaretsiz":(L+"cash-opening.mjs",'(row.kind === "out" ? -1 : 1) * roundMoney(row.amount)','roundMoney(row.amount)'),
"ret-sirasi":("/server/routes/cash.mjs","    if (current < 0 && !sameAmount) refuseCarried();\n",""),
}
f,a,b=M[m]; s=io.open(k+f,encoding="utf-8").read(); assert s.count(a)==1,(m,s.count(a)); io.open(k+f,"w",encoding="utf-8").write(s.replace(a,b))
PY
  (cd $K && TMPDIR=$K/tmp bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 300 node --test --test-reporter=tap test/eksi-kasa-devir-254.test.mjs > $K/tmp/mut-$m.out 2>&1); k=$?
  echo "$m çıkış $k · $(grep -aE '^\s+not ok ' $K/tmp/mut-$m.out | cut -c1-80 | sed 's/^ *not ok [0-9]* - //' | tr '\n' '|')" | tee -a $OZ
done
git -C $K checkout -q -f
