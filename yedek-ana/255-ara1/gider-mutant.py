import sys
p="/root/destek-ortam/ana-yk/ek-tmp/eski-gider/server/lib/expense-payment.mjs"; s=open("/root/destek-ortam/ana-yk/ek-tmp/eski-gider/ep.asil",encoding="utf-8").read()
m={"m1":("return received ? Math.min(left + received, Math.max(left, payMinor - before.open)) : left;","return left;"),
   "m2":("Math.min(left + received, Math.max(left, payMinor - before.open))","Math.min(left + received, payMinor)"),
   "m3":("before.received - payableAt(accountId, date).received","before.received"),
   "m4":('item.side === "payable" && item.kind !== "payment"','item.side === "payable" && item.kind === "entry"')}[sys.argv[1]]
assert s.count(m[0])==1,(s.count(m[0])); open(p,"w",encoding="utf-8").write(s.replace(*m))
