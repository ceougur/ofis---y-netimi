#!/bin/bash
# yeni / değişen elle senaryolar + BakimB25, ESKİ model.py (ac3fc719d); her testin ilk iletisi yazılır
Y=/root/destek-ortam/mb-3/eski-yeni-test; A=/home/user/ofis---y-netimi/.claude/worktrees/agent-a5070ee30bb8b9e16/test/bagimsiz/muhasebe
mkdir -p $Y && cp $A/senaryolar_elle.py $A/test_model.py $A/uretici.py $A/uret_beklenen.py $Y/ && cp /root/destek-ortam/mb-3/eski/test/bagimsiz/muhasebe/model.py $Y/ && cd $Y || exit 9
exec python3 -I - <<'PY'
import sys,io,unittest; sys.path.insert(0,".")
import test_model as tm
SEC=("_b25_","test_s67","test_s127","test_s150","test_s159","test_s160","test_s01_","test_s02_","test_s04_","test_s06_","test_s220","test_s30_","test_s49_","test_s229_","test_s26","test_gp0","test_gp1","test_s215","test_s228")
L=unittest.defaultTestLoader; s=unittest.TestSuite(); s.addTests(L.loadTestsFromTestCase(tm.BakimB25))
for t in L.getTestCaseNames(tm.ElleSenaryolar):
    if any(x in t for x in SEC): s.addTest(tm.ElleSenaryolar(t))
adlar=[t.id().split(".")[-1] for t in s]
r=unittest.TextTestRunner(stream=io.StringIO(),verbosity=0).run(s)
k={t.id().split(".")[-1]:[l for l in i.splitlines() if l and not l.startswith((" ","Traceback"))][0][:330] for t,i in r.failures+r.errors}
for a in adlar: print("KIRMIZI" if a in k else "yeşil  ",a,"|",k.get(a,"zaten doğruydu"))
print(f"# tests {r.testsRun}\n# pass {r.testsRun-len(k)}\n# fail {len(k)}\n# cancelled 0\n# skipped 0")
sys.exit(1 if k else 0)
PY
