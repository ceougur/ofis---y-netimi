#!/usr/bin/env python3
"""Elle beklenenleri bir model.py ile karşılaştırır. python3 -I elle-karsilastir.py <model.py> <mutant> <senaryo…>; çıkış 1 = fark var."""
import importlib.util, json, os, sys
spec = importlib.util.spec_from_file_location("model", sys.argv[1]); M = importlib.util.module_from_spec(spec); spec.loader.exec_module(M)
fark = say = 0
for p in sys.argv[3:]:
    sen = json.load(open(p, encoding="utf-8"))
    r = M.Model(sen, int(sys.argv[2]), "2.5.0").kos(); out = r["denetimler"]
    f = [(k, v, out[k]["b"] if k in out else "YOK") for k, v in sen["elleBeklenen"].items() if k not in out or out[k]["b"] != v]
    f += [(k, "yazılmamalı", out[k]["b"]) for k in sen.get("elleYok", []) if k in out]
    say += len(sen["elleBeklenen"]) + len(sen.get("elleYok", [])); fark += len(f)
    print("%s: %d denetim, %d fark, belirsiz %d" % (os.path.basename(p)[:60], len(sen["elleBeklenen"]), len(f), len(r["belirsiz"])))
    for x in f[:14]: print("    %s elle %s model %s" % x)
print("# denetim %d fark %d" % (say, fark))
sys.exit(1 if fark else 0)
