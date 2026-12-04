"""kc35: cari kâhinini elle tabloyla karşılaştırır (python3 -I elle-kars.py <model.py> <senaryo.json>... [--mut N]). elleBeklenen / elleYok / elleBelirsiz farkını yazar; fark varsa çıkış 1."""
import json
import subprocess
import sys

arg = sys.argv[1:]
mut = []
if "--mut" in arg:
    i = arg.index("--mut")
    mut = ["--mutasyon", arg[i + 1]]
    del arg[i:i + 2]
model, senler = arg[0], arg[1:]
kotu = 0
for p in senler:
    sen = json.load(open(p, encoding="utf-8"))
    r = subprocess.run([sys.executable, "-I", model, p] + mut, capture_output=True, text=True)
    if r.returncode:
        print("ÇÖKTÜ", p, r.stderr[-1500:])
        kotu += 1
        continue
    d = json.loads(r.stdout)
    den = {k: v["b"] for k, v in d["denetimler"].items()}
    fark = []
    for k, b in (sen.get("elleBeklenen") or {}).items():
        if den.get(k, "ANAHTAR YOK") != b:
            fark.append("BEKLENEN %s: elle %s ≠ kâhin %s" % (k, json.dumps(b, ensure_ascii=False), json.dumps(den.get(k, "ANAHTAR YOK"), ensure_ascii=False)))
    for k in sen.get("elleYok") or []:
        if k in den:
            fark.append("YOK olmalı %s: kâhin %s" % (k, json.dumps(den[k], ensure_ascii=False)))
    for x in sen.get("elleBelirsiz") or []:
        x = x if isinstance(x, list) else [x]
        if not any(all(y in b for y in x) for b in d["belirsiz"]):
            fark.append("BELİRSİZ yok: %s" % x)
    print(("TAMAM " if not fark else "FARK  ") + p.rsplit("/", 1)[-1] + " (%d beklenen)" % len(sen.get("elleBeklenen") or {}))
    for f in fark:
        print("   ", f[:400])
    kotu += bool(fark)
sys.exit(1 if kotu else 0)
