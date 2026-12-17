# dk-p345c (dk-p345d: OUT ortam değişkeni eklendi) — senaryo çıktılarının özeti: her dosyanın devirli ≠ devirsiz farkları + yeni ↔ eski karşılaştırma. Kullanım: python3 -I ozet.py <önek> (ör. s1)
import json, sys, os
d = os.environ.get("OUT") or os.path.dirname(os.path.abspath(__file__))
on = sys.argv[1]
veri = {}
for v in ["yeni", "eski"]:
    for z in ["utc", "ist"]:
        p = os.path.join(d, f"{on}-{v}-{z}.json")
        if os.path.exists(p):
            veri[(v, z)] = json.load(open(p))
for (v, z), x in veri.items():
    bad = [l for l in x["log"]["devirli"] + x["log"]["devirsiz"] if l[1] >= 300]
    print(f"== {v} {z}: devirli≠devirsiz fark sayısı {len(x['fark'])}; reddedilen adım {bad}")
    for k, f in x["fark"].items():
        print("  ", k, json.dumps(f, ensure_ascii=False))
# yeni ↔ eski: devirli dosyanın her carisi
for z in ["utc", "ist"]:
    a, b = veri.get(("yeni", z)), veri.get(("eski", z))
    if not a or not b:
        continue
    print(f"== yeni ↔ eski devirli ({z})")
    for ad in ["once", "son"]:
        for k in a[ad]["devirli"]["cari"]:
            for n in ["cari"]:
                if a[ad]["devirli"][n][k] != b[ad]["devirli"][n][k]:
                    print("  ", ad, k, n, "yeni", a[ad]["devirli"][n][k], "eski", b[ad]["devirli"][n][k])
            for n in ["nakit", "takvim"]:
                x1 = [r for r in a[ad]["devirli"][n] if r.startswith(k + " ")]
                x2 = [r for r in b[ad]["devirli"][n] if r.startswith(k + " ")]
                if x1 != x2:
                    print("  ", ad, k, n, "yeni", x1, "eski", x2)
            if a[ad]["devirli"]["kartlar"].get(k) != b[ad]["devirli"]["kartlar"].get(k):
                print("  ", ad, k, "kart", "yeni", a[ad]["devirli"]["kartlar"].get(k), "eski", b[ad]["devirli"]["kartlar"].get(k))
        if a[ad]["devirli"]["geciken"] != b[ad]["devirli"]["geciken"]:
            print("  ", ad, "geciken yeni", a[ad]["devirli"]["geciken"], "eski", b[ad]["devirli"]["geciken"])
        if a[ad]["devirli"]["mizan"] != b[ad]["devirli"]["mizan"]:
            print("  ", ad, "mizan yeni", a[ad]["devirli"]["mizan"], "eski", b[ad]["devirli"]["mizan"])
        if a[ad]["devirsiz"] != b[ad]["devirsiz"]:
            print("  ", ad, "DEVİRSİZ yeni ≠ eski!")
