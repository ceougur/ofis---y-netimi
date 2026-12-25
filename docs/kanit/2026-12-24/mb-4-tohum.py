import sys; sys.path.insert(0,sys.argv[1]); import model as M, uretici as U
for t in U.TOHUMLAR:
    out=[]; e=M.Model._gider_A
    M.Model._gider_A=staticmethod(lambda d,c,ta,P,kid=None:(lambda A:(out.append((ta,c,P,A)),A)[1])(e(d,c,ta,P,kid)))
    M.kos(U.uret(t),M.Kurallar.etiketten("A")); M.Model._gider_A=staticmethod(e)
    for x in out: print(t,*x)
