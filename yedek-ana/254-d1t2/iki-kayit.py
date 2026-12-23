import json,sys,os
F=lambda ad,qty,vade,gun='2026-03-10':dict(tur='fatura',gun=gun,ad=ad,qty=qty,vade=vade,pesin=0)
S=lambda oran,gun='2026-12-20':dict(tur='supheli',gun=gun,oran=oran)
T=lambda t,hedef='F0',gun='2027-01-03':dict(tur='tahsilat',gun=gun,t=t,hedef=hedef)
B=lambda t,vade,gun='2026-05-12':dict(tur='borc',gun=gun,t=t,vade=vade)
K=lambda t,n,ilk,gun='2026-04-05':dict(tur='kart',gun=gun,t=t,n=n,ilk=ilk)
V=[
 ('tek fatura, iki kayıt 800 + 200; Ocak 100',[F('F0',10,'2027-02-01'),S(.8),S(1,'2026-12-22'),T(100)]),
 ('tek fatura, iki kayıt; devirden SONRA 100',[F('F0',10,'2027-02-01'),S(.8),S(1,'2026-12-22'),T(100,gun='2027-01-08')]),
 ('F1 200 daha eski vadeli; kayıt 360 + 840; Ocak 100',[F('F0',10,'2027-02-01'),F('F1',2,'2026-08-01','2026-03-15'),S(.3),S(1,'2026-12-22'),T(100)]),
 ('aynı, devirden SONRA 100',[F('F0',10,'2027-02-01'),F('F1',2,'2026-08-01','2026-03-15'),S(.3),S(1,'2026-12-22'),T(100,gun='2027-01-08')]),
 ('F0 + aynı vadeli Borç Yaz 300; 800 + 500; Ocak 100',[F('F0',10,'2027-02-01'),B(300,'2027-02-01'),S(.62),S(1,'2026-12-22'),T(100)]),
 ('F0 + kart 500 (2 × 250, eski vade); 700 + 800; Ocak 100',[F('F0',10,'2027-02-01'),K(500,2,'2026-10-01'),S(.47),S(1,'2026-12-22'),T(100)]),
 ('ikinci kayıt faturanın kalanını kısmen tutar: 800 + 100; Ocak 100',[F('F0',10,'2027-02-01'),S(.8),S(.5,'2026-12-22'),T(100)]),
 ('iki fatura, iki kayıt; Ocak 100 F1e',[F('F0',10,'2027-02-01'),F('F1',9,'2027-03-01','2026-03-27'),S(.6),S(1,'2026-12-22'),T(100,'F1')]),
 ('üçüncü kayıt Ocakta: 800 + 100, sonra 02.01 kalan 100; Ocak 100',[F('F0',10,'2027-02-01'),S(.8),S(.5,'2026-12-22'),S(1,'2027-01-02'),T(100)]),
 ('tek kayıt Aralıkta 600, ikinci kayıt Ocakta 400; Ocak 100',[F('F0',10,'2027-02-01'),S(.6),S(1,'2027-01-02'),T(100)]),
]
# SET=w: tohum 115 C22'den eksilterek (tutarlar sabit: kayıt 800 + 1000, Ocak'ta kalan)
def W(**k):
    v=dict(F0=1,F1=1,F2=1,kart=1,borc=1,G0=1,R3=1,t=100,gun='2027-01-03'); v.update(k); L=[]; b=0
    if v['F0']: L.append(F('F0',10,'2027-02-01')); b+=1000
    if v['F1']: L.append(F('F1',2,'2026-08-01','2026-03-15')); b+=200
    if v['F2']: L.append(F('F2',9,'2027-03-01','2026-03-27')); b+=900
    if v['kart']: L.append(K(500,2,'2026-10-01')); b+=500
    if v['borc']: L.append(B(300,v.get('bv','2027-02-01'))); b+=300
    r1,r2=v.get('r1',800),v.get('r2',1000)
    L.append(S((r1+1)/b)); L.append(S((r2+1)/(b-r1),'2026-12-22'))
    if v['G0']: L.append(F('G0',5,'2026-12-26','2026-12-26'))
    if v['R3']: L.append(S(1,'2027-01-02'))
    L.append(T(v['t'],v.get('hedef','F0'),v['gun'])); return L
