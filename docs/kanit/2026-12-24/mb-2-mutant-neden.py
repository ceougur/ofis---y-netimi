# Bakım 24 mutantları × yalnız bakım 24 (ve B236b için bakım 23) testleri: kırmızının NEDENİ (ders 38). Dar dilim; hüküm mutasyon.py koşusundadır.
import sys, unittest
sys.path.insert(0, sys.argv[1])
import mutasyon as X
src = open(sys.argv[1] + "/model.py", encoding="utf-8").read()
sag = 0
for ad, deg in [m for m in X.MUTANTLAR if m[0].startswith(("B24A ", "B24A2", "B24B ", "B24C ", "B24C2", "B24D ", "B24E ", "B24F ", "B236b"))]:
    s2 = src
    for a, b in deg:
        assert a in s2, ad
        s2 = s2.replace(a, b)
    T = X.yukle(s2)
    s = unittest.TestSuite()
    for c in (T.ElleSenaryolar, T.BakimB23, T.BakimB24):
        for t in unittest.defaultTestLoader.loadTestsFromTestCase(c):
            if c is not T.ElleSenaryolar or "_b24_" in t._testMethodName or "_s219_" in t._testMethodName: s.addTest(t)
    r = unittest.TextTestRunner(verbosity=0, stream=open("/dev/null", "w")).run(s)
    kir = [(t._testMethodName, " ".join(e.strip().split("\n")[-1].split())[:260]) for t, e in r.failures + r.errors]
    sag += not kir
    print(f"{'ÖLDÜ' if kir else 'SAĞ'} {ad} ({len(kir)}/{r.testsRun})")
    for k in kir[:4]: print("   ", *k, sep=" | ")
X.yukle(src)
sys.exit(1 if sag else 0)
