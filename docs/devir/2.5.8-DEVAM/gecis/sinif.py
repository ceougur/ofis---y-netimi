# sinif.py <klasör…> : farkların sınıfları — E: geçen = 2.5.7 (eski sayı sürüyor) · X1: geçen ne 2.5.7 ne baştan · X2: geçiş günü aynı / eski, yeni yılın işinden sonra ayrılıyor · HATA
import json,sys
from collections import Counter
for K in sys.argv[1:]:
    F=json.load(open(f"{K}/fark.json")); C=Counter(); yer={}
    for f in F:
        if 'red' in f: s='RED'
        elif any('HATA' in (f[k] or {}) for k in('a1','b1','a2','b2')): s='HATA'
        elif f['a1']!=f['b1'] and f['a1']!=f['eski']: s='X1'
        elif f['a1']!=f['b1']: s='E'
        else: s='X2'
        if s in('E','X1','X2') and all(f[a][k]==f[b][k] for a,b in(('a1','b1'),('a2','b2')) for k in('gecikmis','bakiye','liste','fatura')): s+='-yalniz-kart'
        C[s]+=1; yer.setdefault(s,[]).append(f['c'])
    print(K.split('/')[-1],dict(C),{k:v[:8] for k,v in yer.items() if not k.startswith('E')})
