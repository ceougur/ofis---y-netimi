import json,sys,importlib.util
D='/root/destek-ortam/254-hazirlik/d1t2/'
sp=importlib.util.spec_from_file_location('o',D+'ocak-supheli.py'); O=importlib.util.module_from_spec(sp); sp.loader.exec_module(O)
E,P=sys.argv[1],sys.argv[2]; adlar=sys.argv[3:] or list(O.h)
for ad in adlar:
    b=O.h[ad][1]; print(f"{ad}: elle bakiye {b['bakiye']} 128 {b['s']} açık {b['acik']}")
    ik=None
    for p in ('t'+P if 't' not in P else 't'+P.replace('t','')):
        try: d=json.load(open(f'{D}cikti/{E}-{ad}-{p}.json'))
        except Exception as x: print('  ',p,'ÇIKTI YOK'); continue
        if d.get('hata'): print('  ',p,'DURDU' if 'DEVİR' in d['hata'] else d['hata'][:200],'|',' '.join(str(n.get('neOldu',''))[230:760] for n in (((d.get('devir2') or d.get('devir') or {}).get('nedenler')) or []))); continue
        o=d['oku'].get('sonra',{}).get('C0')
        red=[k+' '+v[:160] for k,v in d['adim'].items() if not v.startswith('ok')]
        if p=='t': ik=o
        fark=[f for f in ('bakiye','gecikmis','supheli','kart','af','yas','vtS','dues') if ik and o.get(f)!=ik.get(f)]
        print('  ',p,f"bakiye {o['bakiye']/100} 128 {o['supheli']/100} 120 {(o['bakiye']-o['supheli'])/100} açık {[z.split('|')[-1] for z in o['af']]}",'ikizden fark: '+','.join(fark) if fark else '', 'MUTABAKAT KIRMIZI' if d['genel']['sonra'].get('mutabakat') is False else '', red or '')
