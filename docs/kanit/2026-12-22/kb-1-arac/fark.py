#!/usr/bin/env python3
"""İki model.py'nin bütün senaryolardaki çıktısını karşılaştırır. python3 -I fark.py <eski model> <yeni model> <kural> <senaryo klasörü>; çıkış 0 = fark yok, 1 = fark var (dökülür)."""
import copy, glob, importlib.util, json, os, sys
def yukle(p, ad):
    s = importlib.util.spec_from_file_location(ad, p); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
E, Y = yukle(sys.argv[1], "eski"), yukle(sys.argv[2], "yeni")
sen_say = anahtar = fark = hata = 0
for p in sorted(glob.glob(os.path.join(sys.argv[4], "*.json"))):
    sen = json.load(open(p, encoding="utf-8"))
    if "adimlar" not in sen: continue
    sen_say += 1
    c = []
    for M in (E, Y):
        try: r = M.Model(copy.deepcopy(sen), 0, sys.argv[3]).kos(); c.append((r["denetimler"], r["belirsiz"]))
        except Exception as h: c.append((repr(h), None))
    (a, ab), (b, bb) = c
    if ab is None or bb is None:
        if a != b or ab != bb: hata += 1; print(os.path.basename(p), "ÇÖKME", str(a)[:120], "|", str(b)[:120])
        else: hata += 1; print(os.path.basename(p), "İKİSİ DE ÇÖKTÜ", a[:120])
        continue
    anahtar += len(b)
    f = [(k, a[k]["b"] if k in a else "YOK", b[k]["b"] if k in b else "YOK") for k in sorted(set(a) | set(b)) if (a.get(k) or {}).get("b", "YOK") != (b.get(k) or {}).get("b", "YOK")]
    et = sum(1 for k in set(a) & set(b) if a[k] != b[k] and a[k]["b"] == b[k]["b"])
    fark += len(f)
    if f or et or ab != bb:
        print("%s: %d değer, %d etiket / açıklama, belirsiz %d -> %d" % (os.path.basename(p), len(f), et, len(ab), len(bb)))
        for x in f: print("    %s  %s -> %s" % x)
print("# kural %s senaryo %d anahtar %d fark %d hata %d" % (sys.argv[3], sen_say, anahtar, fark, hata))
sys.exit(1 if fark or hata else 0)
