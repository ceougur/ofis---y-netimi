import json
B = "/root/destek-ortam/birlesik-k/hiz/"
e = json.load(open(B + "fark-eski.json"))
y = json.load(open(B + "fark-yeni.json"))
print("kilit geçmişi (taban):", json.dumps(e.get("kilitGecmisi"), ensure_ascii=False)[:600])
def flat(v, p=""):
    if isinstance(v, dict):
        r = {}
        for k, x in v.items():
            if k in ("generatedAt", "at", "checkedAt"):
                continue
            r.update(flat(x, p + "/" + str(k)))
        return r
    if isinstance(v, list):
        r = {}
        for i, x in enumerate(v):
            key = x.get("id") if isinstance(x, dict) and "id" in x else i
            r.update(flat(x, p + "[" + str(key) + "]"))
        return r
    return {p: v}
for part in ("cariListesi", "acikFaturalar", "genelBakis"):
    a, b = flat(e.get(part)), flat(y.get(part))
    keys = sorted(set(a) | set(b))
    diff = [k for k in keys if a.get(k, "<yok>") != b.get(k, "<yok>")]
    print(f"== {part}: {len(diff)} farklı alan")
    for k in diff[:40]:
        print("  ", k, "taban", json.dumps(a.get(k, "<yok>"), ensure_ascii=False)[:80], "→ sen", json.dumps(b.get(k, "<yok>"), ensure_ascii=False)[:80])
