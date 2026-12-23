import json,sys
s=sys.argv[1]; T,ks=sys.argv[2],sys.argv[3].split(',')
t=json.load(open(f'cikti/{s}-{T}.json'))['cari']; A={k:json.load(open(f'cikti/{s}-{k}.json'))['cari'] for k in ks}
ALAN=['gecikmis','bakiye','supheli','kart','alacak-yaslandirma']
fark={k:{} for k in ks}; atla=set()
for no,c in t.items():
    for k in ks:
        x=A[k].get(no)
        if x is None or json.dumps(x.get('red',''))!=json.dumps(c.get('red','')): atla.add(no); continue
        f=[(g[5:],a) for g in c['oku'] for a in ALAN if x['oku'].get(g,{}).get(a)!=c['oku'][g].get(a)]
        if f: fark[k][no]=f
print('müşteri',len(t),'ret farkı',len(atla),{k:len([n for n in fark[k] if n not in atla]) for k in ks})
yeni=ks[-1]
for k in ks[:-1]:
    duz=[n for n in fark[k] if n not in fark[yeni] and n not in atla]; boz=[n for n in fark[yeni] if n not in fark[k] and n not in atla]
    print(f'{k} → {yeni}: düzelen {len(duz)}, bozulan {len(boz)}',boz[:12])
print('kalan',{n:fark[yeni][n][:5] for n in list(fark[yeni])[:12] if n not in atla})
