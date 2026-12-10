# dk-s7 (l): iki kodun aynı fikstür dökümünü karşılaştırır. Kullanım: python3 -I l-karsilastir.py <klasör> <kodA> <kodB> [en çok satır] [yok sayılacak yol düzenli ifadesi]
import json, os, re, sys
from collections import Counter
D, A, B = sys.argv[1:4]
LIM = int(sys.argv[4]) if len(sys.argv) > 4 else 8
IGN = re.compile(sys.argv[5]) if len(sys.argv) > 5 else None
def diff(x, y, p, out):
    if IGN and IGN.search(p): return
    if type(x) != type(y): out.append((p, repr(x)[:160], repr(y)[:160])); return
    if isinstance(x, dict):
        for k in sorted(set(x) | set(y)):
            if k not in x: out.append((p + '/' + k, 'YOK', repr(y[k])[:160]))
            elif k not in y: out.append((p + '/' + k, repr(x[k])[:160], 'YOK'))
            else: diff(x[k], y[k], p + '/' + k, out)
    elif isinstance(x, list):
        if len(x) != len(y): out.append((p, 'len %d' % len(x), 'len %d' % len(y)))
        for i, (a, b) in enumerate(zip(x, y)): diff(a, b, '%s[%d]' % (p, i), out)
    elif x != y: out.append((p, repr(x)[:160], repr(y)[:160]))
sinif = Counter()
for f in sorted(os.listdir(D)):
    m = re.match(r'(.+)--%s--(\w+)\.json$' % re.escape(A), f)
    if not m: continue
    g = os.path.join(D, '%s--%s--%s.json' % (m.group(1), B, m.group(2)))
    if not os.path.exists(g): print('EKSİK', g); continue
    a = json.load(open(os.path.join(D, f)))['dump']; b = json.load(open(g))['dump']
    out = []
    for k in sorted(set(a) | set(b)):
        if k not in a or k not in b: out.append((k, 'var' if k in a else 'YOK', 'var' if k in b else 'YOK')); continue
        diff(a[k], b[k], k, out)
    out = [o for o in out if not (IGN and IGN.search(o[0]))]
    print('==', m.group(1), m.group(2), 'fark', len(out))
    for o in out:
        sinif[re.sub(r'\[\d+\]', '[]', re.sub(r'(account|invoice|plan|stock)-[0-9a-f-]{36}', '<id>', o[0]))] += 1
    for o in out[:LIM]: print('   ', o)
print('--- yol sınıfları')
for k, v in sinif.most_common(): print(v, k)
