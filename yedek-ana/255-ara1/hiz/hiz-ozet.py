# 2.5.5 hız kabulünün özeti: iki sürümün medyanları yan yana. BULGU = en az 1 sn VE en az %20 yavaşlama; yalnız yeni kodda olan raporda bütçe aşımı.
import json
import os
import sys

S = sys.argv[1]
BUTCE = {'gelirTablosu2026': 5000, 'bilanco2026': 7000, 'buyukDefter120': 3000, 'buyukDefter100': 3000, 'buyukDefter320': 3000}
bulgu = 0


def oku(p):
    try:
        return json.load(open(p, encoding='utf-8')).get('olcum') or {}
    except Exception as e:
        print('  OKUNAMADI', os.path.basename(p), str(e)[:80])
        return {}


def med(v):
    if not isinstance(v, dict):
        return None
    if isinstance(v.get('medyan'), (int, float)):
        return v['medyan']
    m = v.get('ms')
    return sorted(m)[len(m) // 2] if isinstance(m, list) and m else m if isinstance(m, (int, float)) else None


def tamam(v):
    return all(str(x) == '200' for x in str(v.get('status', '200')).split(','))


for a in ('yeniler', 'devir', 'yenile', 'ekran'):
    if not any(os.path.exists(f'{S}/{a}-{ad}.json') for ad in ('eski', 'yeni')):
        continue
    e, y = oku(f'{S}/{a}-eski.json'), oku(f'{S}/{a}-yeni.json')
    print(f'=== {a} (2.5.4 → 2.5.5)')
    for k in list(e) + [k for k in y if k not in e]:
        p, q = med(e.get(k)), med(y.get(k))
        ek = '' if tamam(e.get(k) or {}) and tamam(y.get(k) or {}) else f" · durum {(e.get(k) or {}).get('status')} / {(y.get(k) or {}).get('status')}"
        if p is None or q is None:
            print(f'  {k:28s} eski {p} · yeni {q}{ek}')
            continue
        im = ''
        if k in BUTCE and not tamam(e.get(k) or {}):
            im = f' (yeni rapor, bütçe {BUTCE[k]} ms)' + (' <- BULGU' if q > BUTCE[k] else '')
        elif q - p >= 1000 and q >= p * 1.2:
            im = ' <- BULGU'
        bulgu += im.endswith('BULGU')
        print(f'  {k:28s} {p:>8.0f} -> {q:>8.0f} ms ({q - p:+.0f}){im}{ek}')
print(f'HIZ BULGU sayısı: {bulgu}')
