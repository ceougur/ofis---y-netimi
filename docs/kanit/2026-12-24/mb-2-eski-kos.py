# Eski kâhin (ff0b53021 modeli) + yeni testler / senaryolar: yalnız bakım 24'ün senaryoları ve BakimB24
import sys, unittest
sys.path.insert(0, sys.argv[1])
import test_model as T
s = unittest.TestSuite()
for c in (T.ElleSenaryolar, T.BakimB24):
    for t in unittest.defaultTestLoader.loadTestsFromTestCase(c):
        if c is T.BakimB24 or "_b24_" in t._testMethodName: s.addTest(t)
r = unittest.TextTestRunner(verbosity=0, stream=open("/dev/null", "w")).run(s)
kir = {t._testMethodName: e.strip().splitlines()[-1][:230] for t, e in r.failures + r.errors}
for t in sorted(kir): print("KIRMIZI", t, "|", kir[t])
print(f"# tests {r.testsRun}\n# pass {r.testsRun-len(kir)}\n# fail {len(kir)}\n# skipped {len(r.skipped)}")
sys.exit(1 if kir else 0)
