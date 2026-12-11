import json, sys, os, glob
sys.path.insert(0, sys.argv[1])
import model as M
for p in sorted(glob.glob(os.path.join(sys.argv[1], "senaryolar", sys.argv[2]))):
    s = json.load(open(p, encoding="utf-8"))
    m = M.Model(s, 0, M.VARSAYILAN_KURAL)
    r = m.kos(); out = r["denetimler"]
    bad = []
    for k, b in s.get("elleBeklenen", {}).items():
        g = out.get(k, {}).get("b", "YOK")
        if g != b: bad.append("%s elle %s kahin %s" % (k, b, g))
    for k in s.get("elleYok", []) or []:
        if k in out: bad.append("%s YOK olmalı, %s" % (k, out[k]["b"]))
    for x in s.get("elleBelirsiz", []) or []:
        x = x if isinstance(x, list) else [x]
        if not any(all(y in bb for y in x) for bb in r["belirsiz"]): bad.append("belirsiz yok: %s" % x)
    print(os.path.basename(p), "OK" if not bad else "KIRMIZI %d" % len(bad))
    for b in bad[:12]: print("   ", b)
    if bad and "-v" in sys.argv:
        for b in r["belirsiz"]: print("    B:", b[:220])
