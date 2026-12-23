import json,sys
K='/root/destek-ortam/254-kapi/son/tmp-surucu/surucu-muhasebe-29642/UTC/'
def gez(x,yol,cb):
    if isinstance(x,dict):
        if 'SINIFLANMADI' in [v for v in x.values() if isinstance(v,str)]: cb(yol,x); return
        for k,v in x.items(): gez(v,yol+'/'+str(k),cb)
    elif isinstance(x,list):
        for i,v in enumerate(x): gez(v,f'{yol}/{i}',cb)
for s in sys.argv[1:]:
    f=json.load(open(K+s+'.fark.json',encoding='utf8'))
    print('=====',s)
    gez({k:v for k,v in f.items() if k in ('raporlar','adim_farklari','redler','son','degismezler')},'',lambda y,x: print('  ',y,json.dumps(x,ensure_ascii=False)[:700]))
