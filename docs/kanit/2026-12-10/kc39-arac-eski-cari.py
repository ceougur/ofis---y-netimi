"""Bütün cari senaryolarını mutant 0'da koşar; elle beklenenden ayrışan anahtarları basar.
Kullanım: python3 -I call.py <model klasörü> <senaryo klasörü> [mutant]"""
import sys, json, os, glob
sys.path.insert(0, sys.argv[1])
import model as M

mut = int(sys.argv[3]) if len(sys.argv) > 3 else 0
toplam = 0
for yol in sorted(glob.glob(os.path.join(sys.argv[2], "*.json"))):
    sen = json.load(open(yol, encoding="utf-8"))
    if not (sen.get("elleBeklenen") or sen.get("elleYok") or sen.get("elleBelirsiz")):
        continue
    try:
        r = M.Model(sen, mut, "2.5.0").kos()
    except BaseException as e:
        print("HATA", os.path.basename(yol), repr(e)[:200]); toplam += 1; continue
    out = r["denetimler"]
    xx = []
    for k, b in (sen.get("elleBeklenen") or {}).items():
        g = out.get(k, {}).get("b", "ANAHTAR YOK")
        if g != b:
            xx.append("%s elle %s kahin %s" % (k, b, g))
    for k in sen.get("elleYok") or []:
        if k in out:
            xx.append("yok %s -> %s" % (k, out[k].get("b")))
    for p in sen.get("elleBelirsiz") or []:
        ps = p if isinstance(p, list) else [p]
        if not any(all(x in b for x in ps) for b in r["belirsiz"]):
            xx.append("belirsiz yok " + "+".join(ps))
    if xx:
        toplam += 1
        print("==", os.path.basename(yol))
        for x in xx[:12]:
            print("  ", x)
print("AYRISAN DOSYA", toplam)
