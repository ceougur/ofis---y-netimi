"""D4a2345 sürücü: çalışma dalı ↔ yeni program.json farklarını yol desenine göre toplar (gerileme.py'nin norm/farklar'ı ile)."""
import sys, re, glob, os, collections, importlib.util
spec = importlib.util.spec_from_file_location("g", "/home/user/ofis---y-netimi/test/bagimsiz/muhasebe-surucu/gerileme.py")
src = open(spec.origin, encoding="utf-8").read()
src = src.split("\nESKI, YENI")[0] + "\n" + "\n".join(l for l in src.split("\n") if l.startswith(("ATLA", "KIMLIK")))
ns = {}
exec(compile(src.split('"""', 2)[2] if src.startswith('"""') else src, "g", "exec"), ns)
# norm / farklar / yukle tanımları gerileme.py'den
g = {}
exec(compile(open(spec.origin, encoding="utf-8").read().split("\nESKI, YENI")[0], "g2", "exec"), g)
full = open(spec.origin, encoding="utf-8").read()
body = full[full.index("ATLA ="):]
body = body[:body.index("\n\n\n", body.index("def farklar"))] if "def farklar" in body else body
exec(compile(body, "g3", "exec"), g)
desen = collections.Counter(); ornek = {}; senaryo = collections.defaultdict(set)
for n in sys.argv[2:]:
    for tz in ("UTC", "Europe-Istanbul"):
        for p in sorted(glob.glob(f"{sys.argv[1]}/surucu-calisma-{n}/{tz}/*.program.json*")):
            ad = os.path.basename(p).split(".program.json")[0]
            q = f"{sys.argv[1]}/surucu-yeni-{n}/{tz}/{ad}.program.json"
            a = g["yukle"](p.replace(".gz", "")); b = g["yukle"](q)
            if b is None: desen["<yeni yok>"] += 1; continue
            for yol, x, y in g["farklar"](g["norm"](a), g["norm"](b)):
                d = re.sub(r"\[\d+\]", "[]", re.sub(r"/devir\d+/", "/devirN/", yol))
                d = re.sub(r"/(r\d|devir_r\d|s\d+[a-z]?[-\w]*)/", "/X/", d)
                desen[d] += 1; senaryo[d].add(ad)
                ornek.setdefault(d, (ad, tz, str(x)[:120], str(y)[:120]))
for d, c in desen.most_common():
    print(c, d, "|", len(senaryo[d]), "senaryo |", ornek.get(d))
