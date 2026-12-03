"""Ç6-ÖN: kök 'ozet' farkı (yeni − taban) = yeni fark.json'daki mali satırların sınıf sayısı mı. Kullanım: ozet_delta.py <taban klasör> <yeni klasör>"""
import json, sys, glob, os, collections

T, Y = sys.argv[1], sys.argv[2]
MALI = ("gt_", "bil_", "deg_", "mali_")
top = tutan = 0
for f in sorted(glob.glob(os.path.join(Y, "*.fark.json"))):
    a = json.load(open(os.path.join(T, os.path.basename(f)), encoding="utf-8"))
    b = json.load(open(f, encoding="utf-8"))
    say = collections.Counter()
    for r in (b.get("raporlar") or {}).values():
        for x in r.get("satirlar") or []:
            if str(x.get("alan", "")).startswith(MALI):
                say[x["sinif"]] += 1
    oa, ob = a.get("ozet") or {}, b.get("ozet") or {}
    delta = {k: ob.get(k, 0) - oa.get(k, 0) for k in set(oa) | set(ob) if ob.get(k, 0) != oa.get(k, 0)}
    top += 1
    if delta == {k: v for k, v in say.items() if v}:
        tutan += 1
    else:
        print("UYUŞMAZ", os.path.basename(f), delta, dict(say))
print(f"ÖZET FARKI = MALİ SATIR SAYISI: {tutan} / {top}")
