import json,sys,subprocess
K='/root/destek-ortam/dk4-supheli/'; T,m,adlar=sys.argv[1],sys.argv[2],sys.argv[3].split(',')
n=sys.argv[4]; js=(f"import('{K}betik/uret.mjs').then(u=>console.log(JSON.stringify(u.uret({T},{n},{'true' if len(sys.argv)>5 and sys.argv[5]=='yil2' else 'false'})[{m}])))" if n.isdigit() else f"import('{K}betik/{n}').then(u=>console.log(JSON.stringify(u.default.find(x=>x.no=='{m}'))))")
a=json.loads(subprocess.check_output(['node','-e',js])); print(a['sinif'])
hs={x:json.load(open(f'{K}cikti/t{T}-{x}.json')) for x in adlar}
for s in a['adim']: print(' ',{k:v for k,v in s.items() if k!='i'},'|'.join(str(hs[x]['hata'].get(m,{}).get(str(s['i']),''))[:110] for x in adlar))
for g in hs[adlar[0]]['okuma']:
    for f in ['bakiye','gecikmis','kuyruk','kart','kayit','af']:
        v=[hs[x]['okuma'].get(g,{}).get('R',{}).get(m,{}).get(f) for x in adlar]
        if f=='af': v=[[ '~'.join(r.split('~')[i] for i in (0,1,5,6)) for r in (z or [])] for z in v]
        print(g[5:],f,'AYNI' if all(z==v[0] for z in v) else 'FARK', v[0] if all(z==v[0] for z in v) else dict(zip(adlar,v)))
