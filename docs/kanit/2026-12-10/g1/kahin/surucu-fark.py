# sürücü çıktısı sırasız karşılaştırma (paralel senaryo sırası değişir): satırlar süre / geçici yol normalleştirilip çoklu küme farkı
import sys, re, collections
def norm(p):
    c = collections.Counter()
    for l in open(p, encoding="utf-8", errors="replace").read().splitlines():
        if l.startswith("[kanit]") or l.startswith("Çıktı:") or "duration_ms" in l: continue
        l = re.sub(r"/root/destek-ortam/g1/tmp/[^ ]+", "<tmp>", l)
        l = re.sub(r"\d+(\.\d+)? ?(ms|sn|s)\b", "<süre>", l)
        c[l] += 1
    return c
a, b = norm(sys.argv[1]), norm(sys.argv[2])
print("yalnız taban:"); [print("  ", k[:260], v) for k, v in (a - b).items()]
print("yalnız sen:"); [print("  ", k[:260], v) for k, v in (b - a).items()]
