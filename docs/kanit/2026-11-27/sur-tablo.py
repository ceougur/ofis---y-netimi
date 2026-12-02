import glob, json, os, sys
from collections import Counter, defaultdict
kok = sys.argv[1]
devirli = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sur-devirli.txt")).read().split(",")
S = ("AYNI", "U", "P", "K", "R", "SUSMA", "OLCULEMEDI", "SINIFLANMADI")
top = Counter()
satir = []
kim = defaultdict(lambda: [set(), 0])
redsay = Counter()
for ad in devirli:
    hucre = {}
    for tz in ("UTC", "Europe-Istanbul"):
        f = os.path.join(kok, tz, ad + ".fark.json")
        d = json.load(open(f, encoding="utf-8"))
        c = Counter()
        for k, r in d["raporlar"].items():
            if r.get("tur") == "devir":
                for x in r["satirlar"]:
                    for s_ in str(x["sinif"]).split("/"):
                        c[s_] += 1
        dr = [r for r in d["redler"] if r["tur"] == "devir"]
        for r in dr:
            redsay[(tz, r["sonuc"])] += 1
        bek = d.get("bekleyen_olay", 0)
        for x in d["uygulanamayan"]:
            if x.get("durum") == "bekleyen" and tz == "UTC":
                kim[x.get("kimlik")][0].add(ad)
                kim[x.get("kimlik")][1] += 1
        diger = Counter()
        for k, r in d["raporlar"].items():
            if r.get("tur") != "devir":
                for x in r["satirlar"]:
                    if x["sinif"] not in ("AYNI", "U"):
                        diger[x["sinif"]] += 1
        hucre[tz] = (c, dr, bek, diger)
        top.update({tz + ":" + k: v for k, v in c.items()})
    c, dr, bek, diger = hucre["UTC"]
    ci = hucre["Europe-Istanbul"][0]
    ayni_tz = "aynı" if c == ci else f"FARKLI {dict(ci)}"
    reds = " ".join(f"#{r['no']}:{(r.get('kahin') or {}).get('kod', 'kabul')}↔{(r.get('program') or {}).get('kod') or 'kabul'}={r['sonuc']}" for r in dr)
    satir.append(f"| {ad} | " + " | ".join(str(c.get(s_, 0)) for s_ in S) + f" | {reds or '—'} | {bek} | {ayni_tz} |" + (f" öncesi: {dict(diger)}" if diger else ""))
print("| Senaryo | " + " | ".join(S) + " | Devir reddi (kâhin ↔ program) | Bekleyen olay | İstanbul |")
print("|---" * (len(S) + 4) + "|")
print("\n".join(satir))
print("\nTOPLAM:", dict(top))
print("RED:", dict(redsay))
print("\nBEKLEYEN kimlik → senaryo / olay (UTC):")
for k, v in sorted(kim.items()):
    print(f"- {k}: {len(v[0])} senaryo, {v[1]} olay")