if os.environ.get('SET')=='w':
    V=[('tam',W()),('R3 yok',W(R3=0)),('G0 yok',W(G0=0)),('borç yok',W(borc=0)),('F2 yok',W(F2=0)),('kart yok',W(kart=0)),('F1 yok',W(F1=0)),('G0 ve R3 yok',W(G0=0,R3=0)),('devirden SONRA 100',W(gun='2027-01-08')),('borç vadesi 01.03',W(bv='2027-03-01')),('kart, borç yok',W(kart=0,borc=0)),('F2, borç yok',W(F2=0,borc=0))]
C=lambda gun='2027-01-12':dict(tur='cikar',gun=gun)
KB=[K(500,2,'2026-10-01'),F('F0',10,'2027-02-01')]
AI=[('aynı vade, fatura önce yazılmış; kart; 800 + 1000; Ocak 100; ilk kayıt çıkar',KB+[B(300,'2027-02-01'),S(801/1800),S(1,'2026-12-22'),T(100),C()]),
 ('ayna: Borç Yaz önce yazılmış',KB+[B(300,'2027-02-01','2026-03-01'),S(801/1800),S(1,'2026-12-22'),T(100),C()]),
 ('kart yok; 200 + 1100',[F('F0',10,'2027-02-01'),B(300,'2027-02-01'),S(201/1300),S(1,'2026-12-22'),T(100),C()]),
 ('iki kaydın ARASINDA kesilmiş, vadesi önce gelen fatura G; Ocak 100 → G; ilk kayıt çıkar',[F('F0',10,'2027-03-01'),S(.6),F('G0',5,'2026-12-21','2026-12-21'),S(1,'2026-12-22'),T(100,'G0'),C()]),
 ('aynısı, devirden SONRA 100 → G',[F('F0',10,'2027-03-01'),S(.6),F('G0',5,'2026-12-21','2026-12-21'),S(1,'2026-12-22'),T(100,'G0','2027-01-08'),C()]),
 ('aynısı, Ocak 100 → F0',[F('F0',10,'2027-03-01'),S(.6),F('G0',5,'2026-12-21','2026-12-21'),S(1,'2026-12-22'),T(100),C()]),
 ('Borç Yaz ileri vadeli (01.03), fatura 01.02; 1000 + 300; Ocak 100',[F('F0',10,'2027-02-01'),B(300,'2027-03-01'),S(1001/1300),S(1,'2026-12-22'),T(100),C()]),
 ('iki fatura aynı vade + Borç Yaz arada; 700 + 800; Ocak 100 → F1',[F('F0',6,'2027-02-01'),B(300,'2027-02-01','2026-03-12'),F('F1',6,'2027-02-01','2026-03-20'),S(701/1500),S(1,'2026-12-22'),T(100,'F1'),C()]),
]
if os.environ.get('SET')=='a': V=AI
if __name__=='__main__':
    if sys.argv[1]=='say': print(len(V))
    elif sys.argv[1]=='isler': print(json.dumps([dict(x,c=f'C{i}') for i,(_,L) in enumerate(V) for x in L]))
    else:
        yol,*adlar=sys.argv[2:]
        Y={a:json.load(open(f'{yol}-{a}.json')) for a in adlar if os.path.exists(f'{yol}-{a}.json')}
        for a in adlar:
            if a not in Y: print(a,'ÇIKTI YOK'); continue
            for n in (Y[a].get('devir') or {}).get('nedenler') or []: print(a,'DURDU',n.get('neOldu','')[:500])
        al=('bakiye','gecikmis','supheli','kart','supKayit','af')
        ayni={a:0 for a in adlar}
        for i,(ad,_) in enumerate(V):
            for k,v in Y['ikiz']['adim'].items():
                if k.startswith(f'C{i}#') and not str(v).startswith('ok'): print(f'C{i}',k,v)
            for et in Y['ikiz']['oku']:
                z=Y['ikiz']['oku'][et][f'C{i}']
                for a in adlar[1:]:
                    if a not in Y: continue
                    o=(Y[a]['oku'].get(et) or {}).get(f'C{i}') or {}
                    f={k:(z[k],o.get(k)) for k in al if z[k]!=o.get(k)}
                    if f: print(f'C{i} {ad} | {et} | {a}:',json.dumps(f,ensure_ascii=False)[:420])
                    else: ayni[a]+=1
        print('aynı okuma',ayni,'/',2*len(V))
