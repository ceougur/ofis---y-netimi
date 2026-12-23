#!/bin/bash
# DK4: K7'nin dişi — mutant yalnız $D/mutant kopyasında
D=/root/destek-ortam/dk4-cek; Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-ab194a0e8aa162be5; M=$D/mutant
C=server/routes/cheques.mjs; I=server/routes/invoices.mjs
kos(){ ad=$1; dosya=$2; eski=$3; yeni=$4
  cp $Y/$C $M/$C; cp $Y/$I $M/$I
  python3 -I - "$M/$dosya" "$eski" "$yeni" <<'P' || { echo "$ad UYGULANMADI"; return; }
import sys
p,a,b=sys.argv[1:]; s=open(p,encoding='utf8').read()
if s.count(a)!=1: print('adet',s.count(a)); sys.exit(1)
open(p,'w',encoding='utf8').write(s.replace(a,b))
P
  cd $M; timeout -k 5 100 node --test test/duzenle-korunur-254.test.mjs test/cheques-overview.test.mjs > $D/mut-$ad.log 2>&1; echo "$ad çıkış $? $(grep -E '^. (tests|pass|fail) ' $D/mut-$ad.log | tr '\n' ' ') $(grep -oE '✖ \[K[0-9]\]' $D/mut-$ad.log | sort -u | tr '\n' ' ')"
}
kos temel $C 'if (newNo) assertUnique(newNo, id);' 'if (newNo) assertUnique(newNo,  id);'
kos banka $C 'newNo: same("instrument", "serialNo", "bank")' 'newNo: same("instrument", "serialNo")'
kos tur $C 'newNo: same("instrument", "serialNo", "bank")' 'newNo: same("serialNo", "bank")'
kos yalnizDuzenle $I 'if (writtenCheques.length) cheques()' 'if (edit && writtenCheques.length) cheques()'
kos yalnizSatis $I 'if (writtenCheques.length) cheques()' 'if (doc.kind !== "purchase" && writtenCheques.length) cheques()'
kos tekSatir $I 'keepCheques?.delete(item.id); // eski' '// eski'
kos sonSatir $C 'for (const { id, newNo } of created) if' 'for (const { id, newNo } of created.slice(0, 1)) if'
