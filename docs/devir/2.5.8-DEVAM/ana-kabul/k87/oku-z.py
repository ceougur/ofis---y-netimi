import json,sys
F='/tmp/claude-0/s/464153500745/scratchpad/kabul258/s89/fz/'
e1,e2,*toh=sys.argv[1:]
top={}
for t in toh:
    y=json.load(open(F+f'{e1}-{t}.json')); z=json.load(open(F+f'{e2}-{t}.json'))
    ort=[n for n in z if n in y and not z[n].get('atla') and not y[n].get('atla')]
    for alan in ('kalan','gec','kart'):
        d=[n for n in ort if y[n][alan] and not z[n][alan]]; b=[n for n in ort if z[n][alan] and not y[n][alan]]; k=[n for n in ort if z[n][alan]]
        x=top.setdefault(alan,[0,0,0]); x[0]+=len(d); x[1]+=len(b); x[2]+=len(k)
        if d or b or k: print(t,alan,'düzelen',d,'BOZULAN' if b else 'bozulan',b,'kalan',k)
print('toplam',{k:f'düzelen {v[0]} bozulan {v[1]} kalan {v[2]}' for k,v in top.items()})
for t in toh:
    z=json.load(open(F+f'{e2}-{t}.json'))
    for n,x in z.items():
        if not x.get('atla') and (x['kalan'] or x['gec'] or x['kart']): print(f'--- {t} #{n} borç {x["bak"]} | Gec {x["gec1"]} ikiz {x["gecT"]} | {x["kart1"]} ikiz {x["kartT"]} | {x["adim"]}')
