"""D4a2345: çalışma dalı ↔ yeni devir planı (newYear) — kimlikler <id>, listeler ÇOKLU KÜME (sıra çalıştırmaya göre değişir: kimlikler rastgele);
budama tablo anahtarlı. Kullanım: python3 -I fark-coklu.py <k252-d4a2345> <parça>..."""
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
def planlar(x, yol=""):
    if isinstance(x, dict):
        if "newYear" in x and isinstance(x["newYear"], dict): yield yol, x["newYear"]
        for k, v in x.items(): yield from planlar(v, yol + "/" + k)
    elif isinstance(x, list):
        for i, v in enumerate(x): yield from planlar(v, f"{yol}[{i}]")
cok = lambda L: collections.Counter(json.dumps(v, sort_keys=True, ensure_ascii=False) for v in L)
say = collections.Counter(); sen = collections.defaultdict(set); orn = {}
for n in sys.argv[2:]:
    for tz in ("UTC", "Europe-Istanbul"):
        for p in sorted(glob.glob(f"{sys.argv[1]}/surucu-calisma-{n}/{tz}/*.program.json*")):
            ad = os.path.basename(p).split(".program.json")[0]
            a = dict(planlar(norm(yukle(p.replace(".gz", ""))))); b = dict(planlar(norm(yukle(f"{sys.argv[1]}/surucu-yeni-{n}/{tz}/{ad}.program.json"))))
            for yol in sorted(set(a) | set(b)):
                if yol not in a or yol not in b: say["plan yalnız birinde"] += 1; sen["plan yalnız birinde"].add(ad); continue
                na, nb = a[yol], b[yol]
                for f in sorted(set(na) | set(nb)):
                    x, y = na.get(f), nb.get(f)
                    if f == "budama":
                        bx = {d["table"]: d for d in x or []}; by = {d["table"]: d for d in y or []}
                        for t in set(by) - set(bx): k = f"budama yalnız yenide: {t}"; say[k] += 1; sen[k].add(ad)
                        for t in set(bx) - set(by): k = f"budama yalnız çalışmada: {t}"; say[k] += 1; sen[k].add(ad)
                        for t in set(bx) & set(by):
                            for g in sorted(set(bx[t]) | set(by[t])):
                                if bx[t].get(g) != by[t].get(g): k = f"budama {t}.{g}"; say[k] += 1; sen[k].add(f"{ad}[{tz}]"); orn.setdefault(k, (bx[t].get(g), by[t].get(g)))
                        continue
                    if isinstance(x, list) and isinstance(y, list):
                        if cok(x) != cok(y):
                            k = f"liste {f} (çoklu küme farklı)"; say[k] += 1; sen[k].add(f"{ad}[{tz}]")
                            orn.setdefault(k, (list((cok(x) - cok(y)).elements())[:1], list((cok(y) - cok(x)).elements())[:1]))
                    elif json.dumps(x, sort_keys=True) != json.dumps(y, sort_keys=True):
                        k = f"alan {f}"; say[k] += 1; sen[k].add(f"{ad}[{tz}]"); orn.setdefault(k, (str(x)[:300], str(y)[:300]))
for k, c in say.most_common():
    print(c, k, "|", sorted(sen[k])[:8], "|", str(orn.get(k))[:900])
