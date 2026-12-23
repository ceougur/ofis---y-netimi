# esit.py <etiket> [karşılaştırma etiketi=f3] — elle aileler + h41 / h42: <etiket> ↔ ikiz ve ↔ önceki deneme; alan alan
import json,os,sys
E=sys.argv[1]; F=sys.argv[2] if len(sys.argv)>2 else 'f3'
def oku(f): 
    f='cikti/'+f+'.json'
    return json.load(open(f)) if os.path.exists(f) else None
def alan(a,b): return [k for k in a if (k!='wa' and a[k]!=b.get(k)) or (k=='wa' and (a[k][:3] if a[k] else None)!=(b[k][:3] if b.get(k) else None))]
for ad,ikiz in (('d1','d1'),('c1','c1'),('e1','e1'),('f1','f1'),('dq','d1'),('cq','c1'),('h41','h41'),('h42','h42')):
    I,Y,O=oku(ikiz+'-ikiz'),oku(f'{ad}-{E}'),oku(f'{ad}-{F}')
    if not (I and Y): print(ad,'eksik',bool(I),bool(Y)); continue
    n=0; fark={}; gec=0; yeni=[]
    for g in I['oku']:
        for c,a in I['oku'][g]['cari'].items():
            b=Y['oku'].get(g,{}).get('cari',{}).get(c)
            if b is None: print(ad,g,c,'YOK'); continue
            n+=1; f=alan(a,b)
            if f: fark.setdefault(c,set()).update(f)
            gec+='gec' in f
            if O:
                o=O['oku'].get(g,{}).get('cari',{}).get(c)
                d=alan(b,o) if o else ['yok']
                if d: yeni.append((c,g,d))
    print(f"{ad}: {n} müşteri-gün · devirsizden ayrılan müşteri {len(fark)} · Gecikmiş yanlış gün {gec} · mutabakat {set(Y['mutabakat'].values())} · {F}'ten ayrılan {len(yeni)}")
    for c in sorted(fark): print('    ',c,sorted(fark[c]))
    for y in yeni[:12]: print('     ≠',F,*y)
