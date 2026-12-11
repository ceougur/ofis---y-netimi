import json,sys
pref=sys.argv[1]
def load(n):
    d={}
    for l in open(f'{pref}-{n}-UTC.txt'):
        if '\t' not in l: continue
        k,v=l.rstrip('\n').split('\t',1)
        try: d[k]=json.loads(v)
        except: d[k]=v
    return d
Y,E,B=load('yeni'),load('eski'),load('b506')
keys=['kart','pmk','taksit','f','d','r','isaret','bakiye','gecikmis','mutabakat']
for k in Y:
    print('==',k)
    for nm,D in (('yeni',Y),('b506',B),('eski',E)):
        v=D.get(k)
        if isinstance(v,dict):
            for ph,o in v.items():
                if isinstance(o,dict): print(f'  {nm:5} {ph:6}', ' '.join(f'{x}={o.get(x)}' for x in keys))
                else: print(f'  {nm:5} {ph}={o}')
        else: print(f'  {nm:5}',v)
