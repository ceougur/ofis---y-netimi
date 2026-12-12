# 2.5.3 Dalga 0 hız kabulü — ABBA özeti (ana oturum, 12.12.2026). Bütçeler hiz-d3.sh başlığında koşudan ÖNCE yazıldı (ders 47 / 53).
# Kullanım: python3 -I ozet-hiz.py  (bu klasörde; k8-*.json ve p4b-*.json okunur). Yalnız okur, yazmaz.
import json, os, statistics as st

D = os.path.dirname(os.path.abspath(__file__))


def yukle(tur):
    r = {}
    for f in sorted(os.listdir(D)):
        if f.startswith(tur + "-") and f.endswith(".json"):
            _, i, ad = f[:-5].split("-")
            r[f"{ad[0].upper()}{i}"] = json.load(open(os.path.join(D, f), encoding="utf-8"))
    return r


def ort(xs):
    xs = [x for x in xs if isinstance(x, (int, float))]
    return st.mean(xs) if xs else None


def satir(ad, t, y, notu):
    if t is None or y is None:
        return f"{ad:34s} {'?':>10s} {'?':>10s} {'':>8s}  {notu}"
    oran = (y / t) if t else float("inf")
    return f"{ad:34s} {t:10.1f} {y:10.1f} {oran:8.2f}  {notu}"


print("== K8 (P0) — medyan ms; TABAN = taban koşularının ortalaması, YENİ = yeni koşularının ortalaması")
K = yukle("k8")
print("koşular:", {k: (v.get("gecerli"), v.get("yukBasta")) for k, v in K.items()})
T = [k for k in K if k[0] == "T"]; Y = [k for k in K if k[0] == "Y"]
BUT = {"acilisIsaretli": 16182 * 1.10, "kilitIleri": 5010 * 1.10, "kilitKaldir": 5000, "kilitYenidenKoy": 5000}
print(f"{'ölçüm':34s} {'TABAN':>10s} {'YENİ':>10s} {'Y/T':>8s}  hüküm")
for k in K[Y[0]]["olcum"]:
    t = ort([K[a]["olcum"][k]["medyan"] for a in T]); y = ort([K[a]["olcum"][k]["medyan"] for a in Y])
    yd = max(K[a]["olcum"][k].get("olayDongusuEnCokMs") or 0 for a in Y)
    if k in BUT:
        h = f"bütçe ≤ {BUT[k]:.0f} → {'İÇİNDE' if y <= BUT[k] else 'AŞTI'}"
        if k == "kilitIleri":
            h += f"; döngü en çok {yd:.0f} ms (≤ 1.000 → {'İÇİNDE' if yd <= 1000 else 'AŞTI'})"
    elif k == "acilisBos":
        h = "bir kerelik; bütçe yok"
    else:
        h = "±%10 → " + ("İÇİNDE" if y <= t * 1.10 else "KÖTÜLEŞTİ (iki sırada da mı? aşağıda)")
    print(satir(k, t, y, h + f" · yeni döngü en çok {yd:.0f} ms"))

print()
print("== P4b / P3a — medyan ms; yanıt özeti (sha) TABAN ↔ YENİ")
P = yukle("p4b")
print("koşular:", {k: (v.get("gecerli"), v.get("yukBasta")) for k, v in P.items()})
T = [k for k in P if k[0] == "T"]; Y = [k for k in P if k[0] == "Y"]
FARKLI = {"devirli-acikFaturalar", "devirli-stokOzetBuYil", "devirli-stokDegerleme", "devirli-kaliciDevirRaporu"}
OLABILIR = {"devirli-nakitAkisi"}
ADIM = {"onIzleme1", "kuruKosu", "onIzleme2", "takas", "acilisDevirsiz", "acilisDevirli"}
print(f"{'ölçüm':34s} {'TABAN':>10s} {'YENİ':>10s} {'Y/T':>8s}  hüküm")
for k in P[Y[0]]["olcum"]:
    def deger(a):
        o = P[a]["olcum"].get(k, {})
        return o.get("medyan", (o.get("ms") or [None])[0])
    t = ort([deger(a) for a in T]); y = ort([deger(a) for a in Y])
    ozT = {P[a]["olcum"].get(k, {}).get("ozet") for a in T}; ozY = {P[a]["olcum"].get(k, {}).get("ozet") for a in Y}
    if k == "devirli-acikFaturalar":
        h = f"bütçe ≤ TABAN + 300 → {'İÇİNDE' if y <= t + 300 else 'AŞTI'}"
    elif k in ADIM:
        h = "±%10 → " + ("İÇİNDE" if y <= t * 1.10 else "KÖTÜLEŞTİ")
    elif t is not None and y is not None:
        h = "±%10 / ≤ +50 ms → " + ("İÇİNDE" if (y <= t * 1.10 or y - t <= 50) else "KÖTÜLEŞTİ")
    else:
        h = "?"
    if None not in ozT | ozY and ozT and ozY:
        ayni = ozT == ozY and len(ozT) == 1
        bek = "FARKLI" if k in FARKLI else ("FARKLI OLABİLİR" if k in OLABILIR else ("—" if "Pdf" in k or "Xlsx" in k else "AYNI"))
        gercek = "AYNI" if ayni else ("FARKLI" if not (ozT & ozY) else f"KARIŞIK T{sorted(ozT)} Y{sorted(ozY)}")
        uy = "uyuyor" if (bek == gercek or bek == "FARKLI OLABİLİR" or bek == "—") else "UYUŞMUYOR"
        h += f" · özet beklenen {bek}, gerçek {gercek} ({uy})"
    print(satir(k, t, y, h))
for a in sorted(P):
    print(a, "taslak", P[a].get("taslak"), "mahsup", P[a].get("mahsup"), "devirli hareketsiz cari", P[a].get("devirliCariler", {}).get("zero"))
