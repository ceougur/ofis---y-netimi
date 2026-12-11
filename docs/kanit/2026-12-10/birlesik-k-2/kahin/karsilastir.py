import json, os, sys
# Kullanım: karsilastir.py <taban klasörü> <yeni klasörü> — senaryo başına program değerleri ve fark listesi karşılaştırılır.
a, b = sys.argv[1], sys.argv[2]
def load(d, suffix):
    out = {}
    for f in os.listdir(d):
        if f.endswith(suffix):
            try:
                out[f[: -len(suffix)]] = json.load(open(os.path.join(d, f)))
            except Exception as e:
                out[f[: -len(suffix)]] = {"_okunamadi": str(e)}
    return out
def flat(v, p=""):
    if isinstance(v, dict):
        r = {}
        for k, x in v.items():
            r.update(flat(x, p + "/" + str(k)))
        return r
    if isinstance(v, list):
        r = {}
        for i, x in enumerate(v):
            r.update(flat(x, p + "[" + str(i) + "]"))
        return r
    return {p: v}
pa, pb = load(a, ".program.json"), load(b, ".program.json")
fa, fb = load(a, ".fark.json"), load(b, ".fark.json")
print("senaryo (program):", len(pa), "/", len(pb), "· yalnız tabanda:", sorted(set(pa) - set(pb)), "· yalnız yenide:", sorted(set(pb) - set(pa)))
degisen = 0
for s in sorted(set(pa) & set(pb)):
    x, y = flat(pa[s]), flat(pb[s])
    keys = sorted(set(x) | set(y))
    diff = [k for k in keys if x.get(k, "<yok>") != y.get(k, "<yok>")]
    if diff:
        degisen += 1
        print("PROGRAM DEĞİŞTİ", s, len(diff), "anahtar")
        for k in diff[:12]:
            print("   ", k, "taban", json.dumps(x.get(k, "<yok>"), ensure_ascii=False)[:150], "→ yeni", json.dumps(y.get(k, "<yok>"), ensure_ascii=False)[:150])
print("program değeri değişen senaryo:", degisen)
fd = 0
def keyset(f):
    return sorted((it.get("anahtar"), json.dumps(it.get("program"), ensure_ascii=False, sort_keys=True)) for it in (f.get("farklar") or []))
for s in sorted(set(fa) | set(fb)):
    ka, kb = keyset(fa.get(s, {})), keyset(fb.get(s, {}))
    if ka != kb:
        fd += 1
        print("FARK LİSTESİ DEĞİŞTİ", s, "taban", len(ka), "yeni", len(kb))
        for k in sorted(set(ka) ^ set(kb))[:10]:
            print("   ", "yalnız tabanda" if k in ka else "yalnız yenide", k[0], k[1][:150])
print("fark listesi değişen senaryo:", fd)
