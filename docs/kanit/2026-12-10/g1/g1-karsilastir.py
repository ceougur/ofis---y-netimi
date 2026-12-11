# G1 matris karşılaştırması: python3 -I g1-karsilastir.py <klasör> — her sınıf × TZ için taban / v251 / öneri (ya da 'sen') okumalarını alan alan yan yana yazar ve
# 'Ana Defter tarafı' (hesap mizanı özetleri, yevmiye, Hesap 120, Mutabakat) ile 'cari tarafı' alanlarının taban ↔ son eşitliğini söyler.
import json, os, sys
d = sys.argv[1]
son = sys.argv[2] if len(sys.argv) > 2 else "oneri"
def load(ad, z):
    p = os.path.join(d, f"matris-{ad}-{z}.txt")
    out, cur = {}, None
    for line in open(p, encoding="utf-8"):
        if line.startswith("== "):
            cur = line.split()[3]
        elif line.startswith("{") and cur:
            out[cur] = json.loads(line)
    return out
ANA = ["yevmiyeOzet", "yevmiyeSatir", "mutabakat"]
CARI = ["ekstreAcilis", "ekstreYilAcilis", "acilisGunu", "kartBakiye", "bakiye", "planKarti", "planKartiOdenen", "cariListesi", "alacakYaslandirma", "acikFaturalar", "taksitTahsilat"]
for z in ["UTC", "Europe-Istanbul"]:
    t, v, o = load("taban", z), load("v251", z), load(son, z)
    for f in t:
        print(f"### {f} · {z}")
        for to in ["2026-06-30", "2026-11-30", "2026-12-31"]:
            for k in ["cari", "hesap120", "hesapMizaniOzet"]:
                a, b, c = t[f][to][k], v.get(f, {}).get(to, {}).get(k), o[f][to][k]
                print(f"  {to} {k}: taban={a} v251={b} {son}={c}{'' if a == c else '  <-- taban≠' + son}")
        for k in ANA + CARI:
            a, b, c = t[f].get(k), v.get(f, {}).get(k), o[f].get(k)
            print(f"  {k}: taban={a} v251={b} {son}={c}{'' if a == c else '  <-- taban≠' + son}")
        ana_ayni = all(t[f][to][k] == o[f][to][k] for to in ["2026-06-30", "2026-11-30", "2026-12-31"] for k in ["hesap120", "hesapMizaniOzet"]) and all(t[f].get(k) == o[f].get(k) for k in ANA)
        print(f"  ANA DEFTER taban = {son}: {ana_ayni}")
