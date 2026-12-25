# Rastgele işlem dizileri (tohumlu): Gider Ödemesi + iade + alınan para + işaretsiz ödeme. Kullanım: uret.py <tohum> <adet> <çıktı.json>
import sys,json,random
r=random.Random(int(sys.argv[1])); C=[]
for k in range(int(sys.argv[2])):
    gun=0; E=[]; S=[]
    n=r.randint(3,8)
    for i in range(n):
        gun+=r.randint(1,3)
        tur=r.choices(['satis','alis','borc','alacak','in','out','iade','G','M'],[4,1,1,1,4,3,5,2,1])[0]
        if tur=='iade':
            acik=[s for s in S if s['kalan']>0]
            if not acik: tur='satis'
            else:
                s=r.choice(acik); a=s['kalan'] if r.random()<.6 else r.randint(1,s['kalan']); s['kalan']-=a
                E.append(dict(gun=gun,tur='iade',ref=s['i'],n=a)); continue
        m=r.randint(1,12)
        if tur=='satis': S.append(dict(i=len(E),kalan=m))
        E.append(dict(gun=gun,tur=tur,n=m))
    gun+=r.randint(1,3); E.append(dict(gun=gun,tur=r.choice(['G','M']),n=r.randint(3,25)))
    if r.random()<.5: gun+=r.randint(1,3); E.append(dict(gun=gun,tur=r.choice(['G','M']),n=r.randint(3,25)))
    C.append(E)
json.dump(C,open(sys.argv[3],'w'),ensure_ascii=False); print(len(C),'dizi',sum(map(len,C)),'olay')
