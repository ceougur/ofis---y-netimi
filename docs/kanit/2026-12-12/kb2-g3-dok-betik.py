"""Bakım 20 G3 dökümü (1. adım): bir kâhin klasöründeki bütün elle senaryoları ve rastgele tohumları koşar, her senaryo × dal çıktısını yaprak yollarına açıp JSON'a yazar.
Kullanım: python3 -I -B g3_dok.py <kâhin klasörü> <çıktı.json> [tohum ...]"""
import sys, copy, json
sys.path.insert(0, sys.argv[1])
import model as M, senaryolar_elle as E, uretici as U

out_yol = sys.argv[2]
tohumlar = [int(x) for x in sys.argv[3:]]


def ac(x, yol, d):
    if isinstance(x, dict):
        if not x:
            d[yol] = "{}"
        for k, v in x.items():
            ac(v, f"{yol}/{k}", d)
    elif isinstance(x, (list, tuple)):
        if not x:
            d[yol] = "[]"
        for i, v in enumerate(x):
            ac(v, f"{yol}/{i}", d)
    else:
        d[yol] = x


def kos(s, kur=None):
    try:
        r = M.kos(s, kur) if kur is not None else M.kos(s)
    except Exception as e:
        return {"__SUS__": f"{type(e).__name__}: {str(e)[:200]}"}
    d = {}
    ac(r, "", d)
    return d


sonuc = {}
for s in E.SENARYOLAR:
    x = dict(s)
    x.update(copy.deepcopy(E.TANIM))
    for et in M.dal_etiketleri(x):
        sonuc[f"elle:{s['ad']}:{et}"] = kos(x, M.Kurallar.etiketten(et))
for t in tohumlar:
    s = U.uret(t)
    sonuc[f"rastgele:{t}"] = kos(s)
    sonuc[f"rastgele-devirsiz:{t}"] = kos(U.devirsiz(s))
with open(out_yol, "w", encoding="utf-8") as f:
    json.dump(sonuc, f, ensure_ascii=False, sort_keys=True, default=str)
print(f"{len(sonuc)} koşu yazıldı → {out_yol}")
