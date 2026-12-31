#!/usr/bin/env python3
"""tara.mjs çıktılarını karşılaştırır.
  python3 -I tara-fark.py icerik <eski.json[,eski2.json]> <yeni.json[,yeni2.json]> [--devir]   → hangi kart / liste / rapor değişti, hangi alan, eski → yeni
  python3 -I tara-fark.py sure   <eski.json> <yeni.json>                             → uç başına süre; saniye düzeyinde kötüleşen BAK
"""
import json, re, sys
from collections import Counter

kip, a, b = sys.argv[1:4]
DEVIR = '--devir' in sys.argv  # iki AYRI devrin çıktısı: her devir kendi kimliklerini üretir, kimlik ve damga farkı sayılmaz (sayısı yazılır)
def oku(s):
    d = {}
    for p in s.split(','): d.update(json.load(open(p, encoding='utf8')))
    return d
E, Y = oku(a), oku(b)

if kip == 'sure':
    print(f"{'uç':42} {'eski ilk':>9} {'yeni ilk':>9} {'eski ılık':>9} {'yeni ılık':>9}")
    for k in E:
        e, y = E[k], Y.get(k)
        if not y: print(f'{k:42} YENİDE YOK'); continue
        kotu = any(y[x] - e[x] > 300 and y[x] > e[x] * 1.3 for x in ('ilk', 'ilik'))
        print(f"{k:42} {e['ilk']:9} {y['ilk']:9} {e['ilik']:9} {y['ilik']:9}  {'BAK' if kotu else ''}{'' if e['durum'] == y['durum'] else ' DURUM ' + str(e['durum']) + ' → ' + str(y['durum'])}")
    sys.exit()

def yaprak(x, y, yol=''):
    if type(x) is not type(y) and not (isinstance(x, (int, float)) and isinstance(y, (int, float))): yield yol, x, y; return
    if isinstance(x, dict):
        for k in list(x) + [k for k in y if k not in x]:
            if k not in x: yield f'{yol}.{k}', '(yok)', y[k]
            elif k not in y: yield f'{yol}.{k}', x[k], '(yok)'
            else: yield from yaprak(x[k], y[k], f'{yol}.{k}')
    elif isinstance(x, list):
        if len(x) != len(y): yield f'{yol}[adet]', len(x), len(y)
        for i, (p, q) in enumerate(zip(x, y)): yield from yaprak(p, q, f'{yol}[]')
    elif x != y:
        if DEVIR and isinstance(x, str) and isinstance(y, str) and KIMLIK.sub('#', x) == KIMLIK.sub('#', y): atlanan[yol] += 1; return
        yield yol, x, y

KIMLIK = re.compile(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d{4}-\d\d-\d\dT[\d:.]+Z?|\bdevir-?[0-9a-f]{6,}\b'); atlanan = Counter()
SAAT = {('zil', '.generatedAt'), ('ozet', '.at')}  # yanıtın üretildiği an; aynı kodun iki taramasında yalnız bunlar değişti (31.12.2026)
tur = Counter(); alan = Counter(); ornek = {}
for k in E:
    if k not in Y: tur[k.split(' ')[0] + ' KAYIP'] += 1; continue
    f = [q for q in yaprak(E[k], Y[k]) if (k, q[0]) not in SAAT]
    if f:
        tur[k.split(' ')[0]] += 1
        for yol, x, y in f:
            s = (k.split(' ')[0] if not k.startswith('rapor') else k) + yol; alan[s] += 1; ornek.setdefault(s, []).append((k, x, y))
fazla = [k for k in Y if k not in E]
print(f'karşılaştırılan {sum(1 for k in E if k in Y)} yanıt · farklı {sum(v for k, v in tur.items() if "KAYIP" not in k)} · eskide olup yenide olmayan {sum(v for k, v in tur.items() if "KAYIP" in k)} · yalnız yenide {len(fazla)}')
print('tür başına farklı:', dict(tur))
if atlanan: print('yalnız kimlik / damga farkı (sayılmadı):', sum(atlanan.values()), dict(atlanan.most_common(5)))
for s, n in alan.most_common(60):
    print(f'  {n:6} × {s}')
    for k, x, y in ornek[s][:2]: print(f'           {k}: {json.dumps(x, ensure_ascii=False)[:110]} → {json.dumps(y, ensure_ascii=False)[:110]}')
