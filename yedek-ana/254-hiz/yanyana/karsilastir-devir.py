# Devredilmemiş ↔ 2.5.4'ün devriyle devredilmiş aynı 100 binlik dosya: cari kartının sayıları tek tek. Kullanım: python3 -I karsilastir-devir.py <devirsiz.json> <devirli.json>
import json, sys
from collections import Counter
a, b = [json.load(open(p, encoding='utf8')) for p in sys.argv[1:3]]
A, B = [{c['id']: c for c in d['cariler']['data']['accounts']} for d in (a, b)]
print('cari', len(A), len(B), 'aynı küme', set(A) == set(B))
ALAN = ['balance', 'side', 'overdue', 'overdueCount', 'overdueInstallments', 'overdueInstallmentCount', 'planOverdueCount', 'planRemaining', 'planOwnRemaining', 'planCount', 'activePlans', 'doubtfulOpen', 'promiseUntil']
f = Counter(); orn = {}
for i in A:
    for k in ALAN:
        x, y = A[i].get(k), B[i].get(k)
        if isinstance(x, float) or isinstance(y, float): es = abs((x or 0) - (y or 0)) < 0.005
        else: es = x == y
        if not es: f[k] += 1; orn.setdefault(k, []).append((A[i]['name'], x, y, i))
    n, m = A[i].get('next') or {}, B[i].get('next') or {}
    if (n.get('dueDate'), n.get('remaining'), n.get('no')) != (m.get('dueDate'), m.get('remaining'), m.get('no')): f['next'] += 1; orn.setdefault('next', []).append((A[i]['name'], (n.get('dueDate'), n.get('remaining'), n.get('no')), (m.get('dueDate'), m.get('remaining'), m.get('no')), i))
print('farklı alanlar', dict(f))
for k, v in orn.items(): print(k, len(v), v[:3])
print('toplam devirsiz', a['cariler']['data']['totals']); print('toplam devirli ', b['cariler']['data']['totals'])
n1, n2 = a['nakit']['data'], b['nakit']['data']
for k in ('opening', 'closing', 'cashToday', 'totals', 'overdueTotals', 'lowest', 'carried', 'rowTotal'): print('nakit', k, n1.get(k), '|', n2.get(k))
print('nakit gecikmiş satır', len(n1['overdue']), len(n2['overdue']))
