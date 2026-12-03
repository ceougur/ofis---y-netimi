"""plan/newYear cariler ve budama listelerini SIRASIZ karşılaştırır (cariler: ad+tur anahtarlı; budama: table anahtarlı); rapor rows çoklu küme."""
import sys, glob, os, json, gzip, collections, re
KIMLIK = re.compile(r"(?:[a-z]+[-_])?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\b[a-z]+_[A-Za-z0-9]{10,}\b")
def norm(x):
    if isinstance(x, dict): return {KIMLIK.sub("<id>", k): norm(v) for k, v in x.items()}
    if isinstance(x, list): return [norm(v) for v in x]
    if isinstance(x, str): return KIMLIK.sub("<id>", x)
    return x
def yukle(y):
    for p in (y, y + ".gz"):
        if os.path.exists(p):
            return json.load(gzip.open(p, "rt", encoding="utf-8") if p.endswith(".gz") else open(p, encoding="utf-8"))
def dolas(x, yol=""):
    if isinstance(x, dict):
        if "newYear" in x and isinstance(x["newYear"], dict): yield yol, x
        for k, v in x.items(): yield from dolas(v, yol + "/" + k)
    elif isinstance(x, list):
        for i, v in enumerate(x): yield from dolas(v, f"{yol}[{i}]")
sonuc = collections.Counter(); ornek = {}; sen = collections.defaultdict(set)
for n in sys.argv[2:]:
    for tz in ("UTC", "Europe-Istanbul"):
        for p in sorted(glob.glob(f"{sys.argv[1]}/surucu-calisma-{n}/{tz}/*.program.json*")):
            ad = os.path.basename(p).split(".program.json")[0]
            a = norm(yukle(p.replace(".gz", ""))); b = norm(yukle(f"{sys.argv[1]}/surucu-yeni-{n}/{tz}/{ad}.program.json"))
            pa = dict(dolas(a)); pb = dict(dolas(b))
            for yol in sorted(set(pa) | set(pb)):
                if yol not in pa or yol not in pb: sonuc["plan yalnız birinde"] += 1; continue
                na, nb = pa[yol]["newYear"], pb[yol]["newYear"]
                ca = {(c.get("ad"), c.get("tur"), c.get("hesap")): c for c in na.get("cariler", [])}
                cb = {(c.get("ad"), c.get("tur"), c.get("hesap")): c for c in nb.get("cariler", [])}
                for k in set(ca) - set(cb): sonuc["cari yalnız çalışma dalında"] += 1; ornek.setdefault("cari yalnız çalışma dalında", (ad, tz, k))
                for k in set(cb) - set(ca): sonuc["cari yalnız yenide"] += 1; ornek.setdefault("cari yalnız yenide", (ad, tz, k))
                for k in set(ca) & set(cb):
                    for f in sorted(set(ca[k]) | set(cb[k])):
                        if json.dumps(ca[k].get(f), sort_keys=True) != json.dumps(cb[k].get(f), sort_keys=True):
                            sonuc[f"cari alanı farklı: {f}"] += 1; sen[f"cari alanı farklı: {f}"].add(ad); ornek.setdefault(f"cari alanı farklı: {f}", (ad, tz, k, str(ca[k].get(f))[:150], str(cb[k].get(f))[:150]))
                ba = {x.get("table"): x for x in na.get("budama", [])}; bb = {x.get("table"): x for x in nb.get("budama", [])}
                for k in set(bb) - set(ba): sonuc[f"budama tablosu yalnız yenide: {k}"] += 1
                for k in set(ba) - set(bb): sonuc[f"budama tablosu yalnız çalışmada: {k}"] += 1
                for k in set(ba) & set(bb):
                    for f in sorted(set(ba[k]) | set(bb[k])):
                        if ba[k].get(f) != bb[k].get(f):
                            sonuc[f"budama alanı farklı: {k}.{f}"] += 1; ornek.setdefault(f"budama alanı farklı: {k}.{f}", (ad, tz, ba[k].get(f), bb[k].get(f)))
                for f in sorted(set(na) | set(nb)):
                    if f in ("cariler", "budama"): continue
                    if json.dumps(na.get(f), sort_keys=True) != json.dumps(nb.get(f), sort_keys=True):
                        sonuc[f"newYear alanı farklı: {f}"] += 1; sen[f"newYear alanı farklı: {f}"].add(ad); ornek.setdefault(f"newYear alanı farklı: {f}", (ad, tz, str(na.get(f))[:150], str(nb.get(f))[:150]))
for k, c in sonuc.most_common(): print(c, k, "|", sorted(sen.get(k, [])), "|", ornek.get(k))
