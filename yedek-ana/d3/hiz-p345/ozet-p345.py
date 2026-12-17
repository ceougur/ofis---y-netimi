# P345 ailesi hız kabulü — ABBA özeti (ana oturum, 17.12.2026). Bütçeler hiz-p345.sh başlığında koşudan ÖNCE yazıldı. Yalnız okur.
import json, os, statistics as st
D = os.path.dirname(os.path.abspath(__file__))
FARK_OLABILIR = ("alacakYaslandirma", "takvim", "nakitAkisi", "cariListesi", "cariKarti", "kaliciDevirRaporu")
def yukle(tur):
    r = {}
    for f in sorted(os.listdir(D)):
        if f.startswith(tur + "-") and f.endswith(".json"):
            _, i, ad = f[:-5].split("-"); r[(ad, int(i))] = json.load(open(os.path.join(D, f), encoding="utf-8"))
    return r
def med(o):
    if isinstance(o, dict):
        for k in ("medyan", "ms"):
            v = o.get(k)
            if isinstance(v, (int, float)): return v
            if isinstance(v, list) and v and all(isinstance(x, (int, float)) for x in v): return st.median(v)
    if isinstance(o, (int, float)): return o
    return None
for tur in ("k8", "p4b"):
    R = yukle(tur); T = [v for (a, i), v in R.items() if a == "taban"]; Y = [v for (a, i), v in R.items() if a == "yeni"]
    print(f"== {tur}: taban {len(T)} koşu, yeni {len(Y)} koşu")
    keys = list(T[0]["olcum"].keys())
    kotu = 0
    for k in keys:
        tv = [med(x["olcum"].get(k)) for x in T]; yv = [med(x["olcum"].get(k)) for x in Y]
        if None in tv or None in yv: print(f"{k:38s} ölçülemedi {tv} {yv}"); continue
        t, y = st.mean(tv), st.mean(yv)
        devirli = k.startswith("devirli") or k.startswith("onIzleme") or k in ("kuruKosu", "takas", "devir")
        pay = 300 if (tur == "p4b" and not k.startswith("devirsiz") and not k.startswith("acilis")) else 50
        ok = y <= t * 1.10 or y <= t + pay
        ikiSira = all(b > a * 1.10 + 0 and b > a + pay for a in tv for b in yv)
        oz = ""
        if tur == "p4b":
            ts = {x["olcum"][k].get("ozet") for x in T if isinstance(x["olcum"].get(k), dict)}; ys = {x["olcum"][k].get("ozet") for x in Y if isinstance(x["olcum"].get(k), dict)}
            ayni = ts == ys
            bek = "FARKLI OLABİLİR" if (k.startswith("devirli") and any(s in k for s in FARK_OLABILIR)) else "AYNI"
            oz = f" · özet {'AYNI' if ayni else 'FARKLI'} (beklenen {bek})" + ("" if ayni or bek != "AYNI" else " ← İNCELE")
        if not ok: kotu += 1
        print(f"{k:38s} {t:10.1f} {y:10.1f} {y/t if t else 0:6.2f} {'İÇİNDE' if ok else ('AŞTI (iki sırada da)' if ikiSira else 'AŞTI (tek sırada)')}{oz}")
    print(f"-- {tur}: bütçe dışı {kotu}")
