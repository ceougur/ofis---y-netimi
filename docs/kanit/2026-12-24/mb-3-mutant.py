# bakım 25: yeni mutantların ve çapası değişen eski mutantların kırmızı NEDENİ (BakimB25 + değişen / yeni elle senaryolar + ilgili eski sınıflar)
import sys,io,unittest,contextlib,os
sys.path.insert(0,os.path.join(os.getcwd(),"test/bagimsiz/muhasebe"))
import mutasyon as M
from concurrent.futures import ProcessPoolExecutor
ESKI=("N14 M2 B","B08 R5","B101 Q4","B118g","B132","B134","B135b","B154 ","B179 ","B196","B197","B198","B23H")
src=open(M.MODEL,encoding="utf-8").read()
SEC=("_b25_","test_s67","test_s127","test_s150","test_s159","test_s160","test_s01_","test_s02_","test_s04_","test_s06_","test_s220","test_s30_","test_s49_","test_s229_","test_s26","test_gp","test_s228")
def bir(m,tam=False):
    ad,deg=m
    tm=M.yukle(M.mutant_kaynak(src,deg)); L=unittest.defaultTestLoader; s=unittest.TestSuite()
    if ad.startswith("B25") or ad=="temel":
        s.addTests(L.loadTestsFromTestCase(tm.BakimB25))
        for t in L.getTestCaseNames(tm.ElleSenaryolar):
            if any(x in t for x in SEC): s.addTest(tm.ElleSenaryolar(t))
    else:
        for k in (tm.OlayMaddeleri,tm.Bakim13,tm.BakimKD3,tm.BakimB16,tm.BakimB20,tm.BakimB21,tm.BakimB23,tm.BakimB25,tm.ElleSenaryolar): s.addTests(L.loadTestsFromTestCase(k))
    with contextlib.redirect_stderr(io.StringIO()), contextlib.redirect_stdout(io.StringIO()):
        r=unittest.TextTestRunner(stream=io.StringIO(),verbosity=0).run(s)
    k=r.failures+r.errors
    ilet=[l for l in k[0][1].splitlines() if l and not l.startswith((" ","Traceback"))][0][:210] if k else "SAĞ KALDI"
    return ad,len(k),r.testsRun,", ".join(x[0].id().split(".")[-1][5:33] for x in k[:4]),ilet
if __name__=="__main__":
    sec=[m for m in M.MUTANTLAR if m[0].startswith("B25") or m[0].startswith(ESKI)]
    if len(sys.argv)>1: sec=[m for m in M.MUTANTLAR if m[0].startswith(tuple(sys.argv[1:]))]
    t=bir(("temel",[])); print(t); sag=0
    with ProcessPoolExecutor(2) as h:
        for ad,k,n,adlar,ilet in h.map(bir,sec):
            sag+=not k; print(f"{ad[:80]} | {k}/{n} | {adlar} | {ilet}",flush=True)
    print(f"# tests {len(sec)}\n# pass {len(sec)-sag}\n# fail {sag}\n# cancelled 0\n# skipped 0"); sys.exit(1 if sag or t[1] else 0)
