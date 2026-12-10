# kâhin karşılaştırması: aynı adlı sen / taban kanıtlarının başarısız test listesi ve ham çıktı (kimlik / süre satırları hariç) karşılaştırması
import json, sys, re, os
D = sys.argv[1]
for ad in sys.argv[2:]:
    s = json.load(open(os.path.join(D, f"g1-sen-{ad}.json")))
    t = json.load(open(os.path.join(D, f"g1-taban-{ad}.json")))
    fs = sorted(map(str, s.get("basarisiz_testler") or []))
    ft = sorted(map(str, t.get("basarisiz_testler") or []))
    print(f"== {ad}: sen {s['ozet']} | taban {t['ozet']}")
    print(f"   başarısız liste aynı: {fs == ft} (sen {len(fs)}, taban {len(ft)})")
    for x in sorted(set(fs) ^ set(ft)): print("   FARK:", x[:200])
    def norm(p):
        L = open(p, encoding="utf-8", errors="replace").read().splitlines()
        out = []
        for l in L:
            if l.startswith("[kanit]") or l.startswith("Çıktı:") or "duration_ms" in l: continue
            l = re.sub(r"/root/destek-ortam/g1/tmp/[^ ]+", "<tmp>", l)
            l = re.sub(r"\b\d+(\.\d+)? ?(ms|sn|s)\b", "<süre>", l)
            out.append(l)
        return out
    a, b = norm(os.path.join(D, f"g1-sen-{ad}.log")), norm(os.path.join(D, f"g1-taban-{ad}.log"))
    print(f"   ham çıktı (süre / geçici yol hariç) aynı: {a == b} ({len(a)} / {len(b)} satır)")
    if a != b:
        import difflib
        for l in list(difflib.unified_diff(b, a, "taban", "sen", n=0, lineterm=""))[:20]: print("   ", l[:220])
