import json,os
Y='/root/destek-ortam/yer-iade-kart-curut/h/'; J=lambda x: json.load(open(Y+x))
ok=lambda m,p:[round(x) for x in m['gider']]==[round(x) for x in p['gider']] and round(m['bakiye'])==round(p['bakiye'])
yaz=lambda d:' · '.join(f"{e['gun']}:{e['tur']} {e['n']}"+(f">{e['ref']}" if e['tur']=='iade' else '') for e in d)
t=[0]*5; B=[]; ak=[0,0]; fark=[]
for s in (71,72,73):
    if not os.path.exists(Y+f'hk-gun3-{s}-300.json'): continue
    for k,(d,m,x,y) in enumerate(zip(J(f'hk-{s}-300.json'),J(f'hk-{s}-300-m.json'),J(f'hk-taban-{s}-300.json'),J(f'hk-gun3-{s}-300.json'))):
        ak[0]+=x['acikKutulu']>0.005; ak[1]+=y['acikKutulu']>0.005
        if (x['acikKutulu']>0.005)!=(y['acikKutulu']>0.005): fark.append((s,k,yaz(d),x['gider'],y['gider'],x['acikKutulu'],y['acikKutulu'],y['bakiye']))
        if m.get('sus') or 'hata' in m: continue
        ox,oy=ok(m,x),ok(m,y); t[0]+=1; t[1]+=not ox; t[2]+=not oy; t[3]+=(not ox and oy); t[4]+=(ox and not oy)
        if not oy: B.append((len(d),'BOZULAN' if ox else 'kalan',s,k,yaz(d),'model',m['gider'],m['bakiye'],'taban',x['gider'],'gun3',y['gider'],y['bakiye'],y['olcu']))
print('karşılaştırılan %d | taban yanlış %d | gun3 yanlış %d | düzelen %d | BOZULAN %d'%tuple(t)); [print(x) for x in sorted(B)]
print('kutulu ödemesi "karşılığı girilmedi" kalan dizi: taban %d, gun3 %d'%tuple(ak)); [print(x) for x in fark[:8]]
