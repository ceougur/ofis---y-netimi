# kc40: G1 (§19 Y7-1) — engel adımları (donem_kilitle, kontrol) arasındaki her bölümde adımları tarihe göre KARARLI sıralar (cari_ac önde); anlamı değiştirmez (para tarih sırasıyla işlenir; aynı cari içinde sıra korunur).
import json, sys, collections
for p in sys.argv[1:]:
    s = json.load(open(p, encoding="utf-8"), object_pairs_hook=collections.OrderedDict)
    yeni, bolum = [], []
    def bosalt():
        bolum.sort(key=lambda a: (0 if a["islem"] == "cari_ac" else 1, "" if a["islem"] == "cari_ac" else (a.get("tarih") or s["bugun"])))
        yeni.extend(bolum); bolum.clear()
    for a in s["adimlar"]:
        if a["islem"] in ("donem_kilitle", "kontrol"):
            bosalt(); yeni.append(a)
        else:
            bolum.append(a)
    bosalt()
    s["adimlar"] = yeni
    open(p, "w", encoding="utf-8").write(json.dumps(s, ensure_ascii=False, indent=1) + "\n")
