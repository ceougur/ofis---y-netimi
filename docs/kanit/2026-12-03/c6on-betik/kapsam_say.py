"""Ç6-ÖN: kâhinin dal A mali raporları (bilanço / gelir tablosu / değerleme) ↔ programın okuduğu ve sürücünün karşılaştırdığı raporlar.
Kullanım: kapsam_say.py <depo kökü> <çıktı TZ klasörü>. Kâhin tarafında yalnız rapor ADI ve türü okunur (beklenen dosyası; kâhin kodu okunmaz)."""
import json, glob, os, sys, collections

KOK, D = sys.argv[1], sys.argv[2]


def tur(r):
    if not isinstance(r, dict):
        return None
    if "aktif" in r and "pasif" in r:
        return "bilanco"
    if "kalemler" in r:
        return "gelir_tablosu"
    if "urunler" in r or "degerleme" in r:
        return "degerleme"
    return None


kahin = collections.Counter()
karsi = collections.Counter()
neden = collections.Counter()
ornek = collections.defaultdict(list)
for f in sorted(glob.glob(os.path.join(D, "*.program.json"))):
    ad = os.path.basename(f).split(".program.json")[0]
    B = json.load(open(os.path.join(KOK, "test/bagimsiz/muhasebe/senaryolar/beklenen", ad + ".json"), encoding="utf-8"))
    P = json.load(open(f, encoding="utf-8"))
    F = json.load(open(os.path.join(D, ad + ".fark.json"), encoding="utf-8"))
    kr = B["dallar"]["A"]["raporlar"]
    pr = P.get("raporlar") or {}
    fr = F.get("raporlar") or {}
    bekleyen = [x for x in P.get("olaylar") or [] if x.get("durum") == "bekleyen"]
    for rad, r in kr.items():
        t = tur(r)
        if not t:
            continue
        kahin[t] += 1
        satir = [x for x in (fr.get(rad) or {}).get("satirlar") or [] if str(x.get("alan", "")).startswith(("gt_", "bil_", "deg_"))]
        if satir:
            karsi[t] += 1
            continue
        p = pr.get(rad)
        if p is None:
            n = "programda rapor yok (devirden sonra: 'bekleyen' olay var)" if bekleyen else "programda rapor yok (bekleyen olay YOK)"
        elif p.get("tur") == "bekleyen" or p.get("durum") == "bekleyen":
            n = "rapor 'bekleyen' (devirden sonra)"
        elif "mali" not in p:
            n = "rapor var, mali okunmadı (" + str(p.get("tur")) + ")"
        else:
            n = "mali okundu ama satır yok"
        neden[(t, n)] += 1
        if len(ornek[(t, n)]) < 4:
            ornek[(t, n)].append(f"{ad}:{rad}")
print(f"[{os.path.basename(D)}] kâhin dal A mali raporu {dict(kahin)}; karşılaştırılan {dict(karsi)}")
for k, v in sorted(neden.items()):
    print(f"  karşılaştırılmayan {k[0]} ×{v}: {k[1]} — örnek {', '.join(ornek[k])}")
