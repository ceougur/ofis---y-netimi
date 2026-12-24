import sys, io, unittest, contextlib
K="/home/user/ofis---y-netimi/.claude/worktrees/agent-a25905c41f220ee19/test/bagimsiz/muhasebe"
sys.path.insert(0,K)
import mutasyon as m
src=open(m.MODEL,encoding="utf-8").read()
for a,d in m.MUTANTLAR: m.mutant_kaynak(src,d)
sec=[(a,d) for a,d in m.MUTANTLAR if a.startswith(tuple(sys.argv[1:]) or ("B25F","B26","B132g","B23H "))]
def kos(src):
    tm=m.yukle(src); L=unittest.defaultTestLoader; S=unittest.TestSuite()
    for sin in (tm.BakimB25,tm.BakimB26,tm.ElleSenaryolar):
        for t in L.loadTestsFromTestCase(sin):
            ad=t.id().split(".")[-1]
            if sin is tm.BakimB26 or "gider" in ad or ad.startswith(("test_gp","test_s228")): S.addTest(t)
    with contextlib.redirect_stdout(io.StringIO()),contextlib.redirect_stderr(io.StringIO()):
        r=unittest.TextTestRunner(stream=io.StringIO(),verbosity=0).run(S)
    return r.testsRun,[(t.id().split(".")[-1],[x for x in h.strip().split("\n") if "Error" in x][-1][:170]) for t,h in r.failures+r.errors]
n,k=kos(src); print("temel",n,len(k)); sag=0
assert n and not k
for a,d in sec:
    n,k=kos(m.mutant_kaynak(src,d)); sag+=not k
    print(("ÖLDÜ " if k else "SAĞ  ")+a,f"({len(k)}/{n})"); [print("     ",x,"→",y) for x,y in k[:4]]
print("# tests",len(sec)); print("# pass",len(sec)-sag); print("# fail",sag); sys.exit(1 if sag else 0)
