# gerileme.py <A> <tohum …> — 2.5.3'ün devirsiz ikizle AYNI, A kodunun AYRI gösterdiği alanlar (yayındaki sürüme göre gerileme) ve tersi (A'nın düzelttiği); kart no sütunu ve satır sırası sayılmaz
import json,sys
C='/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/dkuc/cikti/'; A=sys.argv[1]
def n(f,v):
    if f=='tkart': return sorted(q.split('|',1)[1] for q in v)
    if f=='takvim': return sorted(q.split(' ',1)[1] for q in v)
    return v
T=[0,0,0]
for t in sys.argv[2:]:
    try: S,Y,Z=(json.load(open(f'{C}{t}-{k}.json'))['sonuc'] for k in ('yeni-siz',f'{A}-li','s253-li'))
    except FileNotFoundError as e: print(t,'YOK',e.filename.split('/')[-1]); continue
    ger,duz={},{}
    for no in S:
        for g in S[no]['gun']:
            for f in S[no]['gun'][g]:
                if g not in Z[no]['gun'] or f not in Z[no]['gun'][g] or f not in Y[no]['gun'].get(g,{}): continue
                s,y,z=(n(f,q[no]['gun'][g][f]) for q in (S,Y,Z))
                if z==s and y!=s: ger.setdefault(no,{}).setdefault(f,[]).append(g[5:])
                if y==s and z!=s: duz.setdefault(no,{}).setdefault(f,[]).append(g[5:])
    T[0]+=len(S); T[1]+=len(duz); T[2]+=len(ger)
    print(t,'müşteri',len(S),'· 2.5.3 yanlış → doğru',len(duz),'· 2.5.3 doğru → yanlış',len(ger))
    for no,d in ger.items(): print('    ',no,{k:v for k,v in d.items()})
print('TOPLAM müşteri',T[0],'düzelen',T[1],'gerileyen',T[2])
