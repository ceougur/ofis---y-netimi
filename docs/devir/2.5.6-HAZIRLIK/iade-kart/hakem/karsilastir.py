# karsilastir.py <diziler.json> <model.json> <program.json> [gösterilecek adet]
import sys,json
D,M,P=(json.load(open(x)) for x in sys.argv[1:4]); n=int(sys.argv[4]) if len(sys.argv)>4 else 6; f=[]
for k,(d,m,p) in enumerate(zip(D,M,P)):
    if m.get('sus') or 'hata' in m: continue
    if [round(x) for x in m['gider']]!=[round(x) for x in p['gider']] or round(m['bakiye'])!=round(p['bakiye']): f.append((len(d),k,d,m,p))
t=sum(1 for m in M if not m.get('sus') and 'hata' not in m); print('karşılaştırılan',t,'FARK',len(f))
for _,k,d,m,p in sorted(f,key=lambda x:x[0])[:n]: print(k,' · '.join(f"{e['gun']}:{e['tur']} {e['n']}"+(f">{e['ref']}" if e['tur']=='iade' else '') for e in d),'| model',m['gider'],m['bakiye'],'| program',p['gider'],p['bakiye'],p['olcu'])
