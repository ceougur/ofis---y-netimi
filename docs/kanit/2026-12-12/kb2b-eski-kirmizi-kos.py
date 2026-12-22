# Eski kâhin (974436858 modeli) + bakım 21'in yeni / değişen senaryo ve testleri — yalnız bu testler (ders 7)
import sys, unittest, io
sys.path.insert(0, sys.argv[1])
import test_model as tm
adlar = [a for a in dir(tm.ElleSenaryolar) if a.startswith("test_s2") and ("_b21_" in a)] 
suite = unittest.TestSuite()
for a in sorted(adlar):
    suite.addTest(tm.ElleSenaryolar(a))
for a in sorted(x for x in dir(tm.BakimB21) if x.startswith("test_")):
    suite.addTest(tm.BakimB21(a))
r = unittest.TextTestRunner(stream=sys.stdout, verbosity=2).run(suite)
print("# tests", r.testsRun); print("# pass", r.testsRun - len(r.failures) - len(r.errors)); print("# fail", len(r.failures) + len(r.errors))
for t, e in r.failures + r.errors:
    print("KIRMIZI", t.id().split(".")[-1], "::", " | ".join(l.strip() for l in e.strip().splitlines()[-6:])[:700])
