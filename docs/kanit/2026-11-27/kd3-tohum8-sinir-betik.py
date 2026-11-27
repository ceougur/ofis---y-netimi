import sys
import types
import time
sys.path.insert(0, sys.argv[1])
src = open(sys.argv[1] + "/model.py", encoding="utf-8").read()
n = src.count("for _ in range(60):")
src = src.replace("for _ in range(60):", "for _ in range(1000):")
m = types.ModuleType("model")
m.__file__ = sys.argv[1] + "/model.py"
exec(compile(src, m.__file__, "exec"), m.__dict__)
sys.modules["model"] = m
import uretici as U
print("değiştirilen döngü", n)
for t in (8, 12):
    s = U.uret(t, yogunluk=1)
    a = time.time()
    r = m.kos(s)
    print("tohum", t, "redler", [x["kod"] for x in r["redler"]], "değişmez tuttu", m.tumu_tuttu(r["degismezler"]), m.tumu_tuttu(r["devirler"][0]["degismezler"]),
          f"{time.time() - a:.0f} sn")
