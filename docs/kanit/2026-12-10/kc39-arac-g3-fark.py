"""G3 farkı: iki g3dump çıktısını karşılaştırır (değişen / yeni / kalkan beklenen, SUS'a dönen / SUS'tan çıkan).
Kullanım: python3 -I g3fark.py <eski.json> <yeni.json>"""
import sys, json

E = json.load(open(sys.argv[1], encoding="utf-8"))
Y = json.load(open(sys.argv[2], encoding="utf-8"))
say = {"degisen": 0, "yeni": 0, "kalkan": 0}
for ad in sorted(set(E) | set(Y)):
    e, y = E.get(ad), Y.get(ad)
    if e is None:
        print("YENİ SENARYO", ad, "(denetim %d, belirsiz %d)" % (len((y or {}).get("d", {})), len((y or {}).get("bel", []))), (y or {}).get("hata", ""))
        continue
    if y is None:
        print("KALKAN SENARYO", ad); continue
    if "hata" in e or "hata" in y:
        print("HATA", ad, "eski:", e.get("hata", "-"), "| yeni:", y.get("hata", "-")); continue
    ed, yd = e["d"], y["d"]
    sat = []
    for k in sorted(set(ed) | set(yd)):
        if k not in ed:
            sat.append("  yeni beklenen   %s = %s" % (k, yd[k])); say["yeni"] += 1
        elif k not in yd:
            sat.append("  kalkan beklenen %s (eski %s)" % (k, ed[k])); say["kalkan"] += 1
        elif ed[k] != yd[k]:
            sat.append("  değişen         %s: %s -> %s" % (k, ed[k], yd[k])); say["degisen"] += 1
    eb = set(b[:90] for b in e["bel"]); yb = set(b[:90] for b in y["bel"])
    for b in sorted(yb - eb):
        sat.append("  SUS'a dönen: " + b)
    for b in sorted(eb - yb):
        sat.append("  SUS'tan çıkan: " + b)
    if sat:
        print("==", ad)
        for s in sat[:40]:
            print(s)
        if len(sat) > 40:
            print("  … +%d satır" % (len(sat) - 40))
print("TOPLAM", say)
