# DAR KONTROL P1 — hücre matrisinin üç kodda yan yana dökümü (c030d1351 / t253-p1e-taban / t253-p1e).
# Kullanım: python3 -I karsilastir.py <c030.json> <taban.json> <p1e.json> [alan,alan...]
import json, sys
a, b, c = (json.load(open(p))["cells"] for p in sys.argv[1:4])
fields = (sys.argv[4].split(",") if len(sys.argv) > 4 else ["kartToplamDB", "kartOdenen", "kartKalan", "F", "D", "iade", "bakiye", "gecikmis"])
def v(x, k):
    if not isinstance(x, dict):
        return str(x)[:60]
    return json.dumps(x.get(k), ensure_ascii=False)
for name in sorted(set(a) | set(b) | set(c)):
    row = []
    diff = False
    for k in fields:
        va, vb, vc = v(a.get(name), k), v(b.get(name), k), v(c.get(name), k)
        if va != vc or vb != vc:
            diff = True
        row.append(f"{k}={va}|{vb}|{vc}" if (va != vc or vb != vc) else f"{k}={vc}")
    print(("* " if diff else "  ") + name + " :: " + " ".join(row))
