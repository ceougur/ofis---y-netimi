# eksilt.py <tohum> <cari> <N> [ad=ağaç] — devri durduran rastgele müşterinin adımlarını tek tek eksiltir (durma sürdükçe); en küçük listeyi ve her kodun sonucunu yazar. Env: OCAK, EKRAN, ALISSIZ özgün koşudaki gibi.
import json,subprocess,os,sys
D='/root/destek-ortam/254-hazirlik/d1t2'; A='/root/destek-ortam/ana-yk'
t,c,N=sys.argv[1:4]; YENI=(sys.argv[4] if len(sys.argv)>4 else f'yeni={A}/d1t2-254').split('=')[1]
E=dict(os.environ,HUKUK_LICENSE_URL='http://127.0.0.1:9',NODE_NO_WARNINGS='1',TZ='Europe/Istanbul')
def kos(L,agac,dev,kilitsiz,ad):
    tmp=f'{D}/tmp/eks-{t}-{c}-{ad}'; os.makedirs(tmp,exist_ok=True); cik=f'{D}/cikti-t/eks-{t}-{c}-{ad}.json'
    if os.path.exists(cik): os.remove(cik)
    r=subprocess.run(['timeout','-k','5','120','node','--no-warnings',f'{D}/kos.mjs',agac,str(dev),t,'1',cik,'0'],env=dict(E,TMPDIR=tmp,ISLER=json.dumps(L),KILITSIZ=str(kilitsiz)),capture_output=True,text=True)
    return json.load(open(cik)) if os.path.exists(cik) else {'hata':(r.stdout+r.stderr)[-300:]}
durur=lambda o:bool((o.get('devir') or {}).get('nedenler'))
r=subprocess.run(['node',f'{D}/kos.mjs',f'{A}/d1t2-254','1',t,N,'x'],env=dict(E,DOK=c,TMPDIR='/tmp'),capture_output=True,text=True)
L=[dict(x,c='C0') for x in json.loads(r.stdout) if x['gun']<'2027-01-05']
L.sort(key=lambda x:x['gun'])
assert durur(kos(L,YENI,1,0,'d')),'özgün liste durmuyor'
i=0
while i<len(L):
    dene=L[:i]+L[i+1:]
    if durur(kos(dene,YENI,1,0,'d')): L=dene
    else: i+=1
print('EN KÜÇÜK',len(L)); 
for x in L: print('  ',x['gun'],x['tur'],{k:v for k,v in x.items() if k not in('c','gun','tur')})
json.dump(L,open(f'{D}/cikti-t/eks-{t}-{c}-son.json','w'))
for ad,agac,dev,kl in (('ikiz',YENI,0,1),('yeni',YENI,1,0),('v253',f'{A}/son3',1,0),('d1once','/root/destek-ortam/dk-d1/eski',1,0)):
    o=kos(L,agac,dev,kl,ad); n=[(y.get('neOldu') or '')[150:760] for y in (o.get('devir') or {}).get('nedenler') or []]
    print(ad,{k:v for k,v in (o.get('adim') or {}).items()} if ad=='ikiz' else '', 'DURDU '+str(n) if n else {a:((o.get('oku') or {}).get('once') or {}).get('C0',{}).get(a) for a in('bakiye','gecikmis','supheli','supKayit','af')},str(o.get('hata') or '')[:200])
