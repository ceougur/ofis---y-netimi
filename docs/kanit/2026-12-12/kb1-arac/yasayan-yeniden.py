"""KB-1 — tam mutasyonun YAŞAYAN mutantlarını bütün elle senaryolar × 5 kural kipinde yeniden tarar (tam taramanın kip eşlemesi dar kaldıysa). Kullanım: python3 -I -B yasayan-yeniden.py <kâhin klasörü> <n1,n2,…>"""
import importlib.util, json, os, sys, glob
K = sys.argv[1]
sp = importlib.util.spec_from_file_location("kahin_yy", os.path.join(K, "model.py")); M = importlib.util.module_from_spec(sp); sp.loader.exec_module(M)
NL = [int(x) for x in sys.argv[2].split(",")]
KIP = ["2.5.0", "2.4.9", "2.4.6", "2.4.5", "2.4.4"]
sen = []
for p in sorted(glob.glob(os.path.join(K, "senaryolar", "*.json"))):
    with open(p, encoding="utf-8") as f:
        sen.append((os.path.basename(p), json.load(f)))
taban = {}
for ad, s in sen:
    for k in KIP:
        try:
            taban[(ad, k)] = M.Model(s, 0, k).kos()["denetimler"]
        except BaseException:  # noqa: BLE001 — tabanı çöken (senaryo / kip) çifti taranmaz
            pass
yas = []
for n in NL:
    yak = next(((ad, k) for ad, s in sen for k in KIP if (ad, k) in taban and M._mutant_farkli(s, n, k, taban[(ad, k)])), None)
    print("mutasyon %d: %s" % (n, ("YAKALANDI %s [%s]" % yak) if yak else "YAŞAYAN (bütün elle senaryolar × 5 kip)"))
    if not yak:
        yas.append(n)
print("# tests %d" % len(NL)); print("# pass %d" % (len(NL) - len(yas))); print("# fail %d" % len(yas))
