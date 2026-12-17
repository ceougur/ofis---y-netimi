# dk-p345f — alan düzeyi: f'nin devirli≠devirsiz alanları d'de de var mı (2027 fark27 ve 2028 fark28); python3 -I alan.py <önek> <tz>
import json, sys
O = "/root/destek-ortam/dk-p345f/out/"
on, z = sys.argv[1], sys.argv[2]
f, d, e = (json.load(open(f"{O}{on}-{v}-{z}.json")) for v in "fde")
for yil, k in (("2027", "fark27"), ("2028", "fark28")):
    for kod, ff in f.get(k, {}).items():
        dd = d.get(k, {}).get(kod, {})
        yeni = sorted(set(ff) - set(dd))
        print(f"{yil} {kod}: f alanları {sorted(ff)} | d alanları {sorted(dd)} | YALNIZ f: {yeni}")
for x in ("ozet27", "ozet28", "kartOzet"):
    pass
def oz(r, y): return r[f"hucre{y}"] if False else None
print("özet27 f:", json.dumps(f["ozet27"], ensure_ascii=False)[:600])
print("özet27 d:", json.dumps(d["ozet27"], ensure_ascii=False)[:600])
print("kartOzet27 f devirsiz/devirli:", f["hucre27"]["devirsiz"]["kartOzet"], f["hucre27"]["devirli"]["kartOzet"])
print("kartOzet27 d devirsiz/devirli:", d["hucre27"]["devirsiz"]["kartOzet"], d["hucre27"]["devirli"]["kartOzet"])
print("devir2 f:", json.dumps(f.get("devir2"), ensure_ascii=False)[:800])
print("devir2 d:", json.dumps(d.get("devir2"), ensure_ascii=False)[:800])
