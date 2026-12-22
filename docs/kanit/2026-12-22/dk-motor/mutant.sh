#!/bin/bash
# (b) mutant: kopyada server/routes/invoices.mjs değişir, kalıcı testler tek tek koşar. Kullanım: mutant.sh <kopya> <ad> [test...]
K=$1; A=$2; shift 2
G=/home/user/ofis---y-netimi/.claude/worktrees/agent-a17683e8cc5e1a1dd
cp "$G/server/routes/invoices.mjs" "$K/server/routes/invoices.mjs" || exit 1
python3 -I - "$K/server/routes/invoices.mjs" "$A" <<'PY' || exit 1
import sys
p,a=sys.argv[1:]; s=open(p,encoding='utf-8').read()
C="keptPlansOf(parseJson(row.j, {})).includes(planId) && "
M={
 "temiz":("",""),
 "M1-genis":(C,""), # carinin kuralına giren iadesi varsa HER Mevcut Borç kartı sınıfta
 "M2-sinif-yok":('    return hit ? hit.id : "";\n  }\n  // Sınıftaki kartın GÖRÜNEN','    return "";\n  }\n  // Sınıftaki kartın GÖRÜNEN'),
 "M5-kapsam-hep":('if (keptReturn) for (const planId of Object.keys(pre.coveredBy)) if ((pre.coveredBy[planId] || 0) > 0.005) keptCovers','if (keptReturn) for (const planId of store.all("SELECT id FROM plans WHERE account_id = ? AND covers_balance = 1 AND deleted_at IS NULL AND status = \'active\' AND COALESCE(invoice_id, \'\') = \'\'", pre.row.accountId).map(x => x.id)) keptCovers'),
 "M6-yalniz-son-iade":("const hit = rows.find(row =>","const hit = rows.slice(-1).find(row =>"),
 "M7-tahsilatli-kart-disarida":('if (!plan?.covers || plan.invoiceId || !plan.accountId) return "";\n    const rows','if (!plan?.covers || plan.invoiceId || !plan.accountId || store.get("SELECT 1 AS x FROM plan_entries WHERE plan_id = ? LIMIT 1", planId)) return "";\n    const rows'),
}
x,y=M[a]
if x:
    assert s.count(x)==1,(a,s.count(x)); s=s.replace(x,y)
open(p,'w',encoding='utf-8').write(s)
PY
for t in "$@"; do
  o=$(cd "$K" && HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 300 node --disable-warning=ExperimentalWarning --test --test-reporter=tap "test/$t" 2>&1); r=$?
  echo "$A | $t | çıkış $r | $(echo "$o" | grep -E '^# (tests|pass|fail) ' | tr '\n' ' ') | $(echo "$o" | grep -E '^ *not ok' | head -4 | cut -c1-170 | tr '\n' ';')"
  echo "$o" | grep -E "error: |uyuşmaz|AssertionError|no such" | head -2 | cut -c1-400
done
