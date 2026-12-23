import json,sys,collections
t=sys.argv[1]; det=len(sys.argv)>2
D='/root/destek-ortam/dk2-devir/cikti/'
def L(n):
    try: return json.load(open(D+n+'.json'))
    except Exception as e: print('okunamadı',n,e); return None
ad=sys.argv[3].split(',') if len(sys.argv)>3 else [f't{t}-yeni-0',f't{t}-son3-2',f't{t}-eski-2',f't{t}-yeni-2']
ikiz,s3,es,ye=[L(a) for a in ad]
def agg(rows):
    c=collections.Counter()
    for r in rows: p=r.split(' | '); c[p[0]+' '+p[1]]+=int(p[2])
    return sorted(c.items())
def proj(f,v):
    if v is None: return None
    if f=='alacak-yaslandirma' : return v
    if f=='acikFaturalar': return sorted(' | '.join(p for i,p in enumerate(r.split(' | ')) if i in(0,2,4,6,7,8)) for r in v)
    if f=='takvim': 
        c=collections.Counter()
        for r in v: p=r.split(' | '); c[p[0]]+=int(p[2])
        return sorted(c.items())
    if f=='vadeTakip': return agg(v)
    if f=='ekstre': return [r.split(' | ')[-1] for r in v][-1:]
    if f=='secici': return sorted(int(x.split()[-1]) for x in v)
    if f=='supheli-alacaklar': return v
    if f in('taksit-kartlari',): return [' | '.join(r.split(' | ')[1:]) for r in v]
    return v
say=collections.Counter(); orn=collections.defaultdict(list)
for g in ye['okuma']:
    for c in ye['okuma'][g]:
        for f in ye['okuma'][g][c]:
            v=[proj(f,(d or {}).get('okuma',{}).get(g,{}).get(c,{}).get(f)) for d in(ikiz,s3,es,ye)]
            i,a,e,y=v
            if e==y: k='eski=yeni ikizden farklı' if y!=i else 'hepsi aynı'
            elif i==e: k='GERİLEME'
            elif i==y: k='düzeldi'
            else: k='üçü farklı'
            if k=='eski=yeni ikizden farklı' and a==i: k='eski=yeni; 2.5.3=ikiz (taban gerilemesi?)'
            say[(k,f)]+=1
            if k not in('hepsi aynı',): orn[k].append((g,c,f,v))
print('HATA', {n:(d or {}).get('hata') for n,d in zip(ad,(ikiz,s3,es,ye))} if len({json.dumps((d or {}).get('hata')) for d in(ikiz,s3,es,ye)})>1 else 'adım yanıtları dördünde aynı '+str(len(ye['hata'])))
print('MUT',[list((d or {}).get('mutabakat',{}).values()) for d in(ikiz,s3,es,ye)])
print('MİZAN eski=yeni', es and es['mizan']==ye['mizan'], 'ikiz=yeni', {g: ikiz['mizan'][g]==ye['mizan'][g] for g in ye['mizan']})
for k,v in sorted(say.items()): print(k,v)
for k in orn:
    if k.startswith('GERİ') or k=='üçü farklı' or (det and k!='eski=yeni ikizden farklı'):
        print('=====',k)
        for g,c,f,v in orn[k][:12 if not det else 60]:
            print(g,c,f); [print('   ',n,json.dumps(x,ensure_ascii=False)[:420]) for n,x in zip(['ikiz','2.5.3','eski','yeni'],v)]

import re
def nrm(x):
    if isinstance(x,dict): return {k:nrm(v) for k,v in x.items() if k not in('an','yedek','runId','sure','zaman')}
    if isinstance(x,list): return sorted((nrm(v) for v in x),key=lambda v:json.dumps(v,sort_keys=True))
    if isinstance(x,str): return re.sub(r'A[0-9A-Z]{12}-','A-',re.sub(r'\d\d:\d\d(:\d\d)?','SS',re.sub(r'(devir-\d{4}-)[0-9a-f]{8}\b',r'\1R',x)))
    return x
def ham(x): return [re.sub(r'A[0-9A-Z]{12}-','A-',r) for r in x]
g='2026-12-31'
if es and es['satir'].get(g):
    print('1. devir satırları (yazım sırasıyla) eski≠yeni cariler', [c for c in ye['satir'][g] if ham(es['satir'][g].get(c,[]))!=ham(ye['satir'][g][c])])
    a,b=nrm(es['devir'][g]),nrm(ye['devir'][g]); print('1. devir raporu eski=yeni', a==b, [] if a==b else [k for k in a['rapor'] if a['rapor'][k]!=b['rapor'].get(k)])
    d1='2027-01-20'; print('1. devir okuması eski=yeni', nrm(es['okuma'][d1])==nrm(ye['okuma'][d1]), 'cari', len(ye['okuma'][d1]))
