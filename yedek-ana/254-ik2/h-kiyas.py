# h-kiyas.py <yeni etiket> <önceki etiket> — h41 / h42: ikiz ↔ önceki ↔ yeni; düzelen / bozulan / ikisi de yanlış (alan alan)
import json,sys
Y,O=sys.argv[1],sys.argv[2]
def oku(f): return json.load(open('cikti/'+f+'.json'))
def norm(r):
    r=dict(r); r['acikFat']=sorted(r['acikFat']) if isinstance(r.get('acikFat'),list) else r.get('acikFat'); r['wa']=r['wa'][:3] if r.get('wa') else None; return r
for h in ('h41','h42'):
    I,A,B=oku(h+'-ikiz'),oku(f'{h}-{O}'),oku(f'{h}-{Y}'); n=duz=boz=yan=0; L=[]
    for g in I['oku']:
        for c,i in I['oku'][g]['cari'].items():
            i,a,b=norm(i),norm(A['oku'][g]['cari'][c]),norm(B['oku'][g]['cari'][c]); n+=1
            for k in i:
                x,y=a.get(k)==i[k],b.get(k)==i[k]
                if x and not y: boz+=1; L.append(('BOZULDU',c,g,k,i[k],a.get(k),b.get(k)))
                elif y and not x: duz+=1; L.append(('düzeldi',c,g,k,i[k],a.get(k),b.get(k)))
                elif not x and not y and a.get(k)!=b.get(k): yan+=1; L.append(('ikisi yanlış',c,g,k,i[k],a.get(k),b.get(k)))
    print(h,'müşteri-gün',n,'düzelen alan',duz,'bozulan alan',boz,'ikisi de yanlış',yan)
    for x in L: 
        if x[0]=='BOZULDU' or x[3] in ('kartKalan','gec'): print('  ',*[str(v)[:120] for v in x])
