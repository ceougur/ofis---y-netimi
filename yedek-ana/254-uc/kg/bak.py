import json,sys
K='/root/destek-ortam/ana-yk/ek-tmp/kg/'
g=sys.argv[1]; et=sys.argv[2].split(',')
D={}
for e in et:
    try: D[e]=json.load(open(f'{K}{g}-{e}.json'))
    except Exception as x: print(e,'YOK',x)
gun=sys.argv[3] if len(sys.argv)>3 else '2027-01-20'
no=[]
for e in D:
    for n in D[e]['okuma'].get(gun,{}):
        if n not in no: no.append(n)
for n in no:
    print(n.ljust(7),' | '.join(f"{e}: Gec {D[e]['okuma'].get(gun,{}).get(n,{}).get('gecikmis')} bak {D[e]['okuma'].get(gun,{}).get(n,{}).get('bakiye')} kart {D[e]['okuma'].get(gun,{}).get(n,{}).get('kart')}" for e in D))
for e in D: print(e,'hata',json.dumps(D[e]['hata'],ensure_ascii=False)[:300],'mutabakat',[D[e]['genel'][x]['mutabakat'] for x in D[e]['genel']],'devir',json.dumps(D[e]['devir'],ensure_ascii=False)[:160])
