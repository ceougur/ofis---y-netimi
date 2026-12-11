import json,sys
def load(n):
    d={}
    for l in open(f'devirli-{n}-UTC.txt'):
        if '\t' not in l: continue
        k,v=l.rstrip('\n').split('\t',1)
        try: d[k]=json.loads(v)
        except: d[k]=v
    return d
vers=sys.argv[1:] or ['yeni','b506','eski']
D={n:load(n) for n in vers}
keys=['kart','pmk','taksit','bakiye','gecikmis','isaret','yas','mutabakat','kart2','taksit2']
for k in D[vers[0]]:
    print('==',k)
    for nm in vers:
        v=D[nm].get(k)
        if not isinstance(v,dict): print(f'  {nm:5}',v); continue
        ds=v.get('devirsiz'); 
        for ph,o in v.items():
            if isinstance(o,dict):
                diff = '' if ph=='devirsiz' else ('  [= devirsiz]' if all(o.get(x)==ds.get(x) for x in ['kart','taksit','bakiye','gecikmis','yas','kart2','taksit2']) else '  [FARK]')
                print(f'  {nm:5} {ph:14}', ' '.join(f'{x}={o.get(x)}' for x in keys if o.get(x) is not None), diff)
            else: print(f'  {nm:5} {ph}={o}')
