# bakım 23 mutantlarının kırmızı NEDENİ (yalnız BakimB23 + _b23_ senaryoları; ilk kırmızının iletisi)
import sys,io,unittest,contextlib
sys.path.insert(0,"/home/user/ofis---y-netimi/.claude/worktrees/agent-a9346bb34fb5cc999/test/bagimsiz/muhasebe")
import mutasyon as M
src=open(M.MODEL,encoding="utf-8").read()
for ad,deg in M.MUTANTLAR[485:]+[m for m in M.MUTANTLAR if m[0].startswith("B41 ")]:
    try:
        tm=M.yukle(M.mutant_kaynak(src,deg)); L=unittest.defaultTestLoader; s=unittest.TestSuite()
        s.addTests(L.loadTestsFromTestCase(tm.BakimB23))
        for t in L.getTestCaseNames(tm.ElleSenaryolar):
            if "_b23_" in t or t.startswith(("test_s58","test_s69","test_s121")): s.addTest(tm.ElleSenaryolar(t))
        with contextlib.redirect_stderr(io.StringIO()), contextlib.redirect_stdout(io.StringIO()):
            r=unittest.TextTestRunner(stream=io.StringIO(),verbosity=0).run(s)
        k=r.failures+r.errors
        ilet=[l for l in k[0][1].splitlines() if l and not l.startswith((" ","Traceback"))][0][:150] if k else "SAĞ (bu dilimde)"
        print(f"{ad[:62]:<62} | {len(k)} | {', '.join(x[0].id().split('.')[-1][5:25] for x in k[:3])} | {ilet}")
    except Exception as e: print(ad[:62],"| HATA",type(e).__name__,str(e)[:150])
M.yukle(src)
