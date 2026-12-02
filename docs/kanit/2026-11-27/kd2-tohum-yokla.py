import sys
sys.path.insert(0, sys.argv[1])
import uretici as U  # noqa: E402
import model as M  # noqa: E402
for t in [int(x) for x in sys.argv[2:]]:
    try:
        s = U.uret(t, yogunluk=1)
        r = M.kos(s)
        print(t, "red", [x["kod"] for x in r["redler"]], M.tumu_tuttu(r["degismezler"]), M.tumu_tuttu(r["devirler"][0]["degismezler"]))
    except AssertionError as e:
        print(t, "HATA", str(e)[:150])
