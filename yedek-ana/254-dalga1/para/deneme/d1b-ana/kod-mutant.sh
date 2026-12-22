#!/bin/bash
# 2.5.4 D1b — kalıcı testin dişi: her mutant ayrı ağaçta (para254-mut1 / 2), yalnız test/d1b-ocak-iadesi-devir-254.test.mjs. Kullanım: kod-mutant.sh <ağaç no> <mutant...>
M=/root/destek-ortam/ana-yk/para254-mut$1; O=/root/destek-ortam/ana-yk/para254-tmp/mut; mkdir -p $O/t$1; shift
for m in "$@"; do
  git -C $M checkout -q -- server || exit 1
  python3 -I - $M $m <<'PY' || { echo "$m UYGULANAMADI"; continue; }
import sys
M,m=sys.argv[1:]; P=M+'/server/lib/devir/plan-reader.mjs'; Q=M+'/server/lib/obligation-queue.mjs'; R=M+'/server/lib/devir/renew.mjs'
def d(p,a,b,n=1):
    s=open(p,encoding='utf-8').read(); assert s.count(a)==n,(m,s.count(a),a[:80]); open(p,'w',encoding='utf-8').write(s.replace(a,b))
if m=='bos': pass
elif m=='yalniz-kes': d(P,'add(cut, key, take);\n    add(reserved, key, take);','add(cut, key, take);')
elif m=='yalniz-ayir': d(P,'add(cut, key, take);\n    add(reserved, key, take);','add(reserved, key, take);')
elif m=='erken-donus': d(P,'if (!later.length && !returns.length) return','if (!later.length) return')
elif m=='iade-tutari': d(P,'Math.round(full.returnShares?.get(id)?.get(key) || 0)','Math.round(100 * Number((tables.invoicesOf?.get(party) || []).find(row => row.id === id)?.payable || 0))')
elif m=='ilk-iade': d(P,'of returns)','of returns.slice(0, 1))')
elif m=='kilit-suzgecsiz': d(P,'!Number(row.lockMark) && ','')
elif m=='yenile-plandan': d(R,'const wrote = before ? writtenBy(before) : null;','const wrote = before ? (before.tur === "acik-kalem" ? before.yeniHedef : "") : null;')
elif m=='yenile-kart-istisnasiz': d(R,'(link.tablo === "plans" ? "" : ','(false ? "" : ')
elif m=='yenile-yalniz-inv': d(R,'["inv", "line"].map','["inv"].map')
elif m=='yenile-hep-bos': d(R,'const wrote = before ? writtenBy(before) : null;','const wrote = before ? "" : null;')
elif m=='tumu-kapsa': d(Q,'mode === "linked" && payer?.kind === "note" && payer.line?.origin === "invoice"','payer?.kind === "note" && payer.line?.origin === "invoice"')
elif m=='ters-dahil': d(Q,'closure.reverse ? "" : idOf(closure)','idOf(closure)')
else: raise SystemExit('bilinmeyen mutant')
PY
  ( cd $M && HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TMPDIR=$O/t$(basename $M | tail -c 2) bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 150 node --test --test-reporter=spec test/d1b-ocak-iadesi-devir-254.test.mjs > $O/$m.out 2>&1; c=$?; echo "$m çıkış $c · $(grep -E '^ℹ (pass|fail)' $O/$m.out | tr '\n' ' ') · $(sed -n '/failing tests/,$p' $O/$m.out | grep -oE '✖ \([^)]*\)' | sort -u | tr '\n' ' ')" )
done
git -C $M checkout -q -- server
