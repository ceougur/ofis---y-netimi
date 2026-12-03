"""Ç6-ÖN: sürücü mutantının fark.json'ları ↔ asıl sürücünün fark.json'ları (mali satırlar). Kullanım: mutant_kars.py <asıl klasör> <mutant klasör>
YAKALANDI: mutantta SINIFLANMADI > 0 ya da P / K / R sayısı arttı (kos başarısız sayar) ya da kapsam satırı (mali_kapsam) çıktı."""
import json, sys, glob, os, collections

A, Mu = sys.argv[1], sys.argv[2]
MALI = ("gt_", "bil_", "deg_", "mali_")


def say(klasor):
    c = collections.Counter()
    satir = {}
    for f in sorted(glob.glob(os.path.join(klasor, "*.fark.json"))):
        d = json.load(open(f, encoding="utf-8"))
        for ad, r in (d.get("raporlar") or {}).items():
            for x in r.get("satirlar") or []:
                if str(x.get("alan", "")).startswith(MALI):
                    c[x["sinif"]] += 1
                    satir[(os.path.basename(f), ad, x["alan"], str(x["anahtar"]))] = x["sinif"]
    return c, satir


ca, sa = say(A)
cm, sm = say(Mu)
eksik = len(glob.glob(os.path.join(A, "*.fark.json"))) - len(glob.glob(os.path.join(Mu, "*.fark.json")))
degisen = [(k, sa.get(k), sm.get(k)) for k in set(sa) | set(sm) if sa.get(k) != sm.get(k)]
kirmizi = sum(cm[s] for s in ("SINIFLANMADI", "P", "K", "R")) - sum(ca[s] for s in ("SINIFLANMADI", "P", "K", "R"))
kapsam = sum(1 for k, _, s in degisen if k[2] == "mali_kapsam")
hukum = "YAKALANDI" if (cm["SINIFLANMADI"] > 0 or kirmizi > 0 or eksik) else "YAŞADI"
print(f"{os.path.basename(Mu.rstrip('/'))}: {hukum} — mutant {dict(cm)} · asıl {dict(ca)} · sınıfı değişen satır {len(degisen)} · kırmızı artışı {kirmizi} · kapsam satırı {kapsam} · eksik fark dosyası {eksik}")
for k, x, y in sorted(degisen, key=str)[:6]:
    print(f"   {k[0].split('.')[0]} {k[1]} {k[2]}:{k[3]} {x} → {y}")
