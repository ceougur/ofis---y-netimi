# kc40: bir model klasörünü (eski / yeni) verilen senaryo dosyalarının elle tablolarıyla karşılaştırır.
# Kullanım: python3 -I -B kirmizi.py <model klasörü> <senaryo dosyası...>
import json, sys, os
sys.path.insert(0, sys.argv[1])
import model as M
top_k = top_ok = 0
for p in sys.argv[2:]:
    s = json.load(open(p, encoding="utf-8"))
    bad = []
    try:
        m = M.Model(s, 0, M.VARSAYILAN_KURAL)
        r = m.kos(); out = r["denetimler"]; bel = r["belirsiz"]
    except BaseException as e:  # noqa
        print(os.path.basename(p), "ÇÖKTÜ", repr(e)[:200]); top_k += 1; continue
    for k, b in s.get("elleBeklenen", {}).items():
        g = out.get(k, {}).get("b", "ANAHTAR YOK")
        if g != b:
            bad.append("%s elle %s · model %s%s" % (k, b, g, ("  [SUS/neden: %s]" % out[k].get("k", "")[:160]) if k in out else ""))
    for k in s.get("elleYok", []) or []:
        if k in out: bad.append("%s YOK olmalı · model %s" % (k, out[k]["b"]))
    for x in s.get("elleBelirsiz", []) or []:
        x = x if isinstance(x, list) else [x]
        if not any(all(y in bb for y in x) for bb in bel): bad.append("belirsiz yok: %s" % " + ".join(x))
    if bad: top_k += 1
    else: top_ok += 1
    print(os.path.basename(p), "YEŞİL" if not bad else "KIRMIZI (%d alan)" % len(bad))
    for b in bad[:6]: print("    ", b)
    if bad:
        sus = [b for b in bel if "S-KLDK-2" in b or "Y35-13" in b or "SUS" in b]
        for b in sus[:2]: print("     belirsiz:", b[:220])
print("TOPLAM kırmızı %d · yeşil %d" % (top_k, top_ok))
# eski kâhin kırmızısı BEKLENEN sonuçtur: "pass" = kırmızı senaryo sayısı (dişi var), "fail" = yeşil kalan senaryo
print("# tests %d\n# pass %d\n# fail %d" % (top_k + top_ok, top_k, top_ok))
