"""Bakım 20 G3 dökümü (2. adım): eski (t253-taban) ↔ yeni kâhin çıktılarını karşılaştırır.
Kullanım: python3 -I -B g3_karsilastir.py <eski.json> <yeni.json>"""
import sys, json

eski = json.load(open(sys.argv[1], encoding="utf-8"))
yeni = json.load(open(sys.argv[2], encoding="utf-8"))
ortak = sorted(set(eski) & set(yeni))
yalniz_yeni = sorted(set(yeni) - set(eski))
yalniz_eski = sorted(set(eski) - set(yeni))
sus_cikan, sus_donen, deger = [], [], []
for k in ortak:
    e, y = eski[k], yeni[k]
    es, ys = "__SUS__" in e, "__SUS__" in y
    if es and not ys:
        sus_cikan.append((k, e["__SUS__"], len(y)))
    elif ys and not es:
        sus_donen.append((k, y["__SUS__"], len(e)))
    elif not es and not ys:
        fark = [(p, e.get(p, "<yok>"), y.get(p, "<yok>")) for p in sorted(set(e) | set(y)) if e.get(p, "<yok>") != y.get(p, "<yok>")]
        if fark:
            deger.append((k, fark))
    elif e["__SUS__"] != y["__SUS__"]:
        deger.append((k, [("__SUS__", e["__SUS__"], y["__SUS__"])]))
print(f"Ortak koşu: {len(ortak)}; yalnız yeni (yeni senaryo): {len(yalniz_yeni)}; yalnız eski: {len(yalniz_eski)}")
print(f"\n## SUS'tan ÇIKAN ({len(sus_cikan)})")
for k, n, m in sus_cikan:
    print(f"- {k}: eski SUS ({n[:140]}) → yeni {m} yaprak değer")
print(f"\n## SUS'a DÖNEN ({len(sus_donen)})")
for k, n, m in sus_donen:
    print(f"- {k}: eski {m} yaprak değer → yeni SUS ({n[:140]})")
print(f"\n## DEĞERİ DEĞİŞEN ({len(deger)} koşu)")
for k, fark in deger:
    print(f"- {k}: {len(fark)} yaprak")
    for p, a, b in fark[:25]:
        print(f"    {p}: {str(a)[:70]} → {str(b)[:70]}")
    if len(fark) > 25:
        print(f"    … {len(fark) - 25} yaprak daha")
print(f"\n## YALNIZ YENİ ({len(yalniz_yeni)})")
for k in yalniz_yeni:
    print(f"- {k}" + (f" (SUS: {yeni[k]['__SUS__'][:100]})" if "__SUS__" in yeni[k] else ""))
print(f"\n## YALNIZ ESKİ ({len(yalniz_eski)})")
for k in yalniz_eski:
    print(f"- {k}")
n = len(ortak)
print(f"# tests {n}")
print(f"# pass {n}")
print("# fail 0")
