# kullanım: elle_kos.py <kâhin klasörü (model)> [önek ...]  — senaryolar yeni klasörden, model verilen klasörden
import sys, os, traceback
kl, onek = sys.argv[1], tuple(sys.argv[2:])
YENI = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a25905c41f220ee19/test/bagimsiz/muhasebe"
sys.path.insert(0, kl)
import model as M
assert os.path.dirname(os.path.abspath(M.__file__)) == os.path.abspath(kl)
sys.path.insert(0, YENI)
import senaryolar_elle as E
from test_model import yol_al
n = kir = 0
for s in E.SENARYOLAR:
    if onek and not s["ad"].startswith(onek): continue
    for et in M.dal_etiketleri(s):
        n += 1; f = []
        try:
            r = M.kos(dict(s, dil=M.DIL, **E.TANIM), M.Kurallar.etiketten(et))
            for y, b in s["elle"][et].items():
                g = yol_al(r, y, b)
                if g != b: f.append((y, b, g))
        except Exception as h:
            f.append(("HATA", type(h).__name__, str(h)[:200]))
        if f: kir += 1
        print(("KIRMIZI " if f else "yeşil   ") + s["ad"], et, *(f"\n     {y}: beklenen {b} bulunan {g}" for y, b, g in f)) if (f or onek) else None
print("# senaryo", n, "kirmizi", kir)
sys.exit(1 if kir else 0)
