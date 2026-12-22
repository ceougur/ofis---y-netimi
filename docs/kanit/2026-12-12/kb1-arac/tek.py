import sys, json, os
sys.path.insert(0, os.getcwd())
import model as M
mut = int(sys.argv[2]) if len(sys.argv) > 2 else 0
for p in sys.argv[1].split(","):
    sen = json.load(open(p, encoding="utf-8"))
    m = M.Model(sen, mut, "2.5.0"); s = m.kos(); out = s["denetimler"]
    kir = []
    for k, b in (sen.get("elleBeklenen") or {}).items():
        g = out.get(k, {}).get("b", "ANAHTAR YOK")
        if g != b: kir.append("%s elle=%s kahin=%s" % (k, b, g))
    for k in sen.get("elleYok") or []:
        if k in out: kir.append("YOK olmalı %s=%s" % (k, out[k].get("b")))
    for parca in sen.get("elleBelirsiz") or []:
        ps = parca if isinstance(parca, list) else [parca]
        if not any(all(x in b for x in ps) for b in s["belirsiz"]): kir.append("belirsiz yok: %s" % ps)
    print(os.path.basename(p)[:40], "mut", mut, "KIRMIZI" if kir else "yeşil", *kir, sep="\n  " if kir else " ")
    if kir and mut == 0: print("  belirsiz:", s["belirsiz"][:3])
