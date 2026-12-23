# b1-seri.py — iki satırlık düzeltme denemesi (r-b1) ↔ son kod (r-son) ↔ devredilmemiş ikiz (dk-ik2/cikti): değişen her müşteri doğruya mı döndü, yanlışa mı?
import json, os
D = '/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2'
IK = '/root/destek-ortam/dk-ik2/cikti'
top = {'n': 0, 'son': 0, 'b1': 0, 'songec': 0, 'b1gec': 0, 'dogru': 0, 'yanlis': 0, 'yanyan': 0}
kotu = []
for f in sorted(os.listdir(D + '/r-b1')):
    seri = f.split('-')[0]
    b1 = json.load(open(f'{D}/r-b1/{f}')); son = json.load(open(f'{D}/r-son/{seri}-deneme.json')); ikiz = json.load(open(f'{IK}/{seri}-ikiz.json'))
    for J in (b1, son, ikiz):  # aynı gün vadeli iki faturanın sırası kimlikten gelir (rastgele) → sırasız
        for g in J['oku']:
            for r in J['oku'][g]['cari'].values(): r['acikFat'] = sorted(r['acikFat'])
    s = dict.fromkeys(top, 0); degisen = {}
    assert sorted(b1['oku']) == sorted(son['oku']), seri
    for g in ikiz['oku']:
        if g not in son['oku']: continue
        for c in ikiz['oku'][g]['cari']:
            i, x, y = (J['oku'][g]['cari'].get(c) for J in (ikiz, son, b1))
            if i is None or x is None or y is None: print('eksik', seri, g, c); continue
            s['n'] += 1
            s['son'] += any(i[k] != x[k] for k in i if k != 'wa'); s['b1'] += any(i[k] != y[k] for k in i if k != 'wa')
            s['songec'] += i['gec'] != x['gec']; s['b1gec'] += i['gec'] != y['gec']
            for k in i:
                if x[k] != y[k]:
                    d = 'dogru' if y[k] == i[k] else 'yanlis' if x[k] == i[k] else 'yanyan'
                    s[d] += 1; degisen.setdefault(c, {}).setdefault(d, []).append((g[5:], k))
    print(seri, s, 'mutabakat', sorted({str(v)[:30] for v in b1['mutabakat'].values()}), '· değişen müşteri', len(degisen))
    for c, d in degisen.items():
        print('   ', c, {k: len(v) for k, v in d.items()}, ('YANLIŞA: ' + str(d['yanlis'][:6])) if 'yanlis' in d else '')
        if 'yanlis' in d: kotu.append((seri, c))
    for k in top: top[k] += s[k]
print('TOPLAM', top); print('doğruyken yanlışa dönen müşteri', kotu)
