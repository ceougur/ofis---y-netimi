# sinif.py <etiket> <dizi…> — yeni kodun devirsizden ayrıldığı müşteriler: devirde açık kart sayısı, eski ve donmuş paylı kodun durumu, ilk ayrılan gün ve sayılar
import json,sys
R='/root/destek-ortam/dk-ikikart/tmp/'; D='/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk/cikti/'
ALAN=['bakiye','gecikmis','kalan','taksit','wa']
E=sys.argv[1]; top={}
for z in sys.argv[2:]:
    S,Y=[json.load(open(f'{D}{E}-{z}-{x}.json')) for x in ('devirsiz','devirli')]; O=json.load(open(f'{R}eski-{z}.json')); F=json.load(open(f'{R}yeni-{z}.json'))
    n={'yeni':0,'eski':0,'donmus':0}; satir=[]
    for a,o,f,y in zip(S,O,F,Y):
        fark=lambda x:[d for d in a['oku'] if any(json.dumps(x['oku'][d][k])!=json.dumps(a['oku'][d][k]) for k in ('gecikmis','kalan','taksit'))]
        fy,fo,ff=fark(y),fark(o),fark(f)
        for ad,x in (('yeni',fy),('eski',fo),('donmus',ff)): n[ad]+=bool(x)
        if fy:
            kart=[x for x in a['adim'] if x['tur'] in ('fk','pes','ek','eksik','bk','exc') and x['gun']<'2027-01-05']
            d=fy[0]; satir.append((len(kart),a['no'],','.join(x['tur'] for x in a['adim']),d,'eski aynı' if not fo else 'eski de farklı','siz',a['oku'][d]['kalan'],'yeni',y['oku'][d]['kalan'],'eski',o['oku'][d]['kalan'],'gec',a['oku'][d]['gecikmis'],y['oku'][d]['gecikmis'],o['oku'][d]['gecikmis']))
    print(f'## {z}: {len(S)} müşteri; devirsizden ayrılan müşteri (kalan, taksit, gecikmiş): eski {n["eski"]}, donmuş pay {n["donmus"]}, yeni {n["yeni"]}')
    for x in sorted(satir,key=str): print('  ',*x)
