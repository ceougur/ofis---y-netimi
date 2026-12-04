"""kc35: muhasebe kâhininin bir elle senaryosundaki rapor değerini gösterir. python3 -I muh-goster.py <muhasebe klasörü> <senaryo adı> <rapor yolu öneki>..."""
import copy
import json
import sys

sys.path.insert(0, sys.argv[1])
import model as M  # noqa: E402
import senaryolar_elle as E  # noqa: E402

s = next(x for x in E.SENARYOLAR if x["ad"] == sys.argv[2])
x = dict(s)
x.update(copy.deepcopy(E.TANIM))
r = M.kos(x)
for on in sys.argv[3:]:
    if on == "redler":
        print("redler", json.dumps(r["redler"], ensure_ascii=False))
        continue
    ad, _, yol = on.partition("/")
    v = r["raporlar"].get(ad)
    for p in [y for y in yol.split("/") if y]:
        v = v.get(p) if isinstance(v, dict) else v
    print(on, json.dumps(v, ensure_ascii=False, indent=None)[:3000])
