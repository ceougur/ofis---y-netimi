#!/usr/bin/env python3
"""İki modeli HER olaydan sonra karşılaştırır (2.5.8, ikinci göz).

  python3 -I karsilastir.py --tohum 1-5 --dizi 1000 --islem 60     # rastgele: tohum t, dizi i → üretici tohumu t*100000+i
  python3 -I karsilastir.py --senaryolar                           # elle senaryolar + içlerindeki elle beklenen
  python3 -I karsilastir.py --dosya s.json                         # tek dosya, her fark
model.py ve uretici.py yalnız ÇALIŞTIRILIR (komut satırındaki gibi), içe aktarılıp değiştirilmez.
"""
import argparse
import collections
import glob
import io
import json
import os
import sys
import tempfile

BURASI = os.path.dirname(os.path.abspath(__file__))
KOK = os.path.normpath(os.path.join(BURASI, "../../../.."))
SIP = os.path.join(KOK, "test/bagimsiz/siparis")
sys.dont_write_bytecode = True
sys.path.insert(0, BURASI)
import ikinci_model  # noqa: E402

_kod = {}


def kos(betik, *arg):
    """Betiği komut satırındaki gibi, aynı süreçte koşar; çıktısını döndürür."""
    if betik not in _kod:
        with open(betik, encoding="utf-8") as d:
            _kod[betik] = compile(d.read(), betik, "exec")
    eski_argv, eski_out, sys.argv, sys.stdout = sys.argv, sys.stdout, [betik, *arg], io.StringIO()
    try:
        try:
            exec(_kod[betik], {"__name__": "__main__", "__file__": betik})
        except SystemExit as e:
            if e.code:
                raise RuntimeError(f"{betik} çıkış {e.code}")
        return sys.stdout.getvalue()
    finally:
        sys.argv, sys.stdout = eski_argv, eski_out


def birinci(olaylar, model=None):
    with tempfile.NamedTemporaryFile("w", suffix=".json", encoding="utf-8", delete=False) as d:
        json.dump({"ad": "x", "olaylar": olaylar}, d, ensure_ascii=False)
    try:
        return json.loads(kos(model or os.path.join(SIP, "model.py"), d.name))
    finally:
        os.unlink(d.name)


SAYAC = collections.Counter()


def farklar(a, b, yol=()):
    """a: ilk model, b: ikinci. null / sus karşılaştırılmaz ama sayılır."""
    if isinstance(a, dict) and "sus" in a:
        SAYAC["susulan bölüm: " + a["sus"]] += 1
        a = {k: v for k, v in a.items() if k != "sus"}  # carinin borcu dağıtım susulsa da bellidir; yine karşılaştırılır
        if not a:
            return
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b), key=str):
            if yol == ("sipariste",):  # OLAYLAR.md §3: listede olmayan ürün 0'dır
                yield from farklar(a.get(k, "0"), b.get(k, "0"), yol + (k,))
            elif k not in a or k not in b:
                yield yol + (k,), a.get(k, "<yok>"), b.get(k, "<yok>")
            else:
                yield from farklar(a[k], b[k], yol + (k,))
    elif isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b):
            yield yol, a, b
        for i, (x, y) in enumerate(zip(a, b)):
            yield from farklar(x, y, yol + (i,))
    elif a is None and b is not None:
        SAYAC["null ilk model"] += 1
    elif b is None and a is not None:
        SAYAC["null ikinci model"] += 1
    else:
        SAYAC["karşılaştırılan değer"] += 1
        if a != b:
            yield yol, a, b


def karsilastir(olaylar, model=None):
    """[(sıra, tür, yol, ilk, ikinci, belirsiz)]"""
    A, B = birinci(olaylar, model), list(ikinci_model.yurut(olaylar))
    if len(A) != len(B):
        return [(0, "uzunluk", (), len(A), len(B), [])]
    cikti = []
    for x, y in zip(A, B):
        SAYAC["olay"] += 1
        SAYAC["sonuc " + x["sonuc"]] += 1
        if x["sonuc"] == "sus":
            SAYAC["sus olay"] += 1
        elif x["sonuc"] != y["sonuc"]:
            cikti.append((x["sira"], "sonuc", (x["olay"],), [x["sonuc"], x["nedenler"]], [y["sonuc"], y["nedenler"]], y["belirsiz"]))
        elif sorted(x["nedenler"]) != sorted(y["nedenler"]):
            cikti.append((x["sira"], "neden", (x["olay"],), x["nedenler"], y["nedenler"], y["belirsiz"]))
        cikti += [(x["sira"], "durum", p, i, j, y["belirsiz"]) for p, i, j in farklar(x["durum"], y["durum"])]
    return cikti


