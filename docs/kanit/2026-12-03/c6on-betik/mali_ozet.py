"""Kullanım: mali_ozet.py <fark.json ya da klasör> [--hepsi] — mali satırlarının (gt_/bil_/deg_/mali_) sınıf sayıları ve AYNI olmayanlar."""
import json, sys, os, glob, collections
yol = sys.argv[1]
hepsi = "--hepsi" in sys.argv
dosyalar = sorted(glob.glob(os.path.join(yol, "**", "*.fark.json"), recursive=True)) if os.path.isdir(yol) else [yol]
say = collections.Counter()
alan_say = collections.Counter()
for f in dosyalar:
    d = json.load(open(f, encoding="utf-8"))
    for ad, r in (d.get("raporlar") or {}).items():
        for x in r.get("satirlar") or []:
            if not str(x.get("alan", "")).startswith(("gt_", "bil_", "deg_", "mali_")):
                continue
            say[x["sinif"]] += 1
            alan_say[(x["alan"], x["sinif"])] += 1
            if x["sinif"] != "AYNI" or hepsi:
                print(f"{d['senaryo']} [{d.get('tz')}] {ad} {x['alan']}:{x['anahtar']} program {json.dumps(x.get('program'), ensure_ascii=False)} · kâhin {json.dumps(x.get('kahin'), ensure_ascii=False)} → {x['sinif']}  {str(x.get('aciklama', ''))[:160]}")
print("SINIF", dict(say))
print("ALAN×SINIF", sorted(alan_say.items()))
