#!/bin/bash
B=/root/destek-ortam/dk2-fatura; M=$B/mutant; S=/home/user/ofis---y-netimi/.claude/worktrees/agent-a5aafe7053240823e; export TMPDIR=$B/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9; cd $M
kos(){ timeout -k 5 80 node --no-warnings --test test/duzenle-korunur-254.test.mjs > $B/mut-$1.txt 2>&1; echo "$1 çıkış $? $(grep -E '^(# |ℹ )(tests|pass|fail)' $B/mut-$1.txt | tr '\n' ' ')"; cp $S/server/routes/invoices.mjs server/routes/invoices.mjs; cp $S/server/routes/cheques.mjs server/routes/cheques.mjs; }
deg(){ python3 -I - "$@" <<'P'
import sys
f,a,b=sys.argv[1:]; s=open(f,encoding="utf8").read(); assert s.count(a)==1,(s.count(a),a); open(f,"w",encoding="utf8").write(s.replace(a,b))
P
}
kos M0-mutantsiz
deg server/routes/invoices.mjs 'const before = keepCheques?.get(item.id) || null;' 'const before = [...(keepCheques?.values() || [])][payment.cheques.indexOf(item)] || null;' && kos M1-sirayla-esle
deg server/routes/cheques.mjs 'const unchanged = Boolean(given && previous' 'const unchanged = Boolean(store.get("SELECT 1 AS x FROM bank_accounts WHERE id = ? AND status = '"'passive'"'", given || "") && given && previous' && kos M2-yalniz-pasif
deg server/routes/invoices.mjs 'price !== previous.price && Math.abs(card - previous.price) < 0.005 ? price : 0' 'price !== previous.price && Math.abs(card - previous.price) < 5 ? price : 0' && kos M3-kart-farki-5TL
