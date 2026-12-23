# yer-fark.py <a.json> <b.json> [ikiz.json] — iki koşunun müşteri-gün farkı; ikiz verilirse hangisi devirsizle aynı
import json,sys
a,c=(json.load(open(x)) for x in sys.argv[1:3]); k3=json.load(open(sys.argv[3])) if len(sys.argv)>3 else None
n=0; d={}
for g in a['oku']:
    for k,v in a['oku'][g]['cari'].items():
        w=c['oku'].get(g,{}).get('cari',{}).get(k); n+=1
        if v==w: continue
        al=[q for q in v if w is None or v[q]!=w.get(q)]
        r=''
        if k3:
            i=k3['oku'].get(g,{}).get('cari',{}).get(k); r=('A=ikiz' if i and all(i[q]==v[q] for q in al) else 'A≠')+(' B=ikiz' if i and w and all(i[q]==w[q] for q in al) else ' B≠')
        d.setdefault(k,[]).append((g[5:],al[:6],r))
print(sys.argv[2],n,'müşteri-gün',len(d),'müşteri farklı'); [print('   ',k,v[:3]) for k,v in list(d.items())[:12]]