def sinif(f):
    p = f[2]
    ad = p[0] if f[1] != "durum" else ".".join(str(k) for i, k in enumerate(p) if not isinstance(k, int) and i != 1)
    return f"{f[1]}:{ad}"


def kucult(olaylar, hedef, model=None):
    """Aynı sınıftan fark kaldığı sürece olay çıkarır. Çıkarma diziyi bozarsa (hata) o olay kalır."""
    def var(d):
        try:
            return any(sinif(f) == hedef for f in karsilastir(d, model))
        except Exception:  # eksik kayda dayanan olay: bu olay çıkarılamaz
            return False
    adim = max(1, len(olaylar) // 2)
    while True:
        i, degisti = 0, False
        while i < len(olaylar):
            d = olaylar[:i] + olaylar[i + adim:]
            if d and var(d):
                olaylar, degisti = d, True
            else:
                i += adim
        if adim == 1 and not degisti:
            return olaylar
        adim = max(1, adim // 2)


def dokum(etiket, olaylar, bulunan, ornek):
    for f in bulunan:
        SAYAC["FARK"] += 1
        ornek.setdefault(sinif(f), [0, etiket, olaylar, f])[0] += 1


def ana():
    p = argparse.ArgumentParser()
    p.add_argument("--tohum", default="1-5")
    p.add_argument("--dizi", type=int, default=1000)
    p.add_argument("--islem", type=int, default=60)
    p.add_argument("--senaryolar", action="store_true")
    p.add_argument("--dosya")
    p.add_argument("--ek", action="store_true", help="ek_diziler.json: üreticinin kurmadığı hâller")
    p.add_argument("--devirsiz", action="store_true")
    p.add_argument("--kucult", action="store_true")
    p.add_argument("--model")
    a = p.parse_args()
    ornek = {}
    if a.dosya:
        o = json.load(open(a.dosya, encoding="utf-8"))["olaylar"]
        for f in karsilastir(o, a.model):
            print(f)
        return 0
    if a.ek:
        for ad, o in json.load(open(os.path.join(BURASI, "ek_diziler.json"), encoding="utf-8")).items():
            print("--", ad)
            try:
                x, y, f = birinci(o, a.model), list(ikinci_model.yurut(o)), karsilastir(o, a.model)
            except Exception as h:
                print("   ilk model durdu:", type(h).__name__, h)
                continue
            for q, w in zip(x, y):
                if q["sonuc"] == "sus" or q["sonuc"] != "kabul" and q["olay"] == o[-1]["olay"]:
                    print("  ", q["sira"], q["olay"], "ilk:", q["sonuc"], q["nedenler"], "· ikinci:", w["sonuc"], w["nedenler"])
            print("   ilk   ", json.dumps(x[-1]["durum"].get("faturalar"), ensure_ascii=False), json.dumps(x[-1]["durum"].get("cariler"), ensure_ascii=False))
            print("   ikinci", json.dumps(y[-1]["durum"].get("faturalar"), ensure_ascii=False), json.dumps(y[-1]["durum"].get("cariler"), ensure_ascii=False))
            print("   fark", len(f), f[:3])
        return 0
    if a.senaryolar:
        for y in sorted(glob.glob(os.path.join(SIP, "senaryolar", "*.json"))):
            o = json.load(open(y, encoding="utf-8"))["olaylar"]
            SAYAC["dizi"] += 1
            dokum(os.path.basename(y), o, karsilastir(o, a.model), ornek)
            for x, ol in zip(ikinci_model.yurut(o), o):
                if "bekle" in ol:
                    SAYAC["elle beklenen olay"] += 1
                    b = ol["bekle"]
                    if "sonuc" in b and b["sonuc"] not in ("sus", x["sonuc"]):
                        print("ELLE", os.path.basename(y), x["sira"], b["sonuc"], x["sonuc"], x["nedenler"])
                    if "sus" in x["durum"]:
                        x["durum"] = None
                    for yol, i, j in elle(b, x["durum"], x["nedenler"]):
                        SAYAC["elle değer"] += 1
                        if i is not None and j is not None and i != j:
                            SAYAC["ELLE FARK"] += 1
                            print("ELLE", os.path.basename(y), x["sira"], yol, "elle", i, "ikinci", j)
    else:
        ilk, _, son = a.tohum.partition("-")
        for t in range(int(ilk), int(son or ilk) + 1):
            once = SAYAC["FARK"], SAYAC["olay"]
            for i in range(a.dizi):
                g = kos(os.path.join(SIP, "uretici.py"), "--tohum", str(t * 100000 + i), "--islem", str(a.islem), *(["--devirsiz"] if a.devirsiz else []))
                o = json.loads(g)
                SAYAC["dizi"] += 1
                SAYAC["üreticinin almadığı deneme"] += o.get("alinmayanOlay", 0)
                for q, v in o.get("alinmayanNeden", {}).items():
                    SAYAC["alınmadı: " + q] += v
                dokum(t * 100000 + i, o["olaylar"], karsilastir(o["olaylar"], a.model), ornek)
            print(f"tohum {t}: {a.dizi} dizi, {SAYAC['olay'] - once[1]} olay, fark {SAYAC['FARK'] - once[0]}", flush=True)
    print(dict(SAYAC))
    for k, (n, etiket, o, f) in sorted(ornek.items(), key=lambda x: -x[1][0]):
        print(f"\n== {k}  ×{n}  ilk: {etiket}\n   {f}")
        if a.kucult:
            for x in kucult(o, k, a.model):
                print("   ", json.dumps({q: v for q, v in x.items() if q != "bekle"}, ensure_ascii=False))
    return 1 if ornek else 0


def elle(b, d, neden):
    """Senaryodaki kısa yazımlı elle beklenen ↔ ikinci modelin çıktısı."""
    for k, v in b.get("teklif", {}).items():
        yield ("teklif", k), v, d["teklifler"][k]["durum"]
    for k, v in b.get("no", {}).items():
        n = {**d["teklifler"], **d["siparisler"]}[k]["no"]
        yield ("no", k), v, f"{n['yil']}/{n['sira']}"
    for k, v in b.get("siparis", {}).items():
        for s, w in v.items():
            if s == "durum":
                yield ("siparis", k), w, d["siparisler"][k]["durum"]
            else:
                r = d["siparisler"][k]["satirlar"][s]
                yield ("siparis", k, s), w, [r["miktar"], r["faturalanan"], r["taslakta"], r["kalan"]]
    for k, v in b.get("sipariste", {}).items():
        yield ("sipariste", k), v, d["sipariste"].get(k, "0")
    for ad, alan in (("cari", "borc"), ("borc", "borc"), ("avans", "avans")):
        for k, v in b.get(ad, {}).items():
            if v is None:  # elle beklenen de susuyor
                continue
            if isinstance(v, list):
                yield (ad, k), [float(q) for q in v], [None if t["kalan"] is None else float(t["kalan"]) for t in d["digerBorclar"][k]["taksitler"]]
                continue
            yer = d["cariler"][k][alan] if k in d["cariler"] else d["digerBorclar"][k]["kalan"]
            yield (ad, k), float(v), None if yer is None else float(yer)
    for k, v in b.get("fatura", {}).items():
        f = d["faturalar"].get(k) or d["digerBorclar"][k]
        for alan, w in v.items():
            t = f.get("taksitler", [])
            if alan in ("tutarlar", "kalanlar"):
                q = [x["tutar" if alan == "tutarlar" else "kalan"] for x in t]
                yield ("fatura", k, alan), [float(x) for x in w], [None if x is None else float(x) for x in q]
            elif alan == "vadeler":
                yield ("fatura", k, alan), w, [x["vade"] for x in t]
            elif alan in ("durum", "siparis"):
                yield ("fatura", k, alan), w or "-", f[alan] or "-"
            else:
                yield ("fatura", k, alan), float(w), None if f.get(alan) is None else float(f[alan])
    if "neden" in b:
        yield ("neden",), sorted([b["neden"]] if isinstance(b["neden"], str) else b["neden"]), sorted(neden)


if __name__ == "__main__":
    sys.exit(ana())
