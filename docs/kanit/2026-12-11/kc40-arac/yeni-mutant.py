# kc40: yalnız bakım 40 mutantları (459–469) — her biri hangi elle senaryoda, hangi alanda, hangi değerle kırmızı (ders 38: neden okunur).
# Kullanım: python3 -I -B yeni-mutant.py <cari klasörü>
import json, sys, os
sys.path.insert(0, sys.argv[1])
import model as M
SUS = {468}
d = os.path.join(sys.argv[1], "senaryolar")
ss = [(f, json.load(open(os.path.join(d, f), encoding="utf-8"))) for f in sorted(os.listdir(d)) if f.endswith(".json")]
ss = [(f, s) for f, s in ss if s.get("dil") == M.DIL and s.get("elleBeklenen")]
yasayan = 0
for n in range(459, 470):
    ad = M.MUTASYONLAR[n]
    kir = []
    for f, s in ss:
        try:
            r = M.Model(s, n, M.VARSAYILAN_KURAL).kos()
        except Exception as e:  # noqa
            kir.append("%s ÇÖKTÜ %r" % (f, e)); continue
        out, bel = r["denetimler"], r["belirsiz"]
        x = ["%s elle %s · mutant %s" % (k, b, out.get(k, {}).get("b", "ANAHTAR YOK")) for k, b in s["elleBeklenen"].items() if out.get(k, {}).get("b", "ANAHTAR YOK") != b]
        if n in SUS:
            x += ["%s YOK olmalı · mutant %s" % (k, out[k]["b"]) for k in (s.get("elleYok") or []) if k in out]
            x += ["belirsiz yok: %s" % "+".join(y if isinstance(y, list) else [y]) for y in (s.get("elleBelirsiz") or [])
                  if not any(all(z in bb for z in (y if isinstance(y, list) else [y])) for bb in bel)]
        if x: kir.append("%s: %s%s" % (f, x[0], (" (+%d)" % (len(x) - 1)) if len(x) > 1 else ""))
    print("mutasyon %d (%s): %s" % (n, ad, ("YAKALANDI — %d senaryo" % len(kir)) if kir else "YAŞIYOR"))
    for k in kir[:8]: print("    ", k)
    yasayan += 0 if kir else 1
print("YAŞAYAN %d" % yasayan)
print("# tests 11\n# pass %d\n# fail %d" % (11 - yasayan, yasayan))
sys.exit(1 if yasayan else 0)
