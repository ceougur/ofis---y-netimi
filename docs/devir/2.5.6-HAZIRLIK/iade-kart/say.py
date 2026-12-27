# Sürümleri yan yana sayar: her dizide model ↔ sürüm; yalnız A'da / yalnız B'de yanlış. Kullanım: say.py <A etiketi> <B etiketi>
import json,os,sys
T='/root/destek-ortam/yer-iade-kart-bul/h/'; J=lambda x: json.load(open(T+x)); A,B=sys.argv[1:3]
ok=lambda m,p:[round(x) for x in m['gider']]==[round(x) for x in p['gider']] and round(m['bakiye'])==round(p['bakiye'])
yaz=lambda d:' · '.join(f"{e['gun']}:{e['tur']} {e['n']}"+(f">{e['ref']}" if e['tur']=='iade' else '') for e in d)
top=a=b=0; bozulan=[]; duzelen=0
def bak(D,M,X,Y,ad):
    global top,a,b,duzelen
    for k,(d,m,x,y) in enumerate(zip(D,M,X,Y)):
        if m.get('sus') or 'hata' in m: continue
        top+=1; ox,oy=ok(m,x),ok(m,y); a+=not ox; b+=not oy; duzelen+=(not ox and oy)
        if ox and not oy: bozulan.append((len(d),ad,k,yaz(d),m['gider'],x['gider'],y['gider'],y['olcu']))
for s in (11,12,13,14,15):
    f=[T+f'hk-{A}-{s}-300.json',T+f'hk-{B}-{s}-300.json']
    if all(map(os.path.exists,f)): bak(J(f'hk-{s}-300.json'),J(f'hk-{s}-300-m.json'),json.load(open(f[0])),json.load(open(f[1])),f'hk{s}')
for s in (31,32,33,34):
    for v in (0,1):
        f=[T+f'ik-{A}-{s}-120-{v}.json',T+f'ik-{B}-{s}-120-{v}.json']
        if all(map(os.path.exists,f)): bak(J(f'ik-{s}-120.json'),J(f'ik-{s}-120-m.json'),json.load(open(f[0])),json.load(open(f[1])),f'ik{s}-{v}')
print('karşılaştırılan',top,f'| {A} yanlış',a,f'| {B} yanlış',b,'| düzelen',duzelen,'| BOZULAN',len(bozulan))
for x in sorted(bozulan)[:8]: print(x)
