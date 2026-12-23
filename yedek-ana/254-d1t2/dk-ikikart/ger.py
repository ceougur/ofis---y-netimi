# ger.py <etiket> <dizi…> — eskide devirsizle AYNI olup yeni kodda (ve donmuş paylı kodda) ayrılan alanlar, müşteri müşteri
import json,sys
R='/root/destek-ortam/dk-ikikart/tmp/'; D='/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk/cikti/'
E=sys.argv[1]
for z in sys.argv[2:]:
    S,Y=[json.load(open(f'{D}{E}-{z}-{x}.json')) for x in ('devirsiz','devirli')]; O=json.load(open(f'{R}eski-{z}.json')); F=json.load(open(f'{R}yeni-{z}.json'))
    print('##',z)
    for a,o,f,y in zip(S,O,F,Y):
        def g(x): return [f'{d[5:]} {k}' for d in a['oku'] for k in a['oku'][d] if json.dumps(o['oku'][d][k])==json.dumps(a['oku'][d][k])!=json.dumps(x['oku'][d][k]) and k!='wa' or (k=='wa' and json.dumps(o['oku'][d][k])==json.dumps(a['oku'][d][k])!=json.dumps(x['oku'][d][k]) and x is y)]
        gy,gf=g(y),g(f)
        if gy or gf: print('  ',a['no'],','.join(x['tur'] for x in a['adim'])); print('      donmuş',gf[:8]); print('      yeni  ',gy[:8])
