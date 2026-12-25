# rastgele (tohumlu) denetim: satis/alis/borc/alacak/tahsilat/odeme/iade karisik; isaretli odeme en son gunde. Olcu = min(P, alacakli bakiye - acik alinan para) ve bastan = hemen isaretlenen
import sys,random,importlib.util
s=importlib.util.spec_from_file_location('m',sys.argv[1]+'/model.py'); M=importlib.util.module_from_spec(s); s.loader.exec_module(M)
top=bas=sus=iadeli=esit=0; ayri=0
for t in range(1,int(sys.argv[2])+1):
    r=random.Random(t); A=[dict(id='c',islem='cari_ac',ad='X',isim='Rastgele',tarih='2026-08-01',tur='diger')]; F=[]; gun=1
    for n in range(r.randint(2,8)):
        gun+=r.randint(0,3); g='2026-09-%02d'%gun; x=str(1000*r.randint(1,12)); w=r.choice(['satis','alis','borc','alacak','tahsilat','tahsilat','odeme','iade'])
        if w in('satis','alis'):
            A.append(dict(id='a%d'%n,islem='fatura',ad='F%d'%n,cari='X',tur=w,tutar=x,tarih=g)); F+=[('F%d'%n)] if w=='satis' else []
        elif w=='iade':
            if F: A.append(dict(id='a%d'%n,islem='iade',ad='R%d'%n,fatura=F.pop(r.randrange(len(F))),tarih=g))
        else: A.append(dict(id='a%d'%n,islem=w,cari='X',tutar=x,tarih=g))
    P=1000*r.randint(1,30); o=dict(id='o',islem='odeme',cari='X',tutar=str(P),tarih='2026-10-10')
    m0=M.Model(dict(dil='destekofis-cari/3',ad='r',bugun='2026-12-20',adimlar=A),0,'2.5.0'); m0.kos(); bak=m0.bakiye('X')
    def son(ek):
        m=M.Model(dict(dil='destekofis-cari/3',ad='r',bugun='2026-12-20',adimlar=A+ek),0,'2.5.0'); m.kos(); return m
    m1=son([dict(o,gider=True)]); m2=son([o,dict(id='z',islem='odeme_duzenle',odeme='o',gider=True)])
    if m1.sus_dkm or m2.sus_dkm: sus+=1; continue
    iadeli+=any(a['islem']=='iade' for a in A)
    a1,a2=m1.odemeler['o']['acik'],m2.odemeler['o'].get('acik'); top+=3
    # acik alinan para, modelin olcusunden ayri: isaretsiz 10^9 odemeyle alinan paranin tamami; ust sinir bakiye
    para=sum(x['tutar'] for x in m0.tahsilatlar.values())
    ok1=a1<=min(P*100,max(0,-bak)); ok2=a1==a2; ok3=a1>=min(P*100,max(0,-bak)-para) and (para>0 or a1==min(P*100,max(0,-bak)))
    bas+=(not ok1)+(not ok2)+(not ok3); ayri+=0<a1<P*100
    if not(ok1 and ok2 and ok3): print('tohum',t,'bak',bak,'P',P*100,'A bastan',a1,'A sonradan',a2,'para',para,[(a['islem'],a.get('tur'),a.get('tutar') or a.get('fatura'),a['tarih'][5:]) for a in A[1:]])
print('SUS (SK-17)',sus,'iadeli',iadeli,'A ne 0 ne P',ayri); print('# tests %d\n# pass %d\n# fail %d\n# cancelled 0\n# skipped 0\n# todo 0'%(top,top-bas,bas)); sys.exit(1 if bas else 0)
