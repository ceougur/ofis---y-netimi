# Muhasebe sürücüsü çıktılarını senaryo bazında karşılaştırır (öz denetim satırları + "→" satırları + # sayıları).
import re, sys
def oku(p):
    oz, ok, say = {}, [], {}
    for l in open(p, encoding='utf-8', errors='replace'):
        l = l.rstrip('\n')
        m = re.match(r'\s+(\S+) \[([^\]]+)\] öz denetim (\S+) · (.*?)\s+\(\d+ sn \+ \d+ sn\)$', l)
        if m:
            oz[(m.group(1), m.group(2))] = (m.group(3), m.group(4))
            continue
        if '→' in l and re.match(r'\s+\S+ \[', l):
            ok.append(re.sub(r'\s+', ' ', l.strip()))
        m = re.match(r'# (tests|pass|fail|cancelled|skipped|todo) (\d+)', l)
        if m: say[m.group(1)] = int(m.group(2))
    return oz, ok, say
a = oku(sys.argv[1]); b = oku(sys.argv[2])
print('SAYILAR', sys.argv[1].split('/')[-1], a[2]); print('SAYILAR', sys.argv[2].split('/')[-1], b[2])
ka, kb = set(a[0]), set(b[0])
print('öz denetim satırı:', len(ka), len(kb), '· yalnız A', len(ka-kb), '· yalnız B', len(kb-ka))
for k in sorted(ka - kb)[:20]: print('  yalnız A', k)
for k in sorted(kb - ka)[:20]: print('  yalnız B', k)
fark = [k for k in sorted(ka & kb) if a[0][k] != b[0][k]]
print('öz denetimi FARKLI senaryo:', len(fark))
for k in fark[:40]: print('  ', k, '\n     A:', a[0][k][0], a[0][k][1][:300], '\n     B:', b[0][k][0], b[0][k][1][:300])
from collections import Counter
ca, cb = Counter(a[1]), Counter(b[1])
print('"→" satırı:', sum(ca.values()), sum(cb.values()), '· yalnız A', sum((ca-cb).values()), '· yalnız B', sum((cb-ca).values()))
for l in list((ca - cb).elements())[:15]: print('  yalnız A:', l[:260])
for l in list((cb - ca).elements())[:15]: print('  yalnız B:', l[:260])
