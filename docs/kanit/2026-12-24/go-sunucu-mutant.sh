#!/bin/bash
# Para / defter kuralı mutantları: her biri ayrı kopyada uygulanır, hedef testler koşulur, dosya geri alınır.
cd /root/destek-ortam/go-sunucu/mut || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/root/destek-ortam/go-sunucu/tmp TZ=Europe/Istanbul
T="test/gider-odemesi-255.test.mjs test/gider-odemesi-toplu-255.test.mjs test/alacak-nedeni-255.test.mjs test/avans-hatirlatma-255.test.mjs"
m() { # ad dosya eski yeni
  python3 -I - "$2" "$3" "$4" <<'PY' || { echo "$1: UYGULANAMADI"; return; }
import sys
p,a,b=sys.argv[1:]
s=open(p,encoding='utf-8').read()
if s.count(a)!=1: sys.exit(f"{s.count(a)} kez")
open(p,'w',encoding='utf-8').write(s.replace(a,b))
PY
  node --test $T > /root/destek-ortam/go-sunucu/mut-$1.txt 2>&1; c=$?
  echo "$1 çıkış $c $(grep -E '^. (tests|fail|cancelled) ' /root/destek-ortam/go-sunucu/mut-$1.txt | tr '\n' ' ')"; grep -aE '^    not ok|^  ✖' /root/destek-ortam/go-sunucu/mut-$1.txt | sort -u | head -6 | cut -c1-170
  git checkout -q -- "$2"
}
E=server/lib/expense-payment.mjs; A=server/routes/accounts.mjs
m M1-gun-suzgeci-yok $E 'filter(line => line.date <= date && ' 'filter(line => '
m M2-A-yeniden-olculur $A 'expense.mode === "keep" ? Number(previous.expenseOpen) :' ''
m M3-cift-kuyrukta-kalir server/lib/expense-pairs.mjs 'if (!paired.size) return lines;' 'return lines;'
m M4-hesap-hep-77090 server/lib/general-ledger.mjs 'expenseGl(row.glReason)' 'UNCLASSIFIED_GL.creditWrite'
m M5-supheli-suzgeci-yok server/lib/bank/doubtful.mjs "NOT IN ('invoice', 'expense')" "NOT IN ('invoice')"
m M6-yaslandirma-cift-yok server/lib/receivable-aging.mjs 'if (paired.has(row.id)) {' 'if (false) {'
m M7-toplu-K-buyumez $E ' + pairRows(row.id).reduce((sum, pair) => sum + cents(pair.amount), 0)' ''
